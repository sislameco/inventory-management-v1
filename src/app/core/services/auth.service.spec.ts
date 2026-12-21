import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { LoginResponse, User } from '../models';
import { AuthService } from './auth.service';

function fakeToken(expSecondsFromNow: number): string {
  const payload = btoa(JSON.stringify({ sub: 3, name: 'Nadia', role: 'PurchasingOfficer', exp: Math.floor(Date.now() / 1000) + expSecondsFromNow }));
  return `header.${payload}.signature`;
}

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;
  const buyer: User = { id: 3, username: 'buyer', fullName: 'Nadia', role: 'PurchasingOfficer' };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule, RouterTestingModule] });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify(); // fails the test if a request was made that the test did not expect
    localStorage.clear();
  });

  it('starts signed out', () => {
    expect(service.isLoggedIn()).toBeFalse();
    expect(service.currentUser).toBeNull();
  });

  it('logs in, saves the token and publishes the user', () => {
    const emitted: Array<User | null> = [];
    service.currentUser$.subscribe((user) => emitted.push(user));

    service.login('buyer', 'buyer123').subscribe();

    const request = http.expectOne('/api/auth/login');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ username: 'buyer', password: 'buyer123' });
    const response: LoginResponse = { token: fakeToken(3600), user: buyer };
    request.flush(response);

    expect(service.isLoggedIn()).toBeTrue();
    expect(emitted).toEqual([null, buyer]); // BehaviorSubject: first the starting value, then the new user
    expect(localStorage.getItem('ims.token')).toBe(response.token);
  });

  it('checks permissions by role', () => {
    service.login('buyer', 'buyer123').subscribe();
    http.expectOne('/api/auth/login').flush({ token: fakeToken(3600), user: buyer });

    expect(service.hasPermission('po.manage')).toBeTrue();
    expect(service.hasPermission('po.approve')).toBeFalse();
    expect(service.hasPermission('product.manage')).toBeFalse();
  });

  it('treats an expired token as signed out', () => {
    service.login('buyer', 'buyer123').subscribe();
    http.expectOne('/api/auth/login').flush({ token: fakeToken(-10), user: buyer });

    expect(service.isLoggedIn()).toBeFalse();
  });

  it('logs out and goes to the login page', () => {
    const router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);
    service.login('buyer', 'buyer123').subscribe();
    http.expectOne('/api/auth/login').flush({ token: fakeToken(3600), user: buyer });

    service.logout();

    expect(service.currentUser).toBeNull();
    expect(localStorage.getItem('ims.token')).toBeNull();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });
});
