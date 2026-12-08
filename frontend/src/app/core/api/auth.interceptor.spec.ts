import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { authInterceptor } from './auth.interceptor';
import { vi } from 'vitest';

describe('authInterceptor', () => {
  let http: HttpTestingController;
  let auth: {
    accessToken: string;
    hasRefreshToken: boolean;
    refreshAccessToken: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    auth = {
      accessToken: 'expired-access',
      hasRefreshToken: true,
      refreshAccessToken: vi.fn().mockReturnValue(of('renewed-access')),
    };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: auth },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('refreshes an expired token and retries the original request', () => {
    let response: { ok: boolean } | undefined;
    TestBed.inject(HttpClient)
      .get<{ ok: boolean }>('/protected')
      .subscribe((value) => {
        response = value;
      });

    const request = http.expectOne('/protected');
    expect(request.request.headers.get('Authorization')).toBe('Bearer expired-access');
    request.flush({}, { status: 401, statusText: 'Unauthorized' });

    const retry = http.expectOne('/protected');
    expect(retry.request.headers.get('Authorization')).toBe('Bearer renewed-access');
    retry.flush({ ok: true });

    expect(auth.refreshAccessToken).toHaveBeenCalledOnce();
    expect(response).toEqual({ ok: true });
  });

  it('does not refresh rejected login credentials', () => {
    let requestFailed = false;
    TestBed.inject(HttpClient)
      .post('/accounts/login/', {})
      .subscribe({ error: () => { requestFailed = true; } });

    http.expectOne('/accounts/login/').flush(
      { detail: 'No active account found' },
      { status: 401, statusText: 'Unauthorized' },
    );

    expect(auth.refreshAccessToken).not.toHaveBeenCalled();
    expect(requestFailed).toBe(true);
  });
});
