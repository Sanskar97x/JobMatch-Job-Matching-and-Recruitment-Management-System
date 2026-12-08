using Iterative_Project2.Core.Enums;
using System;
using System.Collections.Generic;

namespace Iterative_Project2.Application.DTOs.JobDto
{
    public class JobListDto
    {
        public Guid JobId { get; set; }
        public string? JobTitle { get; set; }
        public JobPosition JobPosition { get; set; }
        public JobType JobType { get; set; }
        public int JobExperience { get; set; }
        public decimal JobMinSalary { get; set; }
        public decimal JobMaxSalary { get; set; }
        public string? SalaryCurrency { get; set; }
        public string? JobLocation { get; set; }
        public bool IsRemote { get; set; }
        public DateTime JobCreatedAt { get; set; }
        public DateTime ApplicationDeadline { get; set; }
        public Guid CompanyId { get; set; }
        public string? CompanyName { get; set; }
    }
}