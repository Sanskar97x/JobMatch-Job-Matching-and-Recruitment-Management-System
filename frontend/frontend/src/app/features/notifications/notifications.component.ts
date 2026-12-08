import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import {
  NOTIFICATION_TYPES,
  NotificationDto,
  NotificationListResponseDto,
  NotificationType,
  humanizeEnum,
} from '../../core/models/api.models';
import { NotificationsApiService } from '../../core/services/api/notifications.api';
import { NotificationStateService } from '../../core/services/notification-state.service';
import { ToastService } from '../../core/services/toast.service';
import { EmptyStateComponent, PageHeaderComponent, PaginationComponent } from '../../shared/components/ui.components';
import { UiIconComponent, type IconName } from '../../shared/components/ui-icon.component';
import { formatDateTime } from '../../shared/utils/format.util';
import { notificationTarget } from '../../shared/utils/notification-target.util';

@Component({
  selector: 'app-notifications',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule, UiIconComponent, PageHeaderComponent, EmptyStateComponent, PaginationComponent],
  template: `
    <app-page-header title="Notifications" subtitle="Application and company updates from the API.">
      <div class="page-actions">
        <button class="btn btn--ghost btn--small" type="button" (click)="markAll()">Mark all read</button>
        <button class="btn btn--danger btn--small" type="button" (click)="deleteRead()">Clear read</button>
      </div>
    </app-page-header>

    <div class="filters">
      <label class="checkbox-field">
        <input type="checkbox" [(ngModel)]="unreadOnly" (ngModelChange)="reload()" />
        <span>Unread only</span>
      </label>
      <label class="field">
        <span class="field__label">Type</span>
        <select class="select" [(ngModel)]="type" (ngModelChange)="reload()">
          <option value="">All types</option>
          @for (option of types; track option) { <option [value]="option">{{ humanize(option) }}</option> }
        </select>
      </label>
      <span class="muted" style="align-self: end">{{ unread() }} unread</span>
    </div>

    <section class="panel" style="margin-top: 1rem">
      @if (result(); as data) {
        @if (data.items.length) {
          <div class="data-list">
            @for (item of data.items; track item.id) {
              <div class="notification-row" [class.is-unread]="!item.isRead">
                <button
                  type="button"
                  class="notification-row__link"
                  [disabled]="!targetFor(item)"
                  (click)="open(item)"
                >
                  <span class="notification-row__icon"><app-icon [name]="iconFor(item.type)" [size]="18" /></span>
                  <span class="notification-row__body">
                    <span class="spread">
                      <strong>{{ item.title }}</strong>
                      <span class="muted" style="font-size: 0.75rem">{{ formatDateTime(item.createdAt) }}</span>
                    </span>
                    <span class="muted">{{ item.message }}</span>
                    <span class="chip">{{ humanize(item.type) }}</span>
                  </span>
                </button>
                <div class="data-row__actions">
                  <button
                    class="notification-row__toggle"
                    type="button"
                    [title]="item.isRead ? 'Mark as unread' : 'Mark as read'"
                    [attr.aria-label]="item.isRead ? 'Mark as unread' : 'Mark as read'"
                    (click)="toggleRead(item)"
                  >
                    <app-icon [name]="item.isRead ? 'eye-off' : 'eye'" [size]="16" />
                  </button>
                  <button class="btn btn--danger btn--small" type="button" (click)="remove(item.id)">Delete</button>
                </div>
              </div>
            }
          </div>
          <app-pagination [page]="page()" [pageSize]="data.pageSize" [totalCount]="data.totalCount" (pageChange)="goToPage($event)" />
        } @else {
          <app-empty-state title="Nothing here" message="Notifications will appear when applications or companies change." icon="bell" />
        }
      } @else if (!loading()) {
        <app-empty-state title="Notifications unavailable" message="Check that the API is running." icon="bell" />
      }
    </section>
  `,
})
export class NotificationsComponent implements OnInit {
  private readonly api = inject(NotificationsApiService);
  private readonly state = inject(NotificationStateService);
  private readonly toasts = inject(ToastService);
  private readonly router = inject(Router);

  readonly types = NOTIFICATION_TYPES;
  readonly humanize = humanizeEnum;
  readonly formatDateTime = formatDateTime;
  readonly targetFor = notificationTarget;
  readonly result = signal<NotificationListResponseDto | null>(null);
  readonly unread = this.state.unreadCount;
  readonly page = signal(1);
  readonly loading = signal(true);
  unreadOnly = false;
  type: NotificationType | '' = '';

  ngOnInit(): void {
    this.load();
  }

  reload(): void {
    this.page.set(1);
    this.load();
  }

  goToPage(page: number): void {
    this.page.set(page);
    this.load();
  }

  iconFor(type: string): IconName {
    if (type === 'ApplicationStatusChanged') return 'chart';
    if (type === 'ApplicationReceived') return 'file';
    if (type === 'CompanyVerification') return 'shield';
    return 'bell';
  }

  open(notification: NotificationDto): void {
    const target = notificationTarget(notification);
    if (!target) return;

    if (!notification.isRead) {
      this.api.markRead(notification.id).subscribe({
        next: () => this.state.refresh(),
        error: () => undefined,
      });
    }
    void this.router.navigate(target.commands, { queryParams: target.queryParams });
  }

  toggleRead(notification: NotificationDto): void {
    const request = notification.isRead ? this.api.markUnread(notification.id) : this.api.markRead(notification.id);
    request.subscribe({
      next: () => {
        this.toasts.success(notification.isRead ? 'Marked as unread' : 'Marked as read');
        this.state.refresh();
        this.load();
      },
      error: () => undefined,
    });
  }

  markAll(): void {
    this.api.markAllRead().subscribe((result) => {
      this.toasts.success('Notifications updated', `${result.updated} marked as read.`);
      this.state.refresh();
      this.load();
    });
  }

  remove(id: string): void {
    this.api.delete(id).subscribe(() => {
      this.toasts.success('Notification deleted');
      this.state.refresh();
      this.load();
    });
  }

  deleteRead(): void {
    this.api.deleteRead().subscribe((result) => {
      this.toasts.success('Read notifications cleared', `${result.removed} removed.`);
      this.state.refresh();
      this.load();
    });
  }

  private load(): void {
    this.loading.set(true);
    this.api
      .list({
        unreadOnly: this.unreadOnly,
        type: this.type || undefined,
        page: this.page(),
        pageSize: 20,
      })
      .subscribe({
        next: (result) => {
          this.result.set(result);
          this.state.set(result.unreadCount);
          this.loading.set(false);
        },
        error: () => this.loading.set(false),
      });
  }
}
