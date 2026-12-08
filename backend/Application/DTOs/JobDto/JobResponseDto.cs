using Iterative_Project2.Core.Enums;
using System;
using System.Collections.Generic;

namespace Iterative_Project2.Application.DTOs.JobDto
{
    public class JobResponseDto : JobListDto
    {
        public string JobDescription { get; set; } = string.Empty;
        public string? JobQualification { get; set; }
        public string? JobResponsibilities { get; set; }
        public string? JobRequirements { get; set; }
        public int NumberOfVacancies { get; set; }
        public DateTime JobExpiredAt { get; set; }
        public bool IsActive { get; set; }
        public List<string> RequiredSkills { get; set; } = new();
    }
}