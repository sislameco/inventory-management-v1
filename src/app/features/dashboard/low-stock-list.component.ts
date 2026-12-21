import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { Product } from '../../core/models';

/**
 * Low-stock notifications. Presentational ("dumb") component: it gets data through
 * @Input and tells the parent about a click through @Output. It does not know about
 * the router or the API, so it is easy to reuse and to test.
 */
@Component({
  selector: 'app-low-stock-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="muted" *ngIf="products.length === 0">All active products are well stocked.</p>
    <ul class="low-stock" *ngIf="products.length > 0">
      <li *ngFor="let product of products">
        <div>
          <strong>{{ product.name }}</strong>
          <div class="muted">{{ product.sku }} · {{ product.quantity }} left (reorder at {{ product.reorderLevel }})</div>
        </div>
        <span class="badge" [ngClass]="product | stockStatus: 'class'">{{ product | stockStatus }}</span>
        <button *ngIf="canReorder" type="button" class="btn btn-sm" (click)="reorder.emit(product)">Reorder</button>
      </li>
    </ul>
  `,
})
export class LowStockListComponent {
  @Input() products: Product[] = [];
  @Input() canReorder = false;
  @Output() reorder = new EventEmitter<Product>();
}
