import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

/**
 * Reusable pager. The parent owns the page number:
 *   <app-pagination [page]="p" [pageSize]="10" [total]="t" (pageChange)="goTo($event)">
 * OnPush: Angular re-checks it only when an @Input changes or it raises an event.
 */
@Component({
  selector: 'app-pagination',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pagination" *ngIf="total > 0">
      <span class="muted">Showing {{ from }}–{{ to }} of {{ total }}</span>
      <div class="pager">
        <button type="button" class="btn btn-sm" [disabled]="page <= 1" (click)="goTo(page - 1)">‹ Previous</button>
        <span>Page {{ page }} of {{ totalPages }}</span>
        <button type="button" class="btn btn-sm" [disabled]="page >= totalPages" (click)="goTo(page + 1)">Next ›</button>
      </div>
    </div>
  `,
})
export class PaginationComponent {
  @Input() page = 1;
  @Input() pageSize = 10;
  @Input() total = 0;
  @Output() pageChange = new EventEmitter<number>();

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.total / this.pageSize));
  }

  get from(): number {
    return this.total === 0 ? 0 : (this.page - 1) * this.pageSize + 1;
  }

  get to(): number {
    return Math.min(this.page * this.pageSize, this.total);
  }

  goTo(page: number): void {
    if (page >= 1 && page <= this.totalPages && page !== this.page) {
      this.pageChange.emit(page);
    }
  }
}
