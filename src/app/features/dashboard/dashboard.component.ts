import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, forkJoin, map, of } from 'rxjs';
import { Product } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { ProductService } from '../../core/services/product.service';
import { PurchaseOrderService } from '../../core/services/purchase-order.service';
import { toApiError } from '../../core/utils/http.util';
import { DashboardSummary, buildDashboardSummary } from './dashboard-summary';

interface DashboardView {
  summary: DashboardSummary | null;
  error: string | null;
}

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
})
export class DashboardComponent {
  readonly canReorder = this.auth.hasPermission('po.manage');
  readonly userName = this.auth.currentUser?.fullName ?? '';

  /** Load products and orders in parallel, then transform them into the dashboard numbers. */
  view$: Observable<DashboardView> = this.load();

  constructor(
    private products: ProductService,
    private orders: PurchaseOrderService,
    private auth: AuthService,
    private router: Router,
  ) {}

  reload(): void {
    this.view$ = this.load();
  }

  /** Output from <app-low-stock-list>: open a new order with this product already added. */
  onReorder(product: Product): void {
    this.router.navigate(['/purchase-orders/new'], { queryParams: { productId: product.id } });
  }

  private load(): Observable<DashboardView> {
    return forkJoin([this.products.getAll(), this.orders.getAll()]).pipe(
      map(([products, orders]): DashboardView => ({ summary: buildDashboardSummary(products, orders), error: null })),
      catchError((error: unknown) => of<DashboardView>({ summary: null, error: toApiError(error).message })),
    );
  }
}
