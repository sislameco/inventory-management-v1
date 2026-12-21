import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

export type StatTone = 'default' | 'success' | 'warning' | 'danger';

/** A dashboard number with a label, e.g. "Low-stock products: 6". */
@Component({
  selector: 'app-stat-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="card stat-card" [ngClass]="'tone-' + tone">
      <div class="stat-label">{{ label }}</div>
      <div class="stat-value">{{ value }}</div>
      <div class="stat-hint muted" *ngIf="hint">{{ hint }}</div>
    </div>
  `,
})
export class StatCardComponent {
  @Input() label = '';
  @Input() value: string | number | null = null;
  @Input() hint = '';
  @Input() tone: StatTone = 'default';
}
