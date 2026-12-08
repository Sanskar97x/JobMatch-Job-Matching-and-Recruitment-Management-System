import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  APPLICATION_STATUSES,
  ApplicationResponseDto,
  ApplicationDetailDto,
  PagedResultDto,
  humanizeEnum,
} from '../../core/models/api.models';
import { ApplicationsApiService } from '../../core/services/api/applications.api';
import { ResumeApiService } from '../../core/services/api/resume.api';
import { ToastService } from '../../core/services/toast.service';
import { saveBlobResponse } from '../../core/utils/file.util';
import { EmptyStateComponent, PageHeaderComponent, PaginationComponent, StatusPillComponent } from '../../shared/components/ui.components';
import { UiIconComponent } from '../../shared/components/ui-icon.component';
import { formatDateTime } from '../../shared/utils/format.util';

@Component({
  selector: 'app-my-applications',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, RouterLink, UiIconComponent, PageHeaderComponent, EmptyStateComponent, PaginationComponent, StatusPillComponent],
  template: `
    <app-page-header title="Your applications" subtitle="Every role you have applied to and where it stands.">
      <a class="btn btn--ghost btn--small" routerLink="/jobs"><app-icon name="search" [size]="15" /> Find more jobs</a>
    </app-page-header>

    <div class="filters" style="grid-template-columns: minmax(12rem, 18rem) auto">
      <label class="field">
        <span class="field__label">Status</span>
        <select class="select" [ngModel]="status()" (ngModelChange)="setStatus($event)">
          <option value="">All statuses</option>
          @for (option of statuses; track option) { <option [value]="option">{{ humanize(option) }}</option> }
        </select>
      </label>
      <div class="row" style="align-self: end"><span class="muted">{{ result()?.totalCount ?? 0 }} applications</span></div>
    </div>

    <section class="panel" style="margin-top: 1rem">
      @if (result(); as data) {
        @if (data.items.length) {
          <div class="data-list">
            @for (application of data.items; track application.applicationId) {
              <div class="data-row">
                <a class="data-row__main" [routerLink]="['/applications', application.applicationId]">
                  <span class="data-row__title">{{ application.jobTitle }}</span>
                  <span class="data-row__meta">
                    <span>{{ application.companyName }}</span>
                    <span>{{ application.jobLocation }}</span>
                    <span>Applied {{ formatDateTime(application.appliedDate) }}</span>
                    @if (!application.jobIsOpen) { <span class="pill pill--danger">Job closed</span> }
                  </span>
                </a>
                <div class="data-row__actions">
                  <app-status-pill [status]="application.status" />
                  <a class="btn btn--ghost btn--small" [routerLink]="['/applications', application.applicationId]">Detail</a>
                  @if (application.status === 'Pending') {
                    <button class="btn btn--danger btn--small" type="button" (click)="withdraw(application)">Withdraw</button>
                  }
                </div>
              </div>
            }
          </div>
          <app-pagination [page]="page()" [pageSize]="data.pageSize" [totalCount]="data.totalCount" (pageChange)="goToPage($event)" />
        } @else {
          <app-empty-state title="No applications yet" message="When you apply to a job, it will appear here." icon="file">
            <a class="btn btn--primary" routerLink="/jobs">Browse jobs</a>
          </app-empty-state>
        }
      } @else if (!loading()) {
        <app-empty-state title="Applications unavailable" message="Check that the API is running." icon="file" />
      }
    </section>
  `,
})
export class MyApplicationsComponent implements OnInit {
  private readonly api = inject(ApplicationsApiService);
  private readonly toasts = inject(ToastService);

  readonly statuses = APPLICATION_STATUSES;
  readonly humanize = humanizeEnum;
  readonly formatDateTime = formatDateTime;
  readonly result = signal<PagedResultDto<ApplicationResponseDto> | null>(null);
  readonly status = signal('');
  readonly page = signal(1);
  readonly loading = signal(true);

  ngOnInit(): void {
    this.load();
  }

  setStatus(status: string): void {
    this.status.set(status);
    this.page.set(1);
    this.load();
  }

