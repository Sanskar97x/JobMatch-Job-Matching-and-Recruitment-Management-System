import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import {
  CompanyFilterResponseDto,
  CompanyResponseDto,
  CompanyStatsDto,
  RegisterCompanyDto,
  TransferOwnershipDto,
  UpdateCompanyDto,
} from '../../models/api.models';
import { ApiService } from '../api.service';

@Injectable({ providedIn: 'root' })
export class CompaniesApiService extends ApiService {
  search(filter: {
    search?: string;
    industry?: string;
    location?: string;
    verifiedOnly: boolean;
    page: number;
    pageSize: number;
  }): Observable<CompanyFilterResponseDto> {
    return this.http.get<CompanyFilterResponseDto>(this.url('companies'), {
      params: this.params(filter),
    });
  }

  getById(id: string): Observable<CompanyResponseDto> {
    return this.http.get<CompanyResponseDto>(this.url(`companies/${id}`));
  }

  mine(): Observable<CompanyResponseDto[]> {
    return this.http.get<CompanyResponseDto[]>(this.url('companies/mine'));
  }

  /** Public directory for Admin screens; /companies/mine is Employee-only. */
  directory(): Observable<Array<Pick<CompanyResponseDto, 'id' | 'companyName' | 'isVerified'>>> {
    return this.search({ verifiedOnly: false, page: 1, pageSize: 50 }).pipe(
      map((result) =>
        result.items.map((company) => ({
          id: company.id,
          companyName: company.companyName,
          isVerified: company.isVerified,
        })),
      ),
    );
  }

  create(dto: RegisterCompanyDto): Observable<CompanyResponseDto> {
    return this.http.post<CompanyResponseDto>(this.url('companies'), dto);
  }

  update(id: string, dto: UpdateCompanyDto): Observable<CompanyResponseDto> {
    return this.http.put<CompanyResponseDto>(this.url(`companies/${id}`), dto);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(this.url(`companies/${id}`));
  }

  setActive(id: string, active: boolean): Observable<CompanyResponseDto> {
    return this.http.post<CompanyResponseDto>(this.url(`companies/${id}/${active ? 'activate' : 'deactivate'}`), {});
  }

  transfer(id: string, dto: TransferOwnershipDto): Observable<CompanyResponseDto> {
    return this.http.post<CompanyResponseDto>(this.url(`companies/${id}/transfer-ownership`), dto);
  }

  stats(id: string): Observable<CompanyStatsDto> {
    return this.http.get<CompanyStatsDto>(this.url(`companies/${id}/stats`));
  }

  verify(id: string, verified: boolean): Observable<CompanyResponseDto> {
    return this.http.post<CompanyResponseDto>(this.url(`companies/${id}/${verified ? 'verify' : 'unverify'}`), {});
  }
}
