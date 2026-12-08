import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import {
  CompanyFilterResponseDto,
  CompanyJobDto,
  CompanyResponseDto,
  CompanyStatsDto,
  humanizeEnum,
} from '../../core/models/api.models';
import { CompaniesApiService } from '../../core/services/api/companies.api';
import { CompanyJobsApiService } from '../../core/services/api/jobs.api';
import { SessionService } from '../../core/services/session.service';
import { ToastService } from '../../core/services/toast.service';
import { EmptyStateComponent, PageHeaderComponent, PaginationComponent } from '../../shared/components/ui.components';
import { UiIconComponent } from '../../shared/components/ui-icon.component';
import { formatDate, formatEnum, formatMoney } from '../../shared/utils/format.util';

@Component({
  selector: 'app-companies',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, UiIconComponent, PageHeaderComponent, EmptyStateComponent, PaginationComponent],
  template: `
    <app-page-header title="Companies" subtitle="Browse verified employers and the roles they are hiring for.">
      @if (session.isEmployee()) {
        <a class="btn btn--primary" routerLink="/companies/new"><app-icon name="plus" [size]="16" /> Register company</a>
      }
    </app-page-header>

    <form class="filters" [formGroup]="form" (ngSubmit)="applyFilters()">
      <label class="field form-grid--full">
        <span class="field__label">Search</span>
        <input class="input" formControlName="search" placeholder="Company name" />
      </label>
      <label class="field">
        <span class="field__label">Industry</span>
        <input class="input" formControlName="industry" />
      </label>
      <label class="field">
        <span class="field__label">Location</span>
        <input class="input" formControlName="location" />
      </label>
      <label class="checkbox-field">
        <input type="checkbox" formControlName="verifiedOnly" /><span>Verified only</span>
      </label>
      <div class="row">
        <button class="btn btn--primary" type="submit"><app-icon name="search" [size]="15" /> Search</button>
        <button class="btn btn--ghost" type="button" (click)="reset()">Reset</button>
      </div>
    </form>

    <section style="margin-top: 1rem">
      @if (result(); as data) {
        @if (data.items.length) {
          <div class="grid grid--3">
            @for (company of data.items; track company.id) {
              <a class="company-card panel panel--flush" [routerLink]="['/companies', company.id]">
                <div class="spread">
                  <span class="rail__mark" style="color: var(--teal); border-color: var(--teal)">{{ initials(company.companyName) }}</span>
                  @if (company.isVerified) { <span class="pill pill--success">Verified</span> }
                </div>
                <h3 style="margin-top: 0.85rem">{{ company.companyName }}</h3>
                <p class="muted">{{ company.industry || 'Industry not set' }} · {{ company.location || 'Location not set' }}</p>
                <div class="spread" style="margin-top: 0.85rem; font-size: 0.78rem">
                  <span class="chip">{{ company.companySize ? formatEnum(company.companySize) : 'Size unknown' }}</span>
                  <span class="mono">{{ company.activeJobCount }} open</span>
                </div>
              </a>
            }
          </div>
          <div class="panel" style="margin-top: 1rem">
            <app-pagination [page]="page()" [pageSize]="data.pageSize" [totalCount]="data.totalCount" (pageChange)="goToPage($event)" />
          </div>
        } @else {
          <app-empty-state title="No companies found" message="Try a different search term." icon="building" />
        }
      } @else if (!loading()) {
        <app-empty-state title="Companies unavailable" message="Check that the API is running." icon="building" />
      }
    </section>
  `,
})
export class CompaniesComponent implements OnInit {
  readonly session = inject(SessionService);
  private readonly api = inject(CompaniesApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);

  readonly result = signal<CompanyFilterResponseDto | null>(null);
  readonly loading = signal(true);
  readonly page = signal(1);
  readonly humanize = humanizeEnum;
  readonly formatEnum = formatEnum;
  readonly initials = (value: string): string => value.slice(0, 2).toUpperCase();

