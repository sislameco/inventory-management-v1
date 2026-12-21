import { Component } from '@angular/core';

/** Root component: the loading bar, the page chosen by the router, and the toasts. */
@Component({
  selector: 'app-root',
  template: `
    <app-loading-bar></app-loading-bar>
    <router-outlet></router-outlet>
    <app-toast-container></app-toast-container>
  `,
})
export class AppComponent {}
