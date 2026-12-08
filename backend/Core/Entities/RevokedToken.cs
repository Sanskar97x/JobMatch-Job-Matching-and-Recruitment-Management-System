using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Threading.Tasks;

namespace Iterative_Project2.Core.Entities
{
    public class RevokedToken
    {
        [Key, MaxLength(64)] public string TokenId { get; set; } = string.Empty;  // the token's jti
        public Guid UserId { get; set; }
        public DateTime ExpiresAt { get; set; }   // after this the row is useless and gets cleaned up
        public DateTime RevokedAt { get; set; } = DateTime.UtcNow;
    }
}
