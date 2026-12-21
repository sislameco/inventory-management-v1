import { PO_STATUSES, PoStatus, Product, PurchaseOrder, getStockStatus } from '../../core/models';

export interface StatusCount {
  status: PoStatus;
  count: number;
}

export interface DashboardSummary {
  totalProducts: number;
  activeProducts: number;
  totalUnits: number;
  stockValue: number;
  lowStock: Product[];
  outOfStockCount: number;
  totalOrders: number;
  openOrders: number;
  openOrderValue: number;
  receivedValue: number;
  statusCounts: StatusCount[];
  recentOrders: PurchaseOrder[];
}

const OPEN_STATUSES: PoStatus[] = ['Draft', 'Submitted', 'Approved'];

/**
 * Turns the raw product and order lists into the dashboard numbers.
 * A plain function with no Angular in it, so it is easy to unit test.
 */
export function buildDashboardSummary(products: Product[], orders: PurchaseOrder[]): DashboardSummary {
  const active = products.filter((p) => p.isActive);
  const needsAttention = active.filter((p) => getStockStatus(p) !== 'in');
  const openOrders = orders.filter((o) => OPEN_STATUSES.includes(o.status));

  return {
    totalProducts: products.length,
    activeProducts: active.length,
    totalUnits: products.reduce((sum, p) => sum + p.quantity, 0),
    stockValue: products.reduce((sum, p) => sum + p.quantity * p.price, 0),
    // Out of stock first, then the lowest quantities.
    lowStock: [...needsAttention].sort((a, b) => a.quantity - b.quantity || a.name.localeCompare(b.name)),
    outOfStockCount: needsAttention.filter((p) => getStockStatus(p) === 'out').length,
    totalOrders: orders.length,
    openOrders: openOrders.length,
    openOrderValue: openOrders.reduce((sum, o) => sum + o.total, 0),
    receivedValue: orders.filter((o) => o.status === 'Received').reduce((sum, o) => sum + o.total, 0),
    statusCounts: PO_STATUSES.map((status) => ({ status, count: orders.filter((o) => o.status === status).length })),
    recentOrders: [...orders].sort((a, b) => b.orderDate.localeCompare(a.orderDate)).slice(0, 5),
  };
}
