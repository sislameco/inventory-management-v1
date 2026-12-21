import { Product, PurchaseOrder } from '../../core/models';
import { buildDashboardSummary } from './dashboard-summary';

function product(id: number, quantity: number, reorderLevel: number, price = 10, isActive = true): Product {
  return {
    id,
    sku: `TST-000${id}`,
    name: `Product ${id}`,
    categoryId: 1,
    categoryName: 'Test',
    price,
    quantity,
    reorderLevel,
    isActive,
    stockStatus: 'in',
  };
}

function order(id: number, status: PurchaseOrder['status'], total: number): PurchaseOrder {
  return {
    id,
    poNumber: `PO-${1000 + id}`,
    supplierId: 1,
    supplierName: 'Supplier',
    orderDate: `2026-12-0${id}T09:00:00.000Z`,
    status,
    notes: '',
    lines: [],
    total,
    createdBy: 'Test',
    updatedAt: '',
  };
}

describe('buildDashboardSummary', () => {
  const products = [product(1, 0, 5), product(2, 3, 5), product(3, 50, 5, 2), product(4, 0, 5, 10, false)];
  const orders = [order(1, 'Draft', 100), order(2, 'Approved', 50), order(3, 'Received', 200), order(4, 'Cancelled', 70)];
  const summary = buildDashboardSummary(products, orders);

  it('counts products and stock', () => {
    expect(summary.totalProducts).toBe(4);
    expect(summary.activeProducts).toBe(3);
    expect(summary.totalUnits).toBe(53);
    expect(summary.stockValue).toBe(3 * 10 + 50 * 2);
  });

  it('lists active low and out-of-stock products, emptiest first', () => {
    expect(summary.lowStock.map((p) => p.id)).toEqual([1, 2]); // product 4 is inactive, so not an alert
    expect(summary.outOfStockCount).toBe(1);
  });

  it('summarises purchase orders', () => {
    expect(summary.totalOrders).toBe(4);
    expect(summary.openOrders).toBe(2);
    expect(summary.openOrderValue).toBe(150);
    expect(summary.receivedValue).toBe(200);
    expect(summary.statusCounts.find((c) => c.status === 'Submitted')?.count).toBe(0);
    expect(summary.recentOrders[0].id).toBe(4);
  });
});
