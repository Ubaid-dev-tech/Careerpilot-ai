# CareerPilot AI — System Design Document

## 1. User Stories & Acceptance Criteria

### US-1: Upload and Parse CV
> As a Pakistani graduate, I want to upload my PDF or DOCX CV so that the system extracts my skills, education, and experience accurately.

**Acceptance Criteria:**
- Accepts `.pdf` and `.docx` files up to 5 MB; rejects invalid formats or empty/unreadable files with a clear error message.
- Displays a multi-stage loading state while parsing and analyzing.
- Normalizes extracted skills against the skill alias map (`src/lib/skills.ts`).

### US-2: ATS Readiness Audit & Actionable Fixes
> As a job seeker, I want a 100-point ATS score and specific weakness cards so that I know exactly what to fix in my CV.

**Acceptance Criteria:**
- Displays overall score, badge status, 4 sub-scores, strengths, missing keywords, and prioritized weakness cards with quoted CV evidence and improvement steps.
- Reuses cached analysis (`cv_analysis_cache`) when the same CV hash is analyzed again.
- Handles AI provider errors gracefully without exposing stack traces or crashing the UI.

### US-3: Pakistan Job Matching
> As a candidate, I want to see local jobs ranked by eligibility tier so that I don't waste time applying to roles missing mandatory licenses (e.g., PEC, PMDC).

**Acceptance Criteria:**
- Matches candidate profile against active `jobs` in PostgreSQL.
- Filters by sector, city, and eligibility tier.
- Highlights missing mandatory/preferred skills for each job card.

### US-4: Account Authentication & Saved Reports History
> As a returning user, I want to sign in, save my CV reports, search past reports, export PDFs, and delete old reports.

**Acceptance Criteria:**
- Supports Google OAuth and Email/Password registration with `bcryptjs` hashing and 6-digit email OTP verification.
- Authenticated users can view, search/filter, reopen, export to PDF, and delete only their own saved reports.

---

## 2. Database Schema (PostgreSQL)

| Table | Key Columns | Purpose |
| --- | --- | --- |
| `users` | `id` (UUID PK), `name`, `email` (UNIQUE), `password_hash`, `image`, `provider`, `is_verified`, `verification_code`, `created_at` | User accounts and email OTP verification |
| `resumes` | `id` (UUID PK), `file_name`, `extracted_text`, `structured_profile` (JSONB), `ats_score`, `ats_findings` (JSONB), `weaknesses` (JSONB) | Parsed CV text, structured profile, and ATS results |
| `user_reports` | `id` (UUID PK), `user_email` (FK → `users.email`), `cv_filename`, `ats_score`, `analysis_json` (JSONB), `created_at` | Persistent per-user report history |
| `jobs` | `id`, `title`, `company`, `sector`, `city`, `country`, `is_remote`, `experience_min`, `education_required`, `mandatory_licenses`, `mandatory_skills`, `preferred_skills`, `status` | Active Pakistan job catalog |
| `cv_analysis_cache` | `file_hash` (VARCHAR 64 PK), `analysis_json` (JSONB), `created_at` | SHA-256 cache for deterministic repeat CV analyses |
| `ai_rate_limits` | `subject_key`, `usage_date` (PK composite), `request_count` | Daily per-user (20/day) and per-IP guest (5/day) AI quota |

---

## 3. API Design

| Method | Endpoint | Purpose | Auth |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Register user, hash password, send 6-digit OTP | Public |
| `POST` | `/api/auth/verify-email` | Verify 6-digit email OTP | Public |
| `GET/POST` | `/api/auth/[...nextauth]` | NextAuth session, Google OAuth, Credentials login | Public |
| `POST` | `/api/cv/upload` | Validate & parse PDF/DOCX, extract structured CV | Rate-limited |
| `POST` | `/api/cv/analyze` | Run ATS audit (cache-first) & return weaknesses/roles | Rate-limited |
| `POST` | `/api/jobs/recommend` | Match candidate against active PostgreSQL jobs | Public |
| `GET` | `/api/reports` | List current user's saved reports | User |
| `POST` | `/api/reports` | Save a new CV report for current user | User |
| `GET` | `/api/reports/[id]` | Fetch single report (owner-only) | User |
| `DELETE` | `/api/reports/[id]` | Delete single report (owner-only) | User |
| `GET/POST` | `/api/admin/*` | Admin login, job catalog CRUD, cache management | Admin |
