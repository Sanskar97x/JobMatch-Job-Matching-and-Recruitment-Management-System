import { ChangeDetectionStrategy, Component, HostListener, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

type MenuName = 'seeker' | 'employer' | null;

@Component({
  selector: 'app-public-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink],
  template: `
    <div class="min-h-screen flex flex-col bg-light-surface">
      <header class="sticky top-0 z-30 bg-light-surface-container-lowest border-b border-light-outline-variant/60">
        <div class="max-w-7xl mx-auto px-gutter-md md:px-gutter-lg h-18 py-3.5 flex items-center justify-between gap-gutter-md">
          <a routerLink="/" class="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-md">
            <span class="w-9 h-9 rounded-md bg-light-primary text-light-on-primary flex items-center justify-center shadow-sm">
              <span class="material-symbols-outlined text-[20px]" aria-hidden="true">work_history</span>
            </span>
            <span class="font-headline text-title-lg text-deep-navy tracking-tight">Job Match</span>
          </a>

          <nav aria-label="Primary Navigation" class="hidden md:flex items-center gap-gutter-xl">
            <a routerLink="/" fragment="featured-jobs" class="font-label text-label-lg text-deep-navy hover:text-light-primary transition-colors duration-state-change">Find Jobs</a>
            <a routerLink="/" fragment="categories" class="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change">Categories</a>
            <a routerLink="/" fragment="how-it-works" class="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change">How It Works</a>
            <a routerLink="/companies" class="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change">Companies</a>
          </nav>

          <div class="hidden md:flex items-center gap-gutter-sm">
            @if (auth.isAuthenticated()) {
              <a routerLink="/dashboard" class="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-state-change shadow-sm">
                <span class="material-symbols-outlined text-[18px]" aria-hidden="true">space_dashboard</span>
                Workspace
              </a>
            } @else {
              <div class="relative">
                <button
                  type="button"
                  (click)="toggleMenu('seeker', $event)"
                  [attr.aria-expanded]="openMenu() === 'seeker'"
                  aria-haspopup="true"
                  class="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-deep-navy font-label text-label-lg hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change"
                >
                  <span class="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">person</span>
                  <span>Job Seeker</span>
                  <span class="material-symbols-outlined text-[18px] text-light-outline" aria-hidden="true">expand_more</span>
                </button>
                @if (openMenu() === 'seeker') {
                  <div role="menu" class="absolute right-0 mt-2 w-48 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/80 shadow-lg py-1.5 z-40">
                    <a routerLink="/login" role="menuitem" class="flex items-center gap-2.5 px-4 py-2.5 text-body-md text-deep-navy hover:bg-lavender-soft transition-colors duration-state-change">
                      <span class="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">login</span> Sign In
                    </a>
                    <a routerLink="/register" [queryParams]="{ role: 'Candidate' }" role="menuitem" class="flex items-center gap-2.5 px-4 py-2.5 text-body-md text-deep-navy hover:bg-lavender-soft transition-colors duration-state-change">
                      <span class="material-symbols-outlined text-[18px] text-light-tertiary" aria-hidden="true">person_add</span> Create Account
                    </a>
                  </div>
                }
              </div>

              <div class="relative">
                <button
                  type="button"
                  (click)="toggleMenu('employer', $event)"
                  [attr.aria-expanded]="openMenu() === 'employer'"
                  aria-haspopup="true"
                  class="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary focus-visible:ring-offset-2 transition-colors duration-state-change shadow-sm"
                >
                  <span class="material-symbols-outlined text-[18px]" aria-hidden="true">business_center</span>
                  <span>Employer</span>
                  <span class="material-symbols-outlined text-[18px]" aria-hidden="true">expand_more</span>
                </button>
                @if (openMenu() === 'employer') {
                  <div role="menu" class="absolute right-0 mt-2 w-48 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/80 shadow-lg py-1.5 z-40">
                    <a routerLink="/login" role="menuitem" class="flex items-center gap-2.5 px-4 py-2.5 text-body-md text-deep-navy hover:bg-lavender-soft transition-colors duration-state-change">
                      <span class="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">login</span> Sign In
                    </a>
                    <a routerLink="/register" [queryParams]="{ role: 'Employee' }" role="menuitem" class="flex items-center gap-2.5 px-4 py-2.5 text-body-md text-deep-navy hover:bg-lavender-soft transition-colors duration-state-change">
                      <span class="material-symbols-outlined text-[18px] text-light-tertiary" aria-hidden="true">add_business</span> Create Account
                    </a>
                  </div>
                }
              </div>
            }
          </div>

          <button
            id="mobile-menu-btn"
            type="button"
            aria-label="Open navigation menu"
            [attr.aria-expanded]="mobileOpen()"
            (click)="mobileOpen.set(!mobileOpen())"
            class="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-md border border-light-outline-variant text-deep-navy hover:bg-light-surface-container-low"
          >
            <span class="material-symbols-outlined text-[22px]" aria-hidden="true">{{ mobileOpen() ? 'close' : 'menu' }}</span>
          </button>
        </div>

        @if (mobileOpen()) {
          <div class="md:hidden border-t border-light-outline-variant/50 bg-light-surface-container-lowest px-gutter-md py-gutter-md">
            <nav class="flex flex-col gap-gutter-sm" aria-label="Mobile navigation">
              <a routerLink="/" fragment="featured-jobs" (click)="mobileOpen.set(false)" class="py-2 font-label text-label-lg text-deep-navy">Find Jobs</a>
              <a routerLink="/" fragment="categories" (click)="mobileOpen.set(false)" class="py-2 font-label text-label-lg text-light-on-surface-variant">Categories</a>
              <a routerLink="/" fragment="how-it-works" (click)="mobileOpen.set(false)" class="py-2 font-label text-label-lg text-light-on-surface-variant">How It Works</a>
              <a routerLink="/companies" (click)="mobileOpen.set(false)" class="py-2 font-label text-label-lg text-light-on-surface-variant">Companies</a>
              <div class="pt-gutter-sm flex flex-col gap-gutter-sm border-t border-light-outline-variant/40">
                @if (auth.isAuthenticated()) {
                  <a routerLink="/dashboard" (click)="mobileOpen.set(false)" class="px-4 py-2.5 rounded-md bg-light-primary text-light-on-primary font-label text-label-lg">Workspace</a>
                } @else {
                  <a routerLink="/login" (click)="mobileOpen.set(false)" class="px-4 py-2.5 rounded-md border border-light-outline-variant font-label text-label-lg text-deep-navy">Sign In</a>
                  <a routerLink="/register" [queryParams]="{ role: 'Candidate' }" (click)="mobileOpen.set(false)" class="px-4 py-2.5 rounded-md bg-light-primary text-light-on-primary font-label text-label-lg">Create Account</a>
                }
              </div>
            </nav>
          </div>
        }
      </header>

      <main class="flex-1"><router-outlet /></main>

      <footer class="bg-light-surface-container-lowest border-t border-light-outline-variant/60">
        <div class="max-w-7xl mx-auto px-gutter-md md:px-gutter-lg py-12">
          <div class="grid grid-cols-1 md:grid-cols-12 gap-gutter-xl pb-10 border-b border-light-outline-variant/40">
            <div class="md:col-span-4 flex flex-col gap-3">
              <div class="flex items-center gap-2.5">
                <span class="w-8 h-8 rounded-md bg-light-primary flex items-center justify-center text-light-on-primary">
                  <span class="material-symbols-outlined text-[18px]" aria-hidden="true">work_history</span>
                </span>
                <span class="font-headline text-title-lg text-deep-navy">Job Match</span>
              </div>
              <p class="font-body text-body-md text-light-on-surface-variant max-w-xs">
                Connecting ambitious talent with transparent, high-growth teams worldwide.
              </p>
            </div>

            <div class="md:col-span-2 flex flex-col gap-2.5">
              <h3 class="font-title text-title-sm text-deep-navy">Candidates</h3>
              <a routerLink="/jobs" class="font-body text-body-md text-light-on-surface-variant hover:text-light-primary">Browse Jobs</a>
              <a routerLink="/" fragment="categories" class="font-body text-body-md text-light-on-surface-variant hover:text-light-primary">Job Categories</a>
              <a routerLink="/dashboard" class="font-body text-body-md text-light-on-surface-variant hover:text-light-primary">Candidate Dashboard</a>
              <a routerLink="/matches" class="font-body text-body-md text-light-on-surface-variant hover:text-light-primary">Skill Matches</a>
            </div>

            <div class="md:col-span-3 flex flex-col gap-2.5">
              <h3 class="font-title text-title-sm text-deep-navy">Employers</h3>
              <a routerLink="/jobs/new" class="font-body text-body-md text-light-on-surface-variant hover:text-light-primary">Post a Job</a>
              <a routerLink="/dashboard" class="font-body text-body-md text-light-on-surface-variant hover:text-light-primary">Company Dashboard</a>
              <a routerLink="/applicants" class="font-body text-body-md text-light-on-surface-variant hover:text-light-primary">Applicant Tracking</a>
              <a routerLink="/companies" class="font-body text-body-md text-light-on-surface-variant hover:text-light-primary">Companies</a>
            </div>

            <div class="md:col-span-3 flex flex-col gap-2.5">
              <h3 class="font-title text-title-sm text-deep-navy">Account</h3>
              <a routerLink="/login" class="font-body text-body-md text-light-on-surface-variant hover:text-light-primary">Sign In</a>
              <a routerLink="/register" class="font-body text-body-md text-light-on-surface-variant hover:text-light-primary">Create Account</a>
              <a routerLink="/profile" class="font-body text-body-md text-light-on-surface-variant hover:text-light-primary">Profile</a>
              <a routerLink="/notifications" class="font-body text-body-md text-light-on-surface-variant hover:text-light-primary">Notifications</a>
            </div>
          </div>

          <div class="pt-6 flex flex-col sm:flex-row items-center justify-between gap-gutter-md">
            <p class="font-body text-body-sm text-light-on-surface-variant">© 2026 Job Match Inc. All rights reserved.</p>
            <div class="flex items-center gap-gutter-md">
              <a routerLink="/jobs" class="font-body text-body-sm text-light-on-surface-variant hover:text-light-primary">Browse jobs</a>
              <a routerLink="/companies" class="font-body text-body-sm text-light-on-surface-variant hover:text-light-primary">Companies</a>
              <a routerLink="/" class="font-body text-body-sm text-light-on-surface-variant hover:text-light-primary">Home</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  `,
})
export class PublicShellComponent {
  readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly openMenu = signal<MenuName>(null);
  readonly mobileOpen = signal(false);

  toggleMenu(menu: Exclude<MenuName, null>, event: Event): void {
    event.stopPropagation();
    this.openMenu.update((current) => (current === menu ? null : menu));
  }

  @HostListener('document:click')
  closeMenus(): void {
    this.openMenu.set(null);
  }

  get currentUrl(): string {
    return this.router.url;
  }
}
