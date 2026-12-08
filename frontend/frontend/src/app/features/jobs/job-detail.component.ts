import { afterNextRender, ChangeDetectionStrategy, Component, computed, inject, Injector, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, Observable, of } from 'rxjs';
import {
  CompanyResponseDto,
  HasAppliedBody,
  JobMatchResultDto,
  JobResponseDto,
  ResumeInfoDto,
  SavedStatusBody,
  UserProfileResponseDto,
  humanizeEnum,
} from '../../core/models/api.models';
import { ApplicationsApiService } from '../../core/services/api/applications.api';
import { CompaniesApiService } from '../../core/services/api/companies.api';
import { JobsApiService } from '../../core/services/api/jobs.api';
import { MatchingApiService } from '../../core/services/api/matching.api';
import { ProfileApiService } from '../../core/services/api/profile.api';
import { ResumeApiService } from '../../core/services/api/resume.api';
import { SavedJobsApiService } from '../../core/services/api/saved-jobs.api';
import { SessionService } from '../../core/services/session.service';
import { ToastService } from '../../core/services/toast.service';
import { EmptyStateComponent, MatchMeterComponent, PageHeaderComponent } from '../../shared/components/ui.components';
import { UiIconComponent } from '../../shared/components/ui-icon.component';
import { formatDate, formatSalaryRange } from '../../shared/utils/format.util';

