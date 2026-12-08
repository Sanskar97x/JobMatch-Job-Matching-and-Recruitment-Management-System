using System;

namespace Iterative_Project2.Core.Entities
{
    // A job a candidate bookmarked to look at later.
    // One row per (candidate, job) pair - enforced by a unique index in AppDbContext.
    public class SavedJob
    {
        public Guid Id { get; set; }

        // Candidate.Id == User.Id (shared primary key)
        public Guid CandidateId { get; set; }
        public Guid JobId { get; set; }

        public DateTime SavedAt { get; set; } = DateTime.UtcNow;

        public Candidate Candidate { get; set; } = null!;
        public Job Job { get; set; } = null!;
    }
}
