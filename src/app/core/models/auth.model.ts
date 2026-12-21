export type Role = 'Administrator' | 'InventoryManager' | 'PurchasingOfficer';

export type Permission =
  | 'dashboard.view'
  | 'product.view'
  | 'product.manage'
  | 'po.view'
  | 'po.manage'
  | 'po.approve'
  | 'po.receive'
  | 'user.view';

/** What each role may do. The mock API (mock-api/server.js) uses the same table. */
export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  Administrator: ['dashboard.view', 'product.view', 'product.manage', 'po.view', 'po.manage', 'po.approve', 'po.receive', 'user.view'],
  InventoryManager: ['dashboard.view', 'product.view', 'product.manage', 'po.view', 'po.receive'],
  PurchasingOfficer: ['dashboard.view', 'product.view', 'po.view', 'po.manage'],
};

export const ROLE_LABELS: Record<Role, string> = {
  Administrator: 'Administrator',
  InventoryManager: 'Inventory Manager',
  PurchasingOfficer: 'Purchasing Officer',
};

export interface User {
  id: number;
  username: string;
  fullName: string;
  role: Role;
}

export interface LoginResponse {
  token: string;
  user: User;
}

/** The data inside the JWT's middle part. */
export interface JwtPayload {
  sub: number;
  name: string;
  role: Role;
  /** Expiry time in seconds since 1970 (standard JWT "exp" claim). */
  exp: number;
}
