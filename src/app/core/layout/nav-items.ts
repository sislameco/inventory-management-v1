import { Permission } from '../models';

export interface NavItem {
  label: string;
  path: string;
  /** The menu item is shown only to roles that have this permission. */
  permission: Permission;
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', path: '/dashboard', permission: 'dashboard.view' },
  { label: 'Products', path: '/products', permission: 'product.view' },
  { label: 'Purchase orders', path: '/purchase-orders', permission: 'po.view' },
  { label: 'Users', path: '/users', permission: 'user.view' },
];
