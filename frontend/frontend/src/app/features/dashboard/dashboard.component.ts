import { NgClass } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import {
  ApplicationResponseDto,
  CompanyResponseDto,
  CompanyStatsDto,
  JobFilterResponseDto,
  JobMatchResultDto,
  NotificationDto,
  PagedResultDto,
  SavedJobDto,
  UserProfileResponseDto,
  humanizeEnum,
} from '../../core/models/api.models';
import { ApplicationsApiService } from '../../core/services/api/applications.api';
import { CompaniesApiService } from '../../core/services/api/companies.api';
import { JobsApiService } from '../../core/services/api/jobs.api';
import { MatchingApiService } from '../../core/services/api/matching.api';
import { NotificationsApiService } from '../../core/services/api/notifications.api';
import { ProfileApiService } from '../../core/services/api/profile.api';
import { SavedJobsApiService } from '../../core/services/api/saved-jobs.api';
import { SessionService } from '../../core/services/session.service';
import { formatDate, initials } from '../../shared/utils/format.util';
import { notificationTarget } from '../../shared/utils/notification-target.util';

interface EmployerSnapshot {
  company: CompanyResponseDto;
  stats: CompanyStatsDto | null;
  jobs: JobFilterResponseDto | null;
}

interface ActivityWeek {
  label: string;
  applied: number;
  responses: number;
  appliedPct: number;
  responsePct: number;
}

interface PipelineStep {
  label: string;
  count: number;
  percentage: number;
  barClass: string;
}

