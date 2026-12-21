import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { LoginComponent } from './login.component';

const routes: Routes = [{ path: '', component: LoginComponent, title: 'Sign in' }];

@NgModule({
  declarations: [LoginComponent],
  // forChild, not forRoot: only the root module may create the router.
  imports: [SharedModule, RouterModule.forChild(routes)],
})
export class AuthModule {}
