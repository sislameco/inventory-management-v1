import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { PermissionGuard } from '../../core/guards/permission.guard';
import { SharedModule } from '../../shared/shared.module';
import { PurchaseOrderDetailComponent } from './purchase-order-detail.component';
import { PurchaseOrderFormComponent } from './purchase-order-form.component';
import { PurchaseOrderListComponent } from './purchase-order-list.component';
import { PurchaseOrderStore } from './purchase-order.store';

const routes: Routes = [
  { path: '', component: PurchaseOrderListComponent, title: 'Purchase orders' },
  {
    path: 'new',
    component: PurchaseOrderFormComponent,
    canActivate: [PermissionGuard],
    data: { permission: 'po.manage' },
    title: 'New purchase order',
  },
  { path: ':id', component: PurchaseOrderDetailComponent, title: 'Purchase order' },
  {
    path: ':id/edit',
    component: PurchaseOrderFormComponent,
    canActivate: [PermissionGuard],
    data: { permission: 'po.manage' },
    title: 'Edit purchase order',
  },
];

@NgModule({
  declarations: [PurchaseOrderListComponent, PurchaseOrderFormComponent, PurchaseOrderDetailComponent],
  imports: [SharedModule, RouterModule.forChild(routes)],
  // One store for this lazy module: it lives as long as the module, so list filters are remembered.
  providers: [PurchaseOrderStore],
})
export class PurchaseOrdersModule {}
