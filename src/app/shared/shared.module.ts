import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { FieldErrorComponent } from './components/field-error.component';
import { LoadingBarComponent } from './components/loading-bar.component';
import { PaginationComponent } from './components/pagination.component';
import { PoStatusBadgeComponent } from './components/po-status-badge.component';
import { StatCardComponent } from './components/stat-card.component';
import { ToastContainerComponent } from './components/toast-container.component';
import { HasPermissionDirective } from './directives/has-permission.directive';
import { RoleLabelPipe } from './pipes/role-label.pipe';
import { StockStatusPipe } from './pipes/stock-status.pipe';

const DECLARATIONS = [
  FieldErrorComponent,
  LoadingBarComponent,
  PaginationComponent,
  PoStatusBadgeComponent,
  StatCardComponent,
  ToastContainerComponent,
  HasPermissionDirective,
  RoleLabelPipe,
  StockStatusPipe,
];

/**
 * Reusable UI building blocks. Every feature module imports SharedModule,
 * and gets CommonModule, ReactiveFormsModule and RouterModule with it.
 * It has no services: a module imported many times would create many copies.
 */
@NgModule({
  declarations: DECLARATIONS,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  exports: [CommonModule, ReactiveFormsModule, RouterModule, ...DECLARATIONS],
})
export class SharedModule {}
