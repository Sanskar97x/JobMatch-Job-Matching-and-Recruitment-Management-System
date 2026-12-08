using Iterative_Project2.Core.Enums;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace Iterative_Project2.Application.DTOs
{
    public class CreateJobDto
    {
        // Basic Information
        [Required, MaxLength(150)] public string JobTitle { get; set; } = string.Empty;
        [Required] public string JobDescription { get; set; } = string.Empty;
        [EnumDataType(typeof(JobPosition))] public JobPosition JobPosition { get; set; }
        [EnumDataType(typeof(JobType))] public JobType JobType { get; set; }

        // Job Details
        public string? JobQualification { get; set; }
        public string? JobResponsibilities { get; set; }
        public string? JobRequirements { get; set; }
        [Range(0, 60)] public int JobExperience { get; set; }
        [Range(1, 10000)] public int? NumberOfVacancies { get; set; }

        // Skills used by job matching (max 30, each up to 100 characters).
        // On create: null means no skills. On update: null keeps the current skills, a list replaces them.
        public List<string> RequiredSkills { get; set; } = null!;

        // Salary Information
        [Range(0, int.MaxValue)] public int JobMinSalary { get; set; }
        [Range(0, int.MaxValue)] public int JobMaxSalary { get; set; }
        [Required, StringLength(3, MinimumLength = 3)] public string SalaryCurrency { get; set; } = "NPR";

        [Required, MaxLength(150)] public string JobLocation { get; set; } = string.Empty;
        public bool IsRemote { get; set; }

        public DateTime JobExpiredAt { get; set; }
        public DateTime ApplicationDeadline { get; set; }

        [Required] public Guid CompanyId { get; set; }
    }
}