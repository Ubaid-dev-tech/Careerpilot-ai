'use client';

import React, { useEffect, useState } from 'react';
import type { JobRecommendation, StructuredCV } from '@/types/careerpilot';

interface JobApplicationModalProps {
  job: JobRecommendation | null;
  profile: StructuredCV | null;
  resumeId?: string | number | null;
  cvFilename?: string;
  userEmail?: string | null;
  userName?: string | null;
  onClose: () => void;
  onSubmitted: (jobId: string) => void;
}

export default function JobApplicationModal({
  job,
  profile,
  resumeId,
  cvFilename,
  userEmail,
  userName,
  onClose,
  onSubmitted,
}: JobApplicationModalProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [experienceYears, setExperienceYears] = useState('0');
  const [expectedSalaryPkr, setExpectedSalaryPkr] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');
  const [coverNote, setCoverNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<{
    applicationId: string;
    submittedAt: string;
  } | null>(null);

  useEffect(() => {
    if (!job) return;
    setError(null);
    setReceipt(null);
    setFullName(profile?.name?.trim() || userName?.trim() || '');
    setEmail(userEmail?.trim() || '');
    setCity(profile?.city?.trim() || job.city || '');
    setExperienceYears(
      profile?.experience_years != null ? String(profile.experience_years) : '0'
    );

    const matchedPreview =
      job.matchedSkills.length > 0
        ? job.matchedSkills.slice(0, 5).join(', ')
        : (profile?.skills || []).slice(0, 5).join(', ');

    const starterNote = matchedPreview
      ? `I am excited to apply for the ${job.title} position at ${job.company}. With hands-on experience in ${matchedPreview}, I am confident I can contribute effectively from day one.`
      : `I am excited to apply for the ${job.title} position at ${job.company}. My academic and project background aligns closely with the role requirements.`;

    setCoverNote(starterNote);
  }, [job, profile, userEmail, userName]);

  useEffect(() => {
    if (!job) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [job, onClose]);

  if (!job) return null;

  const hasOfficialUrl = Boolean(job.applyUrl && job.applyUrl.startsWith('http'));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/jobs/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobId: job.id,
          jobTitle: job.title,
          company: job.company,
          fullName,
          email,
          phone,
          city,
          experienceYears: Number(experienceYears) || 0,
          expectedSalaryPkr,
          portfolioUrl,
          coverNote,
          resumeId: resumeId ?? null,
          cvFilename: cvFilename || 'Parsed_CV_Profile',
          matchScore: job.matchScore,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not submit application. Please check your details.');
        setSubmitting(false);
        return;
      }

      setReceipt({
        applicationId: data.applicationId,
        submittedAt: data.submittedAt,
      });
      onSubmitted(String(job.id));
    } catch {
      setError('Network error while submitting application. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="job-apply-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto">
        <div className="sticky top-0 z-10 bg-white border-b border-slate-200 px-6 py-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#0F172A] text-white font-body text-label-sm tabular-nums">
                {job.matchScore}% Match
              </span>
              <span className="font-body text-label-sm text-slate-500">
                {job.sector} · {job.workMode}
              </span>
            </div>
            <h2
              id="job-apply-modal-title"
              className="font-headline text-headline-sm text-[#0F172A] leading-snug"
            >
              Apply for {job.title}
            </h2>
            <p className="font-body text-body-sm text-slate-600">
              {job.company} · {job.city}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close application form"
            className="p-2 rounded-lg text-slate-500 hover:text-[#0F172A] hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-headline-sm">close</span>
          </button>
        </div>

        <div className="p-6">
          {receipt ? (
            <div className="flex flex-col items-center text-center gap-4 py-4">
              <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-[#10B981]">
                <span className="material-symbols-outlined text-3xl">check_circle</span>
              </div>
              <div>
                <h3 className="font-headline text-headline-sm text-[#0F172A]">
                  Application Submitted!
                </h3>
                <p className="font-body text-body-md text-slate-600 mt-1">
                  Your application for <strong>{job.title}</strong> at{' '}
                  <strong>{job.company}</strong> has been recorded.
                </p>
              </div>
              <div className="w-full max-w-md bg-[#F8FAFC] border border-slate-200 rounded-xl p-4 text-left flex flex-col gap-1.5 font-body text-body-sm">
                <div className="flex justify-between">
                  <span className="text-slate-500">Reference ID</span>
                  <span className="font-semibold text-[#0F172A] tabular-nums">
                    {receipt.applicationId}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Applicant</span>
                  <span className="text-[#0F172A]">{fullName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Attached CV</span>
                  <span className="text-[#0F172A] truncate max-w-[200px]">
                    {cvFilename || 'Parsed CV Profile'}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                {hasOfficialUrl && (
                  <a
                    href={job.applyUrl!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 text-[#0F172A] hover:bg-slate-50 font-body text-label-md transition-colors"
                  >
                    <span>Official Careers Portal</span>
                    <span className="material-symbols-outlined text-body-md">
                      open_in_new
                    </span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-lg bg-[#0F172A] text-white hover:bg-slate-800 font-body text-label-md cursor-pointer transition-colors"
                >
                  Back to Job Matches
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {job.eligibilityTier === 'missing_license' && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-body text-body-sm flex items-start gap-2.5">
                  <span className="material-symbols-outlined text-amber-700 shrink-0">
                    warning
                  </span>
                  <span>
                    <strong>Licensing Note:</strong> {job.eligibilityStatus}. You can
                    still submit your application and clarify your registration status in
                    your cover note.
                  </span>
                </div>
              )}

              <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="material-symbols-outlined text-[#10B981]">
                    description
                  </span>
                  <span className="font-body text-body-sm text-slate-700 truncate">
                    Attached CV:{' '}
                    <strong className="text-[#0F172A]">
                      {cvFilename || 'Parsed CV Profile'}
                    </strong>
                  </span>
                </div>
                {job.matchedSkills.length > 0 && (
                  <span className="font-body text-label-sm text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                    {job.matchedSkills.length} Matched Skills
                  </span>
                )}
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-body text-body-sm"
                >
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="font-body text-label-md text-[#0F172A]">
                    Full Name <span className="text-rose-600">*</span>
                  </span>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Ali Raza"
                    className="px-3.5 py-2.5 rounded-lg border border-slate-300 font-body text-body-md text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#10B981]/40 focus:border-[#10B981]"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-body text-label-md text-[#0F172A]">
                    Email Address <span className="text-rose-600">*</span>
                  </span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="px-3.5 py-2.5 rounded-lg border border-slate-300 font-body text-body-md text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#10B981]/40 focus:border-[#10B981]"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-body text-label-md text-[#0F172A]">
                    Phone / WhatsApp <span className="text-rose-600">*</span>
                  </span>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+92 300 1234567"
                    className="px-3.5 py-2.5 rounded-lg border border-slate-300 font-body text-body-md text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#10B981]/40 focus:border-[#10B981]"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-body text-label-md text-[#0F172A]">
                    Current City
                  </span>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Lahore, Islamabad, Karachi"
                    className="px-3.5 py-2.5 rounded-lg border border-slate-300 font-body text-body-md text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#10B981]/40 focus:border-[#10B981]"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-body text-label-md text-[#0F172A]">
                    Years of Experience
                  </span>
                  <input
                    type="number"
                    min="0"
                    max="60"
                    step="0.5"
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(e.target.value)}
                    className="px-3.5 py-2.5 rounded-lg border border-slate-300 font-body text-body-md text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#10B981]/40 focus:border-[#10B981]"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="font-body text-label-md text-[#0F172A]">
                    Expected Salary (PKR / month)
                  </span>
                  <input
                    type="text"
                    value={expectedSalaryPkr}
                    onChange={(e) => setExpectedSalaryPkr(e.target.value)}
                    placeholder="e.g. 120,000 PKR"
                    className="px-3.5 py-2.5 rounded-lg border border-slate-300 font-body text-body-md text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#10B981]/40 focus:border-[#10B981]"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="font-body text-label-md text-[#0F172A]">
                  LinkedIn / GitHub / Portfolio URL
                </span>
                <input
                  type="url"
                  value={portfolioUrl}
                  onChange={(e) => setPortfolioUrl(e.target.value)}
                  placeholder="https://linkedin.com/in/your-profile"
                  className="px-3.5 py-2.5 rounded-lg border border-slate-300 font-body text-body-md text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#10B981]/40 focus:border-[#10B981]"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-body text-label-md text-[#0F172A]">
                  Cover Note / Why You Fit This Role{' '}
                  <span className="text-rose-600">*</span>
                </span>
                <textarea
                  required
                  rows={4}
                  value={coverNote}
                  onChange={(e) => setCoverNote(e.target.value)}
                  placeholder="Briefly explain your relevant skills, projects, and availability..."
                  className="px-3.5 py-2.5 rounded-lg border border-slate-300 font-body text-body-md text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#10B981]/40 focus:border-[#10B981]"
                />
              </label>

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200">
                {hasOfficialUrl ? (
                  <a
                    href={job.applyUrl!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-body text-body-sm text-slate-600 hover:text-[#0F172A] underline underline-offset-2"
                  >
                    <span>Official company careers page</span>
                    <span className="material-symbols-outlined text-body-sm">
                      open_in_new
                    </span>
                  </a>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 font-body text-label-md cursor-pointer transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#10B981] hover:bg-emerald-600 disabled:opacity-60 text-white font-body text-label-lg cursor-pointer transition-colors shadow-sm"
                  >
                    <span>{submitting ? 'Submitting...' : 'Submit Application'}</span>
                    <span className="material-symbols-outlined text-body-lg">send</span>
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
