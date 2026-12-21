# Inventory and Purchase Order Management (Angular 14)

A frontend-only Angular 14 application for managing products, stock and purchase orders,
with login, three roles and a management dashboard. The backend is a **mock REST API**
built with **json-server** and a JSON database (`mock-api/db.json`).

| | |
|---|---|
| Angular | 14 (NgModule-based, no standalone components) |
| Language | TypeScript 4.7, strict mode |
| Reactive | RxJS 7 |
| Mock API | json-server 0.17 + custom middleware (`mock-api/server.js`) |
| Tests | Jasmine + Karma |

## 1. Setup and running

You need Node.js (the project was set up with Node 22; Angular 14 officially supports Node 14.15 to 16, and shows a warning on newer versions).

```bash
npm install
```

Start the two parts in **two terminals**:

```bash
npm run api      # terminal 1: mock API on http://localhost:3000/api
npm start        # terminal 2: Angular on http://localhost:4200
```

`ng serve` forwards every `/api/...` call to port 3000 (see `proxy.conf.json`), so the app and the
API look like one site and there are no CORS problems.

Other commands:

| Command | What it does |
|---|---|
| `npm run api:reset` | Throws away your changes and restores the original data from `mock-api/db.seed.json` |
| `npm test` | Runs the unit tests in Chrome (`ng test --watch=false` for a single run) |
| `npm run build` | Production build into `dist/` |

### Demo accounts

| Username | Password | Role |
|---|---|---|
| admin | admin123 | Administrator |
| manager | manager123 | Inventory Manager |
| buyer | buyer123 | Purchasing Officer |

The login page has buttons that fill these in.

## 2. What each role can do

| | Administrator | Inventory Manager | Purchasing Officer |
|---|---|---|---|
| Dashboard | ✔ | ✔ | ✔ |
| View products | ✔ | ✔ | ✔ |
| Create, edit, delete products | ✔ | ✔ | ✘ |
| View purchase orders | ✔ | ✔ | ✔ |
| Create, edit, submit, cancel, delete orders | ✔ | ✘ | ✔ |
| Approve orders | ✔ | ✘ | ✘ |
| Receive orders (adds stock) | ✔ | ✔ | ✘ |
| Users page | ✔ | ✘ | ✘ |

The table lives in two places that must match: `src/app/core/models/auth.model.ts` (the UI) and
`mock-api/server.js` (the API). The UI hides what a role cannot do; the API refuses it anyway
with 403, because hiding a button is not security.

Purchase order life cycle: **Draft → Submitted → Approved → Received**, and Draft, Submitted or
Approved can be **Cancelled**. Only drafts can be edited. Only drafts and cancelled orders can be deleted.

## 3. The mock API

json-server reads `mock-api/db.json` and creates REST endpoints for each top-level key:

| Endpoint | Notes |
|---|---|
| `POST /api/auth/login` | Custom route. Returns `{ token, user }` |
| `GET /api/products?q=&categoryId=&stockStatus=&_sort=&_order=&_page=&_limit=` | Search, filter, sort, paginate. Total rows come in the `X-Total-Count` header |
| `GET/POST /api/products`, `GET/PUT/DELETE /api/products/:id` | CRUD |
| `GET/POST /api/purchase-orders`, `GET/PUT/DELETE /api/purchase-orders/:id` | CRUD |
| `PATCH /api/purchase-orders/:id` with `{ "status": "Approved" }` | Status change |
| `GET /api/categories`, `GET /api/suppliers` | Read-only lists |
| `GET /api/users` | Administrators only, passwords removed |

`mock-api/server.js` adds middleware in front of json-server so it behaves like a real backend:

| Behaviour | Status |
|---|---|
| Missing, broken or expired token | 401 |
| Role lacks the permission | 403 |
| Invalid data, with field errors `{ message, errors: { sku: ['...'] } }` | 400 |
| Business rule broken (delete a product used in an order, edit a submitted order, wrong status step) | 409 |
| Unknown id | 404 |
| Simulated failure | 500 |
| Every response is delayed 300 ms | so loading indicators are visible |

**How to trigger errors for a demo:**

