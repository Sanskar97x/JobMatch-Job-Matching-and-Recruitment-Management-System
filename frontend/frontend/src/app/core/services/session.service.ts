import { computed, inject, Injectable, signal } from '@angular/core';
import { LoginResponseDto, SessionUser } from '../models/auth.models';
import { TokenService } from './token.service';

const SESSION_KEY = 'jobmatch.session';

/** Holds the current user snapshot without depending on HttpClient, so interceptors can use it safely. */
@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly tokens = inject(TokenService);
  private readonly currentUser = signal<SessionUser | null>(this.restore());

  readonly user = this.currentUser.asReadonly();
  readonly isAuthenticated = computed(() => !!this.currentUser() && !this.tokens.isExpired);
  readonly roles = computed(() => {
    this.currentUser();
    return this.tokens.roles;
  });
  readonly isCandidate = computed(() => this.hasRole('Candidate'));
  readonly isEmployee = computed(() => this.hasRole('Employee'));
  readonly isEmployer = computed(() => this.hasRole('Employee') || this.hasRole('Admin'));
  readonly isAdmin = computed(() => this.hasRole('Admin'));

  constructor() {
    if (this.tokens.isExpired) this.clear();
  }

  establish(result: LoginResponseDto): void {
    if (!result.token) return;
    this.tokens.set(result.token);
    const session: SessionUser = {
      userId: result.userId || this.tokens.userId || '',
      email: this.tokens.email ?? null,
      fullname: result.fullname ?? null,
      role: this.roleFromPayload() ?? result.role ?? null,
      expiresAt: result.expiresAt ?? null,
    };
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    this.currentUser.set(session);
  }

  clear(): void {
    this.tokens.clear();
    localStorage.removeItem(SESSION_KEY);
    this.currentUser.set(null);
  }

  hasRole(role: string): boolean {
    return this.roles().includes(role);
  }

  hasAnyRole(roles: readonly string[]): boolean {
    return roles.some((role) => this.hasRole(role));
  }

  private roleFromPayload(): string | null {
    return this.tokens.roles[0] ?? null;
  }

  private restore(): SessionUser | null {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw || !this.tokens.token) return null;
      const session = JSON.parse(raw) as SessionUser;
      return {
        ...session,
        role: this.roleFromPayload() ?? session.role,
        email: this.tokens.email ?? session.email,
      };
    } catch {
      return null;
    }
  }
}
