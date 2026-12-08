import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { forkJoin } from 'rxjs';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let auth: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('stores JWTs and loads the authenticated profile after login', () => {
    let profileName = '';
    auth.login('jugador@example.com', 'secure-password-123').subscribe((user) => {
      profileName = user.nombre;
    });

    const login = http.expectOne('http://localhost:8000/api/v1/accounts/login/');
    expect(login.request.method).toBe('POST');
    expect(login.request.body).toEqual({
      email: 'jugador@example.com',
      password: 'secure-password-123',
    });
    login.flush({ access: 'access-token', refresh: 'refresh-token' });

    const profile = http.expectOne('http://localhost:8000/api/v1/accounts/profile/');
    expect(profile.request.headers.get('Authorization')).toBe('Bearer access-token');
    profile.flush({
      jugador_id: 'player-id',
      nombre: 'Jugador',
      email: 'jugador@example.com',
      fecha_registro: '2026-01-01T00:00:00Z',
    });

    expect(profileName).toBe('Jugador');
    expect(localStorage.getItem('rescatando_access_token')).toBe('access-token');
    expect(localStorage.getItem('rescatando_refresh_token')).toBe('refresh-token');
  });

  it('sends the account registration fields expected by the API', () => {
    auth.register('Nueva jugadora', 'nueva@example.com', 'secure-password-123').subscribe();

    const request = http.expectOne('http://localhost:8000/api/v1/accounts/register/');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      nombre: 'Nueva jugadora',
      email: 'nueva@example.com',
      password: 'secure-password-123',
    });
    request.flush({ jugador_id: 'player-id' });
  });

  it('refreshes an expired access token before restoring the session', () => {
    localStorage.setItem('rescatando_access_token', 'expired-access');
    localStorage.setItem('rescatando_refresh_token', 'valid-refresh');

    let restoredName = '';
    auth.restoreSession().subscribe((user) => {
      restoredName = user?.nombre ?? '';
    });

    const expiredProfile = http.expectOne('http://localhost:8000/api/v1/accounts/profile/');
    expect(expiredProfile.request.headers.get('Authorization')).toBe('Bearer expired-access');
    expiredProfile.flush(
      { detail: 'Token is invalid or expired' },
      { status: 401, statusText: 'Unauthorized' },
    );

    const refresh = http.expectOne('http://localhost:8000/api/v1/accounts/token/refresh/');
    expect(refresh.request.body).toEqual({ refresh: 'valid-refresh' });
    refresh.flush({ access: 'new-access', refresh: 'new-refresh' });

    const profile = http.expectOne('http://localhost:8000/api/v1/accounts/profile/');
    expect(profile.request.headers.get('Authorization')).toBe('Bearer new-access');
    profile.flush({
      jugador_id: 'player-id',
      nombre: 'Jugador',
      email: 'jugador@example.com',
      fecha_registro: '2026-01-01T00:00:00Z',
    });

    expect(restoredName).toBe('Jugador');
    expect(localStorage.getItem('rescatando_refresh_token')).toBe('new-refresh');
  });

  it('shares one refresh request between concurrent callers', () => {
    localStorage.setItem('rescatando_refresh_token', 'valid-refresh');
    let accessTokens: string[] = [];

    forkJoin([
      auth.refreshAccessToken(),
      auth.refreshAccessToken(),
    ]).subscribe((tokens) => {
      accessTokens = tokens;
    });

    const refresh = http.expectOne('http://localhost:8000/api/v1/accounts/token/refresh/');
    refresh.flush({ access: 'new-access', refresh: 'new-refresh' });

    expect(accessTokens).toEqual(['new-access', 'new-access']);
    expect(localStorage.getItem('rescatando_access_token')).toBe('new-access');
    expect(localStorage.getItem('rescatando_refresh_token')).toBe('new-refresh');
  });
});
