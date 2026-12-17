# CareerPilot AI — Final Project Report

**Project Title:** CareerPilot AI — Evidence-Based CV Analysis & Pakistani Job Matching  
**Live Deployment:** https://careerpilot-ai-xi-ecru.vercel.app/  
**GitHub Repository:** https://github.com/Ubaid-dev-tech/Careerpilot-ai  
**Author:** Ubaid Ullah  
**Evaluator Test Account:** `aramitchell710@gmail.com` / `0123666`  

---

## Chapter 1: Introduction

### 1.1 Problem Statement
Every year, thousands of Pakistani university students, fresh graduates, and early-career professionals apply for internships and entry-level roles with CVs that fail automated Applicant Tracking Systems (ATS) or omit mandatory local credentials. Generic resume tools and general-purpose AI chatbots provide surface-level rewriting tips without checking Pakistani regulatory requirements (such as Pakistan Engineering Council **PEC** registration for engineers or **PMDC** registration for medical graduates), without quoting exact weak lines from the candidate's CV, and without matching candidates against real local job openings.

### 1.2 Motivation & Objectives
The motivation behind **CareerPilot AI** is to give Pakistani job seekers an evidence-based, repeatable workflow that turns CV preparation from guesswork into a measurable process:
1. **Parse & Structure CVs Reliably:** Extract education, skills, projects, experience, and certifications from `.pdf` and `.docx` files with zero hallucination.
2. **Transparent 100-Point ATS Audit:** Score CVs across four independent rubric dimensions (Quantified Impact, Role & Skills Alignment, Clarity & Action Verbs, and Formatting & Completeness) and highlight exact quoted CV lines with actionable fixes.
3. **Local Eligibility & Job Matching:** Match candidates against an active PostgreSQL catalog of Pakistani jobs across 24 sectors, enforcing deterministic licensing gates (PEC/PMDC) and listing exact missing skills.
4. **Persistence & Progress Tracking:** Provide secure authentication, saved report history, PDF export, and a personal insights chart showing ATS score improvements over time.

### 1.3 Target Users & Scope
- **Target Users:** Final-year students, fresh graduates, and early-career professionals across Pakistan (Engineering, IT & Software, Robotics/AI/Data, Medical & Healthcare, Energy, Banking & FinTech, and 18 additional sectors).
- **MoSCoW Scope:**
  - **Must Have:** Authentication (Email/Password + bcrypt + 6-digit OTP + Google OAuth), PDF/DOCX upload (max 5 MB, magic-byte check), structured AI extraction, 100-point ATS audit with quoted evidence, Pakistani job matching, saved report history, and live Vercel deployment.
  - **Should Have:** SHA-256 analysis caching, daily per-user rate limiting, PDF report export, user profile & preferences (`/profile`), ATS score progress trend chart, inline AI accuracy feedback (`"Was this accurate?"`), and admin job catalog management (`/admin`).
  - **Could Have:** Urdu-language CV rewrite generation and automated job-board scraping.
  - **Won't Have (Now):** Native mobile app or paid employer recruitment portal.

---

## Chapter 2: Background & Related Work

### 2.1 Existing Solutions & Identified Gap
| Solution | What It Does | Gap for Pakistani Users |
| --- | --- | --- |
| **Manual / Peer Review** | Friends or seniors read the CV and give informal comments. | Slow, inconsistent, not calibrated to ATS keyword parsers or rubric scoring. |
| **General AI Chatbots (e.g., ChatGPT)** | Rewrites text from a pasted prompt in one message. | No persistent report history, no deterministic 100-point rubric, prone to inventing metrics, and no live local job matching. |
| **Global ATS Scanners (e.g., Jobscan)** | Compares a CV against a pasted Western job description. | Expensive for students, lacks Pakistani sector benchmarks, and ignores PEC/PMDC licensing requirements. |

**CareerPilot AI's Differentiator:** It combines a strict server-side Gemini extraction/audit pipeline with deterministic TypeScript scoring, a normalized Pakistani skill alias map (`src/lib/skills.ts`), PostgreSQL job matching, and persistent user history.

