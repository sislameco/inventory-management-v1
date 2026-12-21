import { Component } from '@angular/core';

@Component({
  selector: 'app-access-denied',
  template: `
    <div class="card message-page">
      <h1>Access denied</h1>
      <p class="muted">Your role does not have permission to open this page.</p>
      <a routerLink="/dashboard" class="btn btn-primary">Go to the dashboard</a>
    </div>
  `,
})
export class AccessDeniedComponent {}
