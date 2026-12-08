import { Params } from '@angular/router';
import { NotificationDto } from '../../core/models/api.models';

export interface NotificationTarget {
  commands: string[];
  queryParams?: Params;
}

/** Maps a notification to the page that shows the entity it was created for. */
export function notificationTarget(notification: NotificationDto): NotificationTarget | null {
  const id = notification.relatedEntityId;
  if (!id) return null;

  switch (notification.type) {
    case 'ApplicationReceived':
      // relatedEntityId is the application id. The applicants page opens the matching review panel.
      return { commands: ['/applicants'], queryParams: { applicationId: id } };
    case 'ApplicationStatusChanged':
      return { commands: ['/applications', id] };
    case 'CompanyVerification':
      return { commands: ['/companies', id] };
    default:
      return null;
  }
}
