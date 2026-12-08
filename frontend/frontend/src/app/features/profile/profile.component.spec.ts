import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { UserProfileResponseDto } from '../../core/models/api.models';
import { ProfileApiService } from '../../core/services/api/profile.api';
import { ResumeApiService } from '../../core/services/api/resume.api';
import { SessionService } from '../../core/services/session.service';
import { ToastService } from '../../core/services/toast.service';
import { ProfileComponent } from './profile.component';

const profile: UserProfileResponseDto = {
  userId: 'user-1',
  fullname: 'Profile Test',
  email: 'test@example.com',
  username: 'profiletest',
  role: 'Candidate',
  phoneNumber: '9800000008',
  address: 'Kathmandu',
  bio: 'Test bio',
  resumeUrl: null,
  skills: [{ id: 'skill-1', name: 'Angular', proficiencyLevel: 'Beginner' }],
  educations: [
    {
      id: 'education-1',
      degree: 'BSc',
      institution: 'College',
      fieldOfStudy: 'CS',
      startDate: '2020-01-01T00:00:00',
      endDate: '2024-01-01T00:00:00',
      isCurrentlyStudying: false,
      description: null,
    },
  ],
  experiences: [
    {
      id: 'experience-1',
      jobTitle: 'Developer',
      companyName: 'Company',
      employmentType: 'FullTime',
      location: 'Remote',
      description: null,
      startDate: '2024-01-01T00:00:00',
      endDate: '2025-01-01T00:00:00',
      isCurrentlyWorking: false,
    },
  ],
  createdAt: '2026-01-01T00:00:00',
  yearsOfExperience: 1,
};

function setup() {
  TestBed.configureTestingModule({
    imports: [ProfileComponent],
    providers: [
      provideRouter([]),
      { provide: ProfileApiService, useValue: { get: () => of(profile), update: () => of(profile) } },
      { provide: ResumeApiService, useValue: { downloadMine: () => of(null) } },
      { provide: ToastService, useValue: { success: () => {}, error: () => {} } },
      { provide: SessionService, useValue: { isCandidate: () => true } },
    ],
  });

  const fixture = TestBed.createComponent(ProfileComponent);
  fixture.detectChanges();
  return { fixture, component: fixture.componentInstance };
}

describe('ProfileComponent', () => {
  it('binds form-array rows so the loaded values reach the form controls', () => {
    const { fixture, component } = setup();

    expect(component.form.valid).toBe(true);
    expect(component.skills.at(0).get('name')?.value).toBe('Angular');
    expect(component.educations.at(0).get('degree')?.value).toBe('BSc');
    expect(component.experiences.at(0).get('jobTitle')?.value).toBe('Developer');

    const nameInput = fixture.nativeElement.querySelector(
      '.repeat-row input[formcontrolname="name"]',
    ) as HTMLInputElement;
    expect(nameInput.value).toBe('Angular');

    nameInput.value = 'TypeScript';
    nameInput.dispatchEvent(new Event('input'));

    expect(component.skills.at(0).get('name')?.value).toBe('TypeScript');
    expect(component.form.valid).toBe(true);
  });

  it('keeps rows added at runtime bound to the form array', () => {
    const { fixture, component } = setup();

    component.addSkill();
    fixture.detectChanges();

    const rows = fixture.nativeElement.querySelectorAll('.repeat-row');
    const lastRow = rows[rows.length - 1] as HTMLElement;
    const nameInput = lastRow.querySelector('input[formcontrolname="name"]') as HTMLInputElement;
    nameInput.value = 'RxJS';
    nameInput.dispatchEvent(new Event('input'));

    expect(component.skills.at(1).get('name')?.value).toBe('RxJS');
    expect(component.form.valid).toBe(true);
  });
});