### 2.2 AI Techniques Used & Rationale
- **Multimodal + Text Structured Extraction (`@google/genai` `responseSchema`):** PDFs are parsed with `pdf-parse` and optionally passed alongside base64 PDF data to Gemini with strict JSON schemas so multi-column layouts are read accurately without inventing fields.
- **Grounded Rubric Auditing (`src/lib/prompts.ts`):** Prompts enforce verbatim quote citations and forbid fabricated numbers (`"Use only numbers you have measured."`), while final total scores are computed deterministically in `src/lib/ats.ts`.
- **Resilient Model Fallback Chain & Deterministic Fallback:** If the primary Gemini model times out (10s per-call limit) or returns `503`/`429`, `src/lib/gemini.ts` falls back across `MODEL_FALLBACK_CHAIN` and, if all providers are unavailable, runs a deterministic local heuristic fallback so the app never crashes.

---

## Chapter 3: Requirements

### 3.1 User Research Summary
*(Note: Insert your genuine 5-user interview summary and quotes from Stage 1 here before final submission.)*
- **Target Interview Group:** Pakistani university students and recent graduates.
- **Observed Pain Points:** Difficulty identifying why CVs are filtered out, confusion around PEC/PMDC prerequisites, and lack of actionable, line-by-line feedback.
- **Primary Persona:** *Hamza, 22, final-year B.E./BS student in Pakistan, uses a mid-range Android phone and laptop, fluent in English/Urdu, applying to trainee and junior roles.*

### 3.2 User Stories & Acceptance Criteria
- **US-1 (Upload & Parse CV):** As a Pakistani graduate, I want to upload my PDF or DOCX CV so the system extracts my skills, education, and experience accurately. *(Accepts `.pdf`/`.docx` up to 5 MB; rejects invalid types; shows multi-stage loading.)*
- **US-2 (ATS Audit & Actionable Fixes):** As a job seeker, I want a 100-point ATS score and specific weakness cards so I know what to fix. *(Shows 4 rubric sub-scores, quoted CV evidence, copyable rewrite tips, and `"Was this accurate?"` feedback.)*
- **US-3 (Pakistan Job Matching):** As a candidate, I want to see local jobs ranked by eligibility tier so I don't apply to roles missing mandatory licenses. *(Filters by sector, city, and eligibility tier; highlights missing skills.)*
- **US-4 (Auth, History & Insights):** As a returning user, I want to sign in, save reports, track my ATS score progress, edit my preferences, and export PDFs. *(Protected dashboard, paginated `My Reports` drawer, `/profile` trend chart, `/privacy` policy.)*

### 3.3 Non-Functional Requirements
- **Security:** All API keys in server environment variables; `bcryptjs` password hashing; owner-scoped report queries (`user_email`); magic-byte file validation; Zod input validation on every endpoint.
- **Performance & Reliability:** Pooled PostgreSQL connections (`global.__pgPool`), SHA-256 CV caching (`cv_analysis_cache`), daily AI rate limits (`ai_rate_limits`), and 10s Gemini call timeouts.
- **Usability:** Responsive layout for mobile (`360px+`) and desktop, with clear loading, empty, and error states.

---

## Chapter 4: System Design

### 4.1 System Architecture
```
[User Browser (Next.js React UI)]
        │ HTTPS
        ▼
[Next.js 15 App Router API Routes (Node.js)]
   ├── /api/auth/*         (NextAuth: Google OAuth, Credentials + 6-digit OTP)
   ├── /api/cv/upload      (Auth check, magic-byte check, PDF/DOCX parse, Gemini extraction)
   ├── /api/cv/analyze     (Auth check, Zod validation, SHA-256 cache, rate limit, ATS audit)
   ├── /api/cv/feedback    (Stores "Was this accurate?" user feedback)
   ├── /api/jobs/recommend (Deterministic eligibility & skill matching)
   ├── /api/reports        (Owner-scoped paginated CRUD)
   ├── /api/profile        (User preferences & ATS score trend insights)
   └── /api/admin/*        (Admin job catalog & cache management)
        │
        ├──► [PostgreSQL] (users, resumes, user_reports, jobs, cv_analysis_cache, ai_rate_limits, ai_feedback)
        └──► [Google Gemini API] (isolated in src/lib/gemini.ts + src/lib/prompts.ts)
```

