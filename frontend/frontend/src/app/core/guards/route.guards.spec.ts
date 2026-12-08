import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, provideRouter, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { SessionService } from '../services/session.service';
import { authGuard, roleGuard } from './route.guards';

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

function routeWithRoles(roles?: string[]): ActivatedRouteSnapshot {
  return { data: roles ? { roles } : {} } as unknown as ActivatedRouteSnapshot;
}

function state(url: string): RouterStateSnapshot {
  return { url } as RouterStateSnapshot;
}

describe('Route guards', () => {
  let router: Router;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    router = TestBed.inject(Router);
  });

  it('redirects unauthenticated users to login with a return URL', () => {
    const result = TestBed.runInInjectionContext(() => authGuard(routeWithRoles(), state('/dashboard')));
    expect(result instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(result as UrlTree)).toContain('/login');
    expect(router.serializeUrl(result as UrlTree)).toContain('returnUrl=%2Fdashboard');
  });

  it('allows authenticated candidates', () => {
    TestBed.inject(SessionService).establish({
      token: jwt('Candidate'),
      expiresAt: '2027-01-01T00:00:00',
      userId: 'user-1',
      fullname: 'Jane',
      role: 'Candidate',
    });
    const result = TestBed.runInInjectionContext(() => authGuard(routeWithRoles(), state('/dashboard')));
    expect(result).toBe(true);
  });

  it('redirects wrong roles to the dashboard', () => {
    TestBed.inject(SessionService).establish({
      token: jwt('Candidate'),
      expiresAt: '2027-01-01T00:00:00',
      userId: 'user-1',
      fullname: 'Jane',
      role: 'Candidate',
    });
    const result = TestBed.runInInjectionContext(() =>
      roleGuard(routeWithRoles(['Employee', 'Admin']), state('/companies/new')),
    );
    expect(result instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(result as UrlTree)).toBe('/dashboard');
  });

  it('allows employees on employer routes', () => {
    TestBed.inject(SessionService).establish({
      token: jwt('Employee'),
      expiresAt: '2027-01-01T00:00:00',
      userId: 'user-2',
      fullname: 'Sam',
      role: 'Employee',
    });
    const result = TestBed.runInInjectionContext(() =>
      roleGuard(routeWithRoles(['Employee', 'Admin']), state('/companies/new')),
    );
    expect(result).toBe(true);
  });
});
