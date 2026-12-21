import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, CanLoad, Route, Router, RouterStateSnapshot, UrlSegment, UrlTree } from '@angular/router';
import { Permission } from '../models';
import { AuthService } from '../services/auth.service';

/**
 * Reads the permission from the route's data, e.g.
 *   { path: 'new', component: ProductFormComponent, canActivate: [PermissionGuard], data: { permission: 'product.manage' } }
 * canLoad also stops the lazy module's code from being downloaded for users who may not open it.
 * This only hides screens. The API checks permissions again, which is the real protection.
 */
@Injectable({ providedIn: 'root' })
export class PermissionGuard implements CanActivate, CanLoad {
  constructor(private auth: AuthService, private router: Router) {}

  canActivate(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean | UrlTree {
    return this.check(route.data['permission'] as Permission | undefined, state.url);
  }

  canLoad(route: Route, segments: UrlSegment[]): boolean | UrlTree {
    return this.check(route.data?.['permission'] as Permission | undefined, '/' + segments.map((s) => s.path).join('/'));
  }

  private check(permission: Permission | undefined, url: string): boolean | UrlTree {
    // canLoad runs BEFORE the parent route's AuthGuard, so a signed-out user can reach
    // this point. Send them to login, not to "access denied".
    if (!this.auth.isLoggedIn()) {
      return this.router.createUrlTree(['/login'], { queryParams: { returnUrl: url } });
    }
    if (!permission || this.auth.hasPermission(permission)) {
      return true;
    }
    return this.router.createUrlTree(['/access-denied']);
  }
}
