using Iterative_Project2.Application.DTOs;
using Iterative_Project2.Application.DTOs.UserProfileDto;
using Iterative_Project2.Application.Exceptions;
using Iterative_Project2.Core.Entities;
using Iterative_Project2.Core.Enums;
using Iterative_Project2.Core.Interface;
using Iterative_Project2.Infrastructures.Data;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;

namespace Iterative_Project2.Infrastructures.Services
{
    public class UserService : IUserService
    {
        private const int MaxSkills = 50;
        private const int MaxEducations = 20;
        private const int MaxExperiences = 30;

        private readonly IHttpContextAccessor _httpContextAccessor;
        private readonly AppDbContext _context;

        public UserService(IHttpContextAccessor httpContextAccessor, AppDbContext context)
        {
            _httpContextAccessor = httpContextAccessor;
            _context = context;
        }

        // ---------- Read ----------
        public async Task<UserProfileResponseDto> GetUserProfile()
        {
            var userId = GetCurrentUserId();

            var user = await _context.Users.AsNoTracking()
                .Include(u => u.Candidate).ThenInclude(c => c.Skills)
                .Include(u => u.Candidate).ThenInclude(c => c.Educations)
                .Include(u => u.Candidate).ThenInclude(c => c.Experiences)
                .AsSplitQuery()
                .FirstOrDefaultAsync(u => u.Id == userId);

            if (user is null || !user.IsActive)
                throw new NotFoundException("User not found.");

            var response = new UserProfileResponseDto
            {
                UserId = user.Id,
                Fullname = user.Fullname,
                Email = user.Email,
                Username = user.Username,
                Role = user.Role.ToString(),
                PhoneNumber = user.PhoneNumber,
                Address = user.Address,
                Bio = user.Bio,
                CreatedAt = user.CreatedAt
            };

            if (user.Role == UserRole.Candidate && user.Candidate is not null)
            {
                var c = user.Candidate;
                response.ResumeUrl = string.IsNullOrWhiteSpace(c.ResumeUrl) ? null : c.ResumeUrl;
                response.YearsOfExperience = c.YearsOfExperience;
                response.Skills = c.Skills.OrderBy(s => s.Name)
                    .Select(s => new SkillDto { Id = s.Id, Name = s.Name, ProficiencyLevel = s.ProficiencyLevel })
                    .ToList();
                response.Educations = c.Educations.OrderByDescending(e => e.StartDate)
                    .Select(e => new EducationDto
                    {
                        Id = e.Id,
                        Degree = e.Degree,
                        Institution = e.Institution,
                        FieldOfStudy = e.FieldOfStudy,
                        Description = e.Description,
                        StartDate = e.StartDate,
                        EndDate = e.EndDate,
                        IsCurrentlyStudying = e.IsCurrentlyStudying
                    }).ToList();
                response.Experiences = c.Experiences.OrderByDescending(e => e.StartDate)
                    .Select(e => new ExperienceDto
                    {
                        Id = e.Id,
                        JobTitle = e.JobTitle,
                        CompanyName = e.CompanyName,
                        EmploymentType = e.EmploymentType,
                        Location =e.Location,
                        Description = NullIfBlank(e.Description),
                        StartDate = e.StartDate,
                        EndDate = e.EndDate,
                        IsCurrentlyWorking = e.IsCurrentlyWorking
                    }).ToList();
            }

            return response;
        }

        // ---------- Update (all roles) ----------
        // Basic details are saved for everyone. Skills / Educations / Experiences are candidate-only:
        // a section that is null is left unchanged; a section that is sent REPLACES what is stored
        // (entries without an Id are added, entries with an Id are updated, entries left out are deleted).
        public async Task<UserProfileResponseDto> UpdateUserProfile(UpdateUserProfileDto dto)
        {
            var userId = GetCurrentUserId();

            var user = await _context.Users.FirstOrDefaultAsync(u => u.Id == userId && u.IsActive);
            if (user is null) throw new NotFoundException("User not found.");

            user.Fullname = dto.Fullname.Trim();
            user.PhoneNumber = NullIfBlank(dto.PhoneNumber);
            user.Address = NullIfBlank(dto.Address);
            user.Bio = NullIfBlank(dto.Bio);

            if (dto.Skills is not null || dto.Educations is not null || dto.Experiences is not null)
            {
                if (user.Role != UserRole.Candidate)
                    throw new BadRequestException("Skills, educations and experiences can only be set on a candidate profile.");

                await ApplyCandidateSections(userId, dto);
            }

            await _context.SaveChangesAsync();
            return await GetUserProfile();
        }