- Search for `fail` on the products or purchase orders page → 500.
- Save a product named `fail` → 500.
- Start the API with random failures: `API_FAIL_RATE=0.2 npm run api` (PowerShell: `$env:API_FAIL_RATE=0.2; npm run api`).
- Try to delete *Laptop 14"* (used in PO-1001) → 409.
- Give a product an SKU that already exists → 400, shown under the SKU field.
- Delete `ims.token` from Local Storage in the browser's dev tools, then click something → 401 and back to login.

## 4. Architecture

```
mock-api/                    json-server database + server.js
src/app/
├── core/                    loaded once, used everywhere
│   ├── models/              interfaces, role/permission tables, status flow
│   ├── services/            AuthService, ProductService, PurchaseOrderService, LookupService,
│   │                        NotificationService, ConfirmService, LoadingService
│   ├── interceptors/        auth token, loading bar, global error handling
│   ├── guards/              AuthGuard (signed in?), PermissionGuard (allowed?)
│   ├── layout/              ShellComponent: top bar + menu + <router-outlet>
│   ├── utils/               HTTP helpers, JWT decoding
│   └── core.module.ts
├── shared/                  reusable UI, no business logic
│   ├── components/          pagination, stat card, status badge, field error, toasts, loading bar
│   ├── directives/          *appHasPermission
│   ├── pipes/               stockStatus, roleLabel
│   ├── validators/          custom validators + server-error mapping
│   └── shared.module.ts
├── features/                one lazy-loaded module per area
│   ├── auth/                login
│   ├── dashboard/           dashboard, low-stock list, status breakdown, summary function
│   ├── products/            list, create/edit form
│   ├── purchase-orders/     list, FormArray form, detail with status actions, store
│   └── users/               user list (administrators)
├── pages/                   access denied, not found
├── app-routing.module.ts    top-level routes
└── app.module.ts
```

**Dependency rule:** features use core and shared. Core and shared never import a feature, and
features never import each other. A change in one feature cannot break another.

**Request flow:**

```
Component → Service → HttpClient → AuthToken → Loading → Error interceptor → proxy → json-server
Template (async pipe) ← Observable ← Service ←──────────────────────────────────────────┘
```

**Routing:**

```
/login                         AuthModule (lazy), no menu
/                              ShellComponent, AuthGuard on it and all children
├── dashboard                  DashboardModule (lazy)        dashboard.view
├── products                   ProductsModule (lazy)         product.view
│   ├── new, :id/edit                                        product.manage
├── purchase-orders            PurchaseOrdersModule (lazy)   po.view
│   ├── new, :id/edit                                        po.manage
│   └── :id
├── users                      UsersModule (lazy)            user.view
├── access-denied
└── **                         NotFoundComponent
```

`canLoad` stops the code of a module from downloading for users who cannot open it;
`PreloadAllModules` downloads the allowed ones in the background after the first page.

## 5. Implementation decisions (and the alternatives)

| Decision | Why | Alternative |
|---|---|---|
| json-server with custom middleware | Real HTTP calls you can see in the Network tab; the API rules are in one file | An in-memory HTTP interceptor (no second process, but the "server" runs inside the app) |
| NgModules, not standalone components | Matches our production apps and Angular 14 | Standalone components (Angular 15+ style) |
| Reactive forms everywhere | Typed, testable, and the PO form needs a dynamic FormArray | Template-driven forms (simpler for tiny forms) |
| Product list: query in a BehaviorSubject + `switchMap` | Every filter change is one stream; old requests are cancelled | Calling the API in each event handler (easy to get race conditions) |
| PO list: a small store service (`PurchaseOrderStore`) | Keeps filters when you open an order and come back | NgRx (actions, reducers, effects): worth it when many screens share complex state |
| Dashboard numbers calculated in the browser (`buildDashboardSummary`) | Shows RxJS `forkJoin` + data transformation; a pure function is easy to test | A `/dashboard/summary` endpoint (better for large data) |
| `takeUntil(destroy$)` for manual subscriptions, `async` pipe elsewhere | No memory leaks; the async pipe unsubscribes by itself | `Subscription.add` and unsubscribe in ngOnDestroy |
| `OnPush` on presentational components | They only change when their inputs change, so Angular skips them otherwise | Default change detection everywhere (simpler, slower) |
| `ConfirmService` wraps `window.confirm` | Simple; tests can replace it | A custom modal component |
| JWT stored in localStorage | Simple for a mock | An httpOnly cookie set by the server (safer against XSS in a real app) |

