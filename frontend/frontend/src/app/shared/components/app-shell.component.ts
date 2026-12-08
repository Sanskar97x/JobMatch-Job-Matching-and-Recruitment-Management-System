import { NgClass } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRouteSnapshot, NavigationEnd, Router, RouterLink, RouterOutlet } from '@angular/router';
import { catchError, filter, forkJoin, of } from 'rxjs';
import { humanizeEnum, UserProfileResponseDto } from '../../core/models/api.models';
import { ProfileApiService } from '../../core/services/api/profile.api';
import { ProfileStateService } from '../../core/services/profile-state.service';
import { SavedJobsApiService } from '../../core/services/api/saved-jobs.api';
import { AuthService } from '../../core/services/auth.service';
import { NotificationStateService } from '../../core/services/notification-state.service';
import { SessionService } from '../../core/services/session.service';
import { ToastService } from '../../core/services/toast.service';
import { initials } from '../utils/format.util';

interface NavLink {
  label: string;
  path: string;
  icon: string;
  count?: number;
}

@Component({
  selector: 'app-shell',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, RouterLink, NgClass],
  template: `
    <div class="min-h-screen flex bg-light-surface">
      <!-- Persistent left sidebar -->
      <aside class="hidden lg:flex w-64 shrink-0 bg-light-surface-container-lowest border-r border-light-outline-variant/60 min-h-screen flex-col justify-between p-gutter-lg">
        <div class="flex flex-col gap-gutter-xl">
          <a routerLink="/dashboard" class="flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded-md">
            <span class="w-9 h-9 rounded-md bg-light-primary flex items-center justify-center text-light-on-primary shadow-sm">
              <span class="material-symbols-outlined text-[20px]" aria-hidden="true">work_history</span>
            </span>
            <span class="font-headline text-title-lg text-deep-navy tracking-tight">Job Match</span>
          </a>

          <nav aria-label="Workspace navigation" class="flex flex-col gap-1.5">
            @for (link of navLinks(); track link.path) {
              <a
                [routerLink]="link.path"
                [attr.aria-current]="isActive(link.path) ? 'page' : null"
                class="flex items-center gap-3 px-3.5 py-2.5 rounded-md font-label text-label-lg transition-colors duration-state-change"
                [ngClass]="linkClass(link.path)"
              >
                <span class="material-symbols-outlined text-[20px] shrink-0" aria-hidden="true">{{ link.icon }}</span>
                <span class="flex-1">{{ link.label }}</span>
                @if (link.path === '/notifications' && unread() > 0) {
                  <span class="inline-flex items-center justify-center min-w-6 h-5 px-1.5 rounded-full bg-light-primary text-light-on-primary font-label text-label-sm tabular-nums">{{ unread() }}</span>
                } @else if (link.count !== undefined && link.count > 0) {
                  <span class="font-mono text-label-md text-light-on-surface-variant tabular-nums">{{ link.count }}</span>
                }
              </a>
            }

            @if (manageLinks().length) {
              <div class="pt-4 mt-2 border-t border-light-outline-variant/50 text-label-sm font-label text-light-outline uppercase tracking-wide">Manage</div>
              @for (link of manageLinks(); track link.path) {
                <a
                  [routerLink]="link.path"
                  [attr.aria-current]="isActive(link.path) ? 'page' : null"
                  class="flex items-center gap-3 px-3.5 py-2.5 rounded-md font-label text-label-lg transition-colors duration-state-change"
                  [ngClass]="linkClass(link.path)"
                >
                  <span class="material-symbols-outlined text-[20px] shrink-0" aria-hidden="true">{{ link.icon }}</span>
                  <span>{{ link.label }}</span>
                </a>
              }
            }
          </nav>
        </div>

        <div class="flex flex-col gap-gutter-sm">
          <div class="rounded-lg bg-light-surface-container-low border border-light-outline-variant/50 p-gutter-md flex flex-col gap-2.5">
            <div class="flex items-center justify-between gap-2">
              <span class="font-title text-title-sm text-deep-navy">{{ session.isCandidate() ? 'Profile Strength' : 'Workspace' }}</span>
              <span class="font-mono text-label-md text-light-primary tabular-nums">{{ session.isCandidate() ? profileStrength() + '%' : 'Ready' }}</span>
            </div>
            <div class="w-full h-2 rounded-full bg-light-surface-variant overflow-hidden">
              <div class="h-full rounded-full bg-light-primary transition-all duration-state-change" [style.width.%]="session.isCandidate() ? profileStrength() : 100"></div>
            </div>
            <p class="font-body text-body-sm text-light-on-surface-variant">
              {{ session.isCandidate() ? strengthHint() : 'Keep your account and company details up to date.' }}
            </p>
            <a routerLink="/profile" class="mt-1 w-full py-2 rounded-md bg-light-surface-container-lowest border border-light-outline-variant text-deep-navy font-label text-label-md hover:bg-lavender-soft transition-colors duration-state-change text-center">
              {{ session.isCandidate() ? (profileStrength() >= 100 ? 'Update Profile' : 'Complete Profile') : 'Open Profile' }}
            </a>
          </div>
          <button type="button" (click)="logout()" class="flex items-center gap-3 px-3.5 py-2 rounded-md text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-deep-navy font-label text-label-lg transition-colors duration-state-change">
            <span class="material-symbols-outlined text-[20px]" aria-hidden="true">logout</span>
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div class="flex-1 flex flex-col min-w-0">
        <!-- Sticky top bar -->
        <header class="sticky top-0 z-20 bg-light-surface-container-lowest border-b border-light-outline-variant/60 px-gutter-md md:px-gutter-xl py-3.5 flex items-center justify-between gap-gutter-md">
          <div class="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Toggle navigation"
              [attr.aria-expanded]="mobileOpen()"
              (click)="mobileOpen.set(!mobileOpen())"
              class="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-md border border-light-outline-variant text-deep-navy hover:bg-light-surface-container-low"
            >
              <span class="material-symbols-outlined text-[22px]" aria-hidden="true">{{ mobileOpen() ? 'close' : 'menu' }}</span>
            </button>
            <div class="min-w-0">
              <h1 class="font-headline text-headline-sm text-deep-navy truncate">{{ session.isCandidate() ? 'Candidate Dashboard' : title() }}</h1>
              <p class="hidden sm:block font-body text-body-sm text-light-on-surface-variant">Job Match workspace</p>
            </div>
          </div>

          <div class="flex items-center gap-gutter-md">
            <form role="search" (submit)="searchJobs(topSearch.value, $event)" class="hidden md:flex items-center gap-2 bg-light-surface border border-light-outline-variant/70 rounded-md px-3 py-1.5 w-64 focus-within:border-light-primary">
              <span class="material-symbols-outlined text-[18px] text-light-outline" aria-hidden="true">search</span>
              <input #topSearch type="search" aria-label="Search roles or companies" placeholder="Search roles..." class="w-full border-0 bg-transparent p-0 text-body-sm text-deep-navy placeholder:text-light-outline focus:ring-0 focus:outline-none">
            </form>

            <a routerLink="/notifications" type="button" aria-label="Notifications" class="relative w-10 h-10 rounded-full border border-light-outline-variant/60 bg-light-surface-container-lowest flex items-center justify-center text-light-on-surface-variant hover:bg-lavender-soft hover:text-deep-navy transition-colors duration-state-change">
              <span class="material-symbols-outlined text-[20px]" aria-hidden="true">notifications</span>
              @if (unread() > 0) {
                <span class="absolute top-2 right-2.5 w-2 h-2 rounded-full bg-light-primary"></span>
              }
            </a>

            <a routerLink="/profile" class="flex items-center gap-2.5 pl-2 border-l border-light-outline-variant/50">
              <span class="w-9 h-9 rounded-full bg-deep-navy text-light-on-primary flex items-center justify-center font-headline text-label-lg">{{ userInitials() }}</span>
              <span class="hidden sm:block">
                <span class="block font-title text-title-sm text-deep-navy">{{ displayName() }}</span>
                <span class="block font-body text-body-sm text-light-on-surface-variant">{{ roleLabel() }}</span>
              </span>
            </a>
          </div>
        </header>

        <!-- Mobile nav drawer -->
        @if (mobileOpen()) {
          <div class="lg:hidden bg-light-surface-container-lowest border-b border-light-outline-variant/60 px-gutter-md py-gutter-md">
            <nav class="flex flex-col gap-1" aria-label="Mobile workspace navigation">
              @for (link of navLinks(); track link.path) {
                <a [routerLink]="link.path" (click)="mobileOpen.set(false)" class="flex items-center gap-3 px-3 py-2 rounded-md font-label text-label-lg" [class.bg-lavender-soft]="isActive(link.path)" [class.text-deep-navy]="isActive(link.path)" [class.text-light-on-surface-variant]="!isActive(link.path)">
                  <span class="material-symbols-outlined text-[20px]" aria-hidden="true">{{ link.icon }}</span>
                  <span>{{ link.label }}</span>
                  @if (link.count !== undefined && link.count > 0) { <span class="font-mono text-label-sm ml-auto">{{ link.count }}</span> }
                </a>
              }
              @for (link of manageLinks(); track link.path) {
                <a [routerLink]="link.path" (click)="mobileOpen.set(false)" class="flex items-center gap-3 px-3 py-2 rounded-md font-label text-label-lg text-light-on-surface-variant" [class.bg-lavender-soft]="isActive(link.path)" [class.text-deep-navy]="isActive(link.path)">
                  <span class="material-symbols-outlined text-[20px]" aria-hidden="true">{{ link.icon }}</span>
                  <span>{{ link.label }}</span>
                </a>
              }
              <button type="button" (click)="mobileOpen.set(false); logout()" class="flex items-center gap-3 px-3 py-2 rounded-md font-label text-label-lg text-light-on-surface-variant text-left">
                <span class="material-symbols-outlined text-[20px]" aria-hidden="true">logout</span>
                <span>Sign out</span>
              </button>
            </nav>
          </div>
        }

        <main class="flex-1 min-w-0"><router-outlet /></main>
      </div>
    </div>
  `,
})
export class AppShellComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly session = inject(SessionService);
  private readonly auth = inject(AuthService);
  private readonly notifications = inject(NotificationStateService);
  private readonly toasts = inject(ToastService);
  private readonly savedApi = inject(SavedJobsApiService);
  private readonly profileApi = inject(ProfileApiService);
  private readonly profileState = inject(ProfileStateService);

  readonly unread = this.notifications.unreadCount;
  readonly title = signal('Overview');
  readonly mobileOpen = signal(false);
  readonly savedCount = signal(0);
  private readonly profile = this.profileState.profile;
  private readonly currentUrl = signal('');

  readonly userInitials = computed(() => initials(this.session.user()?.fullname));
  readonly displayName = computed(() => this.profile()?.fullname || this.session.user()?.fullname || 'Your account');
  readonly roleLabel = computed(() => humanizeEnum(this.session.user()?.role || 'Signed in'));

  readonly profileStrength = computed(() => {
    const profile = this.profile();
    if (!profile) return 0;
    let value = 0;
    if (profile.resumeUrl) value += 30;
    if ((profile.skills?.length ?? 0) >= 3) value += 25;
    if ((profile.experiences?.length ?? 0) >= 1) value += 25;
    if (profile.bio || (profile.educations?.length ?? 0) >= 1) value += 20;
    return value;
  });

  readonly strengthHint = computed(() => {
    const profile = this.profile();
    if (!profile) return 'Add your details to strengthen your profile.';
    const missing: string[] = [];
    if (!profile.resumeUrl) missing.push('a resume');
    if ((profile.skills?.length ?? 0) < 3) missing.push('at least three skills');
    if ((profile.experiences?.length ?? 0) < 1) missing.push('an experience entry');
    if (!profile.bio && (profile.educations?.length ?? 0) < 1) missing.push('a bio or education');
    return missing.length ? `Add ${missing[0]} to reach 100% visibility.` : 'Your profile is complete.';
  });

  readonly navLinks = computed<NavLink[]>(() => {
    const links: NavLink[] = [
      { label: 'Overview', path: '/dashboard', icon: 'dashboard' },
      { label: 'Job Search', path: '/jobs', icon: 'search' },
    ];
    if (this.session.isCandidate()) {
      links.push(
        { label: 'My Applications', path: '/applications', icon: 'assignment' },
        { label: 'Saved Jobs', path: '/saved-jobs', icon: 'bookmark', count: this.savedCount() },
        { label: 'Profile & Resume', path: '/profile', icon: 'person' },
      );
    } else if (this.session.isEmployer()) {
      links.push(
        { label: 'Companies', path: '/companies', icon: 'business' },
        { label: 'Applicants', path: '/applicants', icon: 'group' },
        { label: 'Find candidates', path: '/matches/candidates', icon: 'psychology' },
      );
    }
    links.push({ label: 'Notifications', path: '/notifications', icon: 'notifications' });
    return links;
  });

  readonly manageLinks = computed<NavLink[]>(() => {
    if (!this.session.isAdmin()) return [];
    return [{ label: 'Verification', path: '/admin/verification', icon: 'verified_user' }];
  });

  ngOnInit(): void {
    this.setFromRouter(this.router.routerState.snapshot.root);
    this.currentUrl.set(this.router.url);
    this.notifications.refresh();

    if (this.session.isCandidate()) {
      forkJoin({
        saved: this.savedApi.list(1, 1).pipe(catchError(() => of(null))),
        profile: this.profileApi.get().pipe(catchError(() => of(null as UserProfileResponseDto | null))),
      }).subscribe(({ saved, profile }) => {
        this.savedCount.set(saved?.totalCount ?? 0);
        if (profile) this.profileState.set(profile);
      });
    }

    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.currentUrl.set(event.urlAfterRedirects);
        this.setFromRouter(this.router.routerState.snapshot.root);
        this.notifications.refresh();
      });
  }

  searchJobs(value: string, event: Event): void {
    event.preventDefault();
    const keyword = value.trim();
    void this.router.navigate(['/jobs'], { queryParams: { keyword: keyword || undefined } });
  }

  linkClass(path: string): Record<string, boolean> {
    const active = this.isActive(path);
    return {
      'bg-lavender-soft': active,
      border: active,
      'border-lavender-border': active,
      'text-deep-navy': active,
      'text-light-on-surface-variant': !active,
      'hover:bg-light-surface-container-low': !active,
      'hover:text-deep-navy': !active,
    };
  }

  isActive(path: string): boolean {
    const url = this.currentUrl();
    if (path === '/dashboard') return url === '/dashboard' || url === '/';
    if (path === '/jobs') return url === '/jobs' || url.startsWith('/jobs/');
    return url.startsWith(path);
  }

  logout(): void {
    this.auth.logout().subscribe(() => {
      this.notifications.set(0);
      void this.router.navigate(['/login']);
      this.toasts.info('Signed out', 'Your session has been ended.');
    });
  }

  private setFromRouter(snapshot: ActivatedRouteSnapshot): void {
    let node = snapshot;
    while (node.firstChild) node = node.firstChild;
    const routeTitle = node.data['title'] as string | undefined;
    this.title.set(routeTitle ?? 'Overview');
  }
}
