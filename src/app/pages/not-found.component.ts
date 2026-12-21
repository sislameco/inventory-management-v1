import { Component } from '@angular/core';

@Component({
  selector: 'app-not-found',
  template: `
    <div class="card message-page">
      <h1>Page not found</h1>
      <p class="muted">The address you opened does not exist.</p>
      <a routerLink="/dashboard" class="btn btn-primary">Go to the dashboard</a>
    </div>
  `,
})
export class NotFoundComponent {}
