using Iterative_Project2.Application.DTOs;
using Iterative_Project2.Core.Entities;
using Iterative_Project2.Core.Enums;
using Iterative_Project2.Core.Interface;
using Iterative_Project2.Infrastructures.Data;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using System;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;
using System.IdentityModel.Tokens.Jwt;
using System.Linq;
using System.Security.Claims;

namespace Iterative_Project2.Infrastructures.Services
{
    public class AuthService : IAuthService
    {
        private readonly AppDbContext _context;
        private readonly IJwtService _jwtService;
        private readonly IHttpContextAccessor _http;

        // PasswordHasher is part of ASP.NET Core (no extra package). It salts and hashes (PBKDF2).
        private readonly PasswordHasher<User> _passwordHasher = new PasswordHasher<User>();

        public AuthService(AppDbContext context, IJwtService jwtService, IHttpContextAccessor http)
        {
            _context = context;
            _jwtService = jwtService;
            _http = http;
        }

        public async Task<Tuple<int, string>> Register(RegisterDto registerDto)
        {
            // Public registration may only create Candidate or Employer accounts.
            // Admin accounts must be promoted directly in the database.
            if (registerDto.Role != UserRole.Candidate && registerDto.Role != UserRole.Employee)
            {
                return new Tuple<int, string>(0, "Role must be Candidate or Employer");
            }

            var email = registerDto.Email.Trim().ToLowerInvariant();
            var username = registerDto.Username.Trim();

            var exists = await _context.Users.AnyAsync(x => x.Email == email || x.Username == username);
            if (exists)
            {
                return new Tuple<int, string>(0, "A user with this email or username already exists");
            }

            var userId = Guid.NewGuid();
            var user = new User
            {
                Id = userId,
                Fullname = registerDto.Fullname.Trim(),
                Email = email,
                Username = username,
                Role = registerDto.Role.Value
            };
            user.PasswordHash = _passwordHasher.HashPassword(user, registerDto.Password);

            // Candidate.Id is the same value as User.Id (shared primary key).
            // Resume, skills, applications and matching all need this row to exist.
            if (user.Role == UserRole.Candidate)
            {
                user.Candidate = new Candidate { Id = userId };
            }

            _context.Users.Add(user);
            await _context.SaveChangesAsync();

            return new Tuple<int, string>(1, "Registered Successfully");
        }

        public async Task<Tuple<int, LoginResponseDto>> Login(LoginDto loginDto)
        {
            var identifier = loginDto.Identifier.Trim();
            var emailIdentifier = identifier.ToLowerInvariant();

            var user = await _context.Users
                .FirstOrDefaultAsync(x => x.Email == emailIdentifier || x.Username == identifier);

            // Same message for unknown user and wrong password, so the API doesn't reveal which accounts exist.
            var invalid = new Tuple<int, LoginResponseDto>(0, new LoginResponseDto
            {
                Message = "Invalid email/username or password"
            });

            if (user == null || !user.IsActive || string.IsNullOrEmpty(user.PasswordHash))
            {
                return invalid;
            }

            var verify = _passwordHasher.VerifyHashedPassword(user, user.PasswordHash, loginDto.Password);
            if (verify == PasswordVerificationResult.Failed)
            {
                return invalid;
            }

            if (verify == PasswordVerificationResult.SuccessRehashNeeded)
            {
                user.PasswordHash = _passwordHasher.HashPassword(user, loginDto.Password);
                await _context.SaveChangesAsync();
            }

            // The role goes into the token as a claim, otherwise [Authorize(Roles = "...")] always returns 403.
            var (token, expiresAt) = _jwtService.GenerateToken(user.Id, user.Email, user.Role.ToString());

            return new Tuple<int, LoginResponseDto>(1, new LoginResponseDto
            {
                Message = "Login Successful",
                Token = token,
                ExpiresAt = expiresAt,
                UserId = user.Id,
                Fullname = user.Fullname,
                Role = user.Role.ToString()
            });
        }


        public async Task Logout()
        {
            var principal = _http.HttpContext?.User;
            var jti = principal?.FindFirstValue(JwtRegisteredClaimNames.Jti);

            // Tokens issued before jti was added can't be revoked; they simply expire (max 60 minutes)
            if (string.IsNullOrEmpty(jti)) return;

            // Logging out twice is harmless
            if (await _context.RevokedTokens.AnyAsync(r => r.TokenId == jti)) return;

            var now = DateTime.UtcNow;
            var expiresAt = long.TryParse(principal!.FindFirstValue(JwtRegisteredClaimNames.Exp), out var exp)
                ? DateTimeOffset.FromUnixTimeSeconds(exp).UtcDateTime
                : now.AddHours(1);

            _context.RevokedTokens.Add(new RevokedToken
            {
                TokenId = jti,
                UserId = Guid.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out var uid) ? uid : Guid.Empty,
                ExpiresAt = expiresAt,
                RevokedAt = now
            });

            // Housekeeping: an expired token is rejected anyway, so its row is no longer needed
            var expired = await _context.RevokedTokens.Where(r => r.ExpiresAt < now).ToListAsync();
            _context.RevokedTokens.RemoveRange(expired);

            try { await _context.SaveChangesAsync(); }
            catch (DbUpdateException) { /* two logouts at once: already revoked, which is fine */ }
        }

        public Task<bool> IsTokenRevoked(string tokenId) =>
            _context.RevokedTokens.AsNoTracking().AnyAsync(r => r.TokenId == tokenId);


    }
}