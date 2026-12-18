# CareerPilot AI

**One-Line Pitch:** For Pakistani graduates and early-career job seekers whose CVs are filtered out by ATS parsers or mismatched to local requirements, **CareerPilot AI** is a full-stack Next.js web application that extracts structured CV data, audits ATS readiness with a 100-point rubric, and matches candidates against local Pakistan job listings and licensing rules (PEC/PMDC). Unlike generic chatbots, it persists user reports, normalizes skills against a PostgreSQL job catalog, and enforces deterministic eligibility tiers.

> **Live Vercel URL:** https://careerpilot-ai-xi-ecru.vercel.app/  
> **Demo Video:** [docs/CareerPilot_AI_Demo.mp4](docs/CareerPilot_AI_Demo.mp4)  
> **Final Report:** [docs/CareerPilot_AI_Final_Report.pdf](docs/CareerPilot_AI_Final_Report.pdf)

---

## Problem & Target Users

- **Target Users:** Fresh graduates, final-year university students, and early-career professionals in Pakistan across Engineering, IT/Software, AI/Data, Medical, Energy, and Finance.
- **Problem:** Generic resume builders and general-purpose chatbots do not check Pakistan-specific eligibility constraints (such as PEC registration for engineering roles or PMDC for medical roles), do not score CVs against real local job descriptions, and do not track improvement across revisions.

## Key Features

- **CV Upload & Multimodal Parsing (`PDF` / `DOCX`):** Validates file type via magic bytes and size (max 5 MB), extracts text, and uses Gemini structured JSON output (`responseSchema`) to build a normalized candidate profile.
- **100-Point ATS Audit & Weakness Diagnosis:** Evaluates Quantified Impact (30 pts), Role & Technical Skills Alignment (30 pts), Clarity & Action Verbs (20 pts), and Formatting & Completeness (20 pts), highlighting high-impact fixes with exact CV evidence.
- **Pakistan Job Market Matching:** Matches the parsed CV against an active PostgreSQL `jobs` catalog with deterministic eligibility tiers, city/sector filters, and missing-skill gaps.
- **Authentication, Profile & Saved Reports History:** NextAuth (Google OAuth + Email/Password with `bcryptjs` and 6-digit email OTP verification), `/profile` Insights & Preferences page (ATS score trend chart, language/sector preferences), paginated saved report drawer with search/filter, delete, and PDF export.
- **AI Accuracy Feedback & Privacy:** Inline "Was this ATS audit accurate?" feedback stored in `ai_feedback` (`/api/cv/feedback`) and a dedicated `/privacy` data-use policy page.
- **Admin Dashboard (`/admin`):** Password-protected management for the job catalog and SHA-256 CV analysis cache.
- **Rate Limiting & Caching:** PostgreSQL-backed daily AI usage limits (20/day signed-in users, 5/day guests) and SHA-256 analysis caching (`cv_analysis_cache`) to protect API quota.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | Next.js 15 (App Router), React 19, Tailwind CSS, TypeScript, Framer Motion |
| **Backend** | Next.js API Route Handlers (`nodejs` runtime), Zod validation |
| **Database** | PostgreSQL (`pg` connection pool cached in `global.__pgPool`) |
| **Authentication** | NextAuth.js (Google OAuth + Credentials + `bcryptjs` + Nodemailer OTP) |
| **AI Provider** | Google Gemini (`@google/genai`) isolated in `src/lib/gemini.ts` & `src/lib/prompts.ts` |
| **PDF Export** | `jspdf`, `html-to-image` |
| **Hosting** | Vercel |

## Architecture

```
[Browser (React UI)]
       │ HTTPS
       ▼
[Next.js App Router on Vercel (Node.js API Routes)]
   ├── /api/cv/upload      (Magic-byte check, PDF/DOCX parse, rate limit, Gemini extraction)
   ├── /api/cv/analyze     (Zod validation, SHA-256 cache, rate limit, Gemini ATS audit)
   ├── /api/cv/feedback    (User accuracy feedback stored in ai_feedback)
   ├── /api/jobs/recommend (Deterministic eligibility & skill matching against PostgreSQL)
   ├── /api/reports        (Auth-scoped paginated CRUD for saved user reports)
   ├── /api/profile        (Auth-scoped profile preferences & ATS score trend insights)
   └── /api/auth/*         (NextAuth, registration, 6-digit email OTP)
       │
       ├──► [PostgreSQL] (users, resumes, jobs, skills, skill_aliases, user_reports, cv_analysis_cache, ai_rate_limits, ai_feedback)
       └──► [Google Gemini API] (isolated in src/lib/gemini.ts & src/lib/prompts.ts)
```

---

## How the AI Pipeline Works

1. **Input & Validation:** Accepts `.pdf` or `.docx` up to 5 MB; verifies magic bytes and minimum text length before any AI call (`src/app/api/cv/upload/route.ts`).
2. **Rate Limit & Cache Check:** Enforces per-user/per-IP daily AI limits (`src/lib/rateLimit.ts`) and checks `cv_analysis_cache` by SHA-256 hash (`src/app/api/cv/analyze/route.ts`).
3. **Structured Extraction & Audit:** `src/lib/gemini.ts` calls Gemini with strict `responseSchema` definitions, a `MODEL_FALLBACK_CHAIN`, exponential-backoff retries, and a deterministic fallback if the provider is unavailable.
4. **Verification & Persistence:** Outputs are clamped/validated, enriched with active DB sectors and deterministic ATS/job scoring (`src/lib/ats.ts`), and saved to PostgreSQL.
5. **Evaluation:** See [docs/TESTING_AND_EVALUATION.md](docs/TESTING_AND_EVALUATION.md) for test cases and the AI evaluation framework.

---

## Running Locally

1. **Prerequisites:** Node.js 20+, PostgreSQL database, and a Google Gemini API key.
2. **Install dependencies:**
   ```bash
   npm install
   ```
3. **Configure environment variables:**
   Copy `.env.example` to `.env.local` (or `.env`) and fill in your values:
   ```bash
   cp .env.example .env.local
   ```
4. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).
5. **Lint, Type Check & Tests:**
   ```bash
   npm run lint
   npx tsc --noEmit
   npm test
   ```

---

## Evaluator Test Account

### Standard User Login
- **Email:** `saramitchell710@gmail.com`
- **Password:** `0123666`

### Admin Portal (`/admin`)
- **Admin Password:** `Hafiz3553`

---

## Credits & AI-Tool Usage Declaration

- **Open-Source Libraries:** Next.js, React, Tailwind CSS, NextAuth.js, `pg`, `bcryptjs`, `pdf-parse`, `mammoth`, `jspdf`, `zod`, `@google/genai`.
- **AI Coding Tools:** Used **Antigravity (Gemini)** and **Google Gemini** as coding assistants for scaffolding Next.js UI components (`src/components/`), API route boilerplate (`src/app/api/`), and TypeScript types. All AI-generated code—including the Gemini pipeline (`src/lib/gemini.ts`), ATS scoring logic (`src/lib/ats.ts`), PostgreSQL queries (`src/lib/db.ts`), and authentication/rate-limiting (`src/lib/auth.ts`, `src/lib/rateLimit.ts`)—was reviewed, tested, and modified by me.
