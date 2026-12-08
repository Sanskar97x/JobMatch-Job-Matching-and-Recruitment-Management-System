import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { SessionService } from '../services/session.service';
import { ToastService } from '../services/toast.service';
import { TokenService } from '../services/token.service';
import { authInterceptor, errorInterceptor } from './api.interceptors';

function jwt(role: string): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = btoa(
    JSON.stringify({
      exp: Math.floor(Date.now() / 1000) + 3600,
      nameid: 'user-1',
      role,
    }),
  );
  return `${header}.${payload}.signature`;
}

async function rejected(promise: Promise<unknown>): Promise<unknown> {
  return promise.then(
    () => null,
    (error) => error,
  );
}

describe('API interceptors', () => {
  let http: HttpTestingController;
  let client: HttpClient;
  const base = 'https://localhost:5001/api';

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
        { provide: API_BASE_URL, useValue: base },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    client = TestBed.inject(HttpClient);
  });

  afterEach(() => http.verify());

  it('attaches a bearer token to API requests', async () => {
    const tokens = TestBed.inject(TokenService);
    const token = jwt('Candidate');
    tokens.set(token);

    const promise = firstValueFrom(client.get(`${base}/jobs`));
    const request = http.expectOne(`${base}/jobs`);
    expect(request.request.headers.get('Authorization')).toBe(`Bearer ${token}`);
    request.flush({});
    await promise;
  });

  it('does not attach the token to external URLs', async () => {
    const tokens = TestBed.inject(TokenService);
    tokens.set(jwt('Candidate'));

    const promise = firstValueFrom(client.get('https://example.test/data'));
    const request = http.expectOne('https://example.test/data');
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({});
    await promise;
  });

  it('clears the session and redirects on a non-auth 401', async () => {
    const session = TestBed.inject(SessionService);
    const router = TestBed.inject(Router);
    const toasts = TestBed.inject(ToastService);
    session.establish({
      token: jwt('Candidate'),
      expiresAt: '2027-01-01T00:00:00',
      userId: 'user-1',
      fullname: 'Jane',
      role: 'Candidate',
    });

    const navigateCalls: Array<{ commands: unknown[]; extras?: unknown }> = [];
    router.navigate = ((commands: unknown[], extras?: unknown) => {
      navigateCalls.push({ commands, extras });
      return Promise.resolve(true);
    }) as typeof router.navigate;

    const toastCalls: Array<{ title: string; message?: string }> = [];
    toasts.error = (title: string, message?: string) => {
      toastCalls.push({ title, message });
    };

    const promise = firstValueFrom(client.get(`${base}/applications/mine`));
    http.expectOne(`${base}/applications/mine`).flush(
      { message: 'Unauthorized' },
      { status: 401, statusText: 'Unauthorized' },
    );
    const error = (await rejected(promise)) as { status?: number };

    expect(error?.status).toBe(401);
    expect(session.user()).toBeNull();
    expect(navigateCalls.length).toBe(1);
    expect(navigateCalls[0].commands).toEqual(['/login']);
    expect(toastCalls.length).toBe(1);
    expect(toastCalls[0].title).toBe('Sign in required');
  });

  it('suppresses toast output for silent requests', async () => {
    const toasts = TestBed.inject(ToastService);
    let toastCount = 0;
    toasts.error = () => {
      toastCount += 1;
    };

    const promise = firstValueFrom(
      client.post(`${base}/Auth/Login`, {}, { headers: { 'X-Silent-Error': 'true' } }),
    );
    http.expectOne(`${base}/Auth/Login`).flush(
      { message: 'Login Failed' },
      { status: 400, statusText: 'Bad Request' },
    );
    await rejected(promise);
    expect(toastCount).toBe(0);
  });
});
