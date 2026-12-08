import { Injectable, signal } from '@angular/core';
import { UserProfileResponseDto } from '../models/api.models';

/** Shared profile snapshot so the shell and the profile page stay in sync after a save. */
@Injectable({ providedIn: 'root' })
export class ProfileStateService {
  private readonly current = signal<UserProfileResponseDto | null>(null);
  readonly profile = this.current.asReadonly();

  set(profile: UserProfileResponseDto | null): void {
    this.current.set(profile);
  }
}
