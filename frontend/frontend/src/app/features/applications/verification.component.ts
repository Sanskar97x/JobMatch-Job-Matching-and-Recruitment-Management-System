import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CompanyListDto } from '../../core/models/api.models';
import { CompaniesApiService } from '../../core/services/api/companies.api';
import { ToastService } from '../../core/services/toast.service';
import { EmptyStateComponent, PageHeaderComponent } from '../../shared/components/ui.components';

@Component({
  selector: 'app-verification',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, PageHeaderComponent, EmptyStateComponent],
  template: `
    <app-page-header title="Company verification" subtitle="Admin-only controls for trust badges." />
    <section class="panel">
      <div class="panel__head"><strong>{{ companies().length }} companies</strong></div>
      @if (companies().length) {
        <div class="data-list">
          @for (company of companies(); track company.id) {
            <div class="data-row">
              <a class="data-row__main" [routerLink]="['/companies', company.id]">
                <span class="data-row__title">{{ company.companyName }}</span>
                <span class="data-row__meta">
                  <span>{{ company.industry || 'Industry not set' }}</span>
                  <span>{{ company.location || 'Location not set' }}</span>
                  <span class="mono">{{ company.activeJobCount }} open</span>
                </span>
              </a>
              <div class="data-row__actions">
                <span class="pill" [class.pill--success]="company.isVerified" [class.pill--danger]="!company.isVerified">
                  {{ company.isVerified ? 'Verified' : 'Unverified' }}
                </span>
                <button class="btn btn--ghost btn--small" type="button" (click)="toggle(company)">
                  {{ company.isVerified ? 'Unverify' : 'Verify' }}
                </button>
              </div>
            </div>
          }
        </div>
      } @else {
        <app-empty-state title="No companies to review" message="Registered companies will appear here." icon="shield" />
      }
    </section>
  `,
})
export class VerificationComponent implements OnInit {
  private readonly api = inject(CompaniesApiService);
  private readonly toasts = inject(ToastService);

  readonly companies = signal<CompanyListDto[]>([]);

  ngOnInit(): void {
    this.api.search({ verifiedOnly: false, page: 1, pageSize: 50 }).subscribe((result) => this.companies.set(result.items));
  }

  toggle(company: CompanyListDto): void {
    this.api.verify(company.id, !company.isVerified).subscribe(() => {
      this.companies.update((items) =>
        items.map((item) => (item.id === company.id ? { ...item, isVerified: !item.isVerified } : item)),
      );
      this.toasts.success(company.isVerified ? 'Verification removed' : 'Company verified');
    });
  }
}
