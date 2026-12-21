import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormControl } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged, map, takeUntil } from 'rxjs';
import { PO_STATUSES, PoStatus, PurchaseOrder } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { NotificationService } from '../../core/services/notification.service';
import { PurchaseOrderService } from '../../core/services/purchase-order.service';
import { toApiError } from '../../core/utils/http.util';
import { PurchaseOrderStore } from './purchase-order.store';

@Component({
  selector: 'app-purchase-order-list',
  templateUrl: './purchase-order-list.component.html',
})
export class PurchaseOrderListComponent implements OnInit, OnDestroy {
  readonly statuses = PO_STATUSES;
  readonly state$ = this.store.state$;

  // Start the inputs with the store's saved filters (they survive leaving the page).
  readonly searchControl = new FormControl(this.store.snapshot.query.search, { nonNullable: true });
  readonly statusControl = new FormControl<PoStatus | ''>(this.store.snapshot.query.status, { nonNullable: true });

  private readonly destroy$ = new Subject<void>();

  constructor(
    private store: PurchaseOrderStore,
    private api: PurchaseOrderService,
    private auth: AuthService,
    private confirmService: ConfirmService,
    private notifications: NotificationService,
  ) {}

  ngOnInit(): void {
    this.store.load();

    this.searchControl.valueChanges
      .pipe(debounceTime(300), map((text) => text.trim()), distinctUntilChanged(), takeUntil(this.destroy$))
      .subscribe((search) => this.store.updateQuery({ search, page: 1 }));

    this.statusControl.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe((status) => this.store.updateQuery({ status, page: 1 }));
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  goToPage(page: number): void {
    this.store.updateQuery({ page });
  }

  reload(): void {
    this.store.load();
  }

  canEdit(order: PurchaseOrder): boolean {
    return order.status === 'Draft' && this.auth.hasPermission('po.manage');
  }

  canDelete(order: PurchaseOrder): boolean {
    return (order.status === 'Draft' || order.status === 'Cancelled') && this.auth.hasPermission('po.manage');
  }

  delete(order: PurchaseOrder): void {
    if (!this.confirmService.confirm(`Delete purchase order ${order.poNumber}?`)) {
      return;
    }
    this.api.delete(order.id).subscribe({
      next: () => {
        this.notifications.success(`${order.poNumber} was deleted.`);
        this.store.load();
      },
      error: (error: unknown) => {
        const apiError = toApiError(error);
        if (!apiError.handledGlobally) {
          this.notifications.error(apiError.message);
        }
      },
    });
  }

  trackById(_index: number, order: PurchaseOrder): number {
    return order.id;
  }
}
