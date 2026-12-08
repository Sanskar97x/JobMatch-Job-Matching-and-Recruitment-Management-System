import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  DeleteReadBody,
  MarkAllReadBody,
  NotificationListResponseDto,
  UnreadCountBody,
} from '../../models/api.models';
import { ApiService } from '../api.service';

@Injectable({ providedIn: 'root' })
export class NotificationsApiService extends ApiService {
  list(filter: {
    unreadOnly: boolean;
    type?: string;
    page: number;
    pageSize: number;
  }): Observable<NotificationListResponseDto> {
    return this.http.get<NotificationListResponseDto>(this.url('notifications'), {
      params: this.params(filter),
    });
  }

  unreadCount(): Observable<UnreadCountBody> {
    return this.http.get<UnreadCountBody>(this.url('notifications/unread-count'));
  }

  markRead(id: string): Observable<void> {
    return this.http.post<void>(this.url(`notifications/${id}/read`), {});
  }

  markUnread(id: string): Observable<void> {
    return this.http.post<void>(this.url(`notifications/${id}/unread`), {});
  }

  markAllRead(): Observable<MarkAllReadBody> {
    return this.http.post<MarkAllReadBody>(this.url('notifications/read-all'), {});
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(this.url(`notifications/${id}`));
  }

  deleteRead(): Observable<DeleteReadBody> {
    return this.http.delete<DeleteReadBody>(this.url('notifications/read'));
  }
}
