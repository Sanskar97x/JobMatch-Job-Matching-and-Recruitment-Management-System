using System;
using System.Collections.Generic;
using System.Linq;
using System.Linq.Expressions;
using System.Security.Claims;
using System.Threading.Tasks;
using Iterative_Project2.Application.DTOs;
using Iterative_Project2.Application.DTOs.JobDto;
using Iterative_Project2.Core.Entities;
using Iterative_Project2.Core.Interface;
using Iterative_Project2.Infrastructures.Data;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;


namespace Iterative_Project2.Infrastructures.Services
{
    public class JobService : IJobService
    {
        private const int MaxSkills = 30;
        private const int MaxSkillLength = 100;

        private readonly AppDbContext _context;
        private readonly IHttpContextAccessor _httpContextAccessor;

        public JobService(AppDbContext context, IHttpContextAccessor httpContextAccessor)
        {
            _context = context;
            _httpContextAccessor = httpContextAccessor;
        }

        // ---------------------------------------------------------------
        // Create
        // ---------------------------------------------------------------
        public async Task<JobResponseDto> CreateJob(CreateJobDto createJobDto)
        {
            var userId = GetCurrentUserId();

            // The logged-in user must own the company they are posting for
            var company = await _context.Companies
                .FirstOrDefaultAsync(c => c.Id == createJobDto.CompanyId && c.OwnerUserId == userId);

            if (company == null)
                throw new UnauthorizedAccessException("You do not own this company.");

            if (!company.IsVerified)
                throw new InvalidOperationException("Your company must be verified by an admin before you can post jobs.");

            ValidateDto(createJobDto);
            var skills = NormalizeSkills(createJobDto.RequiredSkills);

            var job = new Job
            {
                JobTitle = createJobDto.JobTitle.Trim(),
                JobDescription = createJobDto.JobDescription,
                JobPosition = createJobDto.JobPosition,
                JobType = createJobDto.JobType,
                JobQualification = createJobDto.JobQualification,
                JobResponsibilities = createJobDto.JobResponsibilities,
                JobRequirements = createJobDto.JobRequirements,
                JobExperience = createJobDto.JobExperience,
                NumberOfVacancies = createJobDto.NumberOfVacancies ?? 1,
                JobMinSalary = createJobDto.JobMinSalary,
                JobMaxSalary = createJobDto.JobMaxSalary,
                SalaryCurrency = createJobDto.SalaryCurrency,
                JobLocation = createJobDto.JobLocation,
                IsRemote = createJobDto.IsRemote,
                ApplicationDeadline = createJobDto.ApplicationDeadline,
                CompanyId = company.Id,
                Company = company,
                JobSkills = skills.Select(n => new JobSkill { Name = n }).ToList()
            };

            await _context.Jobs.AddAsync(job);
            await _context.SaveChangesAsync();

            return MapToResponse(job);
        }

        // ---------------------------------------------------------------
        // Read
        // ---------------------------------------------------------------
        public async Task<List<JobListDto>> GetAllJobs()
        {
            return await _context.Jobs
                .AsNoTracking()
                .Where(j => j.IsActive)
                .OrderByDescending(j => j.JobCreatedAt)
                .Select(ToListDto)
                .ToListAsync();
        }

        public async Task<JobResponseDto?> GetJobById(Guid id)
        {
            var job = await _context.Jobs
                .AsNoTracking()
                .Include(j => j.Company)
                .Include(j => j.JobSkills)
                .FirstOrDefaultAsync(j => j.JobId == id);

            if (job == null) return null;

            // Deactivated jobs are visible only to the company owner and admins
            if (!job.IsActive)
            {
                var me = TryGetCurrentUserId();
                if (me == null || (job.Company.OwnerUserId != me && !IsAdmin))
                    return null;
            }

            return MapToResponse(job);
        }

