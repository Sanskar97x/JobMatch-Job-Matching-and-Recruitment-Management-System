import { NotificationDto } from '../../core/models/api.models';
import { notificationTarget } from './notification-target.util';

function notification(overrides: Partial<NotificationDto> = {}): NotificationDto {
  return {
    id: 'notification-1',
    type: 'General',
    title: 'Update',
    message: 'Something happened',
    isRead: false,
    createdAt: '2026-01-01T00:00:00Z',
    ...overrides,
  };
}

describe('notificationTarget', () => {
  it('links an application received notification to the applicant review page', () => {
    expect(notificationTarget(notification({ type: 'ApplicationReceived', relatedEntityId: 'application-1' }))).toEqual({
      commands: ['/applicants'],
      queryParams: { applicationId: 'application-1' },
    });
  });

  it('links a status change to the candidate application detail', () => {
    expect(notificationTarget(notification({ type: 'ApplicationStatusChanged', relatedEntityId: 'application-2' }))).toEqual({
      commands: ['/applications', 'application-2'],
    });
  });

  it('returns null when there is no related entity', () => {
    expect(notificationTarget(notification({ type: 'ApplicationReceived' }))).toBeNull();
  });
});