@Component({
  selector: 'app-dashboard',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, NgClass],
  template: `
    <div class="max-w-7xl w-full mx-auto px-gutter-md md:px-gutter-xl py-gutter-lg md:py-gutter-xl flex flex-col gap-gutter-xl">
      @if (session.isCandidate()) {
        <!-- Candidate hero -->
        <section class="rounded-xl bg-deep-navy text-light-on-primary p-6 md:p-8 shadow-md grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center overflow-hidden">
          <div class="lg:col-span-7 flex flex-col gap-gutter-md">
            <div class="inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-full bg-royal-blue text-light-on-primary">
              <span class="material-symbols-outlined text-[16px]" aria-hidden="true">event_available</span>
              <span class="font-label text-label-md">
                @if (interviewCount() > 0) {
                  {{ interviewCount() }} interview{{ interviewCount() === 1 ? '' : 's' }} scheduled
                } @else if (matches().length > 0) {
                  {{ matches().length }} high-match role{{ matches().length === 1 ? '' : 's' }} ready
                } @else {
                  Your profile is ready to work
                }
              </span>
            </div>
            <h2 class="font-display text-display-md-mobile md:text-display-md text-light-on-primary text-balance">
              Welcome back, {{ firstName() }}. Your next chapter is in motion.
            </h2>
            <p class="font-body text-body-lg text-light-inverse-on-surface/90 max-w-xl text-pretty">
              You have {{ applicationCount() }} application{{ applicationCount() === 1 ? '' : 's' }} in flight and
              {{ matches().length }} role{{ matches().length === 1 ? '' : 's' }} matched to your skills.
            </p>
            <div class="pt-2 flex flex-wrap items-center gap-gutter-sm">
              <a routerLink="/matches" class="px-5 py-3 rounded-md bg-lavender-soft text-deep-navy font-label text-label-lg hover:bg-light-surface-container-lowest transition-colors duration-state-change shadow-sm">
                Browse Matched Jobs
              </a>
              <a routerLink="/resume" class="px-5 py-3 rounded-md border border-light-outline-variant/40 text-light-on-primary font-label text-label-lg hover:bg-royal-blue transition-colors duration-state-change">
                Update Resume
              </a>
            </div>
          </div>

          <div class="lg:col-span-5">
            <div class="relative rounded-lg overflow-hidden border border-light-outline-variant/30 shadow-sm bg-light-surface-container-lowest/10 p-2">
              <img
                src="https://lh3.googleusercontent.com/aida/ALJJyrAgLipKAOAGtOqGLEGx1g2Ws3Wk5g_hUZV9Tq8FLhAz0qvWGFDwDDl3KfZrEl4w-eGuCl_ui2C5oWkvvY2yP8b0AauonAdk9H1EB99J8dj4KzH9d9a18s0K02cSUQv7XlcCOmMPubnVllsreBVT7z_J6v1hbtFMy4X4BJPWpu8YDtZlRZca0TB7hSMTnCftv7u-EV_PoFNnqFc7qsYRy_zbZqQ0wGTbqMiB5cEJqA30WykDjXNTETLv8KBN20g2dxo"
                alt="Sunlit modern workspace with green plants and golden afternoon light"
                class="w-full aspect-video object-cover rounded-md"
              >
              <div class="mt-2 rounded-md bg-light-surface-container-lowest text-deep-navy px-3.5 py-2.5 flex items-center justify-between gap-gutter-sm">
                <div class="flex items-center gap-2.5 min-w-0">
                  <div class="w-8 h-8 rounded-full bg-lavender-soft border border-lavender-border text-light-tertiary flex items-center justify-center shrink-0">
                    <span class="material-symbols-outlined text-[18px]" aria-hidden="true">calendar_today</span>
                  </div>
                  <div class="min-w-0">
                    @if (latestApplication(); as latest) {
                      <p class="font-title text-title-sm text-deep-navy truncate">Latest: {{ latest.jobTitle }}</p>
                      <p class="font-body text-body-sm text-light-on-surface-variant truncate">{{ latest.companyName }} · Applied {{ formatDate(latest.appliedDate) }}</p>
                    } @else {
                      <p class="font-title text-title-sm text-deep-navy">No applications yet</p>
                      <p class="font-body text-body-sm text-light-on-surface-variant">Browse roles to get started</p>
                    }
                  </div>
                </div>
                @if (latestApplication(); as latest) {
                  <span class="self-start inline-flex items-center px-3 py-1 rounded-full font-label text-label-md shrink-0" [ngClass]="statusClasses(latest.status)">
                    {{ humanize(latest.status) }}
                  </span>
                }
              </div>
            </div>
          </div>
        </section>

        <!-- KPI cards -->
        <section aria-label="Application Statistics" class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md items-stretch">
          <article class="h-full bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md">
            <div class="flex items-center justify-between gap-2">
              <span class="font-label text-label-lg text-light-on-surface-variant">Applications Sent</span>
              <span class="w-9 h-9 rounded-md bg-light-surface-container-low text-light-primary flex items-center justify-center shrink-0">
                <span class="material-symbols-outlined text-[20px]" aria-hidden="true">send</span>
              </span>
            </div>
            <div class="flex items-baseline justify-between gap-2">
              <span class="font-headline text-headline-lg text-deep-navy tabular-nums">{{ applicationCount() }}</span>
              <span class="px-2.5 py-0.5 rounded-full bg-light-success-container text-light-on-success-container font-label text-label-sm tabular-nums">+{{ recentThisWeek() }} this week</span>
            </div>
          </article>

          <article class="h-full bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md">
            <div class="flex items-center justify-between gap-2">
              <span class="font-label text-label-lg text-light-on-surface-variant">Shortlisted</span>
              <span class="w-9 h-9 rounded-md bg-lavender-soft border border-lavender-border text-light-tertiary flex items-center justify-center shrink-0">
                <span class="material-symbols-outlined text-[20px]" aria-hidden="true">star</span>
              </span>
            </div>
            <div class="flex items-baseline justify-between gap-2">
              <span class="font-headline text-headline-lg text-deep-navy tabular-nums">{{ shortlistedCount() }}</span>
              <span class="px-2.5 py-0.5 rounded-full bg-lavender-soft text-light-tertiary font-label text-label-sm tabular-nums">{{ shortlistRate() }}% rate</span>
            </div>
          </article>

          <article class="h-full bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md">
            <div class="flex items-center justify-between gap-2">
              <span class="font-label text-label-lg text-light-on-surface-variant">Interviews</span>
              <span class="w-9 h-9 rounded-md bg-light-surface-container-low text-light-primary flex items-center justify-center shrink-0">
                <span class="material-symbols-outlined text-[20px]" aria-hidden="true">video_call</span>
              </span>
            </div>
            <div class="flex items-baseline justify-between gap-2">
              <span class="font-headline text-headline-lg text-deep-navy tabular-nums">{{ interviewCount() }}</span>
              <span class="font-body text-body-sm text-light-on-surface-variant">{{ acceptedCount() }} offer{{ acceptedCount() === 1 ? '' : 's' }}</span>
            </div>
          </article>

          <article class="h-full bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md">
            <div class="flex items-center justify-between gap-2">
              <span class="font-label text-label-lg text-light-on-surface-variant">Skill Matches</span>
              <span class="w-9 h-9 rounded-md bg-light-surface-container-low text-light-primary flex items-center justify-center shrink-0">
                <span class="material-symbols-outlined text-[20px]" aria-hidden="true">visibility</span>
              </span>
            </div>
            <div class="flex items-baseline justify-between gap-2">
              <span class="font-headline text-headline-lg text-deep-navy tabular-nums">{{ matches().length }}</span>
              <a routerLink="/matches" class="px-2.5 py-0.5 rounded-full bg-light-success-container text-light-on-success-container font-label text-label-sm">Suggested</a>
            </div>
          </article>
        </section>

        <!-- Activity chart and pipeline -->
        <section class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
          <article class="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-lg">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 class="font-headline text-headline-sm text-deep-navy">Application Activity</h3>
                <p class="font-body text-body-sm text-light-on-surface-variant">Applications submitted &amp; responses over the last 6 weeks</p>
              </div>
              <div class="flex items-center gap-gutter-md">
                <span class="flex items-center gap-1.5 font-label text-label-sm text-deep-navy">
                  <span class="w-2.5 h-2.5 rounded-full bg-light-primary"></span> Applied
                </span>
                <span class="flex items-center gap-1.5 font-label text-label-sm text-light-tertiary">
                  <span class="w-2.5 h-2.5 rounded-full bg-lavender-border"></span> Responses
                </span>
              </div>
            </div>

            <div class="grid grid-cols-6 gap-3 items-end h-44 pt-4 border-b border-light-outline-variant/50 pb-2">
              @for (week of activity(); track week.label) {
                <div class="flex flex-col items-center gap-2 h-full justify-end">
                  <div class="w-full max-w-[44px] flex items-end justify-center gap-1 h-32">
                    <div class="w-4 rounded-t-sm bg-light-primary" [style.height.%]="week.appliedPct" [attr.title]="week.applied + ' applied'"></div>
                    <div class="w-4 rounded-t-sm bg-lavender-border" [style.height.%]="week.responsePct" [attr.title]="week.responses + ' responses'"></div>
                  </div>
                  <span class="font-mono text-label-sm text-light-on-surface-variant text-center">{{ week.label }}</span>
                </div>
              }
            </div>

            <div class="flex flex-wrap items-center justify-between gap-2 text-body-sm text-light-on-surface-variant">
              <span>Applications in view: <strong class="text-deep-navy font-title tabular-nums">{{ allApplicationCount() }}</strong></span>
              <span class="tabular-nums">Total: <strong class="text-deep-navy font-title">{{ applicationCount() }} applications</strong></span>
            </div>
          </article>

          <article class="lg:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md">
            <div>
              <h3 class="font-headline text-headline-sm text-deep-navy">Pipeline Breakdown</h3>
              <p class="font-body text-body-sm text-light-on-surface-variant">Current status across your applications</p>
            </div>

            <div class="flex flex-col gap-3.5">
              @for (step of pipeline(); track step.label) {
                <div class="flex flex-col gap-1.5">
                  <div class="flex items-center justify-between text-label-md">
                    <span class="text-deep-navy font-label">{{ step.label }}</span>
                    <span class="font-mono text-deep-navy tabular-nums">{{ step.count }} ({{ step.percentage }}%)</span>
                  </div>
                  <div class="w-full h-2.5 rounded-full bg-light-surface-container-low overflow-hidden">
                    <div class="h-full rounded-full" [ngClass]="step.barClass" [style.width.%]="step.percentage"></div>
                  </div>
                </div>
              }
            </div>
          </article>
        </section>

        <!-- Recent applications and recommendations -->
        <section class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          <article class="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <div class="flex items-center justify-between gap-2">
              <h3 class="font-headline text-headline-sm text-deep-navy">Recent Application Activity</h3>
              <a routerLink="/applications" class="font-label text-label-md text-light-primary hover:underline">View all {{ applicationCount() }}</a>
            </div>

            <div class="divide-y divide-light-outline-variant/40">
              @for (application of applications(); track application.applicationId) {
                <a [routerLink]="['/applications', application.applicationId]" class="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-light-surface-container-low/60 rounded-md px-1 transition-colors duration-state-change">
                  <div class="flex items-center gap-3 min-w-0">
                    <div class="w-10 h-10 rounded-md bg-deep-navy text-light-on-primary flex items-center justify-center font-headline text-title-md shrink-0">{{ initial(application.companyName) }}</div>
                    <div class="min-w-0">
                      <p class="font-title text-title-md text-deep-navy truncate">{{ application.jobTitle }}</p>
                      <p class="font-body text-body-sm text-light-on-surface-variant truncate">{{ application.companyName }} · Applied {{ formatDate(application.appliedDate) }}</p>
                    </div>
                  </div>
                  <span class="self-start sm:self-auto inline-flex items-center px-3 py-1 rounded-full font-label text-label-md shrink-0" [ngClass]="statusClasses(application.status)">
                    {{ humanize(application.status) }}
                  </span>
                </a>
              } @empty {
                <div class="py-8 flex flex-col items-center gap-2 text-center">
                  <span class="material-symbols-outlined text-[28px] text-light-outline" aria-hidden="true">assignment</span>
                  <p class="font-title text-title-md text-deep-navy">No applications yet</p>
                  <p class="font-body text-body-sm text-light-on-surface-variant">Start with the roles matched to your skills.</p>
                  <a routerLink="/jobs" class="mt-1 px-4 py-2 rounded-md bg-light-primary text-light-on-primary font-label text-label-md">Browse jobs</a>
                </div>
              }
            </div>
          </article>

          <article class="lg:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <div class="flex items-center justify-between gap-2">
              <h3 class="font-headline text-headline-sm text-deep-navy">Recommended for You</h3>
              <a routerLink="/matches" class="font-label text-label-md text-light-primary hover:underline">See all</a>
            </div>

            <div class="flex flex-col gap-3">
              @for (match of matches().slice(0, 3); track match.jobId) {
                <div class="rounded-md border border-light-outline-variant/50 p-3.5 hover:border-light-primary/50 transition-colors duration-state-change flex flex-col gap-2">
                  <div class="flex items-start justify-between gap-2">
                    <div class="min-w-0">
                      <p class="font-title text-title-md text-deep-navy truncate">{{ match.jobTitle }}</p>
                      <p class="font-body text-body-sm text-light-on-surface-variant truncate">{{ match.companyName }} · {{ match.jobLocation }}</p>
                    </div>
                    <span class="px-2.5 py-0.5 rounded-full bg-lavender-soft text-light-tertiary font-mono text-label-sm tabular-nums shrink-0">{{ match.matchPercentage }}% match</span>
                  </div>
                  <div class="flex items-center justify-between pt-1 gap-2">
                    <span class="font-body text-body-sm text-light-on-surface-variant truncate">{{ match.matchedSkills.slice(0, 2).join(', ') || 'View required skills' }}</span>
                    <a [routerLink]="['/jobs', match.jobId]" class="px-3.5 py-1.5 rounded-md bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors duration-state-change shrink-0">Apply Now</a>
                  </div>
                </div>
              } @empty {
                <div class="rounded-md border border-dashed border-light-outline-variant bg-light-surface-container-low p-4 flex flex-col gap-2">
                  <p class="font-body text-body-sm text-light-on-surface-variant">Add skills to your profile to unlock recommendations.</p>
                  <a routerLink="/profile" class="self-start px-3.5 py-1.5 rounded-md border border-light-outline-variant text-deep-navy font-label text-label-md">Update profile</a>
                </div>
              }

              <div class="pt-2 border-t border-light-outline-variant/40 flex items-center justify-between gap-2">
                <span class="font-body text-body-sm text-light-on-surface-variant">Saved jobs waiting: <strong class="text-deep-navy tabular-nums">{{ savedCount() }}</strong></span>
                <a routerLink="/saved-jobs" class="font-label text-label-md text-light-primary hover:underline">Open</a>
              </div>
            </div>
          </article>
        </section>
      } @else if (session.isEmployee()) {
        <!-- Employer hero -->
        <section class="rounded-xl bg-deep-navy text-light-on-primary p-6 md:p-8 shadow-md grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center overflow-hidden">
          <div class="lg:col-span-8 flex flex-col gap-gutter-md">
            <div class="inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-full bg-royal-blue text-light-on-primary">
              <span class="material-symbols-outlined text-[16px]" aria-hidden="true">business_center</span>
              <span class="font-label text-label-md">{{ unverifiedCount() }} company(ies) awaiting verification</span>
            </div>
            <h2 class="font-display text-display-md-mobile md:text-display-md text-light-on-primary text-balance">
              Welcome back, {{ firstName() }}. Your hiring pipeline is ready.
            </h2>
            <p class="font-body text-body-lg text-light-inverse-on-surface/90 max-w-xl text-pretty">
              You have {{ totalActiveJobs() }} active role{{ totalActiveJobs() === 1 ? '' : 's' }} and {{ totalApplications() }} application{{ totalApplications() === 1 ? '' : 's' }} across your companies.
            </p>
            <div class="pt-2 flex flex-wrap items-center gap-gutter-sm">
              <a routerLink="/jobs/new" class="px-5 py-3 rounded-md bg-lavender-soft text-deep-navy font-label text-label-lg hover:bg-light-surface-container-lowest transition-colors duration-state-change shadow-sm">Post a job</a>
              <a routerLink="/applicants" class="px-5 py-3 rounded-md border border-light-outline-variant/40 text-light-on-primary font-label text-label-lg hover:bg-royal-blue transition-colors duration-state-change">Review applicants</a>
            </div>
          </div>
          <div class="lg:col-span-4 hidden lg:flex items-center justify-center">
            <span class="material-symbols-outlined text-[140px] text-light-inverse-on-surface/20" aria-hidden="true">groups</span>
          </div>
        </section>

        <section aria-label="Hiring Statistics" class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md items-stretch">
          <article class="h-full bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md">
            <span class="font-label text-label-lg text-light-on-surface-variant">Companies</span>
            <span class="font-headline text-headline-lg text-deep-navy tabular-nums">{{ employerData().length }}</span>
          </article>
          <article class="h-full bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md">
            <span class="font-label text-label-lg text-light-on-surface-variant">Applications Received</span>
            <span class="font-headline text-headline-lg text-deep-navy tabular-nums">{{ totalApplications() }}</span>
          </article>
          <article class="h-full bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md">
            <span class="font-label text-label-lg text-light-on-surface-variant">Active Jobs</span>
            <span class="font-headline text-headline-lg text-deep-navy tabular-nums">{{ totalActiveJobs() }}</span>
          </article>
          <article class="h-full bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md">
            <span class="font-label text-label-lg text-light-on-surface-variant">New This Week</span>
            <span class="font-headline text-headline-lg text-deep-navy tabular-nums">{{ newApplications() }}</span>
          </article>
        </section>

        <section class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          <article class="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
            <div class="flex items-center justify-between gap-2">
              <h3 class="font-headline text-headline-sm text-deep-navy">Your Companies</h3>
              <a routerLink="/companies/new" class="font-label text-label-md text-light-primary hover:underline">Add company</a>
            </div>
            @if (unverifiedCount() > 0) {
              <div class="rounded-md bg-light-warning-container text-light-on-warning-container px-3.5 py-2.5 font-body text-body-sm">
                {{ unverifiedCount() }} company(ies) awaiting admin verification. Verified companies are required before posting jobs.
              </div>
            }
            <div class="divide-y divide-light-outline-variant/40">
              @for (entry of employerData(); track entry.company.id) {
                <a [routerLink]="['/companies', entry.company.id]" class="py-3.5 flex items-center justify-between gap-3 hover:bg-light-surface-container-low/60 rounded-md px-1">
                  <span class="flex items-center gap-3 min-w-0">
                    <span class="w-10 h-10 rounded-md bg-royal-blue text-light-on-primary flex items-center justify-center font-headline text-title-md shrink-0">{{ initial(entry.company.companyName) }}</span>
                    <span class="min-w-0">
                      <span class="block font-title text-title-md text-deep-navy truncate">{{ entry.company.companyName }}</span>
                      <span class="block font-body text-body-sm text-light-on-surface-variant truncate">{{ entry.company.industry || 'Industry not set' }} · {{ entry.company.activeJobCount }} open roles</span>
                    </span>
                  </span>
                  @if (entry.company.isVerified) {
                    <span class="px-2.5 py-0.5 rounded-full bg-light-success-container text-light-on-success-container font-label text-label-sm shrink-0">Verified</span>
                  }
                </a>
              } @empty {
                <div class="py-8 flex flex-col items-center gap-2 text-center">
                  <p class="font-title text-title-md text-deep-navy">No companies yet</p>
                  <p class="font-body text-body-sm text-light-on-surface-variant">Register a company to start posting jobs.</p>
                  <a routerLink="/companies/new" class="mt-1 px-4 py-2 rounded-md bg-light-primary text-light-on-primary font-label text-label-md">Register company</a>
                </div>
              }
            </div>
          </article>

          <div class="lg:col-span-5 flex flex-col gap-gutter-lg">
            <article class="bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
              <h3 class="font-headline text-headline-sm text-deep-navy">Hiring Activity</h3>
              @for (entry of employerData(); track entry.company.id) {
                @if (entry.stats; as stats) {
                  <div class="flex items-center justify-between gap-2 border-b border-light-outline-variant/40 pb-2.5 last:border-0 last:pb-0">
                    <span class="min-w-0">
                      <span class="block font-title text-title-md text-deep-navy truncate">{{ entry.company.companyName }}</span>
                      <span class="block font-body text-body-sm text-light-on-surface-variant">{{ stats.activeJobs }} active · {{ stats.applicationsLast7Days }} new this week</span>
                    </span>
                    <span class="font-mono text-body-sm text-deep-navy tabular-nums shrink-0">{{ stats.totalApplications }} total</span>
                  </div>
                }
              } @empty {
                <p class="font-body text-body-sm text-light-on-surface-variant">Company statistics appear once you have jobs.</p>
              }
            </article>
            <article class="bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
              <h3 class="font-headline text-headline-sm text-deep-navy">Stay on top</h3>
              <a routerLink="/applicants" class="px-4 py-2.5 rounded-md bg-light-surface-container-low text-deep-navy font-label text-label-md hover:bg-lavender-soft">Review applicants</a>
              <a routerLink="/matches/candidates" class="px-4 py-2.5 rounded-md bg-light-surface-container-low text-deep-navy font-label text-label-md hover:bg-lavender-soft">Find candidates by skill</a>
              <a routerLink="/notifications" class="px-4 py-2.5 rounded-md bg-light-surface-container-low text-deep-navy font-label text-label-md hover:bg-lavender-soft">Notifications</a>
            </article>
          </div>
        </section>
      } @else {
        <!-- Admin -->
        <section class="rounded-xl bg-deep-navy text-light-on-primary p-6 md:p-8 shadow-md flex flex-col gap-gutter-md">
          <div class="inline-flex items-center gap-2 self-start px-3.5 py-1.5 rounded-full bg-royal-blue text-light-on-primary">
            <span class="material-symbols-outlined text-[16px]" aria-hidden="true">admin_panel_settings</span>
            <span class="font-label text-label-md">Administration</span>
          </div>
          <h2 class="font-display text-display-md-mobile md:text-display-md text-light-on-primary">Welcome back, {{ firstName() }}.</h2>
          <p class="font-body text-body-lg text-light-inverse-on-surface/90">Verify registered companies before their employees can post jobs.</p>
          <a routerLink="/admin/verification" class="self-start px-5 py-3 rounded-md bg-lavender-soft text-deep-navy font-label text-label-lg shadow-sm">Review company verification</a>
        </section>
      }

      @if (notifications().length) {
        <section class="bg-light-surface-container-lowest border border-light-outline-variant/60 rounded-lg p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
          <div class="flex items-center justify-between gap-2">
            <h3 class="font-headline text-headline-sm text-deep-navy">Latest updates</h3>
            <a routerLink="/notifications" class="font-label text-label-md text-light-primary hover:underline">All notifications</a>
          </div>
          <div class="divide-y divide-light-outline-variant/40">
            @for (notification of notifications(); track notification.id) {
              <button
                type="button"
                class="w-full py-3 flex items-center justify-between gap-3 text-left disabled:cursor-default"
                [disabled]="!targetFor(notification)"
                (click)="openNotification(notification)"
              >
                <span class="min-w-0">
                  <span class="block font-title text-title-md text-deep-navy truncate">{{ notification.title }}</span>
                  <span class="block font-body text-body-sm text-light-on-surface-variant truncate">{{ notification.message }} · {{ formatDate(notification.createdAt) }}</span>
                </span>
                <span class="px-2.5 py-0.5 rounded-full font-label text-label-sm shrink-0" [ngClass]="notification.isRead ? 'bg-light-surface-container-low text-deep-navy' : 'bg-lavender-soft text-light-tertiary'">
                  {{ notification.isRead ? 'Read' : 'New' }}
                </span>
              </button>
            }
          </div>
        </section>
      }
    </div>
  `,
})
export class DashboardComponent implements OnInit {
  readonly session = inject(SessionService);
  private readonly profileApi = inject(ProfileApiService);
  private readonly applicationsApi = inject(ApplicationsApiService);
  private readonly savedApi = inject(SavedJobsApiService);
  private readonly matchingApi = inject(MatchingApiService);
  private readonly companiesApi = inject(CompaniesApiService);
  private readonly jobsApi = inject(JobsApiService);
  private readonly notificationsApi = inject(NotificationsApiService);
  private readonly router = inject(Router);

