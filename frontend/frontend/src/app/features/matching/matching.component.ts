import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, forkJoin, map, of } from 'rxjs';
import {
  CandidateMatchResultDto,
  CompanyJobDto,
  CompanyResponseDto,
  JobMatchResultDto,
} from '../../core/models/api.models';
import { CompaniesApiService } from '../../core/services/api/companies.api';
import { MatchingApiService } from '../../core/services/api/matching.api';
import { CompanyJobsApiService } from '../../core/services/api/jobs.api';
import { ResumeApiService } from '../../core/services/api/resume.api';
import { SessionService } from '../../core/services/session.service';
import { ToastService } from '../../core/services/toast.service';
import { saveBlobResponse } from '../../core/utils/file.util';
import { EmptyStateComponent, MatchMeterComponent, PageHeaderComponent } from '../../shared/components/ui.components';
import { UiIconComponent } from '../../shared/components/ui-icon.component';

@Component({
  selector: 'app-recommended-jobs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, UiIconComponent, PageHeaderComponent, EmptyStateComponent, MatchMeterComponent],
  template: `
    <app-page-header title="Recommended jobs" subtitle="Skill overlap scored by the matching API.">
      <a class="btn btn--ghost btn--small" routerLink="/profile"><app-icon name="settings" [size]="15" /> Update skills</a>
    </app-page-header>

    <div class="filters">
      <label class="field">
        <span class="field__label">Minimum match (%)</span>
        <input class="input" type="number" min="0" max="100" [(ngModel)]="minMatch" />
      </label>
      <label class="field">
        <span class="field__label">How many</span>
        <input class="input" type="number" min="1" max="100" [(ngModel)]="take" />
      </label>
      <div class="row" style="align-self: end">
        <button class="btn btn--primary" type="button" (click)="load()"><app-icon name="spark" [size]="15" /> Recalculate</button>
      </div>
    </div>

    <section style="margin-top: 1rem">
      @if (results().length) {
        <div class="grid grid--2">
          @for (match of results(); track match.jobId) {
            <article class="panel">
              <div class="panel__body stack">
                <div class="spread">
                  <div>
                    <h3>{{ match.jobTitle }}</h3>
                    <p class="muted">{{ match.companyName }} · {{ match.jobLocation }}</p>
                  </div>
                  @if (match.isRemote) { <span class="chip chip--teal">Remote</span> }
                </div>
                <app-match-meter [percentage]="match.matchPercentage" [matched]="match.matchedSkills" [missing]="match.missingSkills" />
                <a class="btn btn--primary btn--small" [routerLink]="['/jobs', match.jobId]">View and apply</a>
              </div>
            </article>
          }
        </div>
      } @else if (!loading()) {
        <app-empty-state title="No matches at this threshold" message="Lower the minimum match or add more skills to your profile." icon="spark" />
      }
    </section>
  `,
})
export class RecommendedJobsComponent implements OnInit {
  private readonly api = inject(MatchingApiService);
  readonly results = signal<JobMatchResultDto[]>([]);
  readonly loading = signal(true);
  minMatch = 30;
  take = 20;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.api.recommended(this.clamp(this.minMatch, 0, 100), this.clamp(this.take, 1, 100)).subscribe({
      next: (results) => {
        this.results.set(results);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  private clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, Number(value) || min));
  }
}

