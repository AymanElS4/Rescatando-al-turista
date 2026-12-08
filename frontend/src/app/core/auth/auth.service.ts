import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, finalize, map, of, shareReplay, switchMap, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface AuthUser {
  jugador_id: string;
  nombre: string;
  email: string;
  fecha_registro: string;
}

interface TokenPair {
  access: string;
  refresh: string;
}

interface RefreshedTokens {
  access: string;
  refresh?: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly accountsUrl = `${environment.apiBaseUrl}/accounts`;
  private readonly accessKey = 'rescatando_access_token';
  private readonly refreshKey = 'rescatando_refresh_token';
  private refreshRequest: Observable<void> | null = null;
  readonly currentUser = signal<AuthUser | null>(null);

  get hasSession(): boolean {
    return !!this.getStoredToken(this.accessKey);
  }

  get accessToken(): string | null {
    return this.getStoredToken(this.accessKey);
  }

  get hasRefreshToken(): boolean {
    return !!this.getStoredToken(this.refreshKey);
  }

  login(email: string, password: string): Observable<AuthUser> {
    return this.http
      .post<TokenPair>(`${this.accountsUrl}/login/`, { email, password })
      .pipe(
        tap((tokens) => this.storeTokens(tokens)),
        switchMap(() => this.fetchProfile()),
        tap((user) => this.currentUser.set(user)),
        catchError((error: unknown) => {
          this.clearSession();
          return throwError(() => error);
        }),
      );
  }

  register(nombre: string, email: string, password: string): Observable<void> {
    return this.http
      .post(`${this.accountsUrl}/register/`, { nombre, email, password })
      .pipe(map(() => undefined));
  }

  restoreSession(): Observable<AuthUser | null> {
    if (!this.hasSession) {
      return of(null);
    }

    return this.fetchProfile().pipe(
      catchError((error: unknown) => {
        if (!(error instanceof HttpErrorResponse) || error.status !== 401) {
          return throwError(() => error);
        }

        if (!this.hasRefreshToken) {
          this.clearSession();
          return of(null);
        }

        return this.refreshAccessToken().pipe(
          switchMap(() => this.fetchProfile()),
          catchError((refreshError: unknown) => {
            if (
              refreshError instanceof HttpErrorResponse &&
              [400, 401].includes(refreshError.status)
            ) {
              this.clearSession();
              return of(null);
            }
            return throwError(() => refreshError);
          }),
        );
      }),
      tap((user) => this.currentUser.set(user)),
    );
  }

  logout(): void {
    this.clearSession();
  }

  refreshAccessToken(): Observable<string> {
    const refresh = this.getStoredToken(this.refreshKey);
    if (!refresh) {
      this.clearSession();
      return throwError(() => new Error('No hay un token de renovación disponible.'));
    }

    if (!this.refreshRequest) {
      this.refreshRequest = this.http
        .post<RefreshedTokens>(`${this.accountsUrl}/token/refresh/`, { refresh })
        .pipe(
          tap((tokens) => {
            localStorage.setItem(this.accessKey, tokens.access);
            if (tokens.refresh) {
              localStorage.setItem(this.refreshKey, tokens.refresh);
            }
          }),
          map(() => undefined),
          catchError((error: unknown) => {
            if (
              error instanceof HttpErrorResponse &&
              [400, 401].includes(error.status)
            ) {
              this.clearSession();
            }
            return throwError(() => error);
          }),
          finalize(() => {
            this.refreshRequest = null;
          }),
          shareReplay({ bufferSize: 1, refCount: false }),
        );
    }

    return this.refreshRequest.pipe(
      map(() => {
        const access = this.getStoredToken(this.accessKey);
        if (!access) {
          throw new Error('El servidor no devolvió un token de acceso.');
        }
        return access;
      }),
    );
  }

  private fetchProfile(): Observable<AuthUser> {
    const access = this.getStoredToken(this.accessKey);
    const headers = new HttpHeaders({ Authorization: `Bearer ${access}` });
    return this.http.get<AuthUser>(`${this.accountsUrl}/profile/`, { headers });
  }

  private storeTokens(tokens: TokenPair): void {
    localStorage.setItem(this.accessKey, tokens.access);
    localStorage.setItem(this.refreshKey, tokens.refresh);
  }

  private getStoredToken(key: string): string | null {
    return localStorage.getItem(key);
  }

  private clearSession(): void {
    localStorage.removeItem(this.accessKey);
    localStorage.removeItem(this.refreshKey);
    this.currentUser.set(null);
  }
}
