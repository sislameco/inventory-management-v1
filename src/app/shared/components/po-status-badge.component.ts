import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { PoStatus } from '../../core/models';

const STATUS_CLASS: Record<PoStatus, string> = {
  Draft: 'badge-muted',
  Submitted: 'badge-info',
  Approved: 'badge-warning',
  Received: 'badge-success',
  Cancelled: 'badge-danger',
};

/** Coloured label for a purchase order status. Used in the list, detail page and dashboard. */
@Component({
  selector: 'app-po-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span class="badge" [ngClass]="cssClass">{{ status }}</span>`,
})
export class PoStatusBadgeComponent {
  @Input() status: PoStatus = 'Draft';

  get cssClass(): string {
    return STATUS_CLASS[this.status];
  }
}
