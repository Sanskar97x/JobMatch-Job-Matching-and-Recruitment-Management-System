import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';

/** Shared URL helpers for feature API services. */
export abstract class ApiService {
  protected readonly http = inject(HttpClient);
  protected readonly api = inject(API_BASE_URL);

  protected url(path: string): string {
    return `${this.api}/${path.replace(/^\/+/, '')}`;
  }

  protected download(path: string): Observable<HttpResponse<Blob>> {
    return this.http.get(this.url(path), { responseType: 'blob', observe: 'response' });
  }

  /** Builds query parameters, omitting null/undefined values so backend defaults apply. */
  protected params(
    values: Record<string, string | number | boolean | null | undefined>,
  ): HttpParams {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(values)) {
      if (value !== null && value !== undefined && value !== '') {
        params = params.set(key, String(value));
      }
    }
    return params;
  }
}