@Component({
  selector: 'app-job-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    UiIconComponent,
    PageHeaderComponent,
    MatchMeterComponent,
    EmptyStateComponent,
  ],
  template: `
    <app-page-header title="Job detail" subtitle="Full role brief and application status.">
      <a class="btn btn--ghost btn--small" routerLink="/jobs"><app-icon name="chevron-left" [size]="15" /> All jobs</a>
    </app-page-header>

    @if (loading()) {
      <div class="panel panel__body muted">Loading job…</div>
    } @else if (job(); as job) {
      <div class="grid grid--split">
        <div class="stack">
          <section class="panel">
            <div class="panel__body">
              <div class="row" style="margin-bottom: 0.75rem">
                <span class="chip chip--teal">{{ humanize(job.jobType) }}</span>
                <span class="chip">{{ humanize(job.jobPosition) }}</span>
                @if (job.isRemote) { <span class="chip chip--teal">Remote</span> }
                @if (!job.isActive) { <span class="pill pill--danger">Inactive</span> }
              </div>
              <h1 style="margin-bottom: 0.4rem">{{ job.jobTitle || 'Untitled role' }}</h1>
              <p class="muted">
                <a [routerLink]="['/companies', job.companyId]">{{ company()?.companyName || job.companyName || 'Company' }}</a>
                · {{ job.jobLocation || 'Location not set' }} · Posted {{ formatDate(job.jobCreatedAt) }}
              </p>
              <hr class="divider" style="margin: 1rem 0" />
              <div class="detail-facts">
                <div><span class="muted">Salary</span><strong>{{ salary(job) }}</strong></div>
                <div><span class="muted">Experience</span><strong>{{ job.jobExperience }} years</strong></div>
                <div><span class="muted">Vacancies</span><strong class="mono">{{ job.numberOfVacancies }}</strong></div>
                <div><span class="muted">Apply by</span><strong>{{ formatDate(job.applicationDeadline) }}</strong></div>
              </div>
            </div>
          </section>

          <section class="panel">
            <div class="panel__head"><h2>About the role</h2></div>
            <div class="panel__body prose">
              <p>{{ job.jobDescription }}</p>
              @if (job.jobResponsibilities) {
                <h3>Responsibilities</h3><p>{{ job.jobResponsibilities }}</p>
              }
              @if (job.jobQualification) {
                <h3>Qualifications</h3><p>{{ job.jobQualification }}</p>
              }
              @if (job.jobRequirements) {
                <h3>Requirements</h3><p>{{ job.jobRequirements }}</p>
              }
            </div>
          </section>

          <section class="panel">
            <div class="panel__head"><h2>Required skills</h2></div>
            <div class="panel__body row">
              @for (skill of job.requiredSkills; track skill) {
                <span class="chip chip--teal">{{ skill }}</span>
              } @empty {
                <span class="muted">No skills were specified for this role.</span>
              }
            </div>
          </section>
        </div>

        <div class="stack">
          @if (session.isCandidate()) {
            <section class="panel">
              <div class="panel__head"><h2>Your fit</h2></div>
              <div class="panel__body">
                @if (match(); as match) {
                  <app-match-meter [percentage]="match.matchPercentage" [matched]="match.matchedSkills" [missing]="match.missingSkills" />
                } @else {
                  <p class="muted">Complete your profile skills to see a match score for this role.</p>
                  <a class="btn btn--ghost btn--small" routerLink="/profile">Go to profile</a>
                }
              </div>
            </section>

            <section class="panel" id="apply">
              <div class="panel__head"><h2>Apply</h2></div>
              <div class="panel__body stack">
                @if (hasApplied()) {
                  <div class="notice">You have already applied to this job. Track it under <a routerLink="/applications">Applications</a>.</div>
                } @else {
                  @if (canApply()) {
                    <p class="field__hint">Your uploaded resume will be attached automatically. The API does not accept a separate resume link with an application.</p>
                  } @else {
                    <div class="notice">
                      A resume is required before applying. <a routerLink="/resume">Upload a resume</a> first.
                    </div>
                  }
                  <form class="stack" [formGroup]="applyForm" (ngSubmit)="apply()">
                    <label class="field">
                      <span class="field__label">Cover letter</span>
                      <textarea class="textarea" formControlName="coverLetter" maxlength="4000" placeholder="Tell the employer why this role fits."></textarea>
                    </label>
                    <button class="btn btn--primary btn--block" type="submit" [disabled]="applying() || !canApply()">
                      {{ applying() ? 'Applying…' : 'Submit application' }}
                    </button>
                  </form>
                }
                <button type="button" class="btn btn--ghost btn--block" (click)="toggleSave()">
                  <app-icon [name]="saved() ? 'check' : 'bookmark'" [size]="16" />
                  {{ saved() ? 'Saved to your list' : 'Save for later' }}
                </button>
              </div>
            </section>
          }

          @if (session.isEmployer()) {
            <section class="panel">
              <div class="panel__head"><h2>Manage this role</h2></div>
              <div class="panel__body stack">
                <p class="muted">Ownership is enforced by the API. You can edit or deactivate jobs you own.</p>
                <a class="btn btn--primary btn--block" [routerLink]="['/jobs', job.jobId, 'edit']">
                  <app-icon name="edit" [size]="16" /> Edit job
                </a>
                <a class="btn btn--ghost btn--block" [routerLink]="['/applicants']" [queryParams]="{ jobId: job.jobId }">
                  <app-icon name="users" [size]="16" /> Review applicants
                </a>
                <a class="btn btn--ghost btn--block" [routerLink]="['/matches/candidates']" [queryParams]="{ jobId: job.jobId }">
                  <app-icon name="star" [size]="16" /> Find matching candidates
                </a>
                <button type="button" class="btn btn--danger btn--block" (click)="remove()">
                  <app-icon name="trash" [size]="16" /> Deactivate / delete
                </button>
              </div>
            </section>
          }
        </div>
      </div>
    } @else {
      <app-empty-state title="Job not found" message="It may have been removed or deactivated." icon="briefcase">
        <a class="btn btn--primary" routerLink="/jobs">Browse jobs</a>
      </app-empty-state>
    }
  `,
})
export class JobDetailComponent implements OnInit {
  readonly session = inject(SessionService);
  private readonly jobsApi = inject(JobsApiService);
  private readonly companiesApi = inject(CompaniesApiService);
  private readonly applicationsApi = inject(ApplicationsApiService);
  private readonly matchingApi = inject(MatchingApiService);
  private readonly savedApi = inject(SavedJobsApiService);
  private readonly profileApi = inject(ProfileApiService);
  private readonly resumeApi = inject(ResumeApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly toasts = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly job = signal<JobResponseDto | null>(null);
  readonly company = signal<CompanyResponseDto | null>(null);
  readonly match = signal<JobMatchResultDto | null>(null);
  readonly profile = signal<UserProfileResponseDto | null>(null);
  readonly resume = signal<ResumeInfoDto | null>(null);
  readonly hasApplied = signal(false);
  readonly saved = signal(false);
  readonly loading = signal(true);
  readonly applying = signal(false);
  readonly canApply = computed(() => !!this.profile()?.resumeUrl || !!this.resume()?.hasResume);

  readonly applyForm = this.fb.group({
    coverLetter: ['', Validators.maxLength(4000)],
  });

  readonly humanize = humanizeEnum;
  readonly formatDate = formatDate;

  private jobId = '';
  private readonly scrollToApply = this.route.snapshot.fragment === 'apply';

  ngOnInit(): void {
    this.jobId = this.route.snapshot.paramMap.get('id') ?? '';
    if (!this.jobId) {
      this.loading.set(false);
      return;
    }
    this.jobsApi.getById(this.jobId).subscribe({
      next: (job) => {
        this.job.set(job);
        this.loading.set(false);
        this.companiesApi
          .getById(job.companyId)
          .pipe(catchError(() => of(null)))
          .subscribe((company) => this.company.set(company));
        if (this.session.isCandidate()) this.loadCandidateState();
        if (this.scrollToApply) this.scrollToApplyPanel();
      },
      error: () => this.loading.set(false),
    });
  }

  private scrollToApplyPanel(): void {
    if (typeof document === 'undefined') return;
    afterNextRender(
      () => document.getElementById('apply')?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
      { injector: this.injector },
    );
  }

  salary(job: JobResponseDto): string {
    return formatSalaryRange(job.jobMinSalary, job.jobMaxSalary, job.salaryCurrency);
  }

  apply(): void {
    if (this.applyForm.invalid) {
      this.applyForm.markAllAsTouched();
      return;
    }
    if (!this.canApply()) {
      this.toasts.error('Upload a resume before applying.');
      return;
    }
    this.applying.set(true);
    const value = this.applyForm.getRawValue();
    this.applicationsApi
      .apply({ jobId: this.jobId, coverLetter: value.coverLetter || null })
      .subscribe({
        next: () => {
          this.applying.set(false);
          this.hasApplied.set(true);
          this.toasts.success('Application submitted');
          void this.router.navigate(['/applications']);
        },
        error: () => this.applying.set(false),
      });
  }

  toggleSave(): void {
    const wasSaved = this.saved();
    const request: Observable<unknown> = wasSaved
      ? this.savedApi.remove(this.jobId)
      : this.savedApi.save(this.jobId);
    request.subscribe(() => {
      this.saved.set(!wasSaved);
      this.toasts.success(wasSaved ? 'Removed from saved jobs' : 'Job saved');
    });
  }

  remove(): void {
    if (!window.confirm('Deactivate or delete this job? This cannot be undone from the UI.')) return;
    this.jobsApi.delete(this.jobId).subscribe(() => {
      this.toasts.success('Job removed');
      void this.router.navigate(['/jobs']);
    });
  }

  private loadCandidateState(): void {
    forkJoin({
      applied: this.applicationsApi.hasApplied(this.jobId).pipe(catchError(() => of({ hasApplied: false } as HasAppliedBody))),
      saved: this.savedApi.status(this.jobId).pipe(catchError(() => of({ isSaved: false } as SavedStatusBody))),
      match: this.matchingApi.myMatch(this.jobId).pipe(catchError(() => of(null as JobMatchResultDto | null))),
      profile: this.profileApi.get().pipe(catchError(() => of(null as UserProfileResponseDto | null))),
      resume: this.resumeApi.info().pipe(catchError(() => of(null as ResumeInfoDto | null))),
    }).subscribe(({ applied, saved, match, profile, resume }) => {
      this.hasApplied.set(applied.hasApplied);
      this.saved.set(saved.isSaved);
      this.match.set(match);
      this.profile.set(profile);
      this.resume.set(resume);
    });
  }
}
