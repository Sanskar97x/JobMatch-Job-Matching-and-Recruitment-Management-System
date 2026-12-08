import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { UpdateUserProfileDto, UserProfileResponseDto } from '../../models/api.models';
import { ApiService } from '../api.service';

@Injectable({ providedIn: 'root' })
export class ProfileApiService extends ApiService {
  get(): Observable<UserProfileResponseDto> {
    return this.http.get<UserProfileResponseDto>(this.url('profile'));
  }

  update(dto: UpdateUserProfileDto): Observable<UserProfileResponseDto> {
    return this.http.put<UserProfileResponseDto>(this.url('profile'), dto);
  }
}
