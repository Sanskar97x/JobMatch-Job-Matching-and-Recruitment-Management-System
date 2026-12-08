import { Route, Routes } from '@angular/router';
import { routes } from './app.routes';

function flatten(items: Routes, result: Route[] = []): Route[] {
  for (const route of items) {
    result.push(route);
    if (route.children) flatten(route.children, result);
  }
  return result;
}

function findRoute(path: string): Route | undefined {
  return flatten(routes).find((route) => route.path === path);
}

function rolesFor(path: string): string[] {
  return (findRoute(path)?.data?.['roles'] as string[] | undefined) ?? [];
}

describe('Application routes', () => {
  it('keeps the not-found catch-all after every authenticated route', () => {
    const catchAlls = flatten(routes).filter((route) => route.path === '**');
    expect(catchAlls).toHaveLength(1);
    expect(routes[routes.length - 1].children?.[0]?.path).toBe('**');
  });

  it('restricts Employee-only creation routes to Employee', () => {
    expect(rolesFor('jobs/new')).toEqual(['Employee']);
    expect(rolesFor('companies/new')).toEqual(['Employee']);
  });

  it('allows Employee and Admin to manage existing jobs and companies', () => {
    expect(rolesFor('jobs/:id/edit')).toEqual(['Employee', 'Admin']);
    expect(rolesFor('companies/:id/edit')).toEqual(['Employee', 'Admin']);
    expect(rolesFor('applicants')).toEqual(['Employee', 'Admin']);
    expect(rolesFor('matches/candidates')).toEqual(['Employee', 'Admin']);
  });

  it('restricts company verification to Admin', () => {
    expect(rolesFor('admin/verification')).toEqual(['Admin']);
  });
});