### 4.2 Database Schema (PostgreSQL)
| Table | Key Columns | Purpose |
| --- | --- | --- |
| `users` | `id` (UUID PK), `name`, `email` (UNIQUE), `password_hash`, `provider`, `is_verified`, `verification_code`, `preferred_language`, `target_sector`, `created_at` | User accounts, OTP verification, and saved preferences |
| `resumes` | `id` (UUID PK), `file_name`, `extracted_text`, `structured_profile` (JSONB), `ats_score`, `ats_findings` (JSONB), `weaknesses` (JSONB) | Parsed CV text, structured profile, and ATS results |
| `user_reports` | `id` (UUID PK), `user_email` (FK), `cv_filename`, `ats_score`, `analysis_json` (JSONB), `created_at` | Persistent per-user report history (indexed on `user_email, created_at DESC`) |
| `ai_feedback` | `id` (UUID PK), `user_email`, `cv_filename`, `ats_score`, `was_correct`, `comment`, `created_at` | User accuracy feedback (`"Was this accurate?"`) |
| `jobs` | `id`, `title`, `company`, `sector`, `city`, `is_remote`, `experience_min`, `mandatory_licenses`, `mandatory_skills`, `preferred_skills`, `status` | Active Pakistani job catalog |
| `cv_analysis_cache` | `file_hash` (VARCHAR 64 PK), `analysis_json` (JSONB), `created_at` | SHA-256 cache for deterministic repeat analyses |
| `ai_rate_limits` | `subject_key`, `usage_date` (PK composite), `request_count` | Daily per-user (20/day) AI request quota |

### 4.3 Seven-Step AI Pipeline
1. **Input:** Authenticated user uploads `.pdf` or `.docx` (max 5 MB) in `#upload`.
2. **Validate:** Server checks session (`401`), magic bytes (`%PDF` / `PK`), minimum text length (`>= 30` chars), Zod schema (`400`), and daily quota (`429`).
3. **Prepare:** Text is cleaned/trimmed (`25,000` chars), skills are normalized via `src/lib/skills.ts`, and active DB sector keywords are loaded.
4. **AI Model:** `src/lib/gemini.ts` calls Gemini using prompts from `src/lib/prompts.ts` with strict `responseSchema` and a 10s per-call timeout.
5. **Verify:** Scores are clamped and summed deterministically in `src/lib/ats.ts`; `cvRelevantSectors` are grounded against CV credentials.
6. **Store:** Results are cached in `cv_analysis_cache` (when not from fallback) and saved to `resumes` and `user_reports`.
7. **Present:** Displayed via `ATSScoreSection`, `WeaknessCard`, `JobMatchCard`, PDF export (`exportReportPdf.ts`), and `/profile` trend chart.

---

## Chapter 5: Implementation

### 5.1 Key Modules & Code Organization
- **Authentication (`src/lib/auth.ts`):** NextAuth.js with JWT sessions, Google OAuth, and Credentials login verified with `bcryptjs` and Nodemailer 6-digit email OTP. Unauthenticated users see the public Landing Page (`src/components/CareerPilotDashboard.tsx`) and must sign in before accessing the dashboard or `/api/cv/*` endpoints.
- **Prompt Management (`src/lib/prompts.ts`):** Prompts are separated from provider logic (`buildStructuredCvPrompt`, `buildComprehensiveAnalysisPrompt`) for clean versioning and unit testing.
- **AI Provider Isolation (`src/lib/gemini.ts`):** All `@google/genai` SDK calls live in one module with `withTimeout(10000)` and `MODEL_FALLBACK_CHAIN`.
- **Deterministic Scoring (`src/lib/ats.ts`):** Computes `overallScore` strictly as the sum of four clamped section scores (`30 + 30 + 20 + 20 = 100`) so AI arithmetic cannot drift.
- **Validation & Rate Limiting (`src/lib/validators.ts`, `src/lib/rateLimit.ts`):** Zod schemas validate every request body (`AnalyzeCvRequestSchema`, `SaveReportRequestSchema`, `RegisterRequestSchema`, `FeedbackRequestSchema`, `UpdateProfileRequestSchema`), and PostgreSQL tracks daily usage per user.
- **Profile, Insights & Privacy (`src/app/profile/page.tsx`, `src/app/privacy/page.tsx`):** Authenticated users can view KPIs, an SVG ATS score progress chart, edit persistent preferences (`name`, `preferred_language`, `target_sector`), and review data-handling practices.

