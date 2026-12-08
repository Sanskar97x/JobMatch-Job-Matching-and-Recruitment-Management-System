<<<<<<< HEAD
# JobMatch — Iterative Project 2

JobMatch is an iterative full-stack project built as a two-tier job portal: an ASP.NET Core REST API backed by SQL Server, and an Angular single-page application that consumes it. It models the complete hiring lifecycle for three roles — candidates create profiles with skills, education and experience; employers manage companies and job postings; and admins verify companies. The project brings together JWT authentication and role-based authorization, EF Core persistence with migrations, skill-based matching, résumé file storage, saved jobs, in-app notifications, and a background email worker, making it a practical example of a modern client–server application.

The typical workflow starts with a user registering as a Candidate or Employee and logging in to receive a JWT that is attached to every subsequent API request. A candidate completes a profile, uploads a résumé, browses or searches jobs, saves interesting ones, and submits applications; the matching service scores each job by comparing the candidate's skills with the job's required skills and returns recommended jobs. On the other side, an employer creates a company, posts jobs, reviews applicants, checks match scores, and changes application statuses; each status change creates an in-app notification for the candidate and can optionally enqueue an email through the background SMTP sender. Admins verify companies before they are fully trusted. All data is stored through the API in the `Project2` SQL Server schema, while the Angular frontend keeps the user session in the browser, guards protected routes by role, and reflects every change through the same REST endpoints.

This repository contains two applications that run together:

| Application | Location | Stack |
| --- | --- | --- |
| **Backend** | [`Iterative_Project2/`](Iterative_Project2/) | ASP.NET Core 5 Web API, C#, EF Core 5, SQL Server, JWT, Swagger |
| **Frontend** | [`frontend/frontend/`](frontend/frontend/) | Angular 22 standalone components, TypeScript 6, RxJS, Vitest |