  readonly formatDate = formatDate;
  readonly humanize = humanizeEnum;
  readonly targetFor = notificationTarget;
  readonly profile = signal<UserProfileResponseDto | null>(null);
  readonly applications = signal<ApplicationResponseDto[]>([]);
  readonly allApplications = signal<ApplicationResponseDto[]>([]);
  readonly applicationCount = signal(0);
  readonly savedCount = signal(0);
  readonly matches = signal<JobMatchResultDto[]>([]);
  readonly employerData = signal<EmployerSnapshot[]>([]);
  readonly unverifiedCount = computed(() => this.employerData().filter((entry) => !entry.company.isVerified).length);
  readonly notifications = signal<NotificationDto[]>([]);

  readonly firstName = computed(() => {
    const fullname = this.profile()?.fullname || this.session.user()?.fullname || 'there';
    return fullname.trim().split(/\s+/)[0] || 'there';
  });

  readonly allApplicationCount = computed(() => this.allApplications().length);
  readonly recentThisWeek = computed(() => this.allApplications().filter((application) => this.isWithinDays(application.appliedDate, 7)).length);
  readonly shortlistedCount = computed(() => this.allApplications().filter((application) => /shortlisted|interviewscheduled|accepted/i.test(application.status)).length);
  readonly shortlistRate = computed(() => this.percentage(this.shortlistedCount(), this.allApplications().length));
  readonly interviewCount = computed(() => this.allApplications().filter((application) => /interview/i.test(application.status)).length);
  readonly acceptedCount = computed(() => this.allApplications().filter((application) => /accepted/i.test(application.status)).length);
  readonly latestApplication = computed(() => this.applications()[0] ?? null);
  readonly activity = computed(() => this.buildActivity());
  readonly pipeline = computed(() => this.buildPipeline());
  readonly totalApplications = computed(() => this.employerData().reduce((sum, entry) => sum + (entry.stats?.totalApplications ?? 0), 0));
  readonly totalActiveJobs = computed(() => this.employerData().reduce((sum, entry) => sum + (entry.stats?.activeJobs ?? entry.company.activeJobCount ?? 0), 0));
  readonly newApplications = computed(() => this.employerData().reduce((sum, entry) => sum + (entry.stats?.applicationsLast7Days ?? 0), 0));

