import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { API_BASE_URL } from '../../config/api.config';
import { toAppError } from '../../models/app-error.model';
import { AuthService } from '../auth.service';
import { SessionService } from '../session.service';
import { TokenService } from '../token.service';
import { ApplicationsApiService } from './applications.api';
import { JobsApiService } from './jobs.api';
import { MatchingApiService } from './matching.api';
import { NotificationsApiService } from './notifications.api';
import { ResumeApiService } from './resume.api';
import { SavedJobsApiService } from './saved-jobs.api';

function jwt(role: string): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = btoa(
    JSON.stringify({
      exp: Math.floor(Date.now() / 1000) + 3600,
      nameid: 'user-1',
      role,
    }),
  );
  return `${header}.${payload}.signature`;
}

/** The backend writes ClaimTypes.Role, which .NET serializes under its full URI. */
function backendJwt(roles: string | string[]): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payload = btoa(
    JSON.stringify({
      exp: Math.floor(Date.now() / 1000) + 3600,
      'http://schemas.microsoft.com/ws/2005/05/identity/claims/nameidentifier': 'user-1',
      'http://schemas.microsoft.com/ws/2008/06/identity/claims/role': roles,
    }),
  );
  return `${header}.${payload}.signature`;
}

async function rejected(promise: Promise<unknown>): Promise<unknown> {
  return promise.then(
    () => null,
    (error) => error,
  );
}

