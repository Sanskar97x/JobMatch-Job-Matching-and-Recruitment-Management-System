using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Threading.Tasks;

namespace Iterative_Project2.Application.DTOs.UserProfileDto
{
    public class EducationDto
    {
        [Required, MaxLength(100)] public string Degree { get; set; } = string.Empty;
        [Required, MaxLength(150)] public string Institution { get; set; } = string.Empty;
        public string? FieldOfStudy { get; set; }
        public DateTime StartDate { get; set; }
        public DateTime? EndDate { get; set; } 
        public bool IsCurrentlyStudying { get; set; }
        public string? Description { get; set; }
        public Guid? Id { get; set; }

    }
}