This README is the single project guide. It has two main parts: [Backend](#backend) and [Frontend](#frontend).

---

## Contents

- [Quick start](#quick-start)
- [Backend](#backend)
  - [Backend structure](#backend-structure)
  - [Backend prerequisites](#backend-prerequisites)
  - [Backend configuration](#backend-configuration)
  - [Database setup](#database-setup)
  - [Run the API](#run-the-api)
  - [API reference](#api-reference)
  - [Backend build & verification](#backend-build--verification)
- [Frontend](#frontend)
  - [Frontend structure](#frontend-structure)
  - [Frontend prerequisites](#frontend-prerequisites)
  - [Install & run](#install--run)
  - [API base URL configuration](#api-base-url-configuration)
  - [Routing & guards](#routing--guards)
  - [Frontend build & tests](#frontend-build--tests)
- [Troubleshooting](#troubleshooting)
- [Repository notes](#repository-notes)

---

## Quick start

Run the API first, then the web app:

```powershell
# 1) Backend — from <repo root>
cd Iterative_Project2
dotnet user-secrets set "JWT:Key" "replace-with-a-random-secret-at-least-32-bytes-long"
dotnet user-secrets set "ConnectionStrings:MyConnection" "Server=localhost;Database=JobMatch;Trusted_Connection=True;TrustServerCertificate=True;"
dotnet ef database update
dotnet run

# 2) Frontend — in a second terminal, from <repo root>
cd frontend/frontend
npm ci
npm start
```

- API: `https://localhost:5001` (Swagger: `/swagger`)
- Web app: `http://localhost:4200`

---

# Backend

**Location:** [`Iterative_Project2/`](Iterative_Project2/)  
**Solution:** [`Iterative_Project2.sln`](Iterative_Project2.sln)  
**Framework:** ASP.NET Core 5 (`net5.0`), C#, EF Core 5, SQL Server

## Backend structure

```text
Iterative_Project2/
├── Program.cs                          Host entry point
├── Startup.cs                          DI, JWT, CORS, Swagger, middleware pipeline
├── APIs/Controllers/                   9 REST controllers
├── Application/
│   ├── DTOs/                           Request/response models
│   └── Exceptions/                     Typed domain exceptions
├── Core/
│   ├── Entities/                       User, Candidate, Company, Skill, Job, JobSkill,
│   │                                   JobApplication, Education, Experience,
│   │                                   Notification, SavedJob, RevokedToken
│   ├── Enums/                          UserRole, JobType, JobPosition, CompanySize,
│   │                                   ApplicationStatus, NotificationType,
│   │                                   ProficiencyLevel
│   └── Interface/                      Service contracts
├── Infrastructures/
│   ├── Persistence/AppDbContext.cs     EF Core context (schema `Project2`)
│   ├── Services/                       Auth, JWT, Jobs, Companies, Applications,
│   │                                   Resume, Matching, Notifications, SavedJobs,
│   │                                   File storage
│   └── Email/                          Email queue + SMTP background sender
├── Middleware/                         RFC 7807 exception handler
├── Migrations/                         3 EF migrations + model snapshot
├── Generic Collections/                Generic response envelope
├── Properties/launchSettings.json      Dev URLs / launch profiles
└── appsettings.json                    Base configuration
```

## Backend prerequisites

| Requirement | Notes |
| --- | --- |
| .NET 5 SDK | Target is `net5.0`. .NET 5 is out of support; install a 5.0.x SDK or retarget. |
| SQL Server | LocalDB, Express, or full instance. |
| dotnet-ef 5.0.17 | CLI tool for migrations (optional but recommended). |
| SMTP account | Optional; used for status-change emails. |

## Backend configuration

Secrets come from **.NET User Secrets** (project ID `c3ae26d6-c0a7-4339-bc24-763bedb8a50d`). Run from `Iterative_Project2/`:

```powershell
dotnet user-secrets set "ConnectionStrings:MyConnection" "Server=localhost;Database=JobMatch;Trusted_Connection=True;TrustServerCertificate=True;"
dotnet user-secrets set "JWT:Key" "replace-with-a-random-secret-at-least-32-bytes-long"
```

`JWT:Key`, `JWT:Issuer`, and `JWT:Audience` are required at startup; the key must be at least **32 bytes**.

Settings in [`appsettings.json`](Iterative_Project2/appsettings.json):

| Key | Purpose | Default |
| --- | --- | --- |
| `ConnectionStrings:MyConnection` | SQL Server connection | Empty — set via User Secrets |
| `JWT:Key` | HMAC-SHA256 signing key | Empty — required via User Secrets |
| `JWT:Issuer` / `JWT:Audience` | Token validation | `JobMatch` / `JobMatchUsers` |
| `JWT:ExpiryMinutes` | Token lifetime | `60` |
| `FileStorage:RootPath` | Résumé storage folder | `C:\JobMatchFiles`; fallback `<cwd>\App_Data\uploads` |
| `Email:*` | SMTP host/port/credentials/sender | Gmail SMTP, blank password |
| `Notifications:EmailOnStatuses` | Statuses that trigger email | `["Accepted"]` |
| `Notifications:EmailEmployerOnNewApplication` | Email on new application | `false` |
| `AllowedHosts` | Host filtering | `*` |

Environment variables such as `JWT__Key` can be used instead of User Secrets.

## Database setup

```powershell
cd Iterative_Project2
dotnet tool install --global dotnet-ef --version 5.0.17
dotnet ef database update
```

Migrations: `InitialCreate`, `AddSavedJobs`, `AddRevokedTokens`. All tables are created in SQL Server schema **`Project2`**.

## Run the API

```powershell
cd Iterative_Project2
dotnet run
```

- **Project profile:** `https://localhost:5001` and `http://localhost:5000`; opens `/swagger`
- **IIS Express profile:** `http://localhost:51554`, SSL port `44366`
- **Visual Studio:** open `Iterative_Project2.sln`

## API reference

All routes are relative to the API base URL (`https://localhost:5001/api` by default). Swagger UI is available at `/swagger` in Development.

| Controller | Base route | Highlights |
| --- | --- | --- |
| Auth | `api/Auth` | `POST Register`, `POST Login`, `[Authorize] POST Logout` (revokes token `jti`) |
| Jobs | `api/jobs` | Search/paginate, detail, create (Employee), update (Employee/Admin), delete/deactivate |
| Companies | `api/companies` | Search, detail, `{id}/jobs`, mine, CRUD, activate/deactivate, transfer ownership, stats, verify/unverify (Admin) |
| Applications | `api/applications` | Apply, mine, applied check, withdraw; employer views, summary, `PATCH {id}/status` |
| Resume | `api/resume` | Multipart `POST`/`PUT` (field `file`, ≤ 6 MB), `GET me`, download, delete, candidate download for employers |
| Matching | `api/matching` | `GET recommended-jobs?minMatch=&take=`, `GET jobs/{jobId}/my-match`, `GET jobs/{jobId}/candidates` |
| Profile | `api/profile` | `GET`, `PUT` (identity from JWT) |
| Notifications | `api/notifications` | List/filter, unread count, mark read/unread, read-all, delete, delete-read |
| Saved jobs | `api/saved-jobs` | List, ids, status, save, unsave (Candidate) |

**Roles:** `Candidate = 0`, `Employee = 1`, `Admin = 2`. Public registration allows only Candidate and Employee; create admins by changing `Role` to `2` in `Project2.Users`.

**Matching score:** matched required skills ÷ total required skills, case-insensitive.

**Errors:** `ExceptionHandlingMiddleware` returns RFC 7807 `ProblemDetails` with status 400/401/403/404/409/500 and a trace id. Enums serialize as strings.

**CORS:** the `AngularDev` policy allows only `http://localhost:4200`.

## Backend build & verification

```powershell
dotnet build Iterative_Project2.sln
```

There is no automated backend test project (`Test/` and `Tests/` are empty). Verify endpoints manually through Swagger or an HTTP client.

---

# Frontend

**Location:** [`frontend/frontend/`](frontend/frontend/)  
**Framework:** Angular 22, TypeScript 6, RxJS 7.8, Vitest 4, Prettier 3

## Frontend structure

```text
frontend/frontend/
├── angular.json                    Build/test configuration
├── package.json                    Scripts and dependencies
├── public/
│   ├── config.json                 Runtime API base URL
│   └── favicon.ico
└── src/
    ├── main.ts                     Bootstrap entry point
    ├── index.html / styles.css     Shell and global styles
    └── app/
        ├── app.ts / app.routes.ts  Root component and routes
        ├── app.config.ts           Providers and app initializer
        ├── core/                   Config, guards, interceptors, models,
        │                           auth/session/token/toast services,
        │                           API clients (`services/api/`)
        ├── features/               auth, public, dashboard, jobs, companies,
        │                           applications, matching, notifications,
        │                           profile, resume, saved-jobs
        └── shared/                 Shells, UI components, utilities
```

## Frontend prerequisites

- Node.js and npm compatible with Angular 22 (`npm@11.19.0` is pinned by `packageManager`).
- A running backend API (see [Backend](#backend)).

## Install & run

```powershell
cd frontend/frontend
npm ci
npm start
```

Open <http://localhost:4200>. This origin is the only one allowed by the backend CORS policy.

## API base URL configuration

`src/app/core/config/api.config.ts` resolves the base URL in this order:

1. `localStorage['jobmatch.apiBase']` — browser override
2. [`public/config.json`](frontend/frontend/public/config.json) → `apiBaseUrl` (default `https://localhost:5001/api`)
3. Hardcoded fallback — `https://localhost:5001/api`

Edit `public/config.json` to point at a different API deployment.

## Routing & guards

- **Public:** `/`, `/jobs`, `/jobs/:id`, `/companies`, `/companies/:id`, `/login`, `/register`
- **Authenticated:** `/dashboard`, `/applications`, `/applications/:id`, `/saved-jobs`, `/matches`, `/matches/candidates`, `/applicants`, `/resume`, `/notifications`, `/profile`, `/admin/verification`
- **Role-guarded editors:** `/jobs/new`, `/jobs/:id/edit`, `/companies/new`, `/companies/:id/edit`
- **Catch-all:** `**` (last)

`core/guards/route.guards.ts` provides `authGuard` and `roleGuard`. `core/interceptors/api.interceptors.ts` injects the Bearer token, redirects on 401, and honors `X-Silent-Error`. `token.service.ts` normalizes .NET full-URI role claims.

## Frontend build & tests

```powershell
cd frontend/frontend
npm test          # Vitest via Angular CLI
npm run build     # production output in dist/
npm run watch     # development rebuild watcher
```

Spec files:

- `src/app/app.spec.ts`
- `src/app/app.routes.spec.ts`
- `src/app/core/config/api.config.spec.ts`
- `src/app/core/guards/route.guards.spec.ts`
- `src/app/core/interceptors/api.interceptors.spec.ts`
- `src/app/core/services/api/api-integration.spec.ts`
- `src/app/shared/utils/notification-target.util.spec.ts`

Formatting is handled by Prettier (`.prettierrc`, 100-column width, single quotes).

---

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `JWT Key is missing.` / key too short | Set `JWT:Key` in User Secrets to a random value of at least 32 bytes. |
| API cannot connect to SQL Server | Check `ConnectionStrings:MyConnection`, server name, and `TrustServerCertificate=True`. |
| No database tables | Run `dotnet ef database update` from `Iterative_Project2/`. |
| Swagger not visible | Swagger UI is enabled only in the Development environment. |
| Frontend CORS error | Use `http://localhost:4200` as the frontend origin. |
| Frontend calls wrong API | Update `public/config.json` or clear `localStorage['jobmatch.apiBase']`. |
| Résumé upload fails | Field must be `file`, size ≤ 6 MB, and `FileStorage:RootPath` must be writable. |
| Emails not sent | Configure `Email:Password`, confirm `Email:Enabled`, SMTP access, and `Notifications:EmailOnStatuses`. |

## Repository notes

- No `.env.example`, Dockerfile, docker-compose file, or CI/CD pipeline is included. Backend secrets use .NET User Secrets; frontend config uses `public/config.json`.
- Generated output and secrets are gitignored: `bin/`, `obj/`, `dist/`, `.angular/`, `node_modules/`, `.env*`, `App_Data/`, `uploads/`.
- `frontend/AGENTS.md` and `frontend/DESIGN.md` are empty placeholders; agent skill references live in `frontend/.agents/skills/`.
- This root `README.md` is the only project README; it documents both applications in dedicated sections.
=======
# JobMatch-Job-Portal-and-Recruitment-Management-System
A full-stack job portal connecting job seekers and employers, built with ASP.NET Core Web API, Angular, Entity Framework Core, and SQL Server.
>>>>>>> 2d7e0eb416fce2b8c11730a38861c3ec95c03d6e