## 6. Where to find each requirement

| Requirement | Where |
|---|---|
| Components, templates, directives, data binding | every feature; `*appHasPermission` in `shared/directives` |
| Lifecycle hooks | `ngOnInit`/`ngOnDestroy` in the list, form and detail components |
| Dependency injection | services with `providedIn: 'root'`; `PurchaseOrderStore` provided in its module |
| Routing, child routes, lazy loading | `app-routing.module.ts` and each `*.module.ts` in `features/` |
| Inputs and outputs | `PaginationComponent`, `LowStockListComponent` (`(reorder)` output), `StatCardComponent` |
| Environment configuration | `src/environments/`, `proxy.conf.json` |
| Reactive forms, standard and custom validation | `product-form`, `shared/validators/app-validators.ts` |
| Server validation errors on fields | `applyServerErrors` |
| Search, filter, sort, pagination | `product-list.component.ts`, `purchase-order-list.component.ts` |
| Loading and error handling | `LoadingInterceptor`, `ErrorInterceptor`, error rows with "Try again" |
| FormArray, totals | `purchase-order-form.component.ts` |
| Status management | `purchase-order-detail.component.ts`, `PO_STATUS_FLOW` |
| RxJS: `switchMap`, `debounceTime`, `forkJoin`, `shareReplay`, `catchError`, `finalize` | list components, `LookupService`, dashboard, store |
| State management | `PurchaseOrderStore`, `AuthService` (BehaviorSubject) |
| JWT, interceptors, guards, role-based menu | `core/` and `ShellComponent` |
| Dashboard, pipes, conditional rendering | `features/dashboard`, `shared/pipes` |
| Notifications and confirmations | `NotificationService` + toasts, `ConfirmService` |
| Responsive layout | `shell.component.scss`, media queries in `styles.scss` |
| Unit tests | `*.spec.ts` next to the code they test |

## 7. Tests

| Spec | What it checks |
|---|---|
| `jwt.util.spec.ts` | reading a token, expiry |
| `auth.service.spec.ts` | login stores the token, permissions by role, expired token, logout |
| `product.service.spec.ts` | query parameters, reading `X-Total-Count` |
| `auth-token.interceptor.spec.ts` | header added only to our API |
| `permission.guard.spec.ts` | allow, redirect to /access-denied, canLoad |
| `stock-status.pipe.spec.ts` | labels and classes |
| `app-validators.spec.ts` | each custom validator, server error mapping |
| `pagination.component.spec.ts` | text, Next click emits, disabled button |
| `dashboard-summary.spec.ts` | the dashboard calculations |
| `purchase-order.store.spec.ts` | query merging, `switchMap` drops stale responses, errors |

## 8. Debugging tips

- **Network tab:** every call is a real request to `/api/...`; check the status, the `Authorization`
  header and the response body.
- **Application tab → Local Storage:** `ims.token` and `ims.user`. Paste the token's middle part
  into a base64 decoder to see the role and expiry.
- **API terminal:** json-server logs every request with its status.
- **Angular DevTools** (browser extension): inspect component inputs and change detection.
- `ExpressionChangedAfterItHasBeenCheckedError` was avoided in `LoadingService` with `debounceTime(0)`;
  read the comment there.

## 9. Concepts learned and challenges solved

Use this section as your own learning log. Some starting points from building this app:

- **Fresh Angular 14 build failed:** npm installed `@types/node` 26, which TypeScript 4.7 cannot read.
  Fixed by pinning `@types/node` to `^16.18.126` in `package.json`.
- **Old responses overwriting new ones:** fixed with `switchMap`, which cancels the previous request.
- **FormArray rows and `trackBy`:** tracking rows by index re-used the wrong DOM row after a delete;
  default tracking by object is correct here.
- **Passwords in the mock database:** json-server would return them from `/api/users` and `/api/db`;
  `server.js` removes them and blocks `/db`.
- **Search box sending a request per key press:** `debounceTime(300)` + `distinctUntilChanged()`.
