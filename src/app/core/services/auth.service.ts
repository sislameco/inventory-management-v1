import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { BehaviorSubject, Observable, map, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LoginResponse, Permission, ROLE_PERMISSIONS, User } from '../models';
import { decodeToken, isTokenExpired } from '../utils/jwt.util';

const TOKEN_KEY = 'ims.token';
const USER_KEY = 'ims.user';

/**
 * Holds who is signed in. The current user lives in a BehaviorSubject, so
 * anything that subscribes to currentUser$ (header, menu, *appHasPermission)
 * updates by itself after login and logout.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly userSubject = new BehaviorSubject<User | null>(this.restoreUser());
  readonly currentUser$: Observable<User | null> = this.userSubject.asObservable();

  constructor(private http: HttpClient, private router: Router) {}

  get currentUser(): User | null {
    return this.userSubject.value;
  }

  get token(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  isLoggedIn(): boolean {
    const payload = decodeToken(this.token);
    return !!payload && !isTokenExpired(payload) && !!this.currentUser;
  }

  hasPermission(permission: Permission): boolean {
    const user = this.currentUser;
    return !!user && ROLE_PERMISSIONS[user.role].includes(permission);
  }

  login(username: string, password: string): Observable<User> {
    return this.http.post<LoginResponse>(`${environment.apiUrl}/auth/login`, { username, password }).pipe(
      tap((response) => {
        localStorage.setItem(TOKEN_KEY, response.token);
        localStorage.setItem(USER_KEY, JSON.stringify(response.user));
        this.userSubject.next(response.user);
      }),
      map((response) => response.user),
    );
  }

  logout(redirectToLogin = true): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    this.userSubject.next(null);
    if (redirectToLogin) {
      this.router.navigate(['/login']);
    }
  }

  /** After a page refresh, keep the user signed in if the saved token is still valid. */
  private restoreUser(): User | null {
    const payload = decodeToken(localStorage.getItem(TOKEN_KEY));
    const savedUser = localStorage.getItem(USER_KEY);
    if (!payload || isTokenExpired(payload) || !savedUser) {
      return null;
    }
    try {
      return JSON.parse(savedUser) as User;
    } catch {
      return null;
    }
  }
}
