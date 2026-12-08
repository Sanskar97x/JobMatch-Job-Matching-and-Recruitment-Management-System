import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  JOB_POSITIONS,
  JOB_TYPES,
  CompanyResponseDto,
  CreateJobDto,
  JobPosition,
  JobType,
  humanizeEnum,
} from '../../core/models/api.models';
import { toAppError } from '../../core/models/app-error.model';
import { CompaniesApiService } from '../../core/services/api/companies.api';
import { JobsApiService } from '../../core/services/api/jobs.api';
import { SessionService } from '../../core/services/session.service';
import { ToastService } from '../../core/services/toast.service';
import { PageHeaderComponent } from '../../shared/components/ui.components';
import { UiIconComponent } from '../../shared/components/ui-icon.component';

type CompanyOption = Pick<CompanyResponseDto, 'id' | 'companyName' | 'isVerified'>;

function toLocalInput(date: Date): string {
  const pad = (value: number): string => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function dateOffset(days: number): string {
  return toLocalInput(new Date(Date.now() + days * 86_400_000));
}

/** The API validates jobExpiredAt >= applicationDeadline but does not persist it. */
export function expiryAfterDeadline(deadline?: string | null): string {
  const raw = (deadline ?? '').trim();
  const parsed = new Date(raw.length === 10 ? `${raw}T00:00` : raw);
  return Number.isNaN(parsed.getTime())
    ? dateOffset(44)
    : toLocalInput(new Date(parsed.getTime() + 86_400_000));
}

@Component({
  selector: 'app-job-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, PageHeaderComponent, UiIconComponent],
  template: `
    <app-page-header [title]="isEdit() ? 'Edit job' : 'Post a job'" subtitle="All fields marked required are enforced by the API.">
      <a class="btn btn--ghost btn--small" routerLink="/jobs"><app-icon name="chevron-left" [size]="15" /> Back to jobs</a>
    </app-page-header>

    @if (error()) { <div class="alert alert--error" style="margin-bottom: 1rem">{{ error() }}</div> }

    <form class="panel" [formGroup]="form" (ngSubmit)="submit()">
      <div class="panel__head"><h2>Role details</h2></div>
      <div class="panel__body stack">
        <div class="form-grid">
          <label class="field form-grid--full">
            <span class="field__label">Job title *</span>
            <input class="input" formControlName="jobTitle" maxlength="150" />
          </label>
          <label class="field form-grid--full">
            <span class="field__label">Description *</span>
            <textarea class="textarea" formControlName="jobDescription"></textarea>
          </label>
          <label class="field">
            <span class="field__label">Position *</span>
            <select class="select" formControlName="jobPosition">
              @for (option of positions; track option) { <option [value]="option">{{ humanize(option) }}</option> }
            </select>
          </label>
          <label class="field">
            <span class="field__label">Employment type *</span>
            <select class="select" formControlName="jobType">
              @for (option of types; track option) { <option [value]="option">{{ humanize(option) }}</option> }
            </select>
          </label>
          <label class="field">
            <span class="field__label">Company *</span>
            <select class="select" formControlName="companyId">
              <option value="">Select a company</option>
              @for (company of companies(); track company.id) {
                <option [value]="company.id">{{ company.companyName }}{{ company.isVerified ? '' : ' (unverified)' }}</option>
              }
            </select>
            @if (!companies().length) {
              <span class="field__hint">You need a company first. <a routerLink="/companies/new">Create one</a>.</span>
            }
            @if (needsVerification()) {
              <span class="field__hint">This company is awaiting admin verification. An admin must verify it before you can publish a job.</span>
            }
          </label>
          <label class="field">
            <span class="field__label">Experience (years) *</span>
            <input class="input" type="number" min="0" max="60" formControlName="jobExperience" />
          </label>
        </div>
      </div>

      <div class="panel__head"><h2>Compensation and location</h2></div>
      <div class="panel__body stack">
        <div class="form-grid">
          <label class="field">
            <span class="field__label">Minimum salary *</span>
            <input class="input" type="number" min="0" formControlName="jobMinSalary" />
          </label>
          <label class="field">
            <span class="field__label">Maximum salary *</span>
            <input class="input" type="number" min="0" formControlName="jobMaxSalary" />
          </label>
          <label class="field">
            <span class="field__label">Currency *</span>
            <input class="input" formControlName="salaryCurrency" maxlength="3" />
          </label>
          <label class="field">
            <span class="field__label">Vacancies</span>
            <input class="input" type="number" min="1" max="10000" formControlName="numberOfVacancies" />
          </label>
          <label class="field">
            <span class="field__label">Location *</span>
            <input class="input" formControlName="jobLocation" maxlength="150" />
          </label>
          <label class="checkbox-field" style="align-self: end">
            <input type="checkbox" formControlName="isRemote" /><span>Remote-friendly</span>
          </label>
        </div>
      </div>

      <div class="panel__head"><h2>Timeline and skills</h2></div>
      <div class="panel__body stack">
        <div class="form-grid">
          <label class="field">
            <span class="field__label">Application deadline *</span>
            <input class="input" type="datetime-local" formControlName="applicationDeadline" />
          </label>
          <label class="field form-grid--full">
            <span class="field__label">Required skills</span>
            <input class="input" formControlName="skillsText" placeholder="Angular, SQL, .NET" />
            <span class="field__hint">Comma-separated. An empty list replaces existing skills on update.</span>
          </label>
          <label class="field">
            <span class="field__label">Qualifications</span>
            <textarea class="textarea" formControlName="jobQualification"></textarea>
          </label>
          <label class="field">
            <span class="field__label">Responsibilities</span>
            <textarea class="textarea" formControlName="jobResponsibilities"></textarea>
          </label>
          <label class="field form-grid--full">
            <span class="field__label">Requirements</span>
            <textarea class="textarea" formControlName="jobRequirements"></textarea>
          </label>
        </div>
        <div class="row">
          <button class="btn btn--primary" type="submit" [disabled]="saving() || !companies().length || needsVerification()">
            {{ saving() ? 'Saving…' : isEdit() ? 'Save changes' : 'Publish job' }}
          </button>
          <a class="btn btn--ghost" routerLink="/jobs">Cancel</a>
        </div>
      </div>
    </form>
  `,
})
export class JobEditorComponent implements OnInit {
  private readonly jobsApi = inject(JobsApiService);
  private readonly companiesApi = inject(CompaniesApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly session = inject(SessionService);
  private readonly toasts = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly positions = JOB_POSITIONS;
  readonly types = JOB_TYPES;
  readonly humanize = humanizeEnum;
  readonly companies = signal<CompanyOption[]>([]);
  readonly selectedCompanyId = signal('');
  readonly selectedCompany = computed(() => this.companies().find((company) => company.id === this.selectedCompanyId()) ?? null);
  // The API rejects POST /jobs for unverified companies; updates are not gated.
  readonly needsVerification = computed(() => {
    const company = this.selectedCompany();
    return !this.isEdit() && !!company && !company.isVerified;
  });
  readonly isEdit = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');

  private id = '';

  readonly form = this.fb.group({
    jobTitle: ['', Validators.required],
    jobDescription: ['', Validators.required],
    jobPosition: ['MidLevel' as JobPosition, Validators.required],
    jobType: ['FullTime' as JobType, Validators.required],
    jobQualification: [''],
    jobResponsibilities: [''],
    jobRequirements: [''],
    jobExperience: [0, [Validators.required, Validators.min(0), Validators.max(60)]],
    numberOfVacancies: [1 as number | null],
    skillsText: [''],
    jobMinSalary: [0, [Validators.required, Validators.min(0)]],
    jobMaxSalary: [0, [Validators.required, Validators.min(0)]],
    salaryCurrency: ['NPR', [Validators.required, Validators.minLength(3), Validators.maxLength(3)]],
    jobLocation: ['', Validators.required],
    isRemote: [false],
    applicationDeadline: [dateOffset(14), Validators.required],
    jobExpiredAt: [dateOffset(44), Validators.required],
    companyId: ['', Validators.required],
  });

  ngOnInit(): void {
    this.id = this.route.snapshot.paramMap.get('id') ?? '';
    this.isEdit.set(!!this.id);

    this.form.controls.companyId.valueChanges.subscribe((id) => this.selectedCompanyId.set(id ?? ''));

    // /companies/mine is Employee-only. Admins may edit jobs but must use the public directory.
    const companies$ = this.session.isAdmin() ? this.companiesApi.directory() : this.companiesApi.mine();
    companies$.subscribe({
      next: (companies) => {
        this.companies.set(companies);
        if (!this.isEdit() && companies.length) {
          this.form.controls.companyId.setValue(companies[0].id);
        }
      },
      error: () => this.error.set('Could not load your companies.'),
    });

    if (this.isEdit()) {
      this.jobsApi.getById(this.id).subscribe({
        next: (job) =>
          this.form.patchValue({
            jobTitle: job.jobTitle ?? '',
            jobDescription: job.jobDescription,
            jobPosition: job.jobPosition,
            jobType: job.jobType,
            jobQualification: job.jobQualification ?? '',
            jobResponsibilities: job.jobResponsibilities ?? '',
            jobRequirements: job.jobRequirements ?? '',
            jobExperience: job.jobExperience,
            numberOfVacancies: job.numberOfVacancies,
            skillsText: job.requiredSkills.join(', '),
            jobMinSalary: job.jobMinSalary,
            jobMaxSalary: job.jobMaxSalary,
            salaryCurrency: job.salaryCurrency ?? 'NPR',
            jobLocation: job.jobLocation ?? '',
            isRemote: job.isRemote,
            applicationDeadline: job.applicationDeadline.slice(0, 16),
            jobExpiredAt: expiryAfterDeadline(job.applicationDeadline),
            companyId: job.companyId,
          }),
        error: () => this.error.set('Could not load this job.'),
      });
    }
  }

  submit(): void {
    this.error.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Complete the required fields before saving.');
      return;
    }
    if (this.needsVerification()) {
      this.error.set('An admin must verify this company before you can publish a job.');
      return;
    }

    const value = this.form.getRawValue();
    if ((value.jobMinSalary ?? 0) > (value.jobMaxSalary ?? 0)) {
      this.error.set('Minimum salary cannot be greater than maximum salary.');
      return;
    }

    const dto: CreateJobDto = {
      jobTitle: value.jobTitle ?? '',
      jobDescription: value.jobDescription ?? '',
      jobPosition: value.jobPosition ?? 'MidLevel',
      jobType: value.jobType ?? 'FullTime',
      jobQualification: value.jobQualification || null,
      jobResponsibilities: value.jobResponsibilities || null,
      jobRequirements: value.jobRequirements || null,
      jobExperience: value.jobExperience ?? 0,
      numberOfVacancies: value.numberOfVacancies ?? null,
      requiredSkills: (value.skillsText ?? '')
        .split(',')
        .map((skill) => skill.trim())
        .filter(Boolean),
      jobMinSalary: value.jobMinSalary ?? 0,
      jobMaxSalary: value.jobMaxSalary ?? 0,
      salaryCurrency: value.salaryCurrency ?? 'NPR',
      jobLocation: value.jobLocation ?? '',
      isRemote: value.isRemote ?? false,
      jobExpiredAt: expiryAfterDeadline(value.applicationDeadline),
      applicationDeadline: value.applicationDeadline ?? '',
      companyId: value.companyId ?? '',
    };

    this.saving.set(true);
    const request = this.isEdit() ? this.jobsApi.update(this.id, dto) : this.jobsApi.create(dto);
    request.subscribe({
      next: (job) => {
        this.saving.set(false);
        this.toasts.success(this.isEdit() ? 'Job updated' : 'Job published');
        void this.router.navigate(['/jobs', job.jobId]);
      },
      error: (err: unknown) => {
        this.saving.set(false);
        const status = err instanceof HttpErrorResponse ? err.status : 0;
        const body = err instanceof HttpErrorResponse ? err.error : undefined;
        this.error.set(toAppError(status, body, 'Could not save this job.').detail);
      },
    });
  }
}
