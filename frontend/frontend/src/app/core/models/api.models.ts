/**
 * Wire models transcribed from the ASP.NET Core DTOs.
 * ASP.NET Core serialises C# PascalCase properties as camelCase, so these keys match the JSON exactly.
 * Enums are strings because Startup.cs registers JsonStringEnumConverter.
 */

export type Guid = string;
export type IsoDateTime = string;

export type UserRole = 'Candidate' | 'Employee' | 'Admin';
export type JobType = 'FullTime' | 'PartTime' | 'Contract' | 'Internship' | 'Freelance' | 'Temporary';
export type JobPosition = 'Junior' | 'MidLevel' | 'Senior' | 'Lead' | 'Manager' | 'Director';
export type CompanySize =
  | 'Size1To10'
  | 'Size11To50'
  | 'Size51To200'
  | 'Size201To500'
  | 'Size501To1000'
  | 'Size1000Plus';
export type ApplicationStatus =
  | 'Pending'
  | 'UnderReview'
  | 'Shortlisted'
  | 'InterviewScheduled'
  | 'Accepted'
  | 'Rejected'
  | 'Withdrawn';
export type ProficiencyLevel = 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert';
export type NotificationType =
  | 'General'
  | 'ApplicationReceived'
  | 'ApplicationStatusChanged'
  | 'CompanyVerification';

export const JOB_TYPES: JobType[] = ['FullTime', 'PartTime', 'Contract', 'Internship', 'Freelance', 'Temporary'];
export const JOB_POSITIONS: JobPosition[] = ['Junior', 'MidLevel', 'Senior', 'Lead', 'Manager', 'Director'];
export const COMPANY_SIZES: CompanySize[] = [
  'Size1To10',
  'Size11To50',
  'Size51To200',
  'Size201To500',
  'Size501To1000',
  'Size1000Plus',
];
export const APPLICATION_STATUSES: ApplicationStatus[] = [
  'Pending',
  'UnderReview',
  'Shortlisted',
  'InterviewScheduled',
  'Accepted',
  'Rejected',
  'Withdrawn',
];
export const PROFICIENCY_LEVELS: ProficiencyLevel[] = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];
export const NOTIFICATION_TYPES: NotificationType[] = [
  'General',
  'ApplicationReceived',
  'ApplicationStatusChanged',
  'CompanyVerification',
];

export function humanizeEnum(value: string): string {
  return value
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/([0-9])([A-Z])/g, '$1 $2')
    .replace(/^./, (char) => char.toUpperCase());
}

/* ---------- Shared envelopes ---------- */

export interface PagedResultDto<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface JobFilterResponseDto {
  jobs: JobListDto[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface CompanyFilterResponseDto {
  items: CompanyListDto[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface NotificationListResponseDto {
  items: NotificationDto[];
  unreadCount: number;
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface HasAppliedBody {
  hasApplied: boolean;
}
export interface SavedStatusBody {
  isSaved: boolean;
}
export interface UnreadCountBody {
  unreadCount: number;
}
export interface MarkAllReadBody {
  updated: number;
}
export interface DeleteReadBody {
  removed: number;
}
/* ---------- Jobs ---------- */

export interface JobListDto {
  jobId: Guid;
  jobTitle?: string | null;
  jobPosition: JobPosition;
  jobType: JobType;
  jobExperience: number;
  jobMinSalary: number;
  jobMaxSalary: number;
  salaryCurrency?: string | null;
  jobLocation?: string | null;
  isRemote: boolean;
  jobCreatedAt: IsoDateTime;
  applicationDeadline: IsoDateTime;
  companyId: Guid;
  companyName?: string | null;
}

export interface JobResponseDto extends JobListDto {
  jobDescription: string;
  jobQualification?: string | null;
  jobResponsibilities?: string | null;
  jobRequirements?: string | null;
  numberOfVacancies: number;
  /** Always default(DateTime) in the backend; do not display. */
  jobExpiredAt: IsoDateTime;
  isActive: boolean;
  requiredSkills: string[];
}

export interface CreateJobDto {
  jobTitle: string;
  jobDescription: string;
  jobPosition: JobPosition;
  jobType: JobType;
  jobQualification?: string | null;
  jobResponsibilities?: string | null;
  jobRequirements?: string | null;
  jobExperience: number;
  numberOfVacancies?: number | null;
  requiredSkills: string[];
  jobMinSalary: number;
  jobMaxSalary: number;
  salaryCurrency: string;
  jobLocation: string;
  isRemote: boolean;
  /** Must be >= applicationDeadline; validated but not persisted by the backend. */
  jobExpiredAt: IsoDateTime;
  applicationDeadline: IsoDateTime;
  companyId: Guid;
}

export type UpdateJobDto = CreateJobDto;

export interface CompanyJobDto {
  jobId: Guid;
  jobTitle: string;
  jobType: string;
  jobPosition: string;
  jobLocation: string;
  isRemote: boolean;
  jobMinSalary: number;
  jobMaxSalary: number;
  salaryCurrency: string;
  applicationDeadline: IsoDateTime;
}

/* ---------- Companies ---------- */

export interface CompanyInputDto {
  companyName: string;
  description?: string | null;
  website?: string | null;
  location?: string | null;
  industry?: string | null;
  companySize?: CompanySize | null;
  foundedYear: number;
  contactEmail?: string | null;
  contactPhone?: string | null;
}
export type RegisterCompanyDto = CompanyInputDto;
export type UpdateCompanyDto = CompanyInputDto;

export interface TransferOwnershipDto {
  newOwnerEmail: string;
}

export interface CompanyResponseDto {
  id: Guid;
  companyName: string;
  description?: string | null;
  website?: string | null;
  location?: string | null;
  industry?: string | null;
  companySize?: string | null;
  foundedYear: number;
  contactEmail?: string | null;
  contactPhone?: string | null;
  isVerified: boolean;
  isActive: boolean;
  activeJobCount: number;
  createdAt: IsoDateTime;
}

export interface CompanyListDto {
  id: Guid;
  companyName: string;
  location?: string | null;
  industry?: string | null;
  companySize?: string | null;
  isVerified: boolean;
  activeJobCount: number;
}

export interface TopJobDto {
  jobId: Guid;
  jobTitle: string;
  applicationCount: number;
}

export interface CompanyStatsDto {
  totalJobs: number;
  activeJobs: number;
  totalApplications: number;
  applicationsLast7Days: number;
  applicationsByStatus: Record<string, number>;
  topJobs: TopJobDto[];
}

/* ---------- Applications ---------- */

/** The backend DTO has no resumeUrl field; the uploaded profile resume is used instead. */
export interface ApplyJobDto {
  jobId: Guid;
  coverLetter?: string | null;
}

export interface UpdateApplicationStatusDto {
  status: ApplicationStatus;
}

export interface ApplicationResponseDto {
  applicationId: Guid;
  jobId: Guid;
  jobTitle: string;
  companyId: Guid;
  companyName: string;
  jobLocation: string;
  status: string;
  appliedDate: IsoDateTime;
  statusUpdatedAt?: IsoDateTime | null;
  jobIsOpen: boolean;
}

export interface ApplicationDetailDto extends ApplicationResponseDto {
  coverLetter?: string | null;
  resumeUrl?: string | null;
}

export interface SkillItemDto {
  name: string;
  proficiencyLevel: ProficiencyLevel;
}

export interface EducationItemDto {
  institution: string;
  degree: string;
  fieldOfStudy?: string | null;
  startDate: IsoDateTime;
  endDate?: IsoDateTime | null;
  isCurrentlyStudying: boolean;
}

export interface ExperienceItemDto {
  jobTitle: string;
  companyName: string;
  employmentType: string;
  location?: string | null;
  description?: string | null;
  startDate: IsoDateTime;
  endDate?: IsoDateTime | null;
  isCurrentlyWorking: boolean;
}

export interface CandidateProfileDto {
  candidateId: Guid;
  fullName?: string | null;
  email?: string | null;
  phoneNumber?: string | null;
  address?: string | null;
  bio?: string | null;
  yearsOfExperience: number;
  skills: SkillItemDto[];
  educations: EducationItemDto[];
  experiences: ExperienceItemDto[];
}

export interface ApplicantListItemDto {
  applicationId: Guid;
  candidateId: Guid;
  fullName: string;
  email: string;
  phoneNumber?: string | null;
  yearsOfExperience: number;
  skills: string[];
  resumeUrl?: string | null;
  status: string;
  appliedDate: IsoDateTime;
  statusUpdatedAt?: IsoDateTime | null;
}

export interface ApplicantDetailDto {
  applicationId: Guid;
  jobId: Guid;
  jobTitle: string;
  status: string;
  appliedDate: IsoDateTime;
  statusUpdatedAt?: IsoDateTime | null;
  coverLetter?: string | null;
  resumeUrl?: string | null;
  candidate: CandidateProfileDto;
}

export interface ApplicationStatusUpdateResultDto {
  applicationId: Guid;
  status: string;
  statusUpdatedAt?: IsoDateTime | null;
}

export interface JobApplicationSummaryDto {
  jobId: Guid;
  jobTitle: string;
  totalApplications: number;
  byStatus: Record<string, number>;
}

/* ---------- Profile ---------- */

export interface SkillDto {
  id?: Guid | null;
  name: string;
  proficiencyLevel: ProficiencyLevel;
}

export interface EducationDto {
  id?: Guid | null;
  degree: string;
  institution: string;
  fieldOfStudy?: string | null;
  startDate: IsoDateTime;
  endDate?: IsoDateTime | null;
  isCurrentlyStudying: boolean;
  description?: string | null;
}

export interface ExperienceDto {
  id?: Guid | null;
  jobTitle: string;
  companyName: string;
  employmentType: JobType;
  location?: string | null;
  description?: string | null;
  startDate: IsoDateTime;
  endDate?: IsoDateTime | null;
  isCurrentlyWorking: boolean;
}

export interface UpdateUserProfileDto {
  fullname: string;
  phoneNumber?: string | null;
  address?: string | null;
  bio?: string | null;
  /** Omit to keep current; send an array to replace. Candidate only. */
  skills?: SkillDto[] | null;
  educations?: EducationDto[] | null;
  experiences?: ExperienceDto[] | null;
}

export interface UserProfileResponseDto {
  userId: Guid;
  fullname?: string | null;
  email: string;
  username: string;
  role: string;
  phoneNumber?: string | null;
  address?: string | null;
  bio?: string | null;
  resumeUrl?: string | null;
  skills?: SkillDto[] | null;
  educations?: EducationDto[] | null;
  experiences?: ExperienceDto[] | null;
  createdAt: IsoDateTime;
  yearsOfExperience: number;
}

/* ---------- Resume ---------- */

export interface ResumeInfoDto {
  hasResume: boolean;
  fileName?: string | null;
  contentType?: string | null;
  uploadedAt?: IsoDateTime | null;
}

/* ---------- Saved jobs ---------- */

export interface SavedJobDto {
  jobId: Guid;
  savedAt: IsoDateTime;
  jobTitle: string;
  jobPosition: JobPosition;
  jobType: JobType;
  jobLocation: string;
  isRemote: boolean;
  jobMinSalary: number;
  jobMaxSalary: number;
  salaryCurrency: string;
  applicationDeadline: IsoDateTime;
  companyId: Guid;
  companyName: string;
  isOpen: boolean;
}

/* ---------- Notifications ---------- */

export interface NotificationDto {
  id: Guid;
  type: string;
  title: string;
  message: string;
  relatedEntityId?: Guid | null;
  isRead: boolean;
  createdAt: IsoDateTime;
  readAt?: IsoDateTime | null;
}

/* ---------- Matching ---------- */

export interface JobMatchResultDto {
  jobId: Guid;
  jobTitle: string;
  companyName: string;
  jobLocation: string;
  isRemote: boolean;
  matchPercentage: number;
  matchedSkills: string[];
  missingSkills: string[];
}

export interface CandidateMatchResultDto {
  candidateId: Guid;
  fullName?: string | null;
  email: string;
  resumeUrl?: string | null;
  yearsOfExperience: number;
  matchPercentage: number;
  matchedSkills: string[];
  missingSkills: string[];
}
