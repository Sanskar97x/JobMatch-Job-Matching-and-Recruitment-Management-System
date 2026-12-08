import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import {
  CompanyJobDto,
  CreateJobDto,
  JobFilterResponseDto,
  JobResponseDto,
  UpdateJobDto,
} from '../../models/api.models';
import { ApiService } from '../api.service';

@Injectable({ providedIn: 'root' })
export class JobsApiService extends ApiService {
  search(filter: {
    keyword?: string;
    location?: string;
    isRemote?: boolean;
    jobType?: string;
    jobPosition?: string;
    minSalary?: number;
    maxExperience?: number;
    companyId?: string;
    page: number;
    pageSize: number;
  }): Observable<JobFilterResponseDto> {
    return this.http.get<JobFilterResponseDto>(this.url('jobs'), { params: this.params(filter) });
  }

  getById(id: string): Observable<JobResponseDto> {
    return this.http.get<JobResponseDto>(this.url(`jobs/${id}`));
  }

  create(dto: CreateJobDto): Observable<JobResponseDto> {
    return this.http.post<JobResponseDto>(this.url('jobs'), dto);
  }

  update(id: string, dto: UpdateJobDto): Observable<JobResponseDto> {
    return this.http.put<JobResponseDto>(this.url(`jobs/${id}`), dto);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(this.url(`jobs/${id}`));
  }
}

/** Used on public company pages where the backend returns a raw array of simplified jobs. */
@Injectable({ providedIn: 'root' })
export class CompanyJobsApiService extends ApiService {
  byCompany(companyId: string): Observable<CompanyJobDto[]> {
    return this.http.get<CompanyJobDto[]>(this.url(`companies/${companyId}/jobs`));
  }
}