  ngOnInit(): void {
    this.notificationsApi
      .list({ unreadOnly: false, page: 1, pageSize: 5 })
      .pipe(catchError(() => of(null)))
      .subscribe((result) => this.notifications.set(result?.items ?? []));

    if (this.session.isCandidate()) this.loadCandidate();
    else if (this.session.isEmployee()) this.loadEmployer();
  }

  initial(name?: string | null): string {
    return initials(name);
  }

  openNotification(notification: NotificationDto): void {
    const target = notificationTarget(notification);
    if (!target) return;

    if (!notification.isRead) {
      this.notificationsApi.markRead(notification.id).subscribe({ error: () => undefined });
    }
    void this.router.navigate(target.commands, { queryParams: target.queryParams });
  }

  statusClasses(status: string): Record<string, boolean> {
    const value = (status || '').toLowerCase().replace(/\s+/g, '');
    return {
      'bg-light-error-container text-light-on-error-container': /rejected|withdrawn/.test(value),
      'bg-light-success-container text-light-on-success-container': /accepted/.test(value),
      'bg-lavender-soft border border-lavender-border text-light-tertiary': /shortlisted/.test(value),
      'bg-light-primary-container text-light-on-primary-container': /interview/.test(value),
      'bg-light-warning-container text-light-on-warning-container': /pending/.test(value),
      'bg-light-surface-container-low text-deep-navy': /underreview/.test(value),
    };
  }

