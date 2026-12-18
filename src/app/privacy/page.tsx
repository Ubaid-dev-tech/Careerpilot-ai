import React from 'react';
import Link from 'next/link';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-editorial-canvas text-editorial-ink flex flex-col">
      <header className="sticky top-0 z-30 bg-editorial-canvas/90 backdrop-blur-md border-b border-editorial-line">
        <div className="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 font-display text-headline-sm font-semibold text-editorial-ink hover:text-editorial-accent transition-colors"
          >
            <span className="material-symbols-outlined text-body-lg">
              arrow_back
            </span>
            <span>Back to CareerPilot AI</span>
          </Link>
          <span className="font-body text-label-md text-editorial-muted">
            Privacy &amp; Data Use
          </span>
        </div>
      </header>

      <main className="max-w-4xl w-full mx-auto px-6 py-10 flex flex-col gap-6">
        <section className="bg-white border border-editorial-line rounded-[24px] p-6 md:p-8 shadow-xs flex flex-col gap-5">
          <div>
            <h1 className="font-display text-headline-md font-semibold text-editorial-ink">
              Privacy &amp; Data Use Policy
            </h1>
            <p className="font-body text-body-sm text-editorial-muted mt-1">
              How CareerPilot AI handles your uploaded CVs, account details, and
              AI analysis results.
            </p>
          </div>

          <div className="space-y-4 font-body text-body-md text-editorial-muted">
            <div>
              <h2 className="font-display text-headline-sm font-semibold text-editorial-ink">
                1. What Data We Collect
              </h2>
              <p className="mt-1">
                When you upload a CV (PDF or DOCX), we extract text and
                structured profile fields (skills, education, experience, and
                certifications) solely to run your ATS readiness audit and
                match you with Pakistani job listings. If you create an account,
                we store your name, email address, hashed password (via
                `bcryptjs`), and preferences.
              </p>
            </div>

            <div>
              <h2 className="font-display text-headline-sm font-semibold text-editorial-ink">
                2. Server-Side AI Processing
              </h2>
              <p className="mt-1">
                All AI calls to Google Gemini are executed strictly on our
                Node.js backend. Your browser never communicates directly with
                the AI provider or database, and no API keys are exposed to the
                client. Repeated uploads of the exact same file use a SHA-256
                cache to avoid redundant AI calls.
              </p>
            </div>

            <div>
              <h2 className="font-display text-headline-sm font-semibold text-editorial-ink">
                3. Data Ownership &amp; Deletion
              </h2>
              <p className="mt-1">
                Saved CV reports are strictly scoped to your authenticated
                account. Other users cannot view or modify your reports. You can
                delete any saved report at any time from the &ldquo;My
                Reports&rdquo; drawer.
              </p>
            </div>

            <div>
              <h2 className="font-display text-headline-sm font-semibold text-editorial-ink">
                4. Advisory Disclaimer
              </h2>
              <p className="mt-1">
                ATS scores and job eligibility insights are automated career
                guidance tools and do not guarantee hiring outcomes. Always
                verify official licensing requirements (such as PEC or PMDC)
                with the respective regulatory body.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
