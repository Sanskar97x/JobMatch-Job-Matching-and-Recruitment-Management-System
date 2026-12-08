using Iterative_Project2.Application.DTOs;
using Iterative_Project2.Core.Interface;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Threading.Tasks;

namespace Iterative_Project2.APIs.Controllers
{
    // Every logged-in user only ever reads and edits their own profile (the id comes from the JWT, never from the URL).
    [ApiController]
    [Authorize]
    [Route("api/profile")]
    public class UserProfileController : ControllerBase
    {
        private readonly IUserService _service;

        public UserProfileController(IUserService service) => _service = service;

        // GET /api/profile  (Candidate, Employee, Admin)
        [HttpGet]
        public async Task<IActionResult> GetMyProfile() =>
            Ok(await _service.GetUserProfile());

        // PUT /api/profile  (Candidate, Employee, Admin) -> fullname, phone, address, bio (+ skills, educations, experiences for candidates)
        [HttpPut]
        public async Task<IActionResult> UpdateMyProfile([FromBody] UpdateUserProfileDto dto) =>
            Ok(await _service.UpdateUserProfile(dto));
    }
}
