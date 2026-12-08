import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ResumeInfoDto } from '../../models/api.models';
import { ApiService } from '../api.service';

@Injectable({ providedIn: 'root' })
export class ResumeApiService extends ApiService {
  info(): Observable<ResumeInfoDto> {
    return this.http.get<ResumeInfoDto>(this.url('resume/me'));
  }

  upload(file: File, update = false): Observable<ResumeInfoDto> {
    const body = new FormData();
    body.append('file', file);
    return this.http[update ? 'put' : 'post']<ResumeInfoDto>(this.url('resume'), body);
  }

  downloadMine() {
    return this.download('resume/me/download');
  }

  downloadCandidate(candidateId: string) {
    return this.download(`resume/candidates/${candidateId}/download`);
  }

  delete(): Observable<void> {
    return this.http.delete<void>(this.url('resume'));
  }
}
