using Iterative_Project2.Core.Enums;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace Iterative_Project2.Application.DTOs
{
    public class SavedJobFilterRequestDto
    {
        public int Page { get; set; } = 1;
        public int PageSize { get; set; } = 10;
    }
    public class SavedJobDto
    {
        public Guid JobId { get; set; }
        public DateTime SavedAt { get; set; }

        public string JobTitle { get; set; } = string.Empty;
        public JobPosition JobPosition { get; set; }
        public JobType JobType { get; set; }
        public string JobLocation { get; set; } = string.Empty;
        public bool IsRemote { get; set; }
        public int JobMinSalary { get; set; }
        public int JobMaxSalary { get; set; }
        public string SalaryCurrency { get; set; } = string.Empty;
        public DateTime ApplicationDeadline { get; set; }

        public Guid CompanyId { get; set; }
        public string CompanyName { get; set; } = string.Empty;

        // false when the deadline has passed or the job / company was deactivated since it was saved
        public bool IsOpen { get; set; }
    }
}