  private loadCandidate(): void {
    forkJoin({
      profile: this.profileApi.get().pipe(catchError(() => of(null as UserProfileResponseDto | null))),
      applications: this.applicationsApi
        .mine({ page: 1, pageSize: 5 })
        .pipe(
          catchError(() =>
            of({ items: [], totalCount: 0, page: 1, pageSize: 5, totalPages: 0 } as PagedResultDto<ApplicationResponseDto>),
          ),
        ),
      allApplications: this.applicationsApi
        .mine({ page: 1, pageSize: 100 })
        .pipe(
          catchError(() =>
            of({ items: [], totalCount: 0, page: 1, pageSize: 100, totalPages: 0 } as PagedResultDto<ApplicationResponseDto>),
          ),
        ),
      saved: this.savedApi
        .list(1, 1)
        .pipe(
          catchError(() =>
            of({ items: [], totalCount: 0, page: 1, pageSize: 1, totalPages: 0 } as PagedResultDto<SavedJobDto>),
          ),
        ),
      matches: this.matchingApi.recommended(30, 5).pipe(catchError(() => of([] as JobMatchResultDto[]))),
    }).subscribe(({ profile, applications, allApplications, saved, matches }) => {
      this.profile.set(profile);
      this.applications.set(applications.items);
      this.allApplications.set(allApplications.items);
      this.applicationCount.set(applications.totalCount);
      this.savedCount.set(saved.totalCount);
      this.matches.set(matches);
    });
  }

