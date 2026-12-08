using Iterative_Project2.Application.DTOs;
using Iterative_Project2.Core.Interface;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System;
using System.Threading.Tasks;

namespace Iterative_Project2.APIs.Controllers
{
    // Candidates only. Everything is scoped to the logged-in candidate (the id comes from the JWT).
    [ApiController]
    [Authorize(Roles = "Candidate")]
    [Route("api/saved-jobs")]
    public class SavedJobsController : ControllerBase
    {
        private readonly ISavedJobService _service;

        public SavedJobsController(ISavedJobService service) => _service = service;

        // GET /api/saved-jobs?page=1&pageSize=10   -> newest saved first
        [HttpGet]
        public async Task<IActionResult> GetMine([FromQuery] SavedJobFilterRequestDto filter) =>
            Ok(await _service.GetMySavedJobs(filter));

        // GET /api/saved-jobs/ids   -> [ "jobId", ... ]   (to mark saved jobs in the job list)
        [HttpGet("ids")]
        public async Task<IActionResult> GetIds() =>
            Ok(await _service.GetMySavedJobIds());

        // GET /api/saved-jobs/{jobId}/status   -> { "isSaved": true }
        [HttpGet("{jobId:guid}/status")]
        public async Task<IActionResult> Status(Guid jobId) =>
            Ok(new { isSaved = await _service.IsSaved(jobId) });

        // POST /api/saved-jobs/{jobId}   (no body; saving twice is harmless)
        [HttpPost("{jobId:guid}")]
        public async Task<IActionResult> Save(Guid jobId) =>
            Ok(await _service.SaveJob(jobId));

        // DELETE /api/saved-jobs/{jobId}
        [HttpDelete("{jobId:guid}")]
        public async Task<IActionResult> Remove(Guid jobId)
        {
            await _service.RemoveSavedJob(jobId);
            return NoContent();
        }
    }
}