describe('Backend API contract', () => {
  let http: HttpTestingController;
  const base = 'https://localhost:5001/api';

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: API_BASE_URL, useValue: base }],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('maps the backend job envelope with its jobs property', async () => {
    const api = TestBed.inject(JobsApiService);
    const payload = {
      jobs: [
        {
          jobId: 'job-1',
          jobTitle: 'Frontend Developer',
          jobPosition: 'MidLevel',
          jobType: 'Contract',
          jobExperience: 3,
          jobMinSalary: 50000,
          jobMaxSalary: 90000,
          salaryCurrency: 'NPR',
          jobLocation: 'Remote',
          isRemote: true,
          jobCreatedAt: '2026-11-19T08:55:08.2460166',
          applicationDeadline: '2027-03-31T00:00:00',
          companyId: 'company-1',
          companyName: 'Acme Tech',
        },
      ],
      totalCount: 1,
      page: 1,
      pageSize: 12,
      totalPages: 1,
    };

    const resultPromise = firstValueFrom(api.search({ page: 1, pageSize: 12 }));
    const request = http.expectOne(`${base}/jobs?page=1&pageSize=12`);
    expect(request.request.method).toBe('GET');
    request.flush(payload);

    const result = await resultPromise;
    expect(result.jobs[0].jobId).toBe('job-1');
    expect(result.jobs[0].jobType).toBe('Contract');
    expect(result.totalCount).toBe(1);
  });

  it('posts applications with the exact ApplyJobDto wire fields', async () => {
    const api = TestBed.inject(ApplicationsApiService);
    const dto = { jobId: 'job-1', coverLetter: 'I am interested.' };
    const resultPromise = firstValueFrom(api.apply(dto));
    const request = http.expectOne(`${base}/applications`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(dto);
    expect(request.request.body).not.toHaveProperty('resumeUrl');
    request.flush({ applicationId: 'app-1', status: 'Pending' });
    expect((await resultPromise).applicationId).toBe('app-1');
  });

  it('posts to the mark-unread endpoint for notifications', async () => {
    const api = TestBed.inject(NotificationsApiService);
    const resultPromise = firstValueFrom(api.markUnread('notification-1'));
    const request = http.expectOne(`${base}/notifications/notification-1/unread`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({});
    request.flush(null);
    await resultPromise;
  });

  it('sends minMatch and take as matching query parameters', async () => {
    const api = TestBed.inject(MatchingApiService);
    const resultPromise = firstValueFrom(api.recommended(45, 8));
    const request = http.expectOne(`${base}/matching/recommended-jobs?minMatch=45&take=8`);
    expect(request.request.method).toBe('GET');
    request.flush([]);
    expect(await resultPromise).toEqual([]);
  });

  it('uploads resumes as multipart field named file', async () => {
    const api = TestBed.inject(ResumeApiService);
    const file = new File(['resume'], 'resume.pdf', { type: 'application/pdf' });
    const resultPromise = firstValueFrom(api.upload(file, false));
    const request = http.expectOne(`${base}/resume`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body instanceof FormData).toBe(true);
    expect((request.request.body as FormData).get('file')).toBe(file);
    request.flush({
      hasResume: true,
      fileName: 'resume.pdf',
      contentType: 'application/pdf',
      uploadedAt: '2026-01-01T00:00:00',
    });
    expect((await resultPromise).hasResume).toBe(true);
  });

  it('uses the POST save endpoint for candidate bookmarks', async () => {
    const api = TestBed.inject(SavedJobsApiService);
    const resultPromise = firstValueFrom(api.save('job-7'));
    const request = http.expectOne(`${base}/saved-jobs/job-7`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({});
    request.flush({ jobId: 'job-7', savedAt: '2026-01-01T00:00:00' });
    expect((await resultPromise).jobId).toBe('job-7');
  });

  it('keeps the nested auth failure message as the displayed detail', async () => {
    const api = TestBed.inject(AuthService);
    const resultPromise = firstValueFrom(api.login('nobody@example.com', 'wrong'));
    http.expectOne(`${base}/Auth/Login`).flush(
      {
        data: {
          message: 'Invalid email/username or password',
          token: null,
          expiresAt: '0001-01-01T00:00:00',
          userId: '00000000-0000-0000-0000-000000000000',
          fullname: null,
          role: null,
        },
        message: 'Login Failed',
        status: false,
      },
      { status: 400, statusText: 'Bad Request' },
    );
    const error = (await rejected(resultPromise)) as { detail?: string };
    expect(error?.detail).toBe('Invalid email/username or password');
  });

  it('establishes the session for a successful login with a Candidate role', async () => {
    const api = TestBed.inject(AuthService);
    const session = TestBed.inject(SessionService);
    const tokens = TestBed.inject(TokenService);
    const token = jwt('Candidate');
    const resultPromise = firstValueFrom(api.login('candidate@example.com', 'secret'));
    http.expectOne(`${base}/Auth/Login`).flush({
      data: {
        message: 'Login Successful',
        token,
        expiresAt: '2027-01-01T00:00:00',
        userId: 'user-1',
        fullname: 'Jane Doe',
        role: 'Candidate',
      },
      message: 'Login Successful',
      status: true,
    });
    await resultPromise;
    expect(tokens.token).toBe(token);
    expect(session.user()?.role).toBe('Candidate');
    expect(session.isCandidate()).toBe(true);
    expect(session.isEmployee()).toBe(false);
    expect(session.isEmployer()).toBe(false);
  });

  it('normalizes role claims from the JWT instead of trusting the response role', () => {
    const session = TestBed.inject(SessionService);
    session.establish({
      token: jwt('Employee'),
      expiresAt: '2027-01-01T00:00:00',
      userId: 'user-2',
      fullname: 'Employer',
      role: 'Candidate',
    });
    expect(session.user()?.role).toBe('Employee');
    expect(session.isEmployee()).toBe(true);
    expect(session.isEmployer()).toBe(true);
    expect(session.isCandidate()).toBe(false);
  });

  it('recognizes the full-URI role claim emitted by the .NET JWT handler', () => {
    const session = TestBed.inject(SessionService);
    const tokens = TestBed.inject(TokenService);
    session.establish({
      token: backendJwt('Candidate'),
      expiresAt: '2027-01-01T00:00:00',
      userId: 'user-1',
      fullname: 'Jane Doe',
      role: null,
    });
    expect(tokens.roles).toEqual(['Candidate']);
    expect(session.user()?.role).toBe('Candidate');
    expect(session.isCandidate()).toBe(true);
  });

  it('reads multiple roles from a single JWT claim', () => {
    const tokens = TestBed.inject(TokenService);
    tokens.set(backendJwt(['Candidate', 'Employee']));
    expect(tokens.roles).toEqual(['Candidate', 'Employee']);
  });

  it('prefers data.message from the auth failure envelope', () => {
    const error = toAppError(
      400,
      {
        data: { message: 'Invalid email/username or password' },
        message: 'Login Failed',
        status: false,
      },
      'Sign in failed',
    );
    expect(error.detail).toBe('Invalid email/username or password');
    expect(error.title).toBe('Check your input');
  });

  it('surfaces the backend plain-text verification conflict', () => {
    const message = 'Your company must be verified by an admin before you can post jobs.';
    const error = toAppError(409, message, 'Could not save this job.');
    expect(error.status).toBe(409);
    expect(error.detail).toBe(message);
    expect(error.title).toBe('Conflict');
  });
});
