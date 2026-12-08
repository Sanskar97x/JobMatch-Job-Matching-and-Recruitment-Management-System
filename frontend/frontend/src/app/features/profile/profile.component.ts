import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { AbstractControl, FormArray, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  JOB_TYPES,
  PROFICIENCY_LEVELS,
  EducationDto,
  ExperienceDto,
  JobType,
  ProficiencyLevel,
  SkillDto,
  UpdateUserProfileDto,
  UserProfileResponseDto,
  humanizeEnum,
} from '../../core/models/api.models';
import { ProfileApiService } from '../../core/services/api/profile.api';
import { ResumeApiService } from '../../core/services/api/resume.api';
import { ProfileStateService } from '../../core/services/profile-state.service';
import { SessionService } from '../../core/services/session.service';
import { ToastService } from '../../core/services/toast.service';
import { saveBlobResponse } from '../../core/utils/file.util';
import { EmptyStateComponent, PageHeaderComponent } from '../../shared/components/ui.components';
import { UiIconComponent } from '../../shared/components/ui-icon.component';
import { formatDate } from '../../shared/utils/format.util';

function toDateInput(value?: string | null): string {
  return value && !value.startsWith('0001-01-01') ? value.slice(0, 10) : '';
}

function toIsoDate(value: string | null | undefined): string | null | undefined {
  if (!value) return value;
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value;
}

/** Mirrors the backend rule: a completed record needs an end date on or after its start date. */
export function dateRangeValidator(control: AbstractControl): ValidationErrors | null {
  const start = control.get('startDate')?.value as string | null | undefined;
  const end = control.get('endDate')?.value as string | null | undefined;
  const current = (control.get('isCurrentlyStudying') ?? control.get('isCurrentlyWorking'))?.value === true;
  if (!start || current) return null;
  if (!end) return { endDateRequired: true };
  return end < start ? { endDateBeforeStart: true } : null;
}