  goToPage(page: number): void {
    this.page.set(page);
    this.load();
  }

  withdraw(application: ApplicationResponseDto): void {
    if (!window.confirm(`Withdraw your application for ${application.jobTitle}?`)) return;
    this.api.withdraw(application.applicationId).subscribe(() => {
      this.toasts.success('Application withdrawn');
      this.load();
    });
  }

  private load(): void {
    this.loading.set(true);
    this.api
      .mine({ status: this.status() || undefined, page: this.page(), pageSize: 10 })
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
  selector: 'app-my-application-detail',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, UiIconComponent, PageHeaderComponent, EmptyStateComponent, StatusPillComponent],
  template: `
    <app-page-header title="Application detail" subtitle="Your submission and its current status.">
      <a class="btn btn--ghost btn--small" routerLink="/applications"><app-icon name="chevron-left" [size]="15" /> All applications</a>
    </app-page-header>

    @if (application(); as item) {
      <div class="grid grid--split">
        <section class="panel">
          <div class="panel__head">
            <h2>{{ item.jobTitle }}</h2>
            <app-status-pill [status]="item.status" />
          </div>
          <div class="panel__body stack">
            <div class="detail-facts">
              <div><span class="muted">Company</span><strong>{{ item.companyName }}</strong></div>
              <div><span class="muted">Location</span><strong>{{ item.jobLocation }}</strong></div>
              <div><span class="muted">Applied</span><strong>{{ formatDateTime(item.appliedDate) }}</strong></div>
              <div><span class="muted">Last update</span><strong>{{ formatDateTime(item.statusUpdatedAt) }}</strong></div>
            </div>
            @if (item.coverLetter) {
              <div>
                <h3 style="margin-bottom: 0.4rem">Cover letter</h3>
                <p class="prose-text">{{ item.coverLetter }}</p>
              </div>
            }
            @if (item.resumeUrl) {
              <div>
                <h3 style="margin-bottom: 0.4rem">Submitted resume</h3>
                <p class="field__hint">Stored as an API file key, not a public link. Download it through the authenticated endpoint.</p>
                <button class="btn btn--ghost" type="button" (click)="downloadResume()">
                  <app-icon name="download" [size]="16" /> Download resume
                </button>
              </div>
            }
            @if (item.status === 'Pending') {
              <button class="btn btn--danger" type="button" (click)="withdraw()">Withdraw application</button>
            }
          </div>
        </section>
        <section class="panel">
          <div class="panel__head"><h2>What happens next</h2></div>
          <div class="panel__body stack">
            <p class="muted">Employers move applications through Under Review, Shortlisted, Interview Scheduled, then Accepted or Rejected. Each change creates a notification.</p>
            <a class="btn btn--ghost" routerLink="/notifications">View notifications</a>
          </div>
        </section>
      </div>
    } @else if (!loading()) {
      <app-empty-state title="Application not found" message="It may have been withdrawn." icon="file">
        <a class="btn btn--primary" routerLink="/applications">Back to applications</a>
      </app-empty-state>
    }
  `,
})
export class MyApplicationDetailComponent implements OnInit {
  private readonly api = inject(ApplicationsApiService);
  private readonly resumeApi = inject(ResumeApiService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);

  readonly application = signal<ApplicationDetailDto | null>(null);
  readonly loading = signal(true);
  readonly formatDateTime = formatDateTime;
  private id = '';

  ngOnInit(): void {
    this.id = this.route.snapshot.paramMap.get('id') ?? '';
    this.api.mineById(this.id).subscribe({
      next: (application) => {
        this.application.set(application);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  downloadResume(): void {
    this.resumeApi.downloadMine().subscribe({
      next: (response) => saveBlobResponse(response, 'resume'),
    });
  }

  withdraw(): void {
    if (!window.confirm('Withdraw this application?')) return;
    this.api.withdraw(this.id).subscribe(() => {
      this.toasts.success('Application withdrawn');
      void this.router.navigate(['/applications']);
    });
  }
}
