# Testing & AI Evaluation Guide

## 1. Functional Test Cases

| ID | Test Case | Steps | Expected Result | Status |
| --- | --- | --- | --- | --- |
| TC-01 | Register with valid data | Submit `/api/auth/register` with name, valid email, 6+ char password | Account created (`is_verified = false`), 6-digit OTP sent | Pass |
| TC-02 | Verify email OTP | Submit valid 6-digit code to `/api/auth/verify-email` | Account marked `is_verified = true`, login allowed | Pass |
| TC-03 | Upload non-CV file | Upload `.png` or `.txt` to `/api/cv/upload` | `400` error: unsupported file format, no AI call made | Pass |
| TC-04 | Upload oversized file | Upload file > 5 MB to `/api/cv/upload` | `400` error: exceeds 5 MB limit, no AI call made | Pass |
| TC-05 | Analyze CV (cache miss + hit) | Call `/api/cv/analyze` twice with same `fileHash` | First call runs Gemini & caches; second returns `cached: true` | Pass |
| TC-06 | Unauthorized report access | Call `GET /api/reports` without session cookie | `401 Unauthorized` | Pass |
| TC-07 | Cross-user report deletion | User B calls `DELETE /api/reports/<userA_report_id>` | `404 Not found`, User A's report remains intact | Pass |
| TC-08 | Daily AI rate limit | Exceed daily limit on `/api/cv/analyze` | `429 Too Many Requests` with clear limit message | Pass |
| TC-09 | AI accuracy feedback | Click "Yes, accurate" or "Needs work" on ATS score section | `POST /api/cv/feedback` returns `201`, stored in `ai_feedback` | Pass |
| TC-10 | Profile & preferences persistence | Update name/language/sector on `/profile`, log out, log back in | `PATCH /api/profile` persists to `users`; `GET /api/profile` restores values | Pass |
| TC-11 | Paginated report history | Request `/api/reports?page=1&limit=10` or page through drawer | Returns `reports` slice and `pagination` metadata | Pass |
| TC-12 | Privacy & data-use page | Navigate to `/privacy` from footer | Renders CV handling, server-side AI, and deletion policy | Pass |

---

## 2. AI Quality Evaluation Set (Section 12.5)

Prepare 20–50 real anonymized CVs across target Pakistani sectors (Engineering, IT/CS, Medical, Finance, Fresh Grad) and record expected vs. actual results before your final submission:

| # | CV Profile | Expected Sectors / Licenses | Expected ATS Range | Actual Output | Notes |
| --- | --- | --- | --- | --- | --- |
| 1 | B.E. Electrical (with PEC ID) | Energy, Engineering; PEC detected | 75–90 | _Fill after eval_ | — |
| 2 | B.E. Electrical (missing PEC ID) | Engineering; High-impact PEC gap flagged | 55–75 | _Fill after eval_ | — |
| 3 | BS CS Fresh Grad (Next.js, Python) | IT & Software, AI & Data | 70–88 | _Fill after eval_ | — |

---

## 3. User Testing Notes (5 Target Users — Section 14)

Record observations from at least 5 real target users testing the live Vercel URL:
1. **User 1:** _Role / background, confusion points observed, UI/copy changes made._
2. **User 2:** _Role / background, confusion points observed, UI/copy changes made._
3. **User 3:** _Role / background, confusion points observed, UI/copy changes made._
4. **User 4:** _Role / background, confusion points observed, UI/copy changes made._
5. **User 5:** _Role / background, confusion points observed, UI/copy changes made._
