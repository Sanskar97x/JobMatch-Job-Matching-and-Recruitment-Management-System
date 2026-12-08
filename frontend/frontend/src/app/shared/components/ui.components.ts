import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { UiIconComponent, type IconName } from './ui-icon.component';

@Component({
  selector: 'app-page-header',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="page-header">
      <div class="page-header__copy">
        <h1>{{ title() }}</h1>
        @if (subtitle()) {
          <p class="page-header__subtitle">{{ subtitle() }}</p>
        }
      </div>
      <div class="page-actions"><ng-content /></div>
    </header>
  `,
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  readonly subtitle = input('');
}

@Component({
  selector: 'app-empty-state',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiIconComponent],
  template: `
    <div class="empty">
      <span class="empty__mark"><app-icon [name]="icon()" [size]="22" /></span>
      <strong>{{ title() }}</strong>
      @if (message()) {
        <p>{{ message() }}</p>
      }
      <div class="page-actions"><ng-content /></div>
    </div>
  `,
})
export class EmptyStateComponent {
  readonly title = input('Nothing here yet');
  readonly message = input('');
  readonly icon = input<IconName>('spark');
}

@Component({
  selector: 'app-status-pill',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span [class]="pillClass()">{{ label() }}</span>`,
})
export class StatusPillComponent {
  readonly status = input.required<string>();
  readonly label = computed(() => this.humanize(this.status()));
  readonly pillClass = computed(() => {
    const value = this.status().toLowerCase();
    if (['accepted', 'active', 'verified', 'read', 'success'].includes(value)) return 'pill pill--success';
    if (['pending', 'underreview', 'shortlisted', 'inprogress', 'unread'].includes(value)) return 'pill pill--warning';
    if (['rejected', 'withdrawn', 'inactive', 'expired', 'cancelled'].includes(value)) return 'pill pill--danger';
    if (['interviewscheduled', 'published'].includes(value)) return 'pill pill--info';
    return 'pill';
  });

  private humanize(value: string): string {
    return value
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/_/g, ' ')
      .replace(/^\w/, (char) => char.toUpperCase());
  }
}

@Component({
  selector: 'app-match-meter',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div>
      <div class="match-main">
        <span class="match-score mono">{{ percentage() }}%</span>
        <span class="match-label">skill match</span>
      </div>
      <div class="match-track" [attr.aria-label]="percentage() + ' percent skill match'" role="img">
        @for (segment of segments; track $index) {
          <span
            class="match-segment"
            [class.is-on]="$index < activeSegments()"
            [class.is-high]="percentage() >= 80"
          ></span>
        }
      </div>
      @if (matched().length || missing().length) {
        <div class="skill-sets">
          <div>
            <div class="skill-set__label">Overlap</div>
            <div class="skill-set__items">
              @for (skill of matched(); track skill) {
                <span class="chip chip--match">{{ skill }}</span>
              } @empty {
                <span class="muted">None yet</span>
              }
            </div>
          </div>
          <div>
            <div class="skill-set__label">Gaps</div>
            <div class="skill-set__items">
              @for (skill of missing(); track skill) {
                <span class="chip chip--missing">{{ skill }}</span>
              } @empty {
                <span class="muted">No gaps</span>
              }
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class MatchMeterComponent {
  readonly percentage = input(0);
  readonly matched = input<string[]>([]);
  readonly missing = input<string[]>([]);
  readonly segments = Array.from({ length: 10 }, (_, index) => index);
  readonly activeSegments = computed(() => Math.round((Math.max(0, Math.min(100, this.percentage())) / 100) * 10));
}

@Component({
  selector: 'app-pagination',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [UiIconComponent],
  template: `
    @if (totalCount() > 0) {
      <div class="pagination">
        <span>
          {{ from() }}–{{ to() }} of <span class="mono">{{ totalCount() }}</span>
        </span>
        <div class="row">
          <button
            type="button"
            class="btn btn--ghost btn--small"
            [disabled]="page() <= 1"
            (click)="change(page() - 1)"
          >
            <app-icon name="chevron-left" [size]="15" /> Previous
          </button>
          <span class="mono">Page {{ page() }} / {{ totalPages() }}</span>
          <button
            type="button"
            class="btn btn--ghost btn--small"
            [disabled]="page() >= totalPages()"
            (click)="change(page() + 1)"
          >
            Next <app-icon name="chevron-right" [size]="15" />
          </button>
        </div>
      </div>
    }
  `,
})
export class PaginationComponent {
  readonly page = input(1);
  readonly pageSize = input(10);
  readonly totalCount = input(0);
  readonly pageChange = output<number>();
  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.totalCount() / Math.max(1, this.pageSize()))));
  readonly from = computed(() => (this.page() - 1) * this.pageSize() + 1);
  readonly to = computed(() => Math.min(this.page() * this.pageSize(), this.totalCount()));

  change(page: number): void {
    if (page >= 1 && page <= this.totalPages()) this.pageChange.emit(page);
  }
}
