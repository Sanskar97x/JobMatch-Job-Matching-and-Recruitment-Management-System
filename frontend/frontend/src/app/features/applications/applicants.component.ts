import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, forkJoin, map, of } from 'rxjs';
import {
  APPLICATION_STATUSES,
  ApplicantDetailDto,
  ApplicantListItemDto,
  ApplicationStatus,
  CompanyJobDto,
  CompanyResponseDto,
  JobApplicationSummaryDto,
  PagedResultDto,
  humanizeEnum,
} from '../../core/models/api.models';
import { ApplicationsApiService } from '../../core/services/api/applications.api';
import { CompaniesApiService } from '../../core/services/api/companies.api';
import { CompanyJobsApiService } from '../../core/services/api/jobs.api';
import { ResumeApiService } from '../../core/services/api/resume.api';
import { SessionService } from '../../core/services/session.service';
import { ToastService } from '../../core/services/toast.service';
import { saveBlobResponse } from '../../core/utils/file.util';
import { EmptyStateComponent, PageHeaderComponent, PaginationComponent, StatusPillComponent } from '../../shared/components/ui.components';
import { UiIconComponent } from '../../shared/components/ui-icon.component';
import { formatDateTime } from '../../shared/utils/format.util';

interface JobOption {
  job: CompanyJobDto;
  companyName: string;
}

