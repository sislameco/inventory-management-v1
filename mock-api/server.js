/*
 * Mock REST API for the Inventory and Purchase Order app.
 *
 * json-server gives us the CRUD endpoints, pagination, sorting, filtering and search
 * for free from db.json. The extra middleware below makes it behave like a real backend:
 *   - POST /api/auth/login returns a (fake) JWT
 *   - every other /api request needs "Authorization: Bearer <token>"      -> 401
 *   - each role can only do what its permissions allow                     -> 403
 *   - invalid data is rejected with field errors                           -> 400
 *   - business rules (e.g. only draft orders can be edited)                -> 409
 *   - simulated server failures                                            -> 500
 *   - a small delay so loading indicators are visible
 *
 * Run:   npm run api          (uses mock-api/db.json, created from db.seed.json the first time)
 * Reset: npm run api:reset    (copies db.seed.json over db.json, then starts)
 */
const fs = require('fs');
const path = require('path');
const jsonServer = require('json-server');

const PORT = Number(process.env.PORT) || 3000;
const DELAY_MS = Number(process.env.API_DELAY_MS ?? 300);
const FAIL_RATE = Number(process.env.API_FAIL_RATE ?? 0); // e.g. 0.1 = 10% of requests fail with 500
const TOKEN_TTL_SECONDS = 8 * 60 * 60;

const SEED_FILE = path.join(__dirname, 'db.seed.json');
const DB_FILE = path.join(__dirname, 'db.json');

if (process.argv.includes('--reset') || !fs.existsSync(DB_FILE)) {
  fs.copyFileSync(SEED_FILE, DB_FILE);
  console.log('Database created from db.seed.json');
}

// Must match src/app/core/models/auth.model.ts
const ROLE_PERMISSIONS = {
  Administrator: ['dashboard.view', 'product.view', 'product.manage', 'po.view', 'po.manage', 'po.approve', 'po.receive', 'user.view'],
  InventoryManager: ['dashboard.view', 'product.view', 'product.manage', 'po.view', 'po.receive'],
  PurchasingOfficer: ['dashboard.view', 'product.view', 'po.view', 'po.manage'],
};

// Must match PO_STATUS_FLOW / PO_STATUS_PERMISSION in src/app/core/models/purchase-order.model.ts
const PO_STATUS_FLOW = {
  Draft: ['Submitted', 'Cancelled'],
  Submitted: ['Approved', 'Cancelled'],
  Approved: ['Received', 'Cancelled'],
  Received: [],
  Cancelled: [],
};
const PO_STATUS_PERMISSION = {
  Submitted: 'po.manage',
  Approved: 'po.approve',
  Received: 'po.receive',
  Cancelled: 'po.manage',
};

const server = jsonServer.create();
const router = jsonServer.router(DB_FILE);
const db = router.db; // lowdb instance: db.get('products').find({ id }).value()

server.use(jsonServer.defaults({ logger: true }));
server.use(jsonServer.bodyParser);

// ---------- helpers ----------

function fail(res, status, message, errors) {
  return res.status(status).json(errors ? { message, errors } : { message });
}

function base64url(value) {
  return Buffer.from(JSON.stringify(value)).toString('base64url');
}

function createToken(user) {
  const header = base64url({ alg: 'none', typ: 'JWT' });
  const payload = base64url({
    sub: user.id,
    name: user.fullName,
    role: user.role,
    exp: Math.floor(Date.now() / 1000) + TOKEN_TTL_SECONDS,
  });
  return `${header}.${payload}.mock-signature`;
}

function readToken(token) {
  try {
    return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

function publicUser(user) {
  const { password, ...rest } = user;
  return rest;
}

function can(user, permission) {
  return ROLE_PERMISSIONS[user.role].includes(permission);
}

function stockStatus(quantity, reorderLevel) {
  if (quantity <= 0) return 'out';
  return quantity <= reorderLevel ? 'low' : 'in';
}

function isNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function addError(errors, field, message) {
  (errors[field] = errors[field] || []).push(message);
}

function round2(value) {
  return Math.round(value * 100) / 100;
}

// ---------- 1. delay ----------

server.use((req, res, next) => setTimeout(next, DELAY_MS));

// ---------- 2. login (public) ----------

server.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body || {};
  const errors = {};
  if (!username) addError(errors, 'username', 'Username is required.');
  if (!password) addError(errors, 'password', 'Password is required.');
  if (Object.keys(errors).length) return fail(res, 400, 'Validation failed.', errors);

  const user = db.get('users').find({ username: String(username).toLowerCase().trim() }).value();
  if (!user || user.password !== password) return fail(res, 401, 'Invalid username or password.');

  return res.json({ token: createToken(user), user: publicUser(user) });
});

