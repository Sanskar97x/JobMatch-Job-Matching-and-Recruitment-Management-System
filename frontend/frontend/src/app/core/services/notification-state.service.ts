import { inject, Injectable, signal } from '@angular/core';
import { catchError, of } from 'rxjs';
import { NotificationsApiService } from './api/notifications.api';

/** Shared unread badge state so the shell and notifications page stay in sync. */
@Injectable({ providedIn: 'root' })
export class NotificationStateService {
  private readonly api = inject(NotificationsApiService);
  private readonly count = signal(0);
  readonly unreadCount = this.count.asReadonly();

  refresh(): void {
    if (typeof localStorage === 'undefined' || !localStorage.getItem('jobmatch.token')) {
      this.count.set(0);
      return;
    }
    this.api
      .unreadCount()
      .pipe(catchError(() => of({ unreadCount: 0 })))
      .subscribe((result) => this.count.set(result.unreadCount ?? 0));
  }

  set(count: number): void {
    this.count.set(Math.max(0, count));
  }
}
