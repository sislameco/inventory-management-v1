import { Injectable } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, CanActivateChild, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { AuthService } from '../services/auth.service';

/** Lets the user in only when signed in; otherwise sends them to /login?returnUrl=... */
@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate, CanActivateChild {
  constructor(private auth: AuthService, private router: Router) {}

  canActivate(_route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean | UrlTree {
    return this.check(state.url);
  }

  canActivateChild(_route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean | UrlTree {
    return this.check(state.url);
  }

  private check(url: string): boolean | UrlTree {
    if (this.auth.isLoggedIn()) {
      return true;
    }
    this.auth.logout(false); // clear an expired token
    // Returning a UrlTree tells the router to redirect there.
    return this.router.createUrlTree(['/login'], { queryParams: { returnUrl: url } });
  }
}