  readonly form = this.fb.group({
    search: [''],
    industry: [''],
    location: [''],
    verifiedOnly: [false],
  });

  ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    this.form.patchValue({ search: params.get('search') ?? '' });
    this.load();
  }

  applyFilters(): void {
    this.page.set(1);
    this.load();
  }

  reset(): void {
    this.form.reset({ verifiedOnly: false });
    this.page.set(1);
    this.load();
  }

  goToPage(page: number): void {
    this.page.set(page);
    this.load();
  }

  private load(): void {
    this.loading.set(true);
    const value = this.form.getRawValue();
    this.api
      .search({
        search: value.search || undefined,
        industry: value.industry || undefined,
        location: value.location || undefined,
        verifiedOnly: value.verifiedOnly ?? false,
        page: this.page(),
        pageSize: 12,
      })
      .subscribe({
        next: (result) => {
          this.result.set(result);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }
}

@Component({
  selector: 'app-company-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, UiIconComponent, PageHeaderComponent, EmptyStateComponent],
  template: `
    <app-page-header [title]="company()?.companyName || 'Company'" subtitle="Company profile and open roles.">
      <a class="btn btn--ghost btn--small" routerLink="/companies"><app-icon name="chevron-left" [size]="15" /> All companies</a>
    </app-page-header>

    @if (company(); as company) {
      @if (!company.isVerified) {
        <div class="notice" style="margin-bottom: 1rem">
          This company is unverified. An admin must verify it before employees can post jobs.
        </div>
      }
      <div class="grid grid--split">
        <div class="stack">
          <section class="panel">
            <div class="panel__body">
              <div class="row">
                @if (company.isVerified) { <span class="pill pill--success">Verified</span> }
                @if (!company.isActive) { <span class="pill pill--danger">Inactive</span> }
                <span class="chip">{{ company.companySize ? formatEnum(company.companySize) : 'Size unknown' }}</span>
              </div>
              <p class="muted" style="margin-top: 0.85rem">{{ company.description || 'No description provided.' }}</p>
              <hr class="divider" style="margin: 1rem 0" />
              <div class="detail-facts">
                <div><span class="muted">Industry</span><strong>{{ company.industry || '—' }}</strong></div>
                <div><span class="muted">Location</span><strong>{{ company.location || '—' }}</strong></div>
                <div><span class="muted">Founded</span><strong class="mono">{{ company.foundedYear }}</strong></div>
                <div><span class="muted">Open roles</span><strong class="mono">{{ company.activeJobCount }}</strong></div>
                <div><span class="muted">Contact</span><strong>{{ company.contactEmail || '—' }}</strong></div>
                <div><span class="muted">Website</span><strong>{{ company.website || '—' }}</strong></div>
              </div>
            </div>
          </section>

          <section class="panel">
            <div class="panel__head"><h2>Open roles</h2></div>
            <div class="data-list">
              @for (job of jobs(); track job.jobId) {
                <a class="data-row" [routerLink]="['/jobs', job.jobId]">
                  <span class="data-row__main">
                    <span class="data-row__title">{{ job.jobTitle }}</span>
                    <span class="data-row__meta">
                      <span>{{ humanize(job.jobType) }}</span><span>{{ humanize(job.jobPosition) }}</span>
                      <span>{{ job.jobLocation }}</span>
                      <span class="mono">{{ formatMoney(job.jobMinSalary, job.salaryCurrency) }} – {{ formatMoney(job.jobMaxSalary, job.salaryCurrency) }}</span>
                    </span>
                  </span>
                  <span class="muted" style="font-size: 0.75rem">By {{ formatDate(job.applicationDeadline) }}</span>
                </a>
              } @empty {
                <app-empty-state title="No open roles" message="This company has no active jobs right now." icon="briefcase" />
              }
            </div>
          </section>
        </div>

        @if (session.isEmployer()) {
          <div class="stack">
            @if (stats(); as stats) {
              <section class="panel">
                <div class="panel__head"><h2>Hiring activity</h2></div>
                <div class="panel__body grid grid--2">
                  <div class="stat"><span class="stat__value">{{ stats.totalJobs }}</span><span class="stat__label">Total jobs</span></div>
                  <div class="stat"><span class="stat__value">{{ stats.activeJobs }}</span><span class="stat__label">Active jobs</span></div>
                  <div class="stat"><span class="stat__value">{{ stats.totalApplications }}</span><span class="stat__label">Applications</span></div>
                  <div class="stat"><span class="stat__value">{{ stats.applicationsLast7Days }}</span><span class="stat__label">Last 7 days</span></div>
                </div>
              </section>
            }

            <section class="panel">
              <div class="panel__head"><h2>Manage company</h2></div>
              <div class="panel__body stack">
                <a class="btn btn--primary btn--block" [routerLink]="['/companies', company.id, 'edit']">
                  <app-icon name="edit" [size]="16" /> Edit details
                </a>
                <button type="button" class="btn btn--ghost btn--block" (click)="setActive(!company.isActive)">
                  <app-icon name="shield" [size]="16" /> {{ company.isActive ? 'Deactivate' : 'Activate' }}
                </button>
                @if (session.isAdmin()) {
                  <button type="button" class="btn btn--ghost btn--block" (click)="verify(!company.isVerified)">
                    <app-icon name="check" [size]="16" /> {{ company.isVerified ? 'Unverify' : 'Verify' }}
                  </button>
                }
                <form class="stack" [formGroup]="transferForm" (ngSubmit)="transfer()">
                  <label class="field">
                    <span class="field__label">Transfer ownership</span>
                    <input class="input" type="email" formControlName="newOwnerEmail" placeholder="new.owner@example.com" />
                  </label>
                  <button class="btn btn--ghost btn--block" type="submit">Transfer to this email</button>
                </form>
                <button type="button" class="btn btn--danger btn--block" (click)="remove()">
                  <app-icon name="trash" [size]="16" /> Delete company
                </button>
              </div>
            </section>
          </div>
        }
      </div>
    } @else if (!loading()) {
      <app-empty-state title="Company not found" message="It may be inactive or have been removed." icon="building" />
    }
  `,
})
export class CompanyDetailComponent implements OnInit {
  readonly session = inject(SessionService);
  private readonly api = inject(CompaniesApiService);
  private readonly jobsApi = inject(CompanyJobsApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly company = signal<CompanyResponseDto | null>(null);
  readonly jobs = signal<CompanyJobDto[]>([]);
  readonly stats = signal<CompanyStatsDto | null>(null);
  readonly loading = signal(true);
  readonly humanize = humanizeEnum;
  readonly formatEnum = formatEnum;
  readonly formatDate = formatDate;
  readonly formatMoney = formatMoney;

  readonly transferForm = this.fb.group({ newOwnerEmail: ['', [Validators.required, Validators.email]] });
  private id = '';

  ngOnInit(): void {
    this.id = this.route.snapshot.paramMap.get('id') ?? '';
    this.api.getById(this.id).subscribe({
      next: (company) => {
        this.company.set(company);
        this.loading.set(false);
        this.jobsApi.byCompany(this.id).subscribe((jobs) => this.jobs.set(jobs));
        if (this.session.isEmployer()) {
          this.api.stats(this.id).pipe(catchError(() => of(null))).subscribe((stats) => this.stats.set(stats));
        }
      },
      error: () => this.loading.set(false),
    });
  }

  setActive(active: boolean): void {
    this.api.setActive(this.id, active).subscribe((company) => {
      this.company.set(company);
      this.toasts.success(active ? 'Company activated' : 'Company deactivated');
    });
  }

  verify(verified: boolean): void {
    this.api.verify(this.id, verified).subscribe((company) => {
      this.company.set(company);
      this.toasts.success(verified ? 'Company verified' : 'Verification removed');
    });
  }

  transfer(): void {
    if (this.transferForm.invalid) {
      this.transferForm.markAllAsTouched();
      return;
    }
    const email = this.transferForm.controls.newOwnerEmail.value;
    if (!email) return;
    this.api.transfer(this.id, { newOwnerEmail: email }).subscribe((company) => {
      this.company.set(company);
      this.transferForm.reset();
      this.toasts.success('Ownership transferred');
    });
  }

  remove(): void {
    if (!window.confirm('Delete this company? Jobs must be removed first.')) return;
    this.api.delete(this.id).subscribe(() => {
      this.toasts.success('Company deleted');
      void this.router.navigate(['/companies']);
    });
  }
}
