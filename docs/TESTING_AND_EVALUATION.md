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
1. **User 1 — Muhammad Usama (BS Embedded Systems):** Appreciated the direct `Apply Now` job links; suggested expanding the platform beyond Pakistani roles to support international job markets as well (noted for future roadmap).
2. **User 2 — Malik Usman (BS Robotics and AI):** Found the overall workflow solid and useful, but was confused by the technical term *"Calibrated"* in the employer trust strip. **Change made:** Updated the copy in `src/components/TrustStrip.tsx` from *"Calibrated for hiring standards..."* to *"Benchmarked against hiring standards..."* for clearer everyday phrasing.
3. **User 3 — Hamaz Baloch (BS Speech-Language Pathology):** Confirmed the ATS score accurately reflected his CV; requested an interview/job preparation module alongside the CV audit (added to Future Work).
4. **User 4 — Shaharyar Khan (BS OTT):** Reported that the app works well overall and looks clean on laptop, but noticed mobile layout/polish could be improved. **Change made:** Fixed mobile footer badge/watermark overlap in `src/components/CareerPilotFooter.tsx` below `860px`.
5. **User 5 — Umar Bokhari (BS Robotics and AI):** Liked the overall idea and found the ATS results and improvement suggestions helpful, but was confused by the *"GitHub Source"* link in the footer. **Change made:** Clarified the footer link label to *"Open-Source Repo (GitHub)"* in `src/components/CareerPilotFooter.tsx`, and added photo CV upload support (`JPG`/`PNG`/`WEBP`) in addition to `PDF`/`DOCX` so users don't hit file-format issues.
