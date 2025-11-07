import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { LoaderService } from '../services/loader.service';
import { Router } from '@angular/router';
import { BehaviorSubject, catchError, filter, switchMap, take, throwError, finalize } from 'rxjs';

// Track refresh status across requests
let isRefreshing = false;
const refreshTokenSubject = new BehaviorSubject<string | null>(null);

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const loaderService = inject(LoaderService);
  const router = inject(Router);

  // Show loader for all requests
  loaderService.show();

  // Do not attach token ONLY for public auth endpoints
  const publicAuthPaths = [
    '/api/v1/auth/login',
    '/api/v1/auth/register',
    '/api/v1/auth/refresh'
  ];
  const isPublicAuth = publicAuthPaths.some((p) => req.url.includes(p));
  const accessToken = authService.getAccessToken();
  const clonedReq = !isPublicAuth && accessToken
    ? req.clone({ setHeaders: { Authorization: `Bearer ${accessToken}` } })
    : req;

  return next(clonedReq).pipe(
    finalize(() => loaderService.hide()),
    catchError((error: HttpErrorResponse) => {
      if ((error.status === 401 || error.status === 403) && !isPublicAuth) {
        // Try to refresh once, then retry original request
        if (!isRefreshing) {
          isRefreshing = true;
          refreshTokenSubject.next(null);
          return authService.refreshAccessToken().pipe(
            switchMap((res) => {
              // Access token stored by service; also broadcast it
              const newToken = authService.getAccessToken();
              refreshTokenSubject.next(newToken);
              isRefreshing = false;
              const retryReq = newToken
                ? req.clone({ setHeaders: { Authorization: `Bearer ${newToken}` } })
                : req;
              return next(retryReq);
            }),
            catchError((refreshErr) => {
              isRefreshing = false;
              authService.logoutLocal();
              router.navigate(['/login']);
              return throwError(() => refreshErr);
            })
          );
        } else {
          // Queue request until refresh completes
          return refreshTokenSubject.pipe(
            filter((t): t is string => t !== null),
            take(1),
            switchMap((token) => {
              const retryReq = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
              return next(retryReq);
            })
          );
        }
      }
      return throwError(() => error);
    })
  );
};