@Component({
  selector: 'app-applicants',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    FormsModule,
    RouterLink,
    UiIconComponent,
    PageHeaderComponent,
    EmptyStateComponent,
    PaginationComponent,
    StatusPillComponent,
  ],
  template: `
    <app-page-header title="Applicants" subtitle="Review applicants for roles owned by your companies.">
      <a class="btn btn--ghost btn--small" routerLink="/companies"><app-icon name="building" [size]="15" /> My companies</a>
    </app-page-header>

    @if (error()) { <div class="alert alert--error" style="margin-bottom: 1rem">{{ error() }}</div> }

    <div class="filters">
      <label class="field">
        <span class="field__label">Job</span>
        <select class="select" [ngModel]="selectedJobId()" (ngModelChange)="selectJob($event)">
          <option value="">Select a job</option>
          @for (option of jobs(); track option.job.jobId) {
            <option [value]="option.job.jobId">{{ option.job.jobTitle }} — {{ option.companyName }}</option>
          }
        </select>
      </label>
      <label class="field">
        <span class="field__label">Status</span>
        <select class="select" [ngModel]="status()" (ngModelChange)="setStatus($event)">
          <option value="">All statuses</option>
          @for (option of statuses; track option) { <option [value]="option">{{ humanize(option) }}</option> }
        </select>
      </label>
      <a class="btn btn--ghost" [routerLink]="['/matches/candidates']" [queryParams]="{ jobId: selectedJobId() || null }">
        <app-icon name="star" [size]="15" /> Skill matches instead
      </a>
    </div>

    @if (selectedJobId()) {
      @if (summary(); as summary) {
        <div class="grid grid--3" style="margin-top: 1rem">
          <div class="stat"><span class="stat__value">{{ summary.totalApplications }}</span><span class="stat__label">Total applicants</span></div>
          <div class="stat"><span class="stat__value">{{ summary.byStatus['Pending'] ?? 0 }}</span><span class="stat__label">Pending review</span></div>
          <div class="stat"><span class="stat__value">{{ summary.byStatus['Shortlisted'] ?? 0 }}</span><span class="stat__label">Shortlisted</span></div>
        </div>
      }

      <div class="grid grid--split" style="margin-top: 1rem">
        <section class="panel">
          <div class="panel__head"><strong>{{ result()?.totalCount ?? 0 }} applicants</strong></div>
          @if (result(); as data) {
            @if (data.items.length) {
              <div class="data-list">
                @for (applicant of data.items; track applicant.applicationId) {
                  <button
                    type="button"
                    class="data-row"
                    [class.is-selected]="detail()?.applicationId === applicant.applicationId"
                    (click)="selectApplicant(applicant.applicationId)"
                  >
                    <span class="data-row__main">
                      <span class="data-row__title">{{ applicant.fullName }}</span>
                      <span class="data-row__meta">
                        <span>{{ applicant.email }}</span>
                        <span>Applied {{ formatDateTime(applicant.appliedDate) }}</span>
                      </span>
                      <span class="row" style="margin-top: 0.3rem">
                        @for (skill of applicant.skills; track skill) { <span class="chip">{{ skill }}</span> }
                      </span>
                    </span>
                    <app-status-pill [status]="applicant.status" />
                  </button>
                }
              </div>
              <app-pagination [page]="page()" [pageSize]="data.pageSize" [totalCount]="data.totalCount" (pageChange)="goToPage($event)" />
            } @else {
              <app-empty-state title="No applicants yet" message="Applications for this job will appear here." icon="users" />
            }
          }
        </section>

        <section class="panel">
          <div class="panel__head"><h2>Applicant detail</h2></div>
          @if (detail(); as applicant) {
            <div class="panel__body stack">
              <div>
                <h3>{{ applicant.candidate.fullName || 'Candidate' }}</h3>
                <p class="muted">{{ applicant.candidate.email || 'No email on profile' }} · {{ applicant.jobTitle }}</p>
              </div>
              <app-status-pill [status]="applicant.status" />
              @if (applicant.coverLetter) {
                <div><h3 style="margin-bottom: 0.4rem">Cover letter</h3><p class="prose-text">{{ applicant.coverLetter }}</p></div>
              }
              @if (applicant.candidate.bio) { <p class="muted">{{ applicant.candidate.bio }}</p> }
              @if (applicant.candidate.skills.length) {
                <div class="row">
                  @for (skill of applicant.candidate.skills; track skill.name) {
                    <span class="chip chip--teal">{{ skill.name }} · {{ humanize(skill.proficiencyLevel) }}</span>
                  }
                </div>
              }
              @if (applicant.candidate.experiences.length) {
                <div class="stack--tight">
                  @for (experience of applicant.candidate.experiences; track $index) {
                    <div class="detail-entry">
                      <strong>{{ experience.jobTitle }}</strong>
                      <span class="muted">{{ experience.companyName }} · {{ experience.employmentType }}</span>
                    </div>
                  }
                </div>
              }
              <div class="field">
                <span class="field__label">Update status</span>
                <div class="row">
                  <select class="select" [(ngModel)]="newStatus">
                    @for (option of manageableStatuses; track option) { <option [value]="option">{{ humanize(option) }}</option> }
                  </select>
                  <button class="btn btn--primary" type="button" (click)="updateStatus()">Save</button>
                </div>
              </div>
              <button class="btn btn--ghost" type="button" (click)="downloadResume()">
                <app-icon name="download" [size]="16" /> Download resume
              </button>
            </div>
          } @else {
            <app-empty-state title="Select an applicant" message="Choose a row to review the full submission." icon="eye" />
          }
        </section>
      </div>
    } @else {
      <app-empty-state title="Select a job first" message="Applicants are listed per job. Add a company and a job to get started." icon="briefcase">
        <a class="btn btn--primary" routerLink="/jobs/new">Post a job</a>
      </app-empty-state>
    }
  `,
})
export class ApplicantsComponent implements OnInit {
  private readonly companiesApi = inject(CompaniesApiService);
  private readonly jobsApi = inject(CompanyJobsApiService);
  private readonly api = inject(ApplicationsApiService);
  private readonly resumeApi = inject(ResumeApiService);
  private readonly session = inject(SessionService);
  private readonly route = inject(ActivatedRoute);
  private readonly toasts = inject(ToastService);

  readonly statuses = APPLICATION_STATUSES;
  readonly manageableStatuses = APPLICATION_STATUSES.filter((status) => status !== 'Pending');
  readonly humanize = humanizeEnum;
  readonly formatDateTime = formatDateTime;

