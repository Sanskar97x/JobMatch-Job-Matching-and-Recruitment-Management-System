import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { CandidateMatchResultDto, JobMatchResultDto } from '../../models/api.models';
import { ApiService } from '../api.service';

@Injectable({ providedIn: 'root' })
export class MatchingApiService extends ApiService {
  recommended(minMatch = 30, take = 20): Observable<JobMatchResultDto[]> {
    return this.http.get<JobMatchResultDto[]>(this.url('matching/recommended-jobs'), {
      params: this.params({ minMatch, take }),
    });
  }

  myMatch(jobId: string): Observable<JobMatchResultDto> {
    return this.http.get<JobMatchResultDto>(this.url(`matching/jobs/${jobId}/my-match`));
  }

  candidates(jobId: string, minMatch = 30, take = 20): Observable<CandidateMatchResultDto[]> {
    return this.http.get<CandidateMatchResultDto[]>(this.url(`matching/jobs/${jobId}/candidates`), {
      params: this.params({ minMatch, take }),
    });
  }
}