// ---------- 3. authentication ----------

server.use('/api', (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const payload = token ? readToken(token) : null;
  if (!payload) return fail(res, 401, 'You are not signed in.');
  if (payload.exp * 1000 < Date.now()) return fail(res, 401, 'Your session has expired. Please sign in again.');

  const user = db.get('users').find({ id: payload.sub }).value();
  if (!user) return fail(res, 401, 'User no longer exists.');
  req.user = user;
  return next();
});

// ---------- 4. authorisation (which role can call which endpoint) ----------

server.use('/api', (req, res, next) => {
  const [, resource, id] = req.path.split('/');
  const method = req.method;
  const reading = method === 'GET';
  let permission = null;

  switch (resource) {
    case 'products':
      permission = reading ? 'product.view' : 'product.manage';
      break;
    case 'purchase-orders':
      // PATCH is the status change; its permission depends on the new status (checked in step 6)
      permission = reading ? 'po.view' : method === 'PATCH' && id ? null : 'po.manage';
      break;
    case 'categories':
    case 'suppliers':
      if (!reading) return fail(res, 405, 'This list is read-only.');
      break;
    case 'users':
      if (!reading) return fail(res, 405, 'This list is read-only.');
      permission = 'user.view';
      break;
    default:
      return fail(res, 404, `No endpoint for ${method} /api${req.path}`);
  }

  if (permission && !can(req.user, permission)) {
    return fail(res, 403, 'You do not have permission to do this.');
  }
  return next();
});

// ---------- 5. simulated failures ----------

server.use('/api', (req, res, next) => {
  const search = String(req.query.q || '').toLowerCase();
  const name = String((req.body && req.body.name) || '').toLowerCase();
  if (search === 'fail' || name === 'fail') {
    return fail(res, 500, 'Simulated server error. Please try again.');
  }
  if (FAIL_RATE > 0 && Math.random() < FAIL_RATE) {
    return fail(res, 500, 'Simulated random server error. Please try again.');
  }
  return next();
});

// ---------- 6. validation and business rules ----------

function validateProduct(body, id) {
  const errors = {};
  const sku = String(body.sku || '').trim().toUpperCase();
  const name = String(body.name || '').trim();

  if (!sku) addError(errors, 'sku', 'SKU is required.');
  else if (!/^[A-Z]{3}-\d{4}$/.test(sku)) addError(errors, 'sku', 'SKU must look like ABC-1234.');
  else if (db.get('products').find((p) => p.sku === sku && p.id !== id).value()) {
    addError(errors, 'sku', 'Another product already uses this SKU.');
  }
  if (!name) addError(errors, 'name', 'Name is required.');
  else if (name.length > 100) addError(errors, 'name', 'Name must be 100 characters or fewer.');

  const category = db.get('categories').find({ id: Number(body.categoryId) }).value();
  if (!category) addError(errors, 'categoryId', 'Choose a valid category.');
  if (!isNumber(body.price) || body.price < 0) addError(errors, 'price', 'Price must be 0 or more.');
  if (!Number.isInteger(body.quantity) || body.quantity < 0) addError(errors, 'quantity', 'Quantity must be a whole number, 0 or more.');
  if (!Number.isInteger(body.reorderLevel) || body.reorderLevel < 0) addError(errors, 'reorderLevel', 'Reorder level must be a whole number, 0 or more.');

  const product = {
    sku,
    name,
    categoryId: Number(body.categoryId),
    categoryName: category ? category.name : '',
    price: round2(Number(body.price)),
    quantity: body.quantity,
    reorderLevel: body.reorderLevel,
    isActive: body.isActive !== false,
    stockStatus: stockStatus(body.quantity, body.reorderLevel),
  };
  return { errors, product };
}

