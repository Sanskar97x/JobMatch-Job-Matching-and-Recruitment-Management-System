using Iterative_Project2.Application.DTOs;
using Iterative_Project2.Application.DTOs.JobDto;
using Iterative_Project2.Core.Interface;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace Iterative_Project2.Controllers
{
    [ApiController]
    [Route("api/jobs")]
    public class JobsController : ControllerBase
    {
        private readonly IJobService _service;

        public JobsController(IJobService service) => _service = service;

        // ===================== Public =====================

        // GET /api/jobs?keyword=dotnet&location=Kathmandu&isRemote=true&jobType=FullTime&page=1&pageSize=10
        [AllowAnonymous]
        [HttpGet]
        public async Task<IActionResult> Filter([FromQuery] JobFilterRequestDto filter) =>
            Ok(await _service.FilterJobs(filter));

        [AllowAnonymous]
        [HttpGet("{id:guid}")]
        public async Task<IActionResult> GetById(Guid id)
        {
            var job = await _service.GetJobById(id);
            return job is null ? NotFound() : Ok(job);
        }

        // ===================== Employer / Admin =====================

        [Authorize(Roles = "Employee")]
        [HttpPost]
        public Task<IActionResult> Create(CreateJobDto dto) => Run(async () =>
        {
            var created = await _service.CreateJob(dto);
            return CreatedAtAction(nameof(GetById), new { id = created.JobId }, created);
        });

        [Authorize(Roles = "Employee,Admin")]
        [HttpPut("{id:guid}")]
        public Task<IActionResult> Update(Guid id, UpdateJobDto dto) =>
            Run(async () => Ok(await _service.UpdateJob(id, dto)));

        // Deletes the job, or deactivates it when it already has applications
        [Authorize(Roles = "Employee,Admin")]
        [HttpDelete("{id:guid}")]
        public Task<IActionResult> Delete(Guid id) =>
            Run(async () => await _service.DeleteJob(id) ? NoContent() : NotFound());

        // ---------- helper ----------
        private async Task<IActionResult> Run(Func<Task<IActionResult>> action)
        {
            try { return await action(); }
            catch (ArgumentException ex) { return BadRequest(new { message = ex.Message }); }
            catch (InvalidOperationException ex) { return Conflict(new { message = ex.Message }); }
            catch (KeyNotFoundException ex) { return NotFound(new { message = ex.Message }); }
            catch (UnauthorizedAccessException) { return Forbid(); }
        }
    }
}