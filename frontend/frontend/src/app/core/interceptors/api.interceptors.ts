import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { toAppError } from '../models/app-error.model';
import { SessionService } from '../services/session.service';
import { ToastService } from '../services/toast.service';
import { TokenService } from '../services/token.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const api = inject(API_BASE_URL);
  const tokens = inject(TokenService);
  const token = tokens.token;

  if (request.url.startsWith(api) && token && !tokens.isExpired) {
    return next(request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
  }
  return next(request);
};

export const errorInterceptor: HttpInterceptorFn = (request, next) => {
  const toasts = inject(ToastService);
  const session = inject(SessionService);
  const router = inject(Router);

  return next(request).pipe(
    catchError((error: HttpErrorResponse) => {
      const isAuthRequest = request.url.includes('/Auth/');
      if (error.status === 401 && !isAuthRequest) {
        session.clear();
        void router.navigate(['/login'], {
          queryParams: { returnUrl: router.url },
        });
      }

      const appError = toAppError(error.status, error.error, 'Request failed');
      if (!request.headers.has('X-Silent-Error')) {
        toasts.error(appError.title, appError.detail);
      }
      return throwError(() => appError);
    }),
  );
};
