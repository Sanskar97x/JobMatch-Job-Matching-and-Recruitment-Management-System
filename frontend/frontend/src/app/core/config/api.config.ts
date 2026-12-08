import { InjectionToken } from '@angular/core';

/** Base URL for the ASP.NET Core API (no trailing slash). */
export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL');

export interface RuntimeApiConfig {
  apiBaseUrl?: string;
}

let runtimeApiBaseUrl: string | null = null;

/** Used by the runtime config initializer and by tests. */
export function setRuntimeApiBaseUrl(value: string | null | undefined): void {
  const normalized = (value ?? '').replace(/\/+$/, '');
  runtimeApiBaseUrl = normalized || null;
}

/**
 * Resolution order:
 * 1. localStorage['jobmatch.apiBase'] (developer override)
 * 2. public/config.json loaded at bootstrap (deployment override)
 * 3. backend Development launch profile default
 *
 * The backend launch profile is https://localhost:5001 / http://localhost:5000.
 * Its CORS policy only allows http://localhost:4200 by default.
 */
export function defaultApiBaseUrl(): string {
  const override = typeof localStorage === 'undefined' ? null : localStorage.getItem('jobmatch.apiBase');
  return (override || runtimeApiBaseUrl || 'https://localhost:5001/api').replace(/\/+$/, '');
}

/** Fetched before the app bootstraps so injected services see the deployed API host. */
export function loadRuntimeApiConfig(): Promise<void> {
  if (typeof fetch === 'undefined') return Promise.resolve();

  const url =
    typeof document === 'undefined'
      ? '/config.json'
      : new URL('config.json', document.baseURI).toString();

  return fetch(url, { cache: 'no-store' })
    .then((response) => (response.ok ? (response.json() as Promise<RuntimeApiConfig>) : null))
    .then((config) => setRuntimeApiBaseUrl(config?.apiBaseUrl))
    .catch(() => undefined);
}
