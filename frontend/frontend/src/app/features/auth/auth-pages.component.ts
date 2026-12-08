import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AppError } from '../../core/models/app-error.model';
import { UserRole } from '../../core/models/auth.models';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-layout">
      <section class="auth-card">
        <div class="auth-card__inner">
          <a class="public-header__brand" routerLink="/">
            <span class="rail__mark">JM</span><span>Job Match</span>
          </a>
          <div>
            <h1 style="margin-bottom: 0.35rem">Welcome back</h1>
            <p class="muted">Sign in with your email or username.</p>
          </div>

          @if (error()) {
            <div class="alert alert--error">{{ error() }}</div>
          }

          <form class="stack" [formGroup]="form" (ngSubmit)="submit()">
            <label class="field">
              <span class="field__label">Email or username</span>
              <input class="input" formControlName="identifier" autocomplete="username" placeholder="you@example.com" />
              @if (form.controls.identifier.touched && form.controls.identifier.invalid) {
                <span class="field__error">Enter your email or username.</span>
              }
            </label>
            <label class="field">
              <span class="field__label">Password</span>
              <input class="input" type="password" formControlName="password" autocomplete="current-password" />
              @if (form.controls.password.touched && form.controls.password.invalid) {
                <span class="field__error">Enter your password.</span>
              }
            </label>
            <button class="btn btn--primary btn--block" type="submit" [disabled]="busy()">
              {{ busy() ? 'Signing in…' : 'Sign in' }}
            </button>
          </form>

          <p class="muted" style="font-size: 0.85rem">
            New here? <a routerLink="/register">Create an account</a>
          </p>
          <p class="field__hint">
            Invalid credentials return a 400 from the API. Sessions last 60 minutes by default and there is no refresh token.
          </p>
        </div>
      </section>
      <aside class="auth-art">
        <p class="eyebrow">Your hiring dossier</p>
        <h2>Every application, one clear picture.</h2>
        <p>Track status changes, keep your resume current, and see the skills each role asks for.</p>
      </aside>
    </div>
  `,
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toasts = inject(ToastService);

  readonly busy = signal(false);
  readonly error = signal('');
  readonly form = this.fb.group({
    identifier: ['', Validators.required],
    password: ['', Validators.required],
  });

  submit(): void {
    this.error.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.busy.set(true);
    const { identifier, password } = this.form.getRawValue();
    this.auth.login(identifier ?? '', password ?? '').subscribe({
      next: (result) => {
        this.busy.set(false);
        this.toasts.success('Signed in', result.fullname ? `Welcome, ${result.fullname}.` : undefined);
        const requested = this.route.snapshot.queryParamMap.get('returnUrl');
        const target = requested?.startsWith('/') && !requested.startsWith('//') ? requested : '/dashboard';
        void this.router.navigateByUrl(target);
      },
      error: (err: AppError) => {
        this.busy.set(false);
        this.error.set(err.detail || 'Sign in failed. Check your credentials and try again.');
      },
    });
  }
}

@Component({
  selector: 'app-register',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-layout">
      <section class="auth-card">
        <div class="auth-card__inner">
          <a class="public-header__brand" routerLink="/">
            <span class="rail__mark">JM</span><span>Job Match</span>
          </a>
          <div>
            <h1 style="margin-bottom: 0.35rem">Create your account</h1>
            <p class="muted">Fill in your details to get started.</p>
          </div>

          @if (error()) {
            <div class="alert alert--error">{{ error() }}</div>
          }

          <form class="stack" [formGroup]="form" (ngSubmit)="submit()">
            <label class="field">
              <span class="field__label">Full name</span>
              <input class="input" formControlName="fullname" autocomplete="name" />
            </label>
            <div class="form-grid">
              <label class="field">
                <span class="field__label">Username</span>
                <input class="input" formControlName="username" autocomplete="username" />
              </label>
              <label class="field">
                <span class="field__label">Email</span>
                <input class="input" type="email" formControlName="email" autocomplete="email" />
              </label>
            </div>
            <label class="field">
              <span class="field__label">Password</span>
              <input class="input" type="password" formControlName="password" autocomplete="new-password" />
              <span class="field__hint">Maximum 50 characters on the API.</span>
            </label>

            @if (form.invalid && form.touched) {
              <span class="field__error">Complete all required fields with a valid email address.</span>
            }
            <button class="btn btn--primary btn--block" type="submit" [disabled]="busy()">
              {{ busy() ? 'Creating account…' : 'Create account' }}
            </button>
          </form>

          <p class="muted" style="font-size: 0.85rem">Already registered? <a routerLink="/login">Sign in</a></p>
        </div>
      </section>
      <aside class="auth-art">
        <p class="eyebrow">Start here</p>
        <h2>A profile that speaks in skills.</h2>
        <p>Registration creates the account; complete your profile to unlock recommendations and applications.</p>
      </aside>
    </div>
  `,
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toasts = inject(ToastService);

  readonly busy = signal(false);
  readonly error = signal('');
  readonly form = this.fb.group({
    fullname: ['', [Validators.required, Validators.maxLength(100)]],
    username: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.maxLength(50)]],
    role: ['Candidate' as UserRole, Validators.required],
  });

  constructor() {
    const requestedRole = this.route.snapshot.queryParamMap.get('role');
    if (requestedRole === 'Candidate' || requestedRole === 'Employee') {
      this.form.controls.role.setValue(requestedRole);
    }
  }

  submit(): void {
    this.error.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.busy.set(true);
    const value = this.form.getRawValue();
    this.auth
      .register({
        fullname: value.fullname ?? '',
        username: value.username ?? '',
        email: value.email ?? '',
        password: value.password ?? '',
        role: value.role ?? 'Candidate',
      })
      .subscribe({
      next: () => {
        this.busy.set(false);
        this.toasts.success('Account created', 'Sign in to continue.');
        void this.router.navigate(['/login']);
      },
      error: (err: AppError) => {
        this.busy.set(false);
        this.error.set(err.detail || 'Registration failed.');
      },
    });
  }
}
