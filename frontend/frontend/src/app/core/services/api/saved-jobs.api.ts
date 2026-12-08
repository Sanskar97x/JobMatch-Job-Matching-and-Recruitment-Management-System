import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { PagedResultDto, SavedJobDto, SavedStatusBody } from '../../models/api.models';
import { ApiService } from '../api.service';

@Injectable({ providedIn: 'root' })
export class SavedJobsApiService extends ApiService {
  list(page: number, pageSize: number): Observable<PagedResultDto<SavedJobDto>> {
    return this.http.get<PagedResultDto<SavedJobDto>>(this.url('saved-jobs'), {
      params: this.params({ page, pageSize }),
    });
  }

  ids(): Observable<string[]> {
    return this.http.get<string[]>(this.url('saved-jobs/ids'));
  }

  status(jobId: string): Observable<SavedStatusBody> {
    return this.http.get<SavedStatusBody>(this.url(`saved-jobs/${jobId}/status`));
  }

  save(jobId: string): Observable<SavedJobDto> {
    return this.http.post<SavedJobDto>(this.url(`saved-jobs/${jobId}`), {});
  }

  remove(jobId: string): Observable<void> {
    return this.http.delete<void>(this.url(`saved-jobs/${jobId}`));
  }
}
