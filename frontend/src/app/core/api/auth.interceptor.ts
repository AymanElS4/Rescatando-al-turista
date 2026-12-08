import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const auth = inject(AuthService);
  const token = auth.accessToken;
  const authorizedRequest = token && !request.headers.has('Authorization')
    ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : request;

  return next(authorizedRequest).pipe(
    catchError((error: unknown) => {
      if (
        !(error instanceof HttpErrorResponse) ||
        error.status !== 401 ||
        !auth.hasRefreshToken ||
        isAuthenticationEndpoint(request.url)
      ) {
        return throwError(() => error);
      }

      return auth.refreshAccessToken().pipe(
        switchMap((accessToken) =>
          next(request.clone({
            setHeaders: { Authorization: `Bearer ${accessToken}` },
          })),
        ),
      );
    }),
  );
};

function isAuthenticationEndpoint(url: string): boolean {
  return [
    '/accounts/login/',
    '/accounts/register/',
    '/accounts/token/refresh/',
  ].some((path) => url.includes(path));
}