@Component({
  selector: 'app-profile',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, PageHeaderComponent, EmptyStateComponent, UiIconComponent],
  template: `
    <app-page-header title="Your profile" subtitle="Skills, experience and contact details used across the API.">
      @if (session.isCandidate()) {
        <a class="btn btn--ghost btn--small" routerLink="/resume"><app-icon name="file" [size]="15" /> Manage resume</a>
      }
    </app-page-header>

    @if (error()) { <div class="alert alert--error" style="margin-bottom: 1rem">{{ error() }}</div> }

    @if (profile(); as profile) {
      <div class="grid grid--split">
        <form class="panel" [formGroup]="form" (ngSubmit)="submit()">
          <div class="panel__head"><h2>Details</h2></div>
          <div class="panel__body stack">
            <div class="form-grid">
              <label class="field">
                <span class="field__label">Full name *</span>
                <input class="input" formControlName="fullname" />
              </label>
              <label class="field">
                <span class="field__label">Phone</span>
                <input class="input" formControlName="phoneNumber" />
              </label>
              <label class="field form-grid--full">
                <span class="field__label">Address</span>
                <input class="input" formControlName="address" />
              </label>
              <label class="field form-grid--full">
                <span class="field__label">Bio</span>
                <textarea class="textarea" formControlName="bio" maxlength="2000"></textarea>
              </label>
            </div>

            @if (session.isCandidate()) {
              <div class="form-section" formArrayName="skills">
                <div class="spread">
                  <h3>Skills</h3>
                  <button class="btn btn--ghost btn--small" type="button" (click)="addSkill()"><app-icon name="plus" [size]="14" /> Add</button>
                </div>
                @for (skill of skills.controls; track $index) {
                  <div class="repeat-row" [formGroupName]="$index">
                    <input class="input" formControlName="name" placeholder="Skill name" />
                    <select class="select" formControlName="proficiencyLevel">
                      @for (level of levels; track level) { <option [value]="level">{{ humanize(level) }}</option> }
                    </select>
                    <button class="btn btn--danger btn--small" type="button" (click)="removeAt(skills, $index)">Remove</button>
                  </div>
                } @empty {
                  <p class="field__hint">No skills yet. Skill names are matched case-insensitively with job requirements.</p>
                }
              </div>

              <div class="form-section" formArrayName="educations">
                <div class="spread">
                  <h3>Education</h3>
                  <button class="btn btn--ghost btn--small" type="button" (click)="addEducation()"><app-icon name="plus" [size]="14" /> Add</button>
                </div>
                @for (education of educations.controls; track $index) {
                  <div class="repeat-record" [formGroupName]="$index">
                    <div class="form-grid">
                      <label class="field"><span class="field__label">Degree *</span><input class="input" formControlName="degree" /></label>
                      <label class="field"><span class="field__label">Institution *</span><input class="input" formControlName="institution" /></label>
                      <label class="field"><span class="field__label">Field of study</span><input class="input" formControlName="fieldOfStudy" /></label>
                      <label class="field"><span class="field__label">Start</span><input class="input" type="date" formControlName="startDate" /></label>
                      <label class="field"><span class="field__label">End</span><input class="input" type="date" formControlName="endDate" /></label>
                      <label class="checkbox-field"><input type="checkbox" formControlName="isCurrentlyStudying" /><span>Currently studying</span></label>
                    </div>
                    @if (education.hasError('endDateRequired') || education.hasError('endDateBeforeStart')) {
                      <span class="field__error">Add an end date on or after the start date, or mark as current.</span>
                    }
                    <button class="btn btn--danger btn--small" type="button" (click)="removeAt(educations, $index)">Remove</button>
                  </div>
                }
              </div>

              <div class="form-section" formArrayName="experiences">
                <div class="spread">
                  <h3>Experience</h3>
                  <button class="btn btn--ghost btn--small" type="button" (click)="addExperience()"><app-icon name="plus" [size]="14" /> Add</button>
                </div>
                <p class="field__hint">The API recalculates years of experience from these entries when you save.</p>
                @for (experience of experiences.controls; track $index) {
                  <div class="repeat-record" [formGroupName]="$index">
                    <div class="form-grid">
                      <label class="field"><span class="field__label">Job title *</span><input class="input" formControlName="jobTitle" /></label>
                      <label class="field"><span class="field__label">Company *</span><input class="input" formControlName="companyName" /></label>
                      <label class="field">
                        <span class="field__label">Employment type *</span>
                        <select class="select" formControlName="employmentType">
                          @for (type of types; track type) { <option [value]="type">{{ humanize(type) }}</option> }
                        </select>
                      </label>
                      <label class="field"><span class="field__label">Location</span><input class="input" formControlName="location" /></label>
                      <label class="field"><span class="field__label">Start</span><input class="input" type="date" formControlName="startDate" /></label>
                      <label class="field"><span class="field__label">End</span><input class="input" type="date" formControlName="endDate" /></label>
                      <label class="checkbox-field"><input type="checkbox" formControlName="isCurrentlyWorking" /><span>Currently working</span></label>
                      <label class="field form-grid--full"><span class="field__label">Description</span><textarea class="textarea" formControlName="description"></textarea></label>
                    </div>
                    @if (experience.hasError('endDateRequired') || experience.hasError('endDateBeforeStart')) {
                      <span class="field__error">Add an end date on or after the start date, or mark as current.</span>
                    }
                    <button class="btn btn--danger btn--small" type="button" (click)="removeAt(experiences, $index)">Remove</button>
                  </div>
                }
              </div>

              <button class="btn btn--primary" type="submit" [disabled]="saving()">{{ saving() ? 'Saving…' : 'Save profile' }}</button>
            } @else {
              <button class="btn btn--primary" type="submit" [disabled]="saving()">{{ saving() ? 'Saving…' : 'Save details' }}</button>
            }
          </div>
        </form>

        <div class="stack">
          <section class="panel">
            <div class="panel__head"><h2>Account</h2></div>
            <div class="panel__body">
              <div class="detail-facts">
                <div><span class="muted">Email</span><strong>{{ profile.email }}</strong></div>
                <div><span class="muted">Username</span><strong>{{ profile.username }}</strong></div>
                <div><span class="muted">Role</span><strong>{{ humanize(profile.role) }}</strong></div>
                <div><span class="muted">Member since</span><strong>{{ formatDate(profile.createdAt) }}</strong></div>
                @if (session.isCandidate()) {
                  <div><span class="muted">Experience</span><strong class="mono">{{ profile.yearsOfExperience }} years</strong></div>
                }
              </div>
            </div>
          </section>
          @if (session.isCandidate()) {
            <section class="panel">
              <div class="panel__head"><h2>Resume</h2></div>
              <div class="panel__body stack">
                @if (profile.resumeUrl) {
                  <p class="field__hint">A resume file is on file. The stored value is an API key, not a public URL.</p>
                  <button class="btn btn--ghost" type="button" (click)="downloadResume()">
                    <app-icon name="download" [size]="16" /> Download resume
                  </button>
                } @else {
                  <p class="muted">No resume on your profile yet.</p>
                }
                <a class="btn btn--ghost" routerLink="/resume">Manage resume</a>
              </div>
            </section>
          }
        </div>
      </div>
    } @else if (!loading()) {
      <app-empty-state title="Profile unavailable" message="Check that the API is running." icon="settings" />
    }
  `,
})
export class ProfileComponent implements OnInit {
  readonly session = inject(SessionService);
  private readonly api = inject(ProfileApiService);
  private readonly resumeApi = inject(ResumeApiService);
  private readonly profileState = inject(ProfileStateService);
  private readonly toasts = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly levels = PROFICIENCY_LEVELS;
  readonly types = JOB_TYPES;
  readonly humanize = humanizeEnum;
  readonly formatDate = formatDate;
  readonly profile = signal<UserProfileResponseDto | null>(null);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly error = signal('');