  private loadEmployer(): void {
    this.companiesApi.mine().subscribe({
      next: (companies) => {
        if (!companies.length) return;
        forkJoin(
          companies.map((company) =>
            forkJoin({
              stats: this.companiesApi.stats(company.id).pipe(catchError(() => of(null as CompanyStatsDto | null))),
              jobs: this.jobsApi
                .search({ companyId: company.id, page: 1, pageSize: 1 })
                .pipe(catchError(() => of(null as JobFilterResponseDto | null))),
            }),
          ),
        ).subscribe((snapshots) => {
          this.employerData.set(
            snapshots.map((snapshot, index) => ({
              company: companies[index],
              stats: snapshot.stats,
              jobs: snapshot.jobs,
            })),
          );
        });
      },
    });
  }

  private buildActivity(): ActivityWeek[] {
    const applications = this.allApplications();
    const now = new Date();
    const weeks: ActivityWeek[] = [];

    for (let offset = 5; offset >= 0; offset -= 1) {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7) - offset * 7);
      const end = new Date(start.getTime() + 7 * 24 * 60 * 60 * 1000);
      const inWeek = applications.filter((application) => {
        const date = this.parseDate(application.appliedDate);
        return !!date && date >= start && date < end;
      });
      const applied = inWeek.length;
      const responses = inWeek.filter((application) => !/pending|underreview|withdrawn/i.test(application.status)).length;
      weeks.push({
        label: start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        applied,
        responses,
        appliedPct: 0,
        responsePct: 0,
      });
    }

    const max = Math.max(1, ...weeks.flatMap((week) => [week.applied, week.responses]));
    return weeks.map((week) => ({
      ...week,
      appliedPct: week.applied ? Math.max(8, Math.round((week.applied / max) * 100)) : 0,
      responsePct: week.responses ? Math.max(6, Math.round((week.responses / max) * 100)) : 0,
    }));
  }

  private buildPipeline(): PipelineStep[] {
    const applications = this.allApplications();
    const total = applications.length || this.applicationCount();
    const definitions = [
      { label: 'Reviewed', pattern: /underreview|reviewed/i, barClass: 'bg-light-primary' },
      { label: 'Shortlisted', pattern: /shortlisted|interviewscheduled/i, barClass: 'bg-lavender-border' },
      { label: 'Pending', pattern: /pending/i, barClass: 'bg-light-outline' },
      { label: 'Accepted / Offer', pattern: /accepted/i, barClass: 'bg-light-success' },
      { label: 'Rejected', pattern: /rejected|withdrawn/i, barClass: 'bg-light-error' },
    ];

    return definitions.map((definition) => {
      const count = applications.filter((application) => definition.pattern.test(application.status)).length;
      return {
        label: definition.label,
        count,
        percentage: this.percentage(count, total),
        barClass: definition.barClass,
      };
    });
  }

  private percentage(value: number, total: number): number {
    return total > 0 ? Math.round((value / total) * 100) : 0;
  }

  private isWithinDays(value: string, days: number): boolean {
    const date = this.parseDate(value);
    if (!date) return false;
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    return date.getTime() >= cutoff;
  }

  private parseDate(value?: string | null): Date | null {
    if (!value || value.startsWith('0001-01-01')) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }
}
