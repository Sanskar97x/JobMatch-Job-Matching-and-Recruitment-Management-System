import { HttpClient, HttpHeaders } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable, catchError, finalize, map, of, throwError } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { LoginResponseDto, RegisterDto, ResponseResult } from '../models/auth.models';
import { AppError, toAppError } from '../models/app-error.model';
import { SessionService } from './session.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(API_BASE_URL);
  private readonly session = inject(SessionService);

  readonly user = this.session.user;
  readonly isAuthenticated = this.session.isAuthenticated;
  readonly roles = this.session.roles;
  readonly isCandidate = this.session.isCandidate;
  readonly isEmployer = this.session.isEmployer;
  readonly isAdmin = this.session.isAdmin;

  login(identifier: string, password: string): Observable<LoginResponseDto> {
    return this.http
      .post<ResponseResult<LoginResponseDto>>(
        `${this.api}/Auth/Login`,
        { identifier, password },
        { headers: new HttpHeaders({ 'X-Silent-Error': 'true' }) },
      )
      .pipe(
        map((result) => {
          if (!result?.data?.token) {
            const failure = toAppError(400, result, 'Sign in failed');
            throw failure;
          }
          return result.data;
        }),
        map((result) => {
          this.session.establish(result);
          return result;
        }),
        catchError((error) => this.asAppError(error, 'Sign in failed')),
      );
  }

  register(dto: RegisterDto): Observable<void> {
    return this.http
      .post<unknown>(`${this.api}/Auth/Register`, dto, {
        headers: new HttpHeaders({ 'X-Silent-Error': 'true' }),
      })
      .pipe(
        map(() => undefined),
        catchError((error) => this.asAppError(error, 'Could not create account')),
      );
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${this.api}/Auth/Logout`, {}).pipe(
      catchError(() => of(undefined)),
      finalize(() => this.session.clear()),
      map(() => undefined),
    );
  }

  hasRole(role: string): boolean {
    return this.session.hasRole(role);
  }

  hasAnyRole(roles: readonly string[]): boolean {
    return this.session.hasAnyRole(roles);
  }

  private asAppError(error: unknown, fallback: string): Observable<never> {
    const httpError = error as { status?: number; error?: unknown; message?: string };
    const appError: AppError = toAppError(httpError?.status ?? 0, httpError?.error, fallback);
    return throwError(() => appError);
  }
}
