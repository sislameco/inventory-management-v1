import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Subject, catchError, finalize, map, of, switchMap, takeUntil, tap } from 'rxjs';
import { PO_STATUS_FLOW, PO_STATUS_PERMISSION, PoStatus, PurchaseOrder } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { NotificationService } from '../../core/services/notification.service';
import { PurchaseOrderService } from '../../core/services/purchase-order.service';
import { toApiError } from '../../core/utils/http.util';

interface StatusAction {
  status: Exclude<PoStatus, 'Draft'>;
  label: string;
  style: string;
}

const ACTIONS: StatusAction[] = [
  { status: 'Submitted', label: 'Submit for approval', style: 'btn-primary' },
  { status: 'Approved', label: 'Approve', style: 'btn-primary' },
  { status: 'Received', label: 'Mark as received', style: 'btn-primary' },
  { status: 'Cancelled', label: 'Cancel order', style: 'btn-danger-outline' },
];

@Component({
  selector: 'app-purchase-order-detail',
  templateUrl: './purchase-order-detail.component.html',
})
export class PurchaseOrderDetailComponent implements OnInit, OnDestroy {
  order: PurchaseOrder | null = null;
  loading = true;
  error = '';
  busy = false;

  private readonly destroy$ = new Subject<void>();

  constructor(
    private route: ActivatedRoute,
    private api: PurchaseOrderService,
    private auth: AuthService,
    private confirmService: ConfirmService,
    private notifications: NotificationService,
  ) {}

  ngOnInit(): void {
    // paramMap is an Observable: if the URL changes from /purchase-orders/1 to /2,
    // Angular reuses this component and paramMap emits the new id.
    this.route.paramMap
      .pipe(
        map((params) => Number(params.get('id'))),
        tap(() => {
          this.loading = true;
          this.error = '';
        }),
        switchMap((id) =>
          this.api.getById(id).pipe(
            catchError((error: unknown) => {
              this.error = toApiError(error).message;
              return of(null);
            }),
          ),
        ),
        takeUntil(this.destroy$),
      )
      .subscribe((order) => {
        this.order = order;
        this.loading = false;
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /** The buttons this user may press for this order's current status. */
  get actions(): StatusAction[] {
    if (!this.order) {
      return [];
    }
    const next = PO_STATUS_FLOW[this.order.status];
    return ACTIONS.filter((action) => next.includes(action.status) && this.auth.hasPermission(PO_STATUS_PERMISSION[action.status]));
  }

  get canEdit(): boolean {
    return this.order?.status === 'Draft' && this.auth.hasPermission('po.manage');
  }

  changeStatus(action: StatusAction): void {
    const order = this.order;
    if (!order) {
      return;
    }
    const extra = action.status === 'Received' ? ' The quantities will be added to stock.' : '';
    if (!this.confirmService.confirm(`${action.label}: ${order.poNumber}?${extra}`)) {
      return;
    }
    this.busy = true;
    this.api
      .changeStatus(order.id, action.status)
      .pipe(finalize(() => (this.busy = false)))
      .subscribe({
        next: (updated) => {
          this.order = { ...order, ...updated }; // a new object, never mutate
          this.notifications.success(`${order.poNumber} is now ${updated.status}.`);
        },
        error: (error: unknown) => {
          const apiError = toApiError(error);
          if (!apiError.handledGlobally) {
            this.notifications.error(apiError.message);
          }
        },
      });
  }
}
