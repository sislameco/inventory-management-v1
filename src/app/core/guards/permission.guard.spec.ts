import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlSegment, UrlTree } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { Permission } from '../models';
import { AuthService } from '../services/auth.service';
import { PermissionGuard } from './permission.guard';

describe('PermissionGuard', () => {
  let guard: PermissionGuard;
  let router: Router;
  let loggedIn: boolean;
  let allowed: Permission[];
  const state = { url: '/products/new' } as RouterStateSnapshot;

  beforeEach(() => {
    loggedIn = true;
    allowed = [];
    TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      providers: [
        // A fake AuthService: the test decides whether the user is signed in and what they may do.
        {
          provide: AuthService,
          useValue: { isLoggedIn: () => loggedIn, hasPermission: (p: Permission) => allowed.includes(p) },
        },
      ],
    });
    guard = TestBed.inject(PermissionGuard);
    router = TestBed.inject(Router);
  });

  function routeWith(permission?: Permission): ActivatedRouteSnapshot {
    return { data: permission ? { permission } : {} } as unknown as ActivatedRouteSnapshot;
  }

  it('allows a route without a permission', () => {
    expect(guard.canActivate(routeWith(), state)).toBeTrue();
  });

  it('allows the user when they have the permission', () => {
    allowed = ['product.manage'];
    expect(guard.canActivate(routeWith('product.manage'), state)).toBeTrue();
  });

  it('redirects to /access-denied when the permission is missing', () => {
    const result = guard.canActivate(routeWith('user.view'), state);
    expect(result instanceof UrlTree).toBeTrue();
    expect(router.serializeUrl(result as UrlTree)).toBe('/access-denied');
  });

  it('sends a signed-out user to login, even from canLoad', () => {
    loggedIn = false;
    const result = guard.canLoad({ data: { permission: 'product.view' } }, [new UrlSegment('products', {})]);
    expect(router.serializeUrl(result as UrlTree)).toBe('/login?returnUrl=%2Fproducts');
  });

  it('also protects lazy loading (canLoad)', () => {
    expect(guard.canLoad({ data: { permission: 'user.view' } }, []) instanceof UrlTree).toBeTrue();
  });
});
