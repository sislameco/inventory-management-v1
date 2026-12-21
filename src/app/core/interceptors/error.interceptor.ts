import { HttpErrorResponse, HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../services/notification.service';
import { toApiError } from '../utils/http.util';

/**
 * One place for errors every page treats the same way:
 *   401 -> sign out and go to the login page
 *   403, 5xx, network error -> show a toast
 * 400 (validation), 404 and 409 (business rules) are left to the component,
 * because only the component knows which form field or message to show.
 * The error is always re-thrown so the caller can still react (e.g. stop a spinner).
 */
@Injectable()
export class ErrorInterceptor implements HttpInterceptor {
  constructor(private auth: AuthService, private router: Router, private notifications: NotificationService) {}

  intercept(request: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    return next.handle(request).pipe(
      catchError((error: unknown) => {
        if (error instanceof HttpErrorResponse) {
          const apiError = toApiError(error);
          const isLoginCall = request.url.endsWith('/auth/login');

          if (error.status === 401 && !isLoginCall) {
            this.auth.logout(false);
            this.router.navigate(['/login'], { queryParams: { returnUrl: this.router.url } });
            this.notifications.error(apiError.message);
          } else if (apiError.handledGlobally && error.status !== 401) {
            this.notifications.error(apiError.message);
          }
        }
        return throwError(() => error);
      }),
    );
  }
}
