import { Permission } from './auth.model';

export type PoStatus = 'Draft' | 'Submitted' | 'Approved' | 'Received' | 'Cancelled';

export const PO_STATUSES: PoStatus[] = ['Draft', 'Submitted', 'Approved', 'Received', 'Cancelled'];

/** Which statuses an order can move to from its current status. */
export const PO_STATUS_FLOW: Record<PoStatus, PoStatus[]> = {
  Draft: ['Submitted', 'Cancelled'],
  Submitted: ['Approved', 'Cancelled'],
  Approved: ['Received', 'Cancelled'],
  Received: [],
  Cancelled: [],
};

/** The permission needed to move an order INTO each status. */
export const PO_STATUS_PERMISSION: Record<Exclude<PoStatus, 'Draft'>, Permission> = {
  Submitted: 'po.manage',
  Approved: 'po.approve',
  Received: 'po.receive',
  Cancelled: 'po.manage',
};

export interface Supplier {
  id: number;
  name: string;
  email: string;
  phone: string;
}

export interface PoLine {
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
}

export interface PurchaseOrder {
  id: number;
  poNumber: string;
  supplierId: number;
  supplierName: string;
  orderDate: string;
  status: PoStatus;
  notes: string;
  lines: PoLine[];
  total: number;
  createdBy: string;
  updatedAt: string;
}

/** What the form sends. The API fills in number, date, status, names and total. */
export interface PurchaseOrderInput {
  supplierId: number;
  notes: string;
  lines: Array<Pick<PoLine, 'productId' | 'quantity' | 'unitPrice'>>;
}

export interface PurchaseOrderQuery {
  search: string;
  status: PoStatus | '';
  page: number;
  pageSize: number;
}
