import { Component } from '@angular/core';
import { LoadingService } from '../../core/services/loading.service';

/** Thin animated bar at the very top of the page while HTTP requests are running. */
@Component({
  selector: 'app-loading-bar',
  template: `<div class="loading-bar" *ngIf="loading$ | async" role="progressbar" aria-label="Loading"></div>`,
})
export class LoadingBarComponent {
  readonly loading$ = this.loading.loading$;

  constructor(private loading: LoadingService) {}
}
