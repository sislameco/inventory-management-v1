import { NgModule } from '@angular/core';
import { PreloadAllModules, RouterModule, Routes } from '@angular/router';
import { AuthGuard } from './core/guards/auth.guard';
import { PermissionGuard } from './core/guards/permission.guard';
import { ShellComponent } from './core/layout/shell.component';
import { AccessDeniedComponent } from './pages/access-denied.component';
import { NotFoundComponent } from './pages/not-found.component';

/**
 * /login is outside the shell (no menu). Everything else is a child of ShellComponent,
 * protected by AuthGuard, and shown in the shell's <router-outlet>.
 * Each feature is a lazy-loaded module: its code is a separate file that loads on demand.
 */
const routes: Routes = [
  {
    path: 'login',
    loadChildren: () => import('./features/auth/auth.module').then((m) => m.AuthModule),
  },
  {
    path: '',
    component: ShellComponent,
    canActivate: [AuthGuard],
    canActivateChild: [AuthGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      {
        path: 'dashboard',
        canLoad: [PermissionGuard],
        canActivate: [PermissionGuard],
        data: { permission: 'dashboard.view' },
        loadChildren: () => import('./features/dashboard/dashboard.module').then((m) => m.DashboardModule),
      },
      {
        path: 'products',
        canLoad: [PermissionGuard],
        canActivate: [PermissionGuard],
        data: { permission: 'product.view' },
        loadChildren: () => import('./features/products/products.module').then((m) => m.ProductsModule),
      },
      {
        path: 'purchase-orders',
        canLoad: [PermissionGuard],
        canActivate: [PermissionGuard],
        data: { permission: 'po.view' },
        loadChildren: () =>
          import('./features/purchase-orders/purchase-orders.module').then((m) => m.PurchaseOrdersModule),
      },
      {
        path: 'users',
        canLoad: [PermissionGuard],
        canActivate: [PermissionGuard],
        data: { permission: 'user.view' },
        loadChildren: () => import('./features/users/users.module').then((m) => m.UsersModule),
      },
      { path: 'access-denied', component: AccessDeniedComponent, title: 'Access denied' },
      // Wildcard must be last: the router uses the first route that matches.
      { path: '**', component: NotFoundComponent, title: 'Page not found' },
    ],
  },
];

@NgModule({
  // PreloadAllModules: after the first page shows, the other feature files download in the background.
  imports: [RouterModule.forRoot(routes, { preloadingStrategy: PreloadAllModules })],
  exports: [RouterModule],
})
export class AppRoutingModule {}
