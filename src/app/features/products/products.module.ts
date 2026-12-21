import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { PermissionGuard } from '../../core/guards/permission.guard';
import { SharedModule } from '../../shared/shared.module';
import { ProductFormComponent } from './product-form.component';
import { ProductListComponent } from './product-list.component';

// These paths are added under /products (see app-routing.module.ts).
const routes: Routes = [
  { path: '', component: ProductListComponent, title: 'Products' },
  {
    path: 'new',
    component: ProductFormComponent,
    canActivate: [PermissionGuard],
    data: { permission: 'product.manage' },
    title: 'New product',
  },
  {
    path: ':id/edit',
    component: ProductFormComponent,
    canActivate: [PermissionGuard],
    data: { permission: 'product.manage' },
    title: 'Edit product',
  },
];

@NgModule({
  declarations: [ProductListComponent, ProductFormComponent],
  imports: [SharedModule, RouterModule.forChild(routes)],
})
export class ProductsModule {}