        private async Task ApplyCandidateSections(Guid userId, UpdateUserProfileDto dto)
        {
            // Candidate.Id == User.Id (shared primary key)
            var candidate = await _context.Candidates
                .Include(c => c.Skills)
                .Include(c => c.Educations)
                .Include(c => c.Experiences)
                .AsSplitQuery()
                .FirstOrDefaultAsync(c => c.Id == userId);

            if (candidate is null)
            {
                candidate = new Candidate { Id = userId };
                _context.Candidates.Add(candidate);
            }

            if (dto.Skills is not null)
                SyncSkills(candidate, dto.Skills);

            if (dto.Educations is not null)
                SyncEducations(candidate, dto.Educations);

            if (dto.Experiences is not null)
            {
                var finalExperiences = SyncExperiences(candidate, dto.Experiences);
                candidate.YearsOfExperience = CalculateYears(finalExperiences);
            }
        }

        // Matches by name (case-insensitive) because the DB has a unique (CandidateId, Name) index.
        private void SyncSkills(Candidate candidate, List<SkillDto> dtos)
        {
            if (dtos.Count > MaxSkills)
                throw new BadRequestException($"You can add at most {MaxSkills} skills.");

            var wanted = new Dictionary<string, SkillDto>(StringComparer.OrdinalIgnoreCase);
            foreach (var d in dtos)
            {
                var name = d.Name?.Trim();
                if (string.IsNullOrEmpty(name))
                    throw new BadRequestException("Skill name cannot be empty.");
                if (!wanted.TryAdd(name, d))
                    throw new BadRequestException($"Duplicate skill: {name}.");
            }

            var existing = candidate.Skills.ToList();

            _context.Skills.RemoveRange(existing.Where(s => !wanted.ContainsKey(s.Name)));

            foreach (var (name, d) in wanted)
            {
                var current = existing.FirstOrDefault(s => string.Equals(s.Name, name, StringComparison.OrdinalIgnoreCase));
                if (current is null)
                {
                    _context.Skills.Add(new Skill
                    {
                        Id = Guid.NewGuid(),
                        CandidateId = candidate.Id,
                        Name = name,
                        ProficiencyLevel = d.ProficiencyLevel
                    });
                }
                else
                {
                    current.Name = name;
                    current.ProficiencyLevel = d.ProficiencyLevel;
                }
            }
        }

        private void SyncEducations(Candidate candidate, List<EducationDto> dtos)
        {
            if (dtos.Count > MaxEducations)
                throw new BadRequestException($"You can add at most {MaxEducations} education entries.");

            var existing = candidate.Educations.ToDictionary(e => e.Id);
            var kept = new HashSet<Guid>();

            foreach (var d in dtos)
            {
                ValidateDates(d.StartDate, d.EndDate, d.IsCurrentlyStudying, "studying");

                Education entity;
                if (d.Id.HasValue)
                {
                    if (!existing.TryGetValue(d.Id.Value, out var found))
                        throw new NotFoundException($"Education entry {d.Id} was not found in your profile.");
                    entity = found;
                    if (!kept.Add(entity.Id))
                        throw new BadRequestException($"Education entry {d.Id} was sent more than once.");
                }
                else
                {
                    entity = new Education { Id = Guid.NewGuid(), CandidateId = candidate.Id };
                    _context.Educations.Add(entity);
                }

                entity.Degree = d.Degree.Trim();
                entity.Institution = d.Institution.Trim();
                entity.FieldOfStudy = NullIfBlank(d.FieldOfStudy);
                entity.Description = NullIfBlank(d.Description);
                entity.StartDate = d.StartDate;
                entity.IsCurrentlyStudying = d.IsCurrentlyStudying;
                entity.EndDate = d.IsCurrentlyStudying? null : d.EndDate;
            }

            _context.Educations.RemoveRange(existing.Values.Where(e => !kept.Contains(e.Id)));
        }

