using Iterative_Project2.Application.DTOs;
using Iterative_Project2.Application.Exceptions;
using Iterative_Project2.Core.Entities;
using Iterative_Project2.Core.Interface;
using Iterative_Project2.Infrastructures.Data;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Linq.Expressions;
using System.Security.Claims;
using System.Threading.Tasks;

namespace Iterative_Project2.Infrastructures.Services
{
    public class SavedJobService : ISavedJobService
    {
        private readonly AppDbContext _db;
        private readonly IHttpContextAccessor _http;

        public SavedJobService(AppDbContext db, IHttpContextAccessor http)
        {
            _db = db;
            _http = http;
        }

        // Candidate.Id == User.Id (shared primary key), so the user id from the JWT is the candidate id.
        private Guid CurrentUserId =>
            Guid.TryParse(_http.HttpContext?.User.FindFirstValue(ClaimTypes.NameIdentifier), out var id)
                ? id : throw new UnauthorizedException("User not authenticated.");

        // ---------- Save ----------
        public async Task<SavedJobDto> SaveJob(Guid jobId)
        {
            var me = CurrentUserId;

            if (!await _db.Candidates.AnyAsync(c => c.Id == me))
                throw new NotFoundException("Candidate profile not found.");

            // Deactivated jobs are hidden from candidates, so they cannot be saved either
            if (!await _db.Jobs.AnyAsync(j => j.JobId == jobId && j.IsActive))
                throw new NotFoundException("Job not found.");

            if (!await _db.SavedJobs.AnyAsync(s => s.CandidateId == me && s.JobId == jobId))
            {
                var saved = new SavedJob
                {
                    Id = Guid.NewGuid(),
                    CandidateId = me,
                    JobId = jobId,
                    SavedAt = DateTime.UtcNow
                };

                _db.SavedJobs.Add(saved);
                try
                {
                    await _db.SaveChangesAsync();
                }
                catch (DbUpdateException)
                {
                    // Two requests at once: the unique (CandidateId, JobId) index stopped the second one.
                    // That means the job is saved, which is what the caller wanted.
                    _db.Entry(saved).State = EntityState.Detached;
                    if (!await _db.SavedJobs.AnyAsync(s => s.CandidateId == me && s.JobId == jobId))
                        throw;
                }
            }

            return await _db.SavedJobs.AsNoTracking()
                .Where(s => s.CandidateId == me && s.JobId == jobId)
                .Select(ToDto)
                .FirstAsync();
        }

        // ---------- Remove ----------
        public async Task RemoveSavedJob(Guid jobId)
        {
            var me = CurrentUserId;

            var saved = await _db.SavedJobs
                .FirstOrDefaultAsync(s => s.CandidateId == me && s.JobId == jobId)
                ?? throw new NotFoundException("This job is not in your saved jobs.");

            _db.SavedJobs.Remove(saved);
            await _db.SaveChangesAsync();
        }

        // ---------- Read ----------
        public async Task<PagedResultDto<SavedJobDto>> GetMySavedJobs(SavedJobFilterRequestDto filter)
        {
            var me = CurrentUserId;
            var page = Math.Max(1, filter.Page);
            var size = Math.Clamp(filter.PageSize, 1, 50);

            // Jobs deactivated by the employer are hidden (same rule as the public job list)
            var query = _db.SavedJobs.AsNoTracking()
                .Where(s => s.CandidateId == me && s.Job.IsActive);

            var total = await query.CountAsync();

            var items = await query
                .OrderByDescending(s => s.SavedAt)
                .Skip((page - 1) * size)
                .Take(size)
                .Select(ToDto)
                .ToListAsync();

            return new PagedResultDto<SavedJobDto>
            {
                Items = items,
                Page = page,
                PageSize = size,
                TotalCount = total,
                TotalPages = (int)Math.Ceiling(total / (double)size)
            };
        }

        public async Task<bool> IsSaved(Guid jobId)
        {
            var me = CurrentUserId;
            return await _db.SavedJobs.AnyAsync(s => s.CandidateId == me && s.JobId == jobId && s.Job.IsActive);
        }

        public async Task<List<Guid>> GetMySavedJobIds()
        {
            var me = CurrentUserId;
            return await _db.SavedJobs.AsNoTracking()
                .Where(s => s.CandidateId == me && s.Job.IsActive)
                .Select(s => s.JobId)
                .ToListAsync();
        }

        // Single projection (translates to SQL)
        private static readonly Expression<Func<SavedJob, SavedJobDto>> ToDto = s => new SavedJobDto
        {
            JobId = s.JobId,
            SavedAt = s.SavedAt,
            JobTitle = s.Job.JobTitle,
            JobPosition = s.Job.JobPosition,
            JobType = s.Job.JobType,
            JobLocation = s.Job.JobLocation,
            IsRemote = s.Job.IsRemote,
            JobMinSalary = s.Job.JobMinSalary,
            JobMaxSalary = s.Job.JobMaxSalary,
            SalaryCurrency = s.Job.SalaryCurrency,
            ApplicationDeadline = s.Job.ApplicationDeadline,
            CompanyId = s.Job.CompanyId,
            CompanyName = s.Job.Company.CompanyName,
            IsOpen = s.Job.IsActive && s.Job.Company.IsActive && s.Job.ApplicationDeadline >= DateTime.UtcNow
        };
    }
}
