import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, Observable, of } from 'rxjs';
import {
  JOB_POSITIONS,
  JOB_TYPES,
  JobFilterResponseDto,
  JobListDto,
  JobMatchResultDto,
  humanizeEnum,
} from '../../core/models/api.models';
import { SessionService } from '../../core/services/session.service';
import { ToastService } from '../../core/services/toast.service';
import { JobsApiService } from '../../core/services/api/jobs.api';
import { SavedJobsApiService } from '../../core/services/api/saved-jobs.api';
import { MatchingApiService } from '../../core/services/api/matching.api';
import { EmptyStateComponent, PageHeaderComponent, PaginationComponent } from '../../shared/components/ui.components';
import { UiIconComponent } from '../../shared/components/ui-icon.component';
import { formatDate, formatSalaryRange } from '../../shared/utils/format.util';

@Component({
  selector: 'app-jobs-browser',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    UiIconComponent,
    PageHeaderComponent,
    EmptyStateComponent,
    PaginationComponent,
  ],
  template: `
    <app-page-header title="Browse jobs" subtitle="Search the live job catalogue and see where your skills line up.">
      @if (session.isEmployee()) {
        <a class="btn btn--primary" routerLink="/jobs/new"><app-icon name="plus" [size]="16" /> Post a job</a>
      }
    </app-page-header>

    <form class="filters" [formGroup]="form" (ngSubmit)="applyFilters()">
      <label class="field form-grid--full">
        <span class="field__label">Keyword</span>
        <input class="input" formControlName="keyword" placeholder="Job title, skill, description" />
      </label>
      <label class="field">
        <span class="field__label">Location</span>
        <input class="input" formControlName="location" placeholder="City or region" />
      </label>
      <label class="field">
        <span class="field__label">Job type</span>
        <select class="select" formControlName="jobType">
          <option value="">Any type</option>
          @for (type of jobTypes; track type) { <option [value]="type">{{ humanize(type) }}</option> }
        </select>
      </label>
      <label class="field">
        <span class="field__label">Position</span>
        <select class="select" formControlName="jobPosition">
          <option value="">Any level</option>
          @for (position of positions; track position) { <option [value]="position">{{ humanize(position) }}</option> }
        </select>
      </label>
      <label class="field">
        <span class="field__label">Min salary</span>
        <input class="input" type="number" min="0" formControlName="minSalary" placeholder="0" />
      </label>
      <label class="field">
        <span class="field__label">Max experience</span>
        <input class="input" type="number" min="0" formControlName="maxExperience" placeholder="Any" />
      </label>
      <label class="checkbox-field">
        <input type="checkbox" formControlName="isRemote" />
        <span>Remote only</span>
      </label>
      <div class="row">
        <button class="btn btn--primary" type="submit"><app-icon name="filter" [size]="15" /> Apply</button>
        <button class="btn btn--ghost" type="button" (click)="reset()">Reset</button>
      </div>
    </form>

    <section class="panel" style="margin-top: 1rem">
      <div class="panel__head">
        <strong>{{ result()?.totalCount ?? 0 }} open roles</strong>
        @if (loading()) { <span class="muted">Loading…</span> }
      </div>

      @if (result(); as data) {
        @if (data.jobs.length) {
          <div class="data-list">
            @for (job of data.jobs; track job.jobId) {
              <div class="data-row">
                <a class="data-row__main" [routerLink]="['/jobs', job.jobId]">
                  <span class="data-row__title">{{ job.jobTitle || 'Untitled role' }}</span>
                  <span class="data-row__meta">
                    <span><app-icon name="building" [size]="13" /> {{ job.companyName || 'Company' }}</span>
                    <span><app-icon name="location" [size]="13" /> {{ job.jobLocation || 'Location not set' }}</span>
                    <span class="mono">{{ formatSalary(job) }}</span>
                    <span>Apply by {{ formatDate(job.applicationDeadline) }}</span>
                  </span>
                  <span class="row" style="margin-top: 0.3rem">
                    <span class="chip">{{ humanize(job.jobType) }}</span>
                    <span class="chip">{{ humanize(job.jobPosition) }}</span>
                    @if (job.isRemote) { <span class="chip chip--teal">Remote</span> }
                    @if (matchFor(job.jobId); as match) {
                      <span class="chip chip--match mono">{{ match.matchPercentage }}% match</span>
                    }
                  </span>
                </a>
                <div class="data-row__actions">
                  @if (session.isCandidate()) {
                    <button
                      type="button"
                      class="btn btn--ghost btn--small"
                      (click)="toggleSave(job.jobId)"
                      [attr.aria-label]="isSaved(job.jobId) ? 'Remove saved job' : 'Save job'"
                    >
                      <app-icon [name]="isSaved(job.jobId) ? 'check' : 'bookmark'" [size]="15" />
                    </button>
                  }
                  <button type="button" class="btn btn--primary btn--small" (click)="applyFor(job)">Apply</button>
                  <a class="btn btn--ghost btn--small" [routerLink]="['/jobs', job.jobId]">View</a>
                </div>
              </div>
            }
          </div>
          <app-pagination
            [page]="page()"
            [pageSize]="data.pageSize"
            [totalCount]="data.totalCount"
            (pageChange)="goToPage($event)"
          />
        } @else {
          <app-empty-state title="No jobs match those filters" message="Try a broader keyword or clear the filters." icon="search">
            <button type="button" class="btn btn--ghost" (click)="reset()">Clear filters</button>
          </app-empty-state>
        }
      } @else if (!loading()) {
        <app-empty-state title="The job catalogue is unavailable" message="Check that the API is running, then try again." icon="briefcase" />
      }
    </section>
  `,
})
export class JobsBrowserComponent implements OnInit {
  readonly session = inject(SessionService);
  private readonly jobsApi = inject(JobsApiService);
  private readonly savedApi = inject(SavedJobsApiService);
  private readonly matchingApi = inject(MatchingApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly jobTypes = JOB_TYPES;
  readonly positions = JOB_POSITIONS;
  readonly humanize = humanizeEnum;
  readonly formatDate = formatDate;
  readonly result = signal<JobFilterResponseDto | null>(null);
  readonly loading = signal(true);
  readonly page = signal(1);
  readonly savedIds = signal<Set<string>>(new Set());
  readonly matches = signal<Map<string, JobMatchResultDto>>(new Map());

  readonly form = this.fb.group({
    keyword: [''],
    location: [''],
    jobType: [''],
    jobPosition: [''],
    minSalary: [null as number | null],
    maxExperience: [null as number | null],
    isRemote: [false],
  });

  ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    this.form.patchValue({
      keyword: params.get('keyword') ?? '',
      location: params.get('location') ?? '',
      jobType: params.get('jobType') ?? '',
      jobPosition: params.get('jobPosition') ?? '',
      minSalary: params.has('minSalary') ? Number(params.get('minSalary')) : null,
      maxExperience: params.has('maxExperience') ? Number(params.get('maxExperience')) : null,
      isRemote: params.get('isRemote') === 'true',
    });
    this.load();
  }