        // Returns the experiences as they will be after saving (used to recalculate years of experience).
        private List<Experience> SyncExperiences(Candidate candidate, List<ExperienceDto> dtos)
        {
            if (dtos.Count > MaxExperiences)
                throw new BadRequestException($"You can add at most {MaxExperiences} experience entries.");

            var existing = candidate.Experiences.ToDictionary(e => e.Id);
            var kept = new HashSet<Guid>();
            var result = new List<Experience>();

            foreach (var d in dtos)
            {
                ValidateDates(d.StartDate, d.EndDate, d.IsCurrentlyWorking, "working");

                Experience entity;
                if (d.Id.HasValue)
                {
                    if (!existing.TryGetValue(d.Id.Value, out var found))
                        throw new NotFoundException($"Experience entry {d.Id} was not found in your profile.");
                    entity = found;
                    if (!kept.Add(entity.Id))
                        throw new BadRequestException($"Experience entry {d.Id} was sent more than once.");
                }
                else
                {
                    entity = new Experience { Id = Guid.NewGuid(), CandidateId = candidate.Id };
                    _context.Experiences.Add(entity);
                }

                entity.JobTitle = d.JobTitle.Trim();
                entity.CompanyName = d.CompanyName.Trim();
                entity.EmploymentType = d.EmploymentType;
                entity.Location = NullIfBlank(d.Location);
                entity.Description = NullIfBlank(d.Description);
                entity.StartDate = d.StartDate;
                entity.IsCurrentlyWorking = d.IsCurrentlyWorking;
                entity.EndDate = d.IsCurrentlyWorking ? null : d.EndDate;
                result.Add(entity);
            }

            _context.Experiences.RemoveRange(existing.Values.Where(e => !kept.Contains(e.Id)));
            return result;
        }

        // ---------- helpers ----------
        private static void ValidateDates(DateTime start, DateTime? end, bool isCurrent, string verb)
        {
            if (!isCurrent && end is null)
                throw new BadRequestException($"An end date is required unless you are currently {verb}.");
            if (!isCurrent && end < start)
                throw new BadRequestException("End date cannot be before the start date.");
        }

        // Whole years across all entries; overlapping jobs are counted once.
        private static int CalculateYears(IEnumerable<Experience> experiences)
        {
            var now = DateTime.UtcNow;
            var ranges = experiences
                .Select(e => (Start: e.StartDate, End: e.IsCurrentlyWorking ? now : e.EndDate ?? e.StartDate))
                .Where(r => r.End > r.Start)
                .OrderBy(r => r.Start)
                .ToList();

            double days = 0;
            var hasRange = false;
            DateTime curStart = default, curEnd = default;

            foreach (var r in ranges)
            {
                if (!hasRange)
                {
                    curStart = r.Start; curEnd = r.End; hasRange = true;
                }
                else if (r.Start > curEnd)
                {
                    days += (curEnd - curStart).TotalDays;
                    curStart = r.Start; curEnd = r.End;
                }
                else if (r.End > curEnd)
                {
                    curEnd = r.End;
                }
            }
            if (hasRange) days += (curEnd - curStart).TotalDays;

            return (int)(days / 365.25);
        }

        private static string? NullIfBlank(string? value) =>
            string.IsNullOrWhiteSpace(value) ? null : value.Trim();

        private Guid GetCurrentUserId()
        {
            var userId = _httpContextAccessor.HttpContext?.User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

            if (!Guid.TryParse(userId, out var id))
                throw new UnauthorizedException("User not authenticated.");

            return id;
        }
    }
}