### 5.2 Key Engineering Challenges & Solutions
1. **Challenge: Slow / Hanging AI Calls on Step 1 (`Parsing PDF structure...`):**  
   *Cause:* 5 models × 2 retry attempts + a second full retry loop on PDF attachment failure with no per-call timeout could take 60+ seconds.  
   *Solution:* Added a strict 10s per-call timeout (`withTimeout`), trimmed `MODEL_FALLBACK_CHAIN` to 3 models (1 attempt each), removed the redundant second loop, and set `maxDuration = 60` on Vercel API routes.
2. **Challenge: Avoiding Hallucinated Skills & Inflated Seniority:**  
   *Solution:* Enforced `STRICT GROUNDING RULES` in `src/lib/prompts.ts` (verbatim quotes only, fresh graduates restricted to Intern/Trainee/Junior roles) and deterministic license checks (`PEC`/`PMDC`) in `src/app/api/cv/analyze/route.ts`.

---

## Chapter 6: Testing & Evaluation

### 6.1 Automated Unit Tests, Linting & Type Checking
- **Unit Tests (`npm test`):** `11/11` tests passing across 3 suites:
  - `tests/ats.test.ts` (3 tests): Strict 30/30/20/20 rubric summation and out-of-bounds clamping.
  - `tests/prompts.test.ts` (2 tests): Grounding rules, PDF attachment flag, and fresh-grad seniority rules.
  - `tests/validators.test.ts` (6 tests): Zod schema validation for CV analysis, registration, report saving, feedback, and profile updates.
- **Static Checks:** `npx tsc --noEmit` (0 errors) and `npm run lint` (0 ESLint errors).

### 6.2 Functional Test Cases
| ID | Test Case | Expected Result | Status |
| --- | --- | --- | --- |
| TC-01 | Register with valid data | Account created (`is_verified = false`), 6-digit OTP sent | Pass |
| TC-02 | Verify email OTP | Account marked `is_verified = true`, login allowed | Pass |
| TC-03 | Upload non-CV file (`.png`/`.txt`) | `400` error: unsupported format, no AI call | Pass |
| TC-04 | Upload oversized file (> 5 MB) | `400` error: exceeds 5 MB limit, no AI call | Pass |
| TC-05 | Analyze CV (cache miss + hit) | First call runs Gemini & caches; second returns `cached: true` | Pass |
| TC-06 | Unauthorized `/api/reports` or `/api/cv/*` | `401 Unauthorized` | Pass |
| TC-07 | Cross-user report deletion | `404 Not found`, owner's report intact | Pass |
| TC-08 | Daily AI rate limit | `429 Too Many Requests` with clear limit message | Pass |
| TC-09 | AI accuracy feedback (`"Was this accurate?"`) | `POST /api/cv/feedback` returns `201`, saved to `ai_feedback` | Pass |
| TC-10 | Profile & preferences persistence | Updates persist in `users` across logout/login | Pass |
| TC-11 | Paginated report history | `/api/reports?page=1&limit=20` returns slice + `pagination` | Pass |
| TC-12 | Privacy & data-use page (`/privacy`) | Renders CV handling and deletion policy | Pass |

