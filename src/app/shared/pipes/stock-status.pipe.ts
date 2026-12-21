import { Pipe, PipeTransform } from '@angular/core';
import { Product, StockStatus, getStockStatus } from '../../core/models';

const LABELS: Record<StockStatus, string> = { in: 'In stock', low: 'Low stock', out: 'Out of stock' };
const CLASSES: Record<StockStatus, string> = { in: 'badge-success', low: 'badge-warning', out: 'badge-danger' };

/**
 * {{ product | stockStatus }}          -> "Low stock"
 * [ngClass]="product | stockStatus:'class'" -> "badge-warning"
 * A pure pipe (the default): Angular runs it again only when the product object changes.
 */
@Pipe({ name: 'stockStatus' })
export class StockStatusPipe implements PipeTransform {
  transform(product: Pick<Product, 'quantity' | 'reorderLevel'> | null | undefined, format: 'label' | 'class' = 'label'): string {
    if (!product) {
      return '';
    }
    const status = getStockStatus(product);
    return format === 'class' ? CLASSES[status] : LABELS[status];
  }
}