function validatePurchaseOrder(body) {
  const errors = {};
  const supplier = db.get('suppliers').find({ id: Number(body.supplierId) }).value();
  if (!supplier) addError(errors, 'supplierId', 'Choose a valid supplier.');

  const lines = Array.isArray(body.lines) ? body.lines : [];
  if (lines.length === 0) addError(errors, 'lines', 'Add at least one product.');

  const seen = new Set();
  const cleanLines = lines.map((line, index) => {
    const product = db.get('products').find({ id: Number(line.productId) }).value();
    const row = `Line ${index + 1}`;
    if (!product) addError(errors, 'lines', `${row}: choose a valid product.`);
    else if (seen.has(product.id)) addError(errors, 'lines', `${row}: ${product.name} is already on this order.`);
    if (product) seen.add(product.id);
    if (!Number.isInteger(line.quantity) || line.quantity < 1) addError(errors, 'lines', `${row}: quantity must be a whole number, 1 or more.`);
    if (!isNumber(line.unitPrice) || line.unitPrice < 0) addError(errors, 'lines', `${row}: unit price must be 0 or more.`);
    return {
      productId: Number(line.productId),
      productName: product ? product.name : '',
      quantity: line.quantity,
      unitPrice: round2(Number(line.unitPrice)),
    };
  });

  const notes = String(body.notes || '').trim();
  if (notes.length > 500) addError(errors, 'notes', 'Notes must be 500 characters or fewer.');

  return {
    errors,
    order: {
      supplierId: Number(body.supplierId),
      supplierName: supplier ? supplier.name : '',
      notes,
      lines: cleanLines,
      total: round2(cleanLines.reduce((sum, l) => sum + l.quantity * l.unitPrice, 0)),
    },
  };
}

function nextId(collection) {
  return db.get(collection).map('id').max().value() + 1 || 1;
}

server.use('/api', (req, res, next) => {
  const [, resource, rawId] = req.path.split('/');
  const id = rawId ? Number(rawId) : null;
  const method = req.method;
  const now = new Date().toISOString();

  if (resource === 'products') {
    if (method === 'PATCH') return fail(res, 405, 'Use PUT to update a product.');

    if (id && method !== 'POST' && method !== 'GET' && !db.get('products').find({ id }).value()) {
      return fail(res, 404, 'Product not found.');
    }

    if (method === 'POST' || method === 'PUT') {
      const { errors, product } = validateProduct(req.body || {}, id);
      if (Object.keys(errors).length) return fail(res, 400, 'Please correct the highlighted fields.', errors);
      req.body = { id: id || nextId('products'), ...product };
    }

    if (method === 'DELETE') {
      const used = db.get('purchase-orders').find((po) => po.lines.some((l) => l.productId === id)).value();
      if (used) return fail(res, 409, `This product is used in ${used.poNumber} and cannot be deleted. Mark it inactive instead.`);
    }
  }

  if (resource === 'purchase-orders') {
    const existing = id ? db.get('purchase-orders').find({ id }).value() : null;
    if (id && method !== 'GET' && !existing) return fail(res, 404, 'Purchase order not found.');

    if (method === 'POST' || method === 'PUT') {
      if (existing && existing.status !== 'Draft') {
        return fail(res, 409, `Only draft orders can be edited. This order is ${existing.status}.`);
      }
      const { errors, order } = validatePurchaseOrder(req.body || {});
      if (Object.keys(errors).length) return fail(res, 400, 'Please correct the highlighted fields.', errors);

      const newId = existing ? existing.id : nextId('purchase-orders');
      req.body = {
        id: newId,
        poNumber: existing ? existing.poNumber : `PO-${1000 + newId}`,
        orderDate: existing ? existing.orderDate : now,
        status: existing ? existing.status : 'Draft',
        createdBy: existing ? existing.createdBy : req.user.fullName,
        ...order,
        updatedAt: now,
      };
    }

    if (method === 'PATCH') {
      const status = req.body && req.body.status;
      const allowed = PO_STATUS_FLOW[existing.status] || [];
      if (!allowed.includes(status)) {
        return fail(res, 409, `An order that is ${existing.status} cannot be changed to ${status}.`);
      }
      if (!can(req.user, PO_STATUS_PERMISSION[status])) {
        return fail(res, 403, `Your role cannot change an order to ${status}.`);
      }
      if (status === 'Received') {
        // Receiving an order adds its quantities to stock.
        existing.lines.forEach((line) => {
          const product = db.get('products').find({ id: line.productId });
          const current = product.value();
          if (!current) return;
          const quantity = current.quantity + line.quantity;
          product.assign({ quantity, stockStatus: stockStatus(quantity, current.reorderLevel) }).write();
        });
      }
      req.body = { status, updatedAt: now };
    }

    if (method === 'DELETE' && !['Draft', 'Cancelled'].includes(existing.status)) {
      return fail(res, 409, `Only draft or cancelled orders can be deleted. This order is ${existing.status}.`);
    }
  }

  return next();
});

// Never send passwords back to the browser.
router.render = (req, res) => {
  let data = res.locals.data;
  if (req.originalUrl.startsWith('/api/users')) {
    data = Array.isArray(data) ? data.map(publicUser) : publicUser(data);
  }
  res.jsonp(data);
};

server.use('/api', router);

server.listen(PORT, () => {
  console.log(`Mock API running on http://localhost:${PORT}/api (delay ${DELAY_MS}ms, fail rate ${FAIL_RATE})`);
});
