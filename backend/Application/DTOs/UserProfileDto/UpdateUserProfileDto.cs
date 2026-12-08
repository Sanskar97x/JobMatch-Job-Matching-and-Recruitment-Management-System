using Iterative_Project2.Application.DTOs.UserProfileDto;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace Iterative_Project2.Application.DTOs
{
    public class UpdateUserProfileDto
    {
        // ----- All roles -----
        [Required, MaxLength(100)] public string Fullname { get; set; } = string.Empty;

        [MaxLength(20)]
        [RegularExpression(@"^\+?[0-9\s\-()]{7,20}$", ErrorMessage = "Phone number is not valid.")]
        public string? PhoneNumber { get; set; }

        [MaxLength(255)] public string? Address { get; set; }
        [MaxLength(2000)] public string? Bio { get; set; }

        // ----- Candidate only (leave null for other roles, or to keep the current list) -----
        public List<SkillDto>? Skills { get; set; }
        public List<EducationDto>? Educations { get; set; }
        public List<ExperienceDto>? Experiences { get; set; }
    }
}