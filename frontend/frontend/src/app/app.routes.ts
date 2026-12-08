import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './core/guards/route.guards';
import { AppShellComponent } from './shared/components/app-shell.component';
import { PublicShellComponent } from './shared/components/public-shell.component';
import { LoginComponent, RegisterComponent } from './features/auth/auth-pages.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { ApplicantsComponent } from './features/applications/applicants.component';
import { MyApplicationDetailComponent, MyApplicationsComponent } from './features/applications/applications.component';
import { VerificationComponent } from './features/applications/verification.component';
import { CompanyDetailComponent, CompaniesComponent } from './features/companies/companies.component';
import { CompanyEditorComponent } from './features/companies/company-editor.component';
import { JobDetailComponent } from './features/jobs/job-detail.component';
import { JobsBrowserComponent } from './features/jobs/jobs-browser.component';
import { JobEditorComponent } from './features/jobs/job-editor.component';
import { CandidateMatchesComponent, RecommendedJobsComponent } from './features/matching/matching.component';
import { NotificationsComponent } from './features/notifications/notifications.component';
import { HomeComponent, NotFoundComponent } from './features/public/home.component';
import { ProfileComponent } from './features/profile/profile.component';
import { ResumeComponent } from './features/resume/resume.component';
import { SavedJobsComponent } from './features/saved-jobs/saved-jobs.component';

const CANDIDATE = ['Candidate'];
const EMPLOYEE = ['Employee'];
const EMPLOYER_MANAGE = ['Employee', 'Admin'];
const ADMIN = ['Admin'];

export const routes: Routes = [
  {
    // Editor routes are declared first so 'new'/':id/edit' are not captured by the public ':id' detail routes.
    path: '',
    component: AppShellComponent,
    canActivate: [authGuard],
    children: [
      { path: 'jobs/new', component: JobEditorComponent, canActivate: [roleGuard], data: { roles: EMPLOYEE }, title: 'New job' },
      {
        path: 'jobs/:id/edit',
        component: JobEditorComponent,
        canActivate: [roleGuard],
        data: { roles: EMPLOYER_MANAGE },
        title: 'Edit job',
      },
      {
        path: 'companies/new',
        component: CompanyEditorComponent,
        canActivate: [roleGuard],
        data: { roles: EMPLOYEE },
        title: 'New company',
      },
      {
        path: 'companies/:id/edit',
        component: CompanyEditorComponent,
        canActivate: [roleGuard],
        data: { roles: EMPLOYER_MANAGE },
        title: 'Edit company',
      },
    ],
  },
  {
    path: '',
    component: PublicShellComponent,
    children: [
      { path: '', component: HomeComponent, title: 'Job Match' },
      { path: 'jobs', component: JobsBrowserComponent, title: 'Browse jobs' },
      { path: 'jobs/:id', component: JobDetailComponent, title: 'Job detail' },
      { path: 'companies', component: CompaniesComponent, title: 'Companies' },
      { path: 'companies/:id', component: CompanyDetailComponent, title: 'Company' },
      { path: 'login', component: LoginComponent, title: 'Sign in' },
      { path: 'register', component: RegisterComponent, title: 'Create account' },
    ],
  },
  {
    path: '',
    component: AppShellComponent,
    canActivate: [authGuard],
    children: [
      { path: 'dashboard', component: DashboardComponent, title: 'Overview' },
      { path: 'applications', component: MyApplicationsComponent, canActivate: [roleGuard], data: { roles: CANDIDATE }, title: 'Applications' },
      {
        path: 'applications/:id',
        component: MyApplicationDetailComponent,
        canActivate: [roleGuard],
        data: { roles: CANDIDATE },
        title: 'Application detail',
      },
      { path: 'saved-jobs', component: SavedJobsComponent, canActivate: [roleGuard], data: { roles: CANDIDATE }, title: 'Saved jobs' },
      { path: 'matches', component: RecommendedJobsComponent, canActivate: [roleGuard], data: { roles: CANDIDATE }, title: 'Recommended jobs' },
      { path: 'matches/candidates', component: CandidateMatchesComponent, canActivate: [roleGuard], data: { roles: EMPLOYER_MANAGE }, title: 'Find candidates' },
      { path: 'applicants', component: ApplicantsComponent, canActivate: [roleGuard], data: { roles: EMPLOYER_MANAGE }, title: 'Applicants' },
      { path: 'resume', component: ResumeComponent, canActivate: [roleGuard], data: { roles: CANDIDATE }, title: 'Resume' },
      { path: 'notifications', component: NotificationsComponent, title: 'Notifications' },
      { path: 'profile', component: ProfileComponent, title: 'Profile' },
      { path: 'admin/verification', component: VerificationComponent, canActivate: [roleGuard], data: { roles: ADMIN }, title: 'Company verification' },
    ],
  },
  {
    // Keep the catch-all last: an earlier empty-path branch would shadow authenticated routes.
    path: '',
    component: PublicShellComponent,
    children: [{ path: '**', component: NotFoundComponent, title: 'Page not found' }],
  },
];