### 6.3 AI Quality Evaluation Set & User Testing Findings
- **User Testing Findings (5 Target Users Completed):**
  1. **Muhammad Usama (BS Embedded Systems):** Liked direct job application links; suggested future expansion to international job markets.
  2. **Malik Usman (BS Robotics & AI):** Found the overall workflow clear, but found the word *"Calibrated"* confusing in the employer trust strip — updated to *"Benchmarked against hiring standards..."* in `src/components/TrustStrip.tsx`.
  3. **Hamaz Baloch (BS Speech-Language Pathology):** Confirmed the ATS score matched his CV; suggested adding an interview/job preparation feature (added to Future Work).
  4. **Shaharyar Khan (BS OTT):** Confirmed laptop UI and overall functionality work well, and noted mobile layout needed polish — fixed mobile footer overlap below `860px` in `src/components/CareerPilotFooter.tsx`.
  5. **Umar Bokhari (BS Robotics and AI):** Liked the overall idea and ATS results/suggestions, but found the *"GitHub Source"* link in the footer unclear — renamed to *"Open-Source Repo (GitHub)"* and added `JPG`/`PNG`/`WEBP` photo CV upload support alongside `PDF`/`DOCX`.

*(Note: Complete the 20–50 anonymized CV evaluation table in `docs/TESTING_AND_EVALUATION.md` before final submission.)*

---

## Chapter 7: Deployment

### 7.1 Vercel & PostgreSQL Setup
- **Hosting:** Deployed on Vercel (Next.js 15 App Router, automatic production builds from GitHub `main` branch).
- **Database:** PostgreSQL hosted externally (Neon / Supabase) connected via `DATABASE_URL` and pooled in `src/lib/db.ts` (`global.__pgPool`) to avoid serverless connection exhaustion.
- **Environment Variables:** Configured in Vercel Project Settings matching `.env.example` (`DATABASE_URL`, `GEMINI_API_KEY`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `SMTP_EMAIL`, `SMTP_PASSWORD`, `ADMIN_PASSWORD`).
- **Monitoring:** Vercel Function Logs + `maxDuration = 60` on AI routes + `ai_rate_limits` and `cv_analysis_cache` to protect Gemini API quota.

---

## Chapter 8: Conclusion & Future Work

### 8.1 Summary of Achievements
CareerPilot AI delivers a complete, live full-stack AI web application tailored to Pakistani job seekers. It progresses cleanly from a public Landing Page to authenticated Access, structured CV parsing, a deterministic 100-point ATS audit with verbatim evidence, Pakistani job matching, saved report history, personal score-trend insights, and PDF export.

### 8.2 Honest Limitations
- **Scanned Image PDFs:** Relies on selectable text (`pdf-parse`); heavily scanned image-only PDFs with `< 30` extractable characters are rejected.
- **Curated Job Catalog:** Job listings are stored in PostgreSQL and managed via `/admin` rather than live-scraped from external job boards.
- **English Audit Output:** While users can set Urdu as a preferred language in `/profile`, ATS feedback is currently generated in English.

### 8.3 Future Work
- Add full Urdu-language ATS weakness explanations and bilingual rewrite suggestions.
- Integrate OCR fallback for scanned image-only CVs.
- Add automated periodic job-feed syncing and email alerts for matching roles.

---

## References & Appendices

### Appendix A: Open-Source Libraries & Services
- Next.js 15, React 19, TypeScript, Tailwind CSS, Framer Motion
- NextAuth.js (`next-auth`), `bcryptjs`, `nodemailer`, `pg`, `zod`
- `@google/genai`, `pdf-parse`, `mammoth`, `jspdf`, `html-to-image`
- Google Fonts (`Inter`, `DM Sans`, `Caveat`, `Source Code Pro`)

### Appendix B: AI-Tool Usage Declaration (Guide Section 19)
- **Tools Used:** Antigravity (Gemini) and Google Gemini were used as coding and documentation assistants for scaffolding UI components (`src/components/`), API route boilerplate (`src/app/api/`), unit tests (`tests/`), and structuring this report.
- **Verification:** All AI-generated code—including the Gemini pipeline (`src/lib/gemini.ts`, `src/lib/prompts.ts`), ATS rubric scoring (`src/lib/ats.ts`), PostgreSQL queries (`src/lib/db.ts`), and authentication/rate-limiting (`src/lib/auth.ts`, `src/lib/rateLimit.ts`)—was reviewed, tested, and verified by the author.