  readonly form = this.fb.group({
    fullname: ['', [Validators.required, Validators.maxLength(100)]],
    phoneNumber: ['', Validators.pattern(/^\+?[0-9\s\-()]{7,20}$/)],
    address: ['', Validators.maxLength(255)],
    bio: ['', Validators.maxLength(2000)],
    skills: this.fb.array([]),
    educations: this.fb.array([]),
    experiences: this.fb.array([]),
  });

  ngOnInit(): void {
    this.api.get().subscribe({
      next: (profile) => {
        this.applyProfile(profile);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  get skills(): FormArray {
    return this.form.controls.skills;
  }
  get educations(): FormArray {
    return this.form.controls.educations;
  }
  get experiences(): FormArray {
    return this.form.controls.experiences;
  }

  addSkill(): void {
    this.skills.push(this.skillGroup());
  }
  addEducation(): void {
    this.educations.push(this.educationGroup());
  }
  addExperience(): void {
    this.experiences.push(this.experienceGroup());
  }
  removeAt(array: FormArray, index: number): void {
    array.removeAt(index);
  }

  downloadResume(): void {
    this.resumeApi.downloadMine().subscribe({
      next: (response) => saveBlobResponse(response, 'resume'),
    });
  }

  submit(): void {
    this.error.set('');
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set(this.validationMessage());
      return;
    }
    const value = this.form.getRawValue();
    const dto: UpdateUserProfileDto = {
      fullname: value.fullname ?? '',
      phoneNumber: value.phoneNumber || null,
      address: value.address || null,
      bio: value.bio || null,
    };
    if (this.session.isCandidate()) {
      dto.skills = value.skills as SkillDto[];
      dto.educations = (value.educations as EducationDto[]).map((entry) => ({
        ...entry,
        startDate: toIsoDate(entry.startDate) ?? '',
        endDate: entry.isCurrentlyStudying ? null : toIsoDate(entry.endDate) ?? null,
      }));
      dto.experiences = (value.experiences as ExperienceDto[]).map((entry) => ({
        ...entry,
        startDate: toIsoDate(entry.startDate) ?? '',
        endDate: entry.isCurrentlyWorking ? null : toIsoDate(entry.endDate) ?? null,
      }));
    }

    this.saving.set(true);
    this.api.update(dto).subscribe({
      next: (profile) => {
        this.saving.set(false);
        this.applyProfile(profile);
        this.toasts.success('Profile saved');
      },
      error: () => {
        this.saving.set(false);
        this.error.set('The API rejected these profile details. Check dates and required fields.');
      },
    });
  }

  private validationMessage(): string {
    if (this.form.controls.fullname.invalid) return 'Enter your full name.';
    if (this.form.controls.phoneNumber.invalid) {
      return 'Enter a valid phone number (7–20 digits, with an optional +, spaces, dashes or parentheses).';
    }
    if (this.skills.controls.some((control) => control.invalid)) return 'Give every skill a name.';
    if (this.educations.controls.some((control) => control.invalid)) {
      return 'Complete each education entry: degree, institution, start date, and an end date unless you are currently studying.';
    }
    if (this.experiences.controls.some((control) => control.invalid)) {
      return 'Complete each experience entry: job title, company, start date, and an end date unless you are currently working.';
    }
    return 'Complete the required profile fields.';
  }

  private applyProfile(profile: UserProfileResponseDto): void {
    this.profile.set(profile);
    this.profileState.set(profile);
    this.form.patchValue({
      fullname: profile.fullname ?? '',
      phoneNumber: profile.phoneNumber ?? '',
      address: profile.address ?? '',
      bio: profile.bio ?? '',
    });
    this.replaceArray(this.skills, (profile.skills ?? []).map((skill) => this.skillGroup(skill)));
    this.replaceArray(this.educations, (profile.educations ?? []).map((education) => this.educationGroup(education)));
    this.replaceArray(this.experiences, (profile.experiences ?? []).map((experience) => this.experienceGroup(experience)));
  }

  private replaceArray(array: FormArray, groups: FormGroup[]): void {
    array.clear();
    groups.forEach((group) => array.push(group));
  }

  private skillGroup(skill?: SkillDto) {
    return this.fb.group({
      id: [skill?.id ?? null],
      name: [skill?.name ?? '', [Validators.required, Validators.maxLength(100)]],
      proficiencyLevel: [(skill?.proficiencyLevel ?? 'Beginner') as ProficiencyLevel, Validators.required],
    });
  }

  private educationGroup(education?: EducationDto) {
    return this.fb.group(
      {
        id: [education?.id ?? null],
        degree: [education?.degree ?? '', [Validators.required, Validators.maxLength(100)]],
        institution: [education?.institution ?? '', [Validators.required, Validators.maxLength(150)]],
        fieldOfStudy: [education?.fieldOfStudy ?? '', Validators.maxLength(100)],
        startDate: [toDateInput(education?.startDate), Validators.required],
        endDate: [toDateInput(education?.endDate)],
        isCurrentlyStudying: [education?.isCurrentlyStudying ?? false],
        description: [education?.description ?? '', Validators.maxLength(1000)],
      },
      { validators: dateRangeValidator },
    );
  }

  private experienceGroup(experience?: ExperienceDto) {
    return this.fb.group(
      {
        id: [experience?.id ?? null],
        jobTitle: [experience?.jobTitle ?? '', [Validators.required, Validators.maxLength(150)]],
        companyName: [experience?.companyName ?? '', [Validators.required, Validators.maxLength(150)]],
        employmentType: [(experience?.employmentType ?? 'FullTime') as JobType, Validators.required],
        location: [experience?.location ?? '', Validators.maxLength(150)],
        description: [experience?.description ?? '', Validators.maxLength(2000)],
        startDate: [toDateInput(experience?.startDate), Validators.required],
        endDate: [toDateInput(experience?.endDate)],
        isCurrentlyWorking: [experience?.isCurrentlyWorking ?? false],
      },
      { validators: dateRangeValidator },
    );
  }
}