  applyFilters(): void {
    this.page.set(1);
    this.load();
  }

  reset(): void {
    this.form.reset({ isRemote: false });
    this.page.set(1);
    this.load();
  }

  goToPage(page: number): void {
    this.page.set(page);
    this.load();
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

  isSaved(id: string): boolean {
    return this.savedIds().has(id);
  }

  matchFor(id: string): JobMatchResultDto | undefined {
    return this.matches().get(id);
  }

  formatSalary(job: JobListDto): string {
    return formatSalaryRange(job.jobMinSalary, job.jobMaxSalary, job.salaryCurrency);
  }

  toggleSave(jobId: string): void {
    const wasSaved = this.isSaved(jobId);
    const request: Observable<unknown> = wasSaved ? this.savedApi.remove(jobId) : this.savedApi.save(jobId);
    request.subscribe({
      next: () => {
        const next = new Set(this.savedIds());
        if (wasSaved) next.delete(jobId);
        else next.add(jobId);
        this.savedIds.set(next);
        this.toasts.success(wasSaved ? 'Removed from saved jobs' : 'Job saved');
      },
    });
  }

  private load(): void {
    this.loading.set(true);
    const raw = this.form.getRawValue();
    this.jobsApi
      .search({
        keyword: raw.keyword || undefined,
        location: raw.location || undefined,
        jobType: raw.jobType || undefined,
        jobPosition: raw.jobPosition || undefined,
        minSalary: raw.minSalary ?? undefined,
        maxExperience: raw.maxExperience ?? undefined,
        isRemote: raw.isRemote || undefined,
        page: this.page(),
        pageSize: 10,
      })
      .subscribe({
        next: (result) => {
          this.result.set(result);
          this.loading.set(false);
          if (this.session.isCandidate() && result.jobs.length) {
            forkJoin({
              saved: this.savedApi.ids().pipe(catchError(() => of([] as string[]))),
              matches: this.matchingApi.recommended(0, 100).pipe(catchError(() => of([] as JobMatchResultDto[]))),
            }).subscribe(({ saved, matches }) => {
              this.savedIds.set(new Set(saved));
              this.matches.set(new Map(matches.map((match) => [match.jobId, match])));
            });
          }
        },
        error: () => this.loading.set(false),
      });
  }
}
