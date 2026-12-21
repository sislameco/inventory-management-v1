export type StockStatus = 'in' | 'low' | 'out';

export interface Category {
  id: number;
  name: string;
}

export interface Product {
  id: number;
  sku: string;
  name: string;
  categoryId: number;
  /** Filled in by the API from categoryId. */
  categoryName: string;
  price: number;
  quantity: number;
  /** When quantity falls to this level or below, the product is "low stock". */
  reorderLevel: number;
  isActive: boolean;
  /** Calculated by the API from quantity and reorderLevel, so the list can be filtered by it. */
  stockStatus: StockStatus;
}

/** What the form sends to the API when creating or updating a product. */
export type ProductInput = Omit<Product, 'id' | 'categoryName' | 'stockStatus'>;

export interface ProductQuery {
  search?: string;
  categoryId?: number | null;
  stockStatus?: StockStatus | '';
  sortBy?: keyof Product;
  sortDir?: 'asc' | 'desc';
  page: number;
  pageSize: number;
}

export function getStockStatus(product: Pick<Product, 'quantity' | 'reorderLevel'>): StockStatus {
  if (product.quantity <= 0) {
    return 'out';
  }
  return product.quantity <= product.reorderLevel ? 'low' : 'in';
}
