import { ChangeDetectionStrategy, Component, Input } from '@angular/core';
import { StatusCount } from './dashboard-summary';

/** Horizontal bars: how many purchase orders are in each status. */
@Component({
  selector: 'app-status-breakdown',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="breakdown">
      <div class="breakdown-row" *ngFor="let item of counts">
        <app-po-status-badge [status]="item.status"></app-po-status-badge>
        <div class="bar-track">
          <div class="bar" [style.width.%]="percent(item.count)"></div>
        </div>
        <span class="bar-count">{{ item.count }}</span>
      </div>
    </div>
  `,
})
export class StatusBreakdownComponent {
  @Input() counts: StatusCount[] = [];

  percent(count: number): number {
    const max = Math.max(...this.counts.map((c) => c.count), 1);
    return Math.round((count / max) * 100);
  }
}
