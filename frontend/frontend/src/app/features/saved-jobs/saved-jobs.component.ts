import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PagedResultDto, SavedJobDto, humanizeEnum } from '../../core/models/api.models';
import { SavedJobsApiService } from '../../core/services/api/saved-jobs.api';
import { ToastService } from '../../core/services/toast.service';
import { EmptyStateComponent, PageHeaderComponent, PaginationComponent } from '../../shared/components/ui.components';
import { UiIconComponent } from '../../shared/components/ui-icon.component';
import { formatDate, formatSalaryRange } from '../../shared/utils/format.util';

@Component({
  selector: 'app-saved-jobs',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, UiIconComponent, PageHeaderComponent, EmptyStateComponent, PaginationComponent],
  template: `
    <app-page-header title="Saved jobs" subtitle="Roles you bookmarked for later.">
      <a class="btn btn--ghost btn--small" routerLink="/jobs"><app-icon name="search" [size]="15" /> Browse jobs</a>
    </app-page-header>

    <section class="panel">
      @if (result(); as data) {
        @if (data.items.length) {
          <div class="data-list">
            @for (job of data.items; track job.jobId) {
              <div class="data-row">
                <a class="data-row__main" [routerLink]="['/jobs', job.jobId]">
                  <span class="data-row__title">{{ job.jobTitle }}</span>
                  <span class="data-row__meta">
                    <span>{{ job.companyName }}</span>
                    <span>{{ job.jobLocation }}</span>
                    <span class="mono">{{ formatSalary(job) }}</span>
                    <span>Saved {{ formatDate(job.savedAt) }}</span>
                  </span>
                  <span class="row" style="margin-top: 0.3rem">
                    <span class="chip">{{ humanize(job.jobType) }}</span>
                    @if (!job.isOpen) { <span class="pill pill--danger">Closed</span> }
                  </span>
                </a>
                <div class="data-row__actions">
                  <a class="btn btn--primary btn--small" [routerLink]="['/jobs', job.jobId]">View</a>
                  <button class="btn btn--danger btn--small" type="button" (click)="remove(job)">Remove</button>
                </div>
              </div>
            }
          </div>
          <app-pagination [page]="page()" [pageSize]="data.pageSize" [totalCount]="data.totalCount" (pageChange)="goToPage($event)" />
        } @else {
          <app-empty-state title="Nothing saved yet" message="Use the bookmark button on any job to keep it here." icon="bookmark">
            <a class="btn btn--primary" routerLink="/jobs">Find jobs</a>
          </app-empty-state>
        }
      } @else if (!loading()) {
        <app-empty-state title="Saved jobs unavailable" message="Check that the API is running." icon="bookmark" />
      }
    </section>
  `,
})
export class SavedJobsComponent implements OnInit {
  private readonly api = inject(SavedJobsApiService);
  private readonly toasts = inject(ToastService);

  readonly result = signal<PagedResultDto<SavedJobDto> | null>(null);
  readonly page = signal(1);
  readonly loading = signal(true);
  readonly humanize = humanizeEnum;
  readonly formatDate = formatDate;

  ngOnInit(): void {
    this.load();
  }

  goToPage(page: number): void {
    this.page.set(page);
    this.load();
  }

  remove(job: SavedJobDto): void {
    this.api.remove(job.jobId).subscribe(() => {
      this.toasts.success('Removed from saved jobs');
      if (this.result()?.items.length === 1 && this.page() > 1) this.page.update((value) => value - 1);
      this.load();
    });
  }

  formatSalary(job: SavedJobDto): string {
    return formatSalaryRange(job.jobMinSalary, job.jobMaxSalary, job.salaryCurrency);
  }

  private load(): void {
    this.loading.set(true);
    this.api.list(this.page(), 10).subscribe({
      next: (result) => {
        this.result.set(result);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }
}