  readonly jobs = signal<JobOption[]>([]);
  readonly selectedJobId = signal('');
  readonly status = signal('');
  readonly page = signal(1);
  readonly result = signal<PagedResultDto<ApplicantListItemDto> | null>(null);
  readonly summary = signal<JobApplicationSummaryDto | null>(null);
  readonly detail = signal<ApplicantDetailDto | null>(null);
  readonly error = signal('');
  newStatus: ApplicationStatus = 'UnderReview';

  ngOnInit(): void {
    // /companies/mine is Employee-only; Admins can review applicants via the public directory.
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
    const requested = this.route.snapshot.queryParamMap.get('jobId') ?? '';
    if (requested) this.selectedJobId.set(requested);

    // Deep link from a notification: open the application that triggered it.
    const requestedApplication = this.route.snapshot.queryParamMap.get('applicationId');
    if (requestedApplication) {
      this.status.set('');
      this.page.set(1);
      this.selectApplicant(requestedApplication);
    }
  }

  selectJob(jobId: string): void {
    this.selectedJobId.set(jobId);
    this.page.set(1);
    this.detail.set(null);
    this.loadApplicants();
  }

  setStatus(status: string): void {
    this.status.set(status);
    this.page.set(1);
    this.loadApplicants();
  }

  goToPage(page: number): void {
    this.page.set(page);
    this.loadApplicants();
  }

  selectApplicant(id: string): void {
    this.api.applicantDetail(id).subscribe({
      next: (detail) => {
        if (this.selectedJobId() !== detail.jobId) {
          this.selectedJobId.set(detail.jobId);
          this.page.set(1);
          this.loadApplicants();
        }
        this.detail.set(detail);
        this.newStatus = (detail.status === 'Pending' ? 'UnderReview' : detail.status) as ApplicationStatus;
      },
      error: () => this.error.set('Could not load the selected applicant.'),
    });
  }

  updateStatus(): void {
    const current = this.detail();
    if (!current) return;
    this.api.updateStatus(current.applicationId, { status: this.newStatus }).subscribe({
      next: (updated) => {
        this.detail.set({ ...current, status: updated.status, statusUpdatedAt: updated.statusUpdatedAt });
        this.toasts.success('Status updated');
        this.loadApplicants();
      },
    });
  }

  downloadResume(): void {
    const candidateId = this.detail()?.candidate.candidateId;
    if (!candidateId) return;
    this.resumeApi.downloadCandidate(candidateId).subscribe({
      next: (response) => saveBlobResponse(response, 'candidate-resume'),
    });
  }

  private loadJobs(companies: Array<Pick<CompanyResponseDto, 'id' | 'companyName' | 'isVerified'>>): void {
    if (!companies.length) return;
    forkJoin(
      companies.map((company) =>
        this.jobsApi.byCompany(company.id).pipe(
          catchError(() => of([] as CompanyJobDto[])),
        ),
      ),
    ).subscribe((lists) => {
      const options = lists.flatMap((jobs, index) =>
        jobs.map((job) => ({ job, companyName: companies[index].companyName })),
      );
      this.jobs.set(options);
      if (!this.selectedJobId() && options.length) {
        this.selectedJobId.set(options[0].job.jobId);
      }
      if (this.selectedJobId()) this.loadApplicants();
    });
  }

  private loadApplicants(): void {
    const jobId = this.selectedJobId();
    if (!jobId) return;
    this.error.set('');
    forkJoin({
      applicants: this.api.applicants(jobId, {
        status: this.status() || undefined,
        page: this.page(),
        pageSize: 10,
      }),
      summary: this.api.summary(jobId).pipe(catchError(() => of(null as JobApplicationSummaryDto | null))),
    }).subscribe({
      next: ({ applicants, summary }) => {
        this.result.set(applicants);
        this.summary.set(summary);
      },
      error: (err: { status?: number }) => {
        if (err?.status === 403) {
          this.error.set('The API rejected this request. Applicant management requires the Employee or Admin role.');
        }
        this.result.set(null);
      },
    });
  }
}