@Component({
  selector: 'app-candidate-matches',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, UiIconComponent, PageHeaderComponent, EmptyStateComponent, MatchMeterComponent],
  template: `
    <app-page-header title="Find candidates" subtitle="Skill-overlap ranking for a job you own.">
      <a class="btn btn--ghost btn--small" routerLink="/applicants"><app-icon name="users" [size]="15" /> Applicants</a>
    </app-page-header>

    <div class="filters">
      <label class="field">
        <span class="field__label">Job</span>
        <select class="select" [ngModel]="jobId()" (ngModelChange)="selectJob($event)">
          <option value="">Select a job</option>
          @for (option of jobs(); track option.jobId) {
            <option [value]="option.jobId">{{ option.jobTitle }} — {{ option.companyName }}</option>
          }
        </select>
      </label>
      <label class="field">
        <span class="field__label">Minimum match (%)</span>
        <input class="input" type="number" min="0" max="100" [(ngModel)]="minMatch" />
      </label>
      <label class="field">
        <span class="field__label">How many</span>
        <input class="input" type="number" min="1" max="100" [(ngModel)]="take" />
      </label>
      <div class="row" style="align-self: end"><button class="btn btn--primary" type="button" (click)="load()">Refresh matches</button></div>
    </div>

    @if (error()) { <div class="alert alert--error" style="margin: 1rem 0">{{ error() }}</div> }

    <section style="margin-top: 1rem">
      @if (results().length) {
        <div class="grid grid--2">
          @for (candidate of results(); track candidate.candidateId) {
            <article class="panel">
              <div class="panel__body stack">
                <div class="spread">
                  <div>
                    <h3>{{ candidate.fullName || 'Candidate' }}</h3>
                    <p class="muted">{{ candidate.email }}</p>
                  </div>
                  <button class="btn btn--ghost btn--small" type="button" (click)="downloadResume(candidate)">
                    <app-icon name="download" [size]="15" /> Resume
                  </button>
                </div>
                <app-match-meter [percentage]="candidate.matchPercentage" [matched]="candidate.matchedSkills" [missing]="candidate.missingSkills" />
                <p class="field__hint">Years of experience is returned as 0 by this endpoint, even when the profile has experience.</p>
              </div>
            </article>
          }
        </div>
      } @else if (!loading()) {
        <app-empty-state title="No candidates at this threshold" message="Choose a job with required skills, or lower the minimum match." icon="star" />
      }
    </section>
  `,
})
export class CandidateMatchesComponent implements OnInit {
  private readonly companiesApi = inject(CompaniesApiService);
  private readonly jobsApi = inject(CompanyJobsApiService);
  private readonly api = inject(MatchingApiService);
  private readonly resumeApi = inject(ResumeApiService);
  private readonly session = inject(SessionService);
  private readonly route = inject(ActivatedRoute);
  private readonly toasts = inject(ToastService);

  readonly jobs = signal<Array<CompanyJobDto & { companyName: string }>>([]);
  readonly jobId = signal('');
  readonly results = signal<CandidateMatchResultDto[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  minMatch = 30;
  take = 20;

  ngOnInit(): void {
    const requested = this.route.snapshot.queryParamMap.get('jobId') ?? '';
    if (requested) this.jobId.set(requested);
    const companies$ = this.session.isAdmin()
      ? this.companiesApi.directory()
      : this.companiesApi.mine().pipe(
          map((companies) =>
            companies.map((company) => ({
              id: company.id,
              companyName: company.companyName,
              isVerified: company.isVerified,
            })),
          ),
        );
    companies$.subscribe({
      next: (companies) => this.loadJobs(companies),
      error: () => this.error.set('Could not load companies.'),
    });
  }

  selectJob(jobId: string): void {
    this.jobId.set(jobId);
    this.load();
  }

  load(): void {
    if (!this.jobId()) {
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.error.set('');
    this.api
      .candidates(this.jobId(), this.clamp(this.minMatch, 0, 100), this.clamp(this.take, 1, 100))
      .subscribe({
        next: (results) => {
          this.results.set(results);
          this.loading.set(false);
        },
        error: (err: { status?: number }) => {
          this.error.set(
            err?.status === 403
              ? 'Your role cannot access this endpoint.'
              : 'Matching is unavailable right now.',
          );
          this.loading.set(false);
        },
      });
  }

  downloadResume(candidate: CandidateMatchResultDto): void {
    if (!candidate.resumeUrl) {
      this.toasts.info('No resume on file', 'This candidate has not uploaded a resume.');
      return;
    }
    this.resumeApi.downloadCandidate(candidate.candidateId).subscribe({
      next: (response) => saveBlobResponse(response, `${candidate.fullName || 'candidate'}-resume`),
    });
  }

  private loadJobs(companies: Array<Pick<CompanyResponseDto, 'id' | 'companyName' | 'isVerified'>>): void {
    forkJoin(
      companies.map((company) =>
        this.jobsApi.byCompany(company.id).pipe(catchError(() => of([] as CompanyJobDto[]))),
      ),
    ).subscribe((lists) => {
      const options = lists.flatMap((jobs, index) =>
        jobs.map((job) => ({ ...job, companyName: companies[index].companyName })),
      );
      this.jobs.set(options);
      if (!this.jobId() && options.length) this.jobId.set(options[0].jobId);
      this.load();
    });
  }

  private clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, Number(value) || min));
  }
}
