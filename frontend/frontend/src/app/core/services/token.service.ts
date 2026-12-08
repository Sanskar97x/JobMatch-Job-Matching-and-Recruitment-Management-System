import { Injectable } from '@angular/core';

const TOKEN_KEY = 'jobmatch.token';

/** Claim keys used by the .NET JWT handler (ClaimTypes values) and by common JWT producers. */
const ROLE_CLAIMS = [
  'role',
  'roles',
  'http://schemas.microsoft.com/ws/2008/06/identity/claims/role',
  'http://schemas.microsoft.com/ws/2008/06/identity/claims/roles',
];

const NAME_CLAIMS = [
  'nameid',
  'nameIdentifier',
  'http://schemas.microsoft.com/ws/2005/05/identity/claims/nameidentifier',
  'sub',
];

const EMAIL_CLAIMS = [
  'email',
  'http://schemas.microsoft.com/ws/2005/05/identity/claims/emailaddress',
];

export interface JwtPayload {
  nameid?: string;
  nameIdentifier?: string;
  sub?: string;
  email?: string;
  role?: string | string[];
  roles?: string | string[];
  jti?: string;
  exp?: number;
  nbf?: number;
  iss?: string;
  aud?: string | string[];
  [claim: string]: string | string[] | number | undefined;
}

@Injectable({ providedIn: 'root' })
export class TokenService {
  get token(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  set(token: string): void {
    localStorage.setItem(TOKEN_KEY, token);
  }

  clear(): void {
    localStorage.removeItem(TOKEN_KEY);
  }

  decode(token: string | null = this.token): JwtPayload | null {
    if (!token) return null;
    const part = token.split('.')[1];
    if (!part) return null;
    try {
      const normalized = part.replace(/-/g, '+').replace(/_/g, '/');
      const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=');
      const bytes = Uint8Array.from(atob(padded), (char) => char.charCodeAt(0));
      return JSON.parse(new TextDecoder().decode(bytes)) as JwtPayload;
    } catch {
      return null;
    }
  }

  get payload(): JwtPayload | null {
    return this.decode();
  }

  get isExpired(): boolean {
    const exp = this.payload?.exp;
    return !exp || Date.now() >= exp * 1000;
  }

  get userId(): string | null {
    return this.firstValue(NAME_CLAIMS);
  }

  get email(): string | null {
    return this.firstValue(EMAIL_CLAIMS);
  }

  get roles(): string[] {
    return this.values(ROLE_CLAIMS);
  }

  private firstValue(keys: readonly string[]): string | null {
    return this.values(keys)[0] ?? null;
  }

  /** Reads every known claim key, including arrays and comma-separated role lists. */
  private values(keys: readonly string[]): string[] {
    const payload = this.payload;
    if (!payload) return [];

    const found: string[] = [];
    for (const key of keys) {
      const raw = payload[key];
      const entries = Array.isArray(raw) ? raw : [raw];
      for (const entry of entries) {
        if (typeof entry !== 'string') continue;
        for (const part of entry.split(',')) {
          const value = part.trim();
          if (value && !found.includes(value)) found.push(value);
        }
      }
    }
    return found;
  }
}
