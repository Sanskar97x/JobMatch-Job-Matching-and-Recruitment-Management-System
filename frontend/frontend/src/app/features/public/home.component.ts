import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, Observable, of } from 'rxjs';
import {
  CompanyListDto,
  JobListDto,
  humanizeEnum,
} from '../../core/models/api.models';
import { CompaniesApiService } from '../../core/services/api/companies.api';
import { JobsApiService } from '../../core/services/api/jobs.api';
import { SavedJobsApiService } from '../../core/services/api/saved-jobs.api';
import { SessionService } from '../../core/services/session.service';
import { ToastService } from '../../core/services/toast.service';
import { UiIconComponent } from '../../shared/components/ui-icon.component';
import { formatSalaryRange } from '../../shared/utils/format.util';

@Component({
  selector: 'app-home',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <main class="bg-light-surface">
      <!-- Hero -->
      <section class="bg-gradient-to-b from-light-surface-container-lowest via-light-surface to-light-surface border-b border-light-outline-variant/40">
        <div class="max-w-7xl mx-auto px-gutter-md md:px-gutter-lg py-12 md:py-20">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
            <div class="lg:col-span-7 flex flex-col gap-gutter-lg">
              <div class="inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-full bg-lavender-soft border border-lavender-border">
                <span class="material-symbols-outlined text-[16px] text-light-tertiary" aria-hidden="true">auto_awesome</span>
                <span class="font-label text-label-md text-light-tertiary">Skills-first hiring with transparent pay</span>
              </div>

              <h1 class="font-display text-display-lg-mobile md:text-display-lg text-deep-navy text-balance">
                Find the Job That Matches Your Ambition.
              </h1>

              <p class="font-body text-body-lg text-light-on-surface-variant max-w-prose text-pretty">
                Search live openings, see how your skills line up before you apply, and keep every application in one place.
              </p>

              <form class="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-2 shadow-md grid grid-cols-1 md:grid-cols-12 gap-2" [formGroup]="form" (ngSubmit)="search()" role="search">
                <div class="md:col-span-4 flex items-center gap-2 px-3 py-2 border-b md:border-b-0 md:border-r border-light-outline-variant/60">
                  <span class="material-symbols-outlined text-[20px] text-light-primary shrink-0" aria-hidden="true">search</span>
                  <input type="search" formControlName="keyword" aria-label="Job title or keyword" placeholder="Job title or keyword" class="w-full border-0 bg-transparent p-0 text-body-md text-deep-navy placeholder:text-light-outline focus:ring-0 focus:outline-none">
                </div>
                <div class="md:col-span-3 flex items-center gap-2 px-3 py-2 border-b md:border-b-0 md:border-r border-light-outline-variant/60">
                  <span class="material-symbols-outlined text-[20px] text-light-tertiary shrink-0" aria-hidden="true">bolt</span>
                  <input type="text" formControlName="skills" aria-label="Skills" placeholder="Skills (e.g. Angular)" class="w-full border-0 bg-transparent p-0 text-body-md text-deep-navy placeholder:text-light-outline focus:ring-0 focus:outline-none">
                </div>
                <div class="md:col-span-3 flex items-center gap-2 px-3 py-2">
                  <span class="material-symbols-outlined text-[20px] text-light-outline shrink-0" aria-hidden="true">location_on</span>
                  <input type="text" formControlName="location" aria-label="Location" placeholder="City or Remote" class="w-full border-0 bg-transparent p-0 text-body-md text-deep-navy placeholder:text-light-outline focus:ring-0 focus:outline-none">
                </div>
                <div class="md:col-span-2 flex">
                  <button type="submit" class="w-full px-4 py-3 rounded-lg bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change">
                    Search
                  </button>
                </div>
              </form>

              <div class="flex flex-wrap items-center gap-gutter-sm">
                <span class="font-label text-label-sm text-light-on-surface-variant">Popular:</span>
                <a routerLink="/jobs" [queryParams]="{ isRemote: true }" class="px-3 py-1 rounded-full bg-light-surface-container-low hover:bg-lavender-soft text-deep-navy font-label text-label-md transition-colors duration-state-change">Remote</a>
                <a routerLink="/jobs" [queryParams]="{ keyword: 'Design' }" class="px-3 py-1 rounded-full bg-light-surface-container-low hover:bg-lavender-soft text-deep-navy font-label text-label-md transition-colors duration-state-change">Product Design</a>
                <a routerLink="/jobs" [queryParams]="{ keyword: 'TypeScript' }" class="px-3 py-1 rounded-full bg-light-surface-container-low hover:bg-lavender-soft text-deep-navy font-label text-label-md transition-colors duration-state-change">TypeScript</a>
                <a routerLink="/jobs" [queryParams]="{ keyword: 'Engineer' }" class="px-3 py-1 rounded-full bg-light-surface-container-low hover:bg-lavender-soft text-deep-navy font-label text-label-md transition-colors duration-state-change">Staff Engineer</a>
              </div>
            </div>

            <div class="lg:col-span-5">
              <div class="relative rounded-xl bg-lavender-soft/70 border border-lavender-border p-3 shadow-sm">
                <img
                  src="https://lh3.googleusercontent.com/aida/ALJJyrADI8m_Qoqvt8nAUpmmUkN8iRb_prhFH1wSzfE_FqY3paK3PLQoC1euzH51W3xKMMzKUNIuyxaalG7HRDDogWgC3mxdUuTlXnwbc3H4A-y3l1Y4AXGqUHI5S5bYb3ragnUeFIBzP7y8Up3qZgQRwrgVkb6FqxCFxZQ7x-NeEGNiyq2NCgslUWxLjuskK79RXuvoX4YB1d62_N8gZZjimFuGfwX6hJammU4M0vLbHpU0OejrB7P5K4GXsOGvs1cwZ4I"
                  alt="Product designer and software engineer collaborating in a sunlit modern studio"
                  class="w-full aspect-[4/3] object-cover rounded-lg"
                >
                <div class="mt-3 bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-gutter-md flex items-center justify-between gap-gutter-md shadow-sm">
                  <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-full bg-light-success-container text-light-on-success-container flex items-center justify-center">
                      <span class="material-symbols-outlined text-[20px]" aria-hidden="true">verified</span>
                    </div>
                    <div>
                      <p class="font-title text-title-sm text-deep-navy">Know your fit</p>
                      <p class="font-body text-body-sm text-light-on-surface-variant">Skill overlap before you apply</p>
                    </div>
                  </div>
                  <span class="font-mono text-mono-md text-light-primary tabular-nums">0–100%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- Statistics -->
      <section class="bg-light-surface-container-lowest border-b border-light-outline-variant/40">
        <div class="max-w-7xl mx-auto px-gutter-md md:px-gutter-lg py-10">
          <div class="grid grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
            <div class="flex flex-col gap-1">
              <span class="font-headline text-headline-lg-mobile md:text-headline-lg text-deep-navy tabular-nums">{{ formatCount(jobCount()) }}</span>
              <span class="font-body text-body-md text-light-on-surface-variant">Open roles indexed</span>
            </div>
            <div class="flex flex-col gap-1">
              <span class="font-headline text-headline-lg-mobile md:text-headline-lg text-deep-navy tabular-nums">{{ formatCount(companyCount()) }}</span>
              <span class="font-body text-body-md text-light-on-surface-variant">Companies hiring</span>
            </div>
            <div class="flex flex-col gap-1">
              <span class="font-headline text-headline-lg-mobile md:text-headline-lg text-deep-navy tabular-nums">0–100%</span>
              <span class="font-body text-body-md text-light-on-surface-variant">Transparent skill match</span>
            </div>
            <div class="flex flex-col gap-1">
              <span class="font-headline text-headline-lg-mobile md:text-headline-lg text-light-primary tabular-nums">Live</span>
              <span class="font-body text-body-md text-light-on-surface-variant">Application status updates</span>
            </div>
          </div>
        </div>
      </section>

      <!-- Featured jobs -->
      <section id="featured-jobs" class="py-14 md:py-20 scroll-mt-20">
        <div class="max-w-7xl mx-auto px-gutter-md md:px-gutter-lg flex flex-col gap-gutter-xl">
          <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
            <div class="flex flex-col gap-2">
              <h2 class="font-headline text-headline-lg-mobile md:text-headline-lg text-deep-navy">Featured Job Listings</h2>
              <p class="font-body text-body-lg text-light-on-surface-variant">Live roles from teams hiring right now.</p>
            </div>
            <a routerLink="/jobs" class="self-start sm:self-auto inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md text-light-primary font-label text-label-lg hover:bg-lavender-soft transition-colors duration-state-change">
              Browse all jobs <span class="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
            </a>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
            @for (job of featuredJobs(); track job.jobId) {
              <article class="h-full bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-gutter-lg shadow-sm hover:shadow-md hover:border-light-primary/40 transition-all duration-state-change flex flex-col justify-between gap-gutter-md">
                <header class="flex items-start justify-between gap-gutter-md">
                  <a [routerLink]="['/jobs', job.jobId]" class="flex items-center gap-gutter-md min-w-0">
                    <span class="w-12 h-12 rounded-md bg-deep-navy text-light-on-primary flex items-center justify-center font-headline text-title-lg shrink-0">
                      {{ initial(job.companyName) }}
                    </span>
                    <span class="min-w-0">
                      <span class="block font-headline text-title-lg text-deep-navy truncate">{{ job.jobTitle || 'Untitled role' }}</span>
                      <span class="block text-body-sm text-light-on-surface-variant truncate">{{ job.companyName || 'Company' }} · {{ job.jobLocation || 'Location not set' }}</span>
                    </span>
                  </a>
                  <button
                    type="button"
                    (click)="toggleSave(job)"
                    [attr.aria-label]="isSaved(job.jobId) ? 'Remove saved job' : 'Save job'"
                    class="save-job-btn w-9 h-9 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-lavender-soft hover:text-light-primary transition-colors duration-state-change"
                    [class.text-light-primary]="isSaved(job.jobId)"
                    [class.bg-lavender-soft]="isSaved(job.jobId)"
                  >
                    <span class="material-symbols-outlined text-[20px]" aria-hidden="true">{{ isSaved(job.jobId) ? 'bookmark_added' : 'bookmark' }}</span>
                  </button>
                </header>
                <div class="flex flex-wrap items-center gap-gutter-sm">
                  <span class="px-3 py-1 rounded-full bg-lavender-soft text-light-tertiary text-label-md font-label">{{ humanize(job.jobType) }}</span>
                  <span class="px-3 py-1 rounded-full bg-light-surface-container-low text-light-on-surface-variant text-label-md font-label">{{ humanize(job.jobPosition) }}</span>
                  @if (job.isRemote) {
                    <span class="px-3 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container text-label-md font-label">Remote</span>
                  }
                </div>
                <footer class="pt-gutter-md border-t border-light-outline-variant/40 flex items-center justify-between gap-gutter-md">
                  <span class="font-mono text-mono-md text-deep-navy tabular-nums">{{ salary(job) }}</span>
                  <button type="button" (click)="applyFor(job)" class="px-4 py-2 rounded-md bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-state-change">
                    Apply Now
                  </button>
                </footer>
              </article>
            } @empty {
              <div class="col-span-full rounded-lg border border-dashed border-light-outline-variant bg-light-surface-container-low p-gutter-lg text-body-md text-light-on-surface-variant">
                No roles are available right now. <a routerLink="/jobs" class="text-light-primary font-semibold">Check back soon</a>.
              </div>
            }
          </div>
        </div>
      </section>

      <!-- Categories -->
      <section id="categories" class="bg-light-surface-container-low/70 py-14 md:py-20 border-y border-light-outline-variant/40 scroll-mt-20">
        <div class="max-w-7xl mx-auto px-gutter-md md:px-gutter-lg flex flex-col gap-gutter-xl">
          <div class="flex flex-col gap-2">
            <h2 class="font-headline text-headline-lg-mobile md:text-headline-lg text-deep-navy">Popular Job Categories</h2>
            <p class="font-body text-body-lg text-light-on-surface-variant">Browse open roles by craft and specialization.</p>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
            @for (category of categories; track category.label) {
              <a routerLink="/jobs" [queryParams]="category.query" class="h-full bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-gutter-lg hover:border-light-primary hover:shadow-sm transition-all duration-state-change flex items-center justify-between gap-gutter-md">
                <span class="flex items-center gap-gutter-md">
                  <span class="w-11 h-11 rounded-md bg-lavender-soft text-light-tertiary flex items-center justify-center shrink-0">
                    <span class="material-symbols-outlined text-[22px]" aria-hidden="true">{{ category.icon }}</span>
                  </span>
                  <span>
                    <span class="block font-title text-title-md text-deep-navy">{{ category.label }}</span>
                    <span class="block text-body-sm text-light-on-surface-variant">{{ category.hint }}</span>
                  </span>
                </span>
                <span class="material-symbols-outlined text-light-outline text-[20px]" aria-hidden="true">arrow_forward</span>
              </a>
            }
          </div>
        </div>
      </section>

      <!-- How it works -->
      <section id="how-it-works" class="py-14 md:py-20 scroll-mt-20">
        <div class="max-w-7xl mx-auto px-gutter-md md:px-gutter-lg flex flex-col gap-gutter-xl">
          <div class="max-w-2xl flex flex-col gap-2">
            <h2 class="font-headline text-headline-lg-mobile md:text-headline-lg text-deep-navy">How Job Match Works</h2>
            <p class="font-body text-body-lg text-light-on-surface-variant">From profile setup to offer stage, every step is built for speed and transparency.</p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-gutter-xl">
            <div class="flex flex-col gap-gutter-md">
              <div class="w-12 h-12 rounded-lg bg-light-primary text-light-on-primary flex items-center justify-center shadow-sm">
                <span class="material-symbols-outlined text-[24px]" aria-hidden="true">person_check</span>
              </div>
              <h3 class="font-headline text-headline-sm text-deep-navy">Build your skill profile</h3>
              <p class="font-body text-body-md text-light-on-surface-variant">Add skills, education and experience. Upload a resume once and your experience is calculated from the roles you enter.</p>
            </div>
            <div class="flex flex-col gap-gutter-md">
              <div class="w-12 h-12 rounded-lg bg-lavender-soft border border-lavender-border text-light-tertiary flex items-center justify-center">
                <span class="material-symbols-outlined text-[24px]" aria-hidden="true">tune</span>
              </div>
              <h3 class="font-headline text-headline-sm text-deep-navy">See your match</h3>
              <p class="font-body text-body-md text-light-on-surface-variant">Recommended jobs compare your skills with each role's requirements and show the overlap and gaps.</p>
            </div>
            <div class="flex flex-col gap-gutter-md">
              <div class="w-12 h-12 rounded-lg bg-light-surface-container-low border border-light-outline-variant/60 text-deep-navy flex items-center justify-center">
                <span class="material-symbols-outlined text-[24px]" aria-hidden="true">track_changes</span>
              </div>
              <h3 class="font-headline text-headline-sm text-deep-navy">Apply and track</h3>
              <p class="font-body text-body-md text-light-on-surface-variant">Submit your application and follow status changes from the backend in one place.</p>
            </div>
          </div>
        </div>
      </section>

      <!-- Companies -->
      <section id="companies" class="bg-light-surface-container-low/70 py-14 md:py-20 border-t border-light-outline-variant/40 scroll-mt-20">
        <div class="max-w-7xl mx-auto px-gutter-md md:px-gutter-lg flex flex-col gap-gutter-xl">
          <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
            <div class="flex flex-col gap-2">
              <h2 class="font-headline text-headline-lg-mobile md:text-headline-lg text-deep-navy">Companies Hiring</h2>
              <p class="font-body text-body-lg text-light-on-surface-variant">Organizations with open roles in the catalogue.</p>
            </div>
            <a routerLink="/companies" class="self-start sm:self-auto inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md text-light-primary font-label text-label-lg hover:bg-lavender-soft transition-colors duration-state-change">
              View all companies <span class="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
            </a>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg items-stretch">
            @for (company of companies(); track company.id) {
              <a [routerLink]="['/companies', company.id]" class="h-full bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md hover:border-light-primary transition-all duration-state-change">
                <div class="flex items-start justify-between gap-gutter-sm">
                  <span class="w-11 h-11 rounded-md bg-royal-blue text-light-on-primary flex items-center justify-center font-headline text-title-lg">{{ initial(company.companyName) }}</span>
                  <span class="px-3 py-1 rounded-full bg-lavender-soft text-light-tertiary text-label-md font-label tabular-nums">{{ company.activeJobCount }} open</span>
                </div>
                <div>
                  <h3 class="font-headline text-title-lg text-deep-navy">{{ company.companyName }}</h3>
                  <p class="text-body-sm text-light-on-surface-variant mb-2">{{ company.industry || 'Industry not set' }} · {{ company.location || 'Location not set' }}</p>
                  <p class="text-body-md text-light-on-surface-variant">{{ company.companySize || 'View open roles' }}</p>
                </div>
              </a>
            } @empty {
              <div class="col-span-full rounded-lg border border-dashed border-light-outline-variant bg-light-surface p-gutter-lg text-body-md text-light-on-surface-variant">
                Company profiles will appear here once they are added.
              </div>
            }
          </div>
        </div>
      </section>

      <!-- Call to action -->
      <section class="py-14 md:py-20">
        <div class="max-w-7xl mx-auto px-gutter-md md:px-gutter-lg">
          <div class="rounded-xl bg-deep-navy text-light-on-primary p-8 md:p-14 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-gutter-xl shadow-md">
            <div class="max-w-2xl flex flex-col gap-3">
              <h2 class="font-display text-display-md-mobile md:text-display-md text-light-on-primary text-balance">
                Ready for Your Next Career Move?
              </h2>
              <p class="font-body text-body-lg text-light-inverse-on-surface/90 text-pretty">
                Build a profile that shows your skills, or publish your open roles to reach candidates looking for their next step.
              </p>
            </div>
            <div class="flex flex-wrap items-center gap-gutter-md shrink-0">
              <a routerLink="/register" [queryParams]="{ role: 'Candidate' }" class="px-6 py-3.5 rounded-md bg-royal-blue text-light-on-primary font-label text-label-lg hover:bg-light-primary transition-colors duration-state-change shadow-sm">
                Create Candidate Profile
              </a>
              <a routerLink="/register" [queryParams]="{ role: 'Employee' }" class="px-6 py-3.5 rounded-md bg-light-surface-container-lowest text-deep-navy font-label text-label-lg hover:bg-lavender-soft transition-colors duration-state-change">
                Hire Talent
              </a>
            </div>
          </div>
        </div>
      </section>
    </main>
  `,
})
export class HomeComponent implements OnInit {
  private readonly jobsApi = inject(JobsApiService);
  private readonly companiesApi = inject(CompaniesApiService);
  private readonly savedApi = inject(SavedJobsApiService);
  readonly session = inject(SessionService);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly jobCount = signal(0);
  readonly companyCount = signal(0);
  readonly featuredJobs = signal<JobListDto[]>([]);
  readonly companies = signal<CompanyListDto[]>([]);
  readonly savedIds = signal<Set<string>>(new Set());

  readonly form = this.fb.group({
    keyword: [''],
    skills: [''],
    location: [''],
  });

  readonly categories = [
    { label: 'Engineering', hint: 'Search engineering roles', icon: 'code', query: { keyword: 'Engineer' } },
    { label: 'Product Design', hint: 'Search design roles', icon: 'palette', query: { keyword: 'Design' } },
    { label: 'Data & AI', hint: 'Search data roles', icon: 'query_stats', query: { keyword: 'Data' } },
    { label: 'Product Mgmt', hint: 'Search product roles', icon: 'inventory_2', query: { keyword: 'Product' } },
  ];

  readonly humanize = humanizeEnum;

  salary(job: JobListDto): string {
    return formatSalaryRange(job.jobMinSalary, job.jobMaxSalary, job.salaryCurrency);
  }

  ngOnInit(): void {
    this.jobsApi
      .search({ page: 1, pageSize: 6 })
      .pipe(catchError(() => of(null)))
      .subscribe((result) => {
        this.jobCount.set(result?.totalCount ?? 0);
        this.featuredJobs.set(result?.jobs ?? []);
        this.loadSavedIds();
      });

    this.companiesApi
      .search({ verifiedOnly: false, page: 1, pageSize: 4 })
      .pipe(catchError(() => of(null)))
      .subscribe((result) => {
        this.companyCount.set(result?.totalCount ?? 0);
        this.companies.set(result?.items ?? []);
      });
  }

  search(): void {
    const value = this.form.getRawValue();
    const keyword = [value.keyword, value.skills].filter(Boolean).join(' ').trim();
    void this.router.navigate(['/jobs'], {
      queryParams: { keyword: keyword || undefined, location: value.location || undefined },
    });
  }

  applyFor(job: JobListDto): void {
    if (!this.session.isAuthenticated()) {
      void this.router.navigate(['/login'], {
        queryParams: { returnUrl: `/jobs/${job.jobId}#apply` },
      });
      return;
    }
    if (!this.session.isCandidate()) {
      this.toasts.error('Only candidate accounts can apply to jobs.');
      return;
    }
    void this.router.navigate(['/jobs', job.jobId], { fragment: 'apply' });
  }

  toggleSave(job: JobListDto): void {
    if (!this.session.isAuthenticated()) {
      void this.router.navigate(['/login'], {
        queryParams: { returnUrl: `/jobs/${job.jobId}` },
      });
      return;
    }
    if (!this.session.isCandidate()) {
      this.toasts.error('Only candidate accounts can save jobs.');
      return;
    }

    const wasSaved = this.isSaved(job.jobId);
    const request: Observable<unknown> = wasSaved ? this.savedApi.remove(job.jobId) : this.savedApi.save(job.jobId);
    request.subscribe({
      next: () => {
        this.savedIds.update((ids) => {
          const next = new Set(ids);
          if (wasSaved) next.delete(job.jobId);
          else next.add(job.jobId);
          return next;
        });
        this.toasts.success(wasSaved ? 'Removed from saved jobs' : 'Job saved');
      },
      error: () => undefined,
    });
  }

  isSaved(jobId: string): boolean {
    return this.savedIds().has(jobId);
  }

  initial(name?: string | null): string {
    return (name ?? '?').trim().charAt(0).toUpperCase() || '?';
  }

  formatCount(value: number): string {
    return value.toLocaleString('en-US');
  }

  private loadSavedIds(): void {
    if (!this.session.isAuthenticated() || !this.session.isCandidate()) return;
    this.savedApi
      .ids()
      .pipe(catchError(() => of<string[]>([])))
      .subscribe((ids) => this.savedIds.set(new Set(ids)));
  }
}

@Component({
  selector: 'app-not-found',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiIconComponent, RouterLink],
  template: `
    <section class="min-h-[55vh] flex flex-col items-center justify-center gap-4 px-gutter-md text-center">
      <span class="w-16 h-16 rounded-full bg-light-surface-container-low border border-light-outline-variant flex items-center justify-center text-light-primary">
        <app-icon name="search" [size]="26" />
      </span>
      <h1 class="font-display text-display-md-mobile md:text-display-md text-deep-navy">That page isn't here</h1>
      <p class="font-body text-body-lg text-light-on-surface-variant">The link may be outdated, or the item may have been removed.</p>
      <div class="flex flex-wrap items-center justify-center gap-gutter-sm">
        <a class="px-5 py-2.5 rounded-md bg-light-primary text-light-on-primary font-label text-label-lg" routerLink="/">Back to home</a>
        <a class="px-5 py-2.5 rounded-md border border-light-outline-variant text-deep-navy font-label text-label-lg hover:bg-light-surface-container-low" routerLink="/jobs">Browse jobs</a>
      </div>
    </section>
  `,
})
export class NotFoundComponent {}