        // ---------------------------------------------------------------
        // Update
        // ---------------------------------------------------------------
        public async Task<JobResponseDto> UpdateJob(Guid id, UpdateJobDto updateJobDto)
        {
            var userId = GetCurrentUserId();

            var job = await _context.Jobs
                .Include(j => j.Company)
                .Include(j => j.JobSkills)
                .FirstOrDefaultAsync(j => j.JobId == id);

            if (job == null)
                throw new KeyNotFoundException("Job not found.");

            if (job.Company.OwnerUserId != userId && !IsAdmin)
                throw new UnauthorizedAccessException("You do not own this job.");

            ValidateDto(updateJobDto);

            job.JobTitle = updateJobDto.JobTitle.Trim();
            job.JobDescription = updateJobDto.JobDescription;
            job.JobPosition = updateJobDto.JobPosition;
            job.JobType = updateJobDto.JobType;
            job.JobQualification = updateJobDto.JobQualification;
            job.JobResponsibilities = updateJobDto.JobResponsibilities;
            job.JobRequirements = updateJobDto.JobRequirements;
            job.JobExperience = updateJobDto.JobExperience;
            job.NumberOfVacancies = updateJobDto.NumberOfVacancies ?? job.NumberOfVacancies;
            job.JobMinSalary = updateJobDto.JobMinSalary;
            job.JobMaxSalary = updateJobDto.JobMaxSalary;
            job.SalaryCurrency = updateJobDto.SalaryCurrency;
            job.JobLocation = updateJobDto.JobLocation;
            job.IsRemote = updateJobDto.IsRemote;
            job.ApplicationDeadline = updateJobDto.ApplicationDeadline;
            // CompanyId is intentionally NOT updated: a job can't be moved to another company.

            // null = keep the current skills, a list (even empty) replaces them
            if (updateJobDto.RequiredSkills != null)
                SyncSkills(job, NormalizeSkills(updateJobDto.RequiredSkills));

            await _context.SaveChangesAsync();

            return MapToResponse(job);
        }

        // ---------------------------------------------------------------
        // Delete
        // ---------------------------------------------------------------
        public async Task<bool> DeleteJob(Guid jobId)
        {
            var userId = GetCurrentUserId();

            var job = await _context.Jobs
                .Include(j => j.Company)
                .FirstOrDefaultAsync(j => j.JobId == jobId);

            if (job == null)
                throw new KeyNotFoundException("Job not found.");

            if (job.Company.OwnerUserId != userId && !IsAdmin)
                throw new UnauthorizedAccessException("You do not own this job.");

            var hasApplications = await _context.Applications.AnyAsync(a => a.JobId == jobId);

            if (hasApplications)
            {
                // Keep applicants' history: deactivate instead of deleting
                job.IsActive = false;
            }
            else
            {
                _context.Jobs.Remove(job);
            }

            await _context.SaveChangesAsync();
            return true;
        }

        // ---------------------------------------------------------------
        // Filter + paging
        // ---------------------------------------------------------------
        public async Task<JobFilterResponseDto> FilterJobs(JobFilterRequestDto filter)
        {
            var query = _context.Jobs
                .AsNoTracking()
                .Where(j => j.IsActive);

            if (!string.IsNullOrWhiteSpace(filter.Keyword))
            {
                query = query.Where(j =>
                    j.JobTitle.Contains(filter.Keyword) ||
                    j.JobDescription.Contains(filter.Keyword));
            }

            if (!string.IsNullOrWhiteSpace(filter.Location))
            {
                query = query.Where(j => j.JobLocation.Contains(filter.Location));
            }

            if (filter.IsRemote.HasValue)
            {
                query = query.Where(j => j.IsRemote == filter.IsRemote.Value);
            }

            if (filter.JobType.HasValue)
            {
                query = query.Where(j => j.JobType == filter.JobType.Value);
            }

            if (filter.JobPosition.HasValue)
            {
                query = query.Where(j => j.JobPosition == filter.JobPosition.Value);
            }

            if (filter.MinSalary.HasValue)
            {
                // Jobs that can pay at least the requested minimum
                query = query.Where(j => j.JobMaxSalary >= filter.MinSalary.Value);
            }

            if (filter.MaxExperience.HasValue)
            {
                // Jobs that don't require more experience than the candidate has
                query = query.Where(j => j.JobExperience <= filter.MaxExperience.Value);
            }

            if (filter.CompanyId.HasValue)
            {
                query = query.Where(j => j.CompanyId == filter.CompanyId.Value);
            }

            var page = Math.Max(1, filter.Page);
            var pageSize = Math.Clamp(filter.PageSize, 1, 50);

            var totalCount = await query.CountAsync();

            var jobs = await query
                .OrderByDescending(j => j.JobCreatedAt)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .Select(ToListDto)
                .ToListAsync();

            return new JobFilterResponseDto
            {
                Jobs = jobs,
                TotalCount = totalCount,
                Page = page,
                PageSize = pageSize
            };
        }

        // ---------------------------------------------------------------
        // Helpers
        // ---------------------------------------------------------------
        private Guid? TryGetCurrentUserId()
        {
            var value = _httpContextAccessor.HttpContext?.User
                .FindFirst(ClaimTypes.NameIdentifier)?.Value;
            return Guid.TryParse(value, out var userId) ? userId : null;
        }

        private Guid GetCurrentUserId() =>
            TryGetCurrentUserId() ?? throw new UnauthorizedAccessException("User is not authenticated.");

        private bool IsAdmin => _httpContextAccessor.HttpContext?.User.IsInRole("Admin") ?? false;

        private static void ValidateDto(CreateJobDto dto)
        {
            if (dto.JobMinSalary > dto.JobMaxSalary)
                throw new ArgumentException("Minimum salary cannot be greater than maximum salary.");

            // A missing date binds as 0001-01-01, which would silently create a job that is already closed
            if (dto.ApplicationDeadline <= DateTime.UtcNow)
                throw new ArgumentException("Application deadline must be in the future.");

            if (dto.ApplicationDeadline > dto.JobExpiredAt)
                throw new ArgumentException("Application deadline cannot be after the job expiry date.");
        }

        // Trim, drop blanks, remove duplicates (case-insensitive), enforce limits
        private static List<string> NormalizeSkills(IEnumerable<string> skills)
        {
            if (skills == null) return new List<string>();

            var result = skills
                .Where(s => !string.IsNullOrWhiteSpace(s))
                .Select(s => s.Trim())
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();

            if (result.Count > MaxSkills)
                throw new ArgumentException($"A job can have at most {MaxSkills} required skills.");
            if (result.Any(s => s.Length > MaxSkillLength))
                throw new ArgumentException($"A skill name cannot be longer than {MaxSkillLength} characters.");

            return result;
        }

        // Adds missing skills and removes skills that are no longer listed (keeps unchanged rows as they are)
        private void SyncSkills(Job job, List<string> wanted)
        {
            var toRemove = job.JobSkills
                .Where(s => !wanted.Contains(s.Name, StringComparer.OrdinalIgnoreCase))
                .ToList();

            foreach (var skill in toRemove)
            {
                job.JobSkills.Remove(skill);
                _context.JobSkills.Remove(skill);
            }

            foreach (var name in wanted)
            {
                if (!job.JobSkills.Any(s => string.Equals(s.Name, name, StringComparison.OrdinalIgnoreCase)))
                    job.JobSkills.Add(new JobSkill { JobId = job.JobId, Name = name });
            }
        }

        // Single projection used by list and filter (translates to SQL, includes company name)
        private static readonly Expression<Func<Job, JobListDto>> ToListDto = j => new JobListDto
        {
            JobId = j.JobId,
            JobTitle = j.JobTitle,
            JobPosition = j.JobPosition,
            JobType = j.JobType,
            JobExperience = j.JobExperience,
            JobMinSalary = j.JobMinSalary,
            JobMaxSalary = j.JobMaxSalary,
            SalaryCurrency = j.SalaryCurrency,
            JobLocation = j.JobLocation,
            IsRemote = j.IsRemote,
            JobCreatedAt = j.JobCreatedAt,
            ApplicationDeadline = j.ApplicationDeadline,
            CompanyId = j.CompanyId,
            CompanyName = j.Company.CompanyName
        };

        // Requires job.Company and job.JobSkills to be loaded
        private static JobResponseDto MapToResponse(Job job) => new JobResponseDto
        {
            JobId = job.JobId,
            JobTitle = job.JobTitle,
            JobPosition = job.JobPosition,
            JobType = job.JobType,
            JobExperience = job.JobExperience,
            JobMinSalary = job.JobMinSalary,
            JobMaxSalary = job.JobMaxSalary,
            SalaryCurrency = job.SalaryCurrency,
            JobLocation = job.JobLocation,
            IsRemote = job.IsRemote,
            JobCreatedAt = job.JobCreatedAt,
            ApplicationDeadline = job.ApplicationDeadline,
            CompanyId = job.CompanyId,
            CompanyName = job.Company.CompanyName,
            JobDescription = job.JobDescription,
            JobQualification = job.JobQualification,
            JobResponsibilities = job.JobResponsibilities,
            JobRequirements = job.JobRequirements,
            NumberOfVacancies = job.NumberOfVacancies ?? 1,
            IsActive = job.IsActive,
            RequiredSkills = job.JobSkills.Select(s => s.Name).OrderBy(n => n).ToList()
        };
    }
}