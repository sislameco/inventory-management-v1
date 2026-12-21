import { Component } from '@angular/core';
import { NotificationService, Toast } from '../../core/services/notification.service';

/** Shows the toasts from NotificationService in the bottom-right corner. Placed once in AppComponent. */
@Component({
  selector: 'app-toast-container',
  template: `
    <div class="toasts" aria-live="polite">
      <div *ngFor="let toast of toasts$ | async; trackBy: trackById" class="toast" [ngClass]="'toast-' + toast.type">
        <span>{{ toast.text }}</span>
        <button type="button" aria-label="Close" (click)="notifications.dismiss(toast.id)">×</button>
      </div>
    </div>
  `,
})
export class ToastContainerComponent {
  readonly toasts$ = this.notifications.toasts$;

  constructor(public notifications: NotificationService) {}

  trackById(_index: number, toast: Toast): number {
    return toast.id;
  }
}
