import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  ApplicantDetailDto,
  ApplicationDetailDto,
  ApplicationResponseDto,
  ApplicationStatusUpdateResultDto,
  ApplyJobDto,
  HasAppliedBody,
  JobApplicationSummaryDto,
  PagedResultDto,
  UpdateApplicationStatusDto,
  ApplicantListItemDto,
} from '../../models/api.models';
import { ApiService } from '../api.service';

@Injectable({ providedIn: 'root' })
export class ApplicationsApiService extends ApiService {
  apply(dto: ApplyJobDto): Observable<ApplicationDetailDto> {
    return this.http.post<ApplicationDetailDto>(this.url('applications'), dto);
  }

  mine(filter: { status?: string; page: number; pageSize: number }): Observable<PagedResultDto<ApplicationResponseDto>> {
    return this.http.get<PagedResultDto<ApplicationResponseDto>>(this.url('applications/mine'), {
      params: this.params(filter),
    });
  }

  mineById(id: string): Observable<ApplicationDetailDto> {
    return this.http.get<ApplicationDetailDto>(this.url(`applications/mine/${id}`));
  }

  hasApplied(jobId: string): Observable<HasAppliedBody> {
    return this.http.get<HasAppliedBody>(this.url(`applications/jobs/${jobId}/applied`));
  }

  withdraw(id: string): Observable<void> {
    return this.http.delete<void>(this.url(`applications/mine/${id}`));
  }

  applicants(
    jobId: string,
    filter: { status?: string; page: number; pageSize: number },
  ): Observable<PagedResultDto<ApplicantListItemDto>> {
    return this.http.get<PagedResultDto<ApplicantListItemDto>>(this.url(`applications/jobs/${jobId}`), {
      params: this.params(filter),
    });
  }

  summary(jobId: string): Observable<JobApplicationSummaryDto> {
    return this.http.get<JobApplicationSummaryDto>(this.url(`applications/jobs/${jobId}/summary`));
  }

  applicantDetail(id: string): Observable<ApplicantDetailDto> {
    return this.http.get<ApplicantDetailDto>(this.url(`applications/${id}`));
  }

  updateStatus(id: string, dto: UpdateApplicationStatusDto): Observable<ApplicationStatusUpdateResultDto> {
    return this.http.patch<ApplicationStatusUpdateResultDto>(this.url(`applications/${id}/status`), dto);
  }
}
