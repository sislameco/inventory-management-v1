import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { DashboardComponent } from './dashboard.component';
import { LowStockListComponent } from './low-stock-list.component';
import { StatusBreakdownComponent } from './status-breakdown.component';

const routes: Routes = [{ path: '', component: DashboardComponent, title: 'Dashboard' }];

@NgModule({
  declarations: [DashboardComponent, LowStockListComponent, StatusBreakdownComponent],
  imports: [SharedModule, RouterModule.forChild(routes)],
})
export class DashboardModule {}
