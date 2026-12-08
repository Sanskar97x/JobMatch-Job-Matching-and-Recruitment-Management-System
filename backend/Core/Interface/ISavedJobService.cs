using Iterative_Project2.Application.DTOs;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace Iterative_Project2.Core.Interface
{
    // Candidate only. Errors use the shared exceptions (NotFoundException -> 404, ...), handled by ExceptionHandlingMiddleware.
    public interface ISavedJobService
    {
        Task<SavedJobDto> SaveJob(Guid jobId);                     // saving twice is fine: returns the existing one
        Task RemoveSavedJob(Guid jobId);                           // 404 if it was not saved
        Task<PagedResultDto<SavedJobDto>> GetMySavedJobs(SavedJobFilterRequestDto filter);
        Task<bool> IsSaved(Guid jobId);
        Task<List<Guid>> GetMySavedJobIds();                       // lets the job list show a filled "saved" icon
    }
}

