'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';

interface AdminAnalytics {
  totalJobs: number;
  totalSectors: number;
  totalResumes: number;
  cachedAnalyses: number;
  avgAtsScore: number | null;
}

interface AdminJobRow {
  id: string;
  title: string;
  company: string;
  sector: string;
  city: string;
  isRemote: boolean;
  mandatoryLicenses: string[];
  mandatorySkills: string[];
  sourceName: string | null;
  postedAt: string | null;
}

const DEFAULT_SECTORS = [
  'IT & Software',
  'Robotics, AI & Data',
  'Engineering',
  'Energy, Oil & Gas',
  'Medical & Healthcare',
  'Banking & FinTech',
  'Telecom & Cyber Security',
  'Academia & Research',
  'E-Commerce & Logistics',
  'Textile, FMCG & Manufacturing',
  'Media, Design & Marketing',
  'Law & Public Policy',
  'Agriculture & AgriTech',
  'Government & Public Sector',
  'Cloud & DevOps',
  'Mobile App Development',
  'Game Development & XR',
  'Embedded & IoT Systems',
  'Accounting, Audit & Tax',
  'Construction, Civil & Architecture',
  'Aviation, Aerospace & Defense',
  'Biotech, Pharma & Life Sciences',
  'HR, Talent & Operations',
  'Hospitality, Tourism & Aviation',
];

export default function AdminDashboard({
  initialAuthenticated,
  initialConfigured,
}: {
  initialAuthenticated: boolean;
  initialConfigured: boolean;
}) {
  const [configured, setConfigured] = useState(initialConfigured);
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [jobs, setJobs] = useState<AdminJobRow[]>([]);
  const [sectors, setSectors] = useState<string[]>(DEFAULT_SECTORS);
  const [isLoading, setIsLoading] = useState(false);
  const [notice, setNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isClearingCache, setIsClearingCache] = useState(false);

  // Add Job Form State
  const [title, setTitle] = useState('');
  const [company, setCompany] = useState('');
  const [sector, setSector] = useState('IT & Software');
  const [city, setCity] = useState('Lahore');
  const [isRemote, setIsRemote] = useState(false);
  const [mandatoryLicense, setMandatoryLicense] = useState('');
  const [requiredSkills, setRequiredSkills] = useState('');
  const [applicationUrl, setApplicationUrl] = useState('');
  const [isSubmittingJob, setIsSubmittingJob] = useState(false);

  const loadOverview = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/api/admin/overview', { cache: 'no-store' });
      if (res.status === 401) {
        setAuthenticated(false);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to load admin overview.');
      }
      setAnalytics(data.analytics);
      setJobs(data.jobs || []);
      const mergedSectors = Array.from(
        new Set([...(data.sectors || []), ...DEFAULT_SECTORS])
      ).sort();
      setSectors(mergedSectors);
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to load data.',
      });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch('/api/admin/auth', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        setConfigured(Boolean(data.configured));
        setAuthenticated(Boolean(data.authenticated));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (authenticated) {
      loadOverview();
    }
  }, [authenticated, loadOverview]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setIsLoggingIn(true);
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed.');
      }
      setPassword('');
      setAuthenticated(true);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/auth', { method: 'DELETE' });
    setAuthenticated(false);
    setAnalytics(null);
    setJobs([]);
  };

  const handleAddJob = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setIsSubmittingJob(true);
    try {
      const res = await fetch('/api/admin/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          company,
          sector,
          city,
          isRemote,
          mandatoryLicenses: mandatoryLicense,
          mandatorySkills: requiredSkills,
          applicationUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to add job.');
      }
      setNotice({
        type: 'success',
        text: `Added "${data.job.title}" at ${data.job.company}.`,
      });
      setTitle('');
      setCompany('');
      setMandatoryLicense('');
      setRequiredSkills('');
      setApplicationUrl('');
      setIsRemote(false);
      await loadOverview();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to add job.',
      });
    } finally {
      setIsSubmittingJob(false);
    }
  };

  const handleDeleteJob = async (job: AdminJobRow) => {
    setNotice(null);
    setDeletingId(job.id);
    try {
      const res = await fetch(`/api/admin/jobs/${job.id}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to delete job.');
      }
      setNotice({
        type: 'success',
        text: `Deleted "${job.title}" (${job.company}).`,
      });
      await loadOverview();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to delete job.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  const handleClearCache = async () => {
    setNotice(null);
    setIsClearingCache(true);
    try {
      const res = await fetch('/api/admin/cache', { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to clear cache.');
      }
      setNotice({
        type: 'success',
        text: `Cleared ${data.clearedCount} cached CV ${
          data.clearedCount === 1 ? 'analysis' : 'analyses'
        }.`,
      });
      await loadOverview();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to clear cache.',
      });
    } finally {
      setIsClearingCache(false);
    }
  };

  const filteredJobs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return jobs;
    return jobs.filter(
      (j) =>
        j.title.toLowerCase().includes(q) ||
        j.company.toLowerCase().includes(q) ||
        j.sector.toLowerCase().includes(q) ||
        j.city.toLowerCase().includes(q)
    );
  }, [jobs, searchQuery]);

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-editorial-canvas text-editorial-ink flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md bg-white border border-editorial-line rounded-[24px] p-6 sm:p-8 shadow-xs flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <div className="flex flex-col gap-1">
              <span className="font-body text-xs font-semibold uppercase tracking-[0.14em] text-editorial-accent">
                CareerPilot AI
              </span>
              <h1 className="font-display text-headline-md font-semibold text-editorial-ink">
                Admin Dashboard
              </h1>
            </div>
            <Link
              href="/"
              className="font-body text-label-md text-editorial-muted hover:text-editorial-ink underline underline-offset-2"
            >
              Back to App
            </Link>
          </div>

          {!configured && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 font-body text-body-sm text-amber-900">
              <code>ADMIN_PASSWORD</code> is not set in <code>.env</code>. Add{' '}
              <code>ADMIN_PASSWORD=your_secret</code> and restart the server to
              enable admin sign-in.
            </div>
          )}

          {authError && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 font-body text-body-sm text-red-700">
              {authError}
            </div>
          )}

          <form onSubmit={handleLogin} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-body text-label-md text-editorial-ink">
                Admin Password
              </span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                required
                disabled={!configured || isLoggingIn}
                className="w-full px-4 py-2.5 rounded-xl border border-editorial-line bg-white font-body text-body-md text-editorial-ink focus:outline-none focus:ring-2 focus:ring-editorial-accent/25 focus:border-editorial-accent"
              />
            </label>
            <button
              type="submit"
              disabled={!configured || isLoggingIn}
              className="w-full py-3 px-4 rounded-full bg-editorial-accent text-white font-body text-label-lg hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer"
            >
              {isLoggingIn ? 'Verifying...' : 'Sign In to Admin'}
            </button>
          </form>

          <div className="rounded-xl border border-editorial-line bg-editorial-canvas/80 px-4 py-3 flex items-center justify-between gap-3">
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="font-body text-[11px] font-semibold uppercase tracking-wider text-editorial-muted">
                Evaluator Admin Password
              </span>
              <code className="font-mono text-sm font-semibold text-editorial-ink">
                Hafiz3553
              </code>
            </div>
            <button
              type="button"
              onClick={() => setPassword('Hafiz3553')}
              className="shrink-0 px-3 py-1.5 rounded-full border border-editorial-line bg-white font-body text-xs font-medium text-editorial-ink hover:border-editorial-accent transition-colors cursor-pointer"
            >
              Auto-fill
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-editorial-canvas text-editorial-ink">
      <header className="sticky top-0 z-40 bg-editorial-canvas/90 backdrop-blur-md border-b border-editorial-line">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-editorial-accent text-white flex items-center justify-center font-display text-label-lg">
              CP
            </span>
            <div>
              <h1 className="font-display text-headline-sm font-semibold text-editorial-ink leading-tight">
                CareerPilot Admin
              </h1>
              <p className="font-body text-body-sm text-editorial-muted">
                Database, Job Catalog &amp; CV Cache Management
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="px-3.5 py-1.5 rounded-full border border-editorial-line bg-white font-body text-label-md text-editorial-ink hover:border-editorial-ink/35 transition-colors"
            >
              Back to App
            </Link>
            <button
              type="button"
              onClick={loadOverview}
              disabled={isLoading}
              className="px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white font-body text-label-md text-slate-700 hover:border-[#10B981] transition-colors cursor-pointer disabled:opacity-50"
            >
              {isLoading ? 'Refreshing...' : 'Refresh'}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-3.5 py-1.5 rounded-lg bg-[#0F172A] text-white font-body text-label-md hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8 flex flex-col gap-8">
        {notice && (
          <div
            className={`rounded-xl border px-4 py-3 font-body text-body-md ${
              notice.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-red-200 bg-red-50 text-red-700'
            }`}
          >
            {notice.text}
          </div>
        )}

        {/* Analytics Overview */}
        <section aria-label="Analytics Overview" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <span className="font-body text-label-md text-slate-500">
              Total Active Jobs
            </span>
            <p className="font-headline text-display-sm text-[#0F172A] mt-1 tabular-nums">
              {analytics ? analytics.totalJobs : '—'}
            </p>
            <span className="font-body text-label-sm text-slate-400">
              Stored in PostgreSQL
            </span>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <span className="font-body text-label-md text-slate-500">
              Total Sectors
            </span>
            <p className="font-headline text-display-sm text-[#0F172A] mt-1 tabular-nums">
              {analytics ? analytics.totalSectors : '—'}
            </p>
            <span className="font-body text-label-sm text-slate-400">
              Distinct industry sectors
            </span>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <span className="font-body text-label-md text-slate-500">
              Cached CV Analyses
            </span>
            <p className="font-headline text-display-sm text-[#0F172A] mt-1 tabular-nums">
              {analytics ? analytics.cachedAnalyses : '—'}
            </p>
            <span className="font-body text-label-sm text-slate-400">
              {analytics
                ? `${analytics.totalResumes} total uploaded CVs`
                : 'Resumes table'}
            </span>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <span className="font-body text-label-md text-slate-500">
              Average ATS Score
            </span>
            <p className="font-headline text-display-sm text-[#10B981] mt-1 tabular-nums">
              {analytics && analytics.avgAtsScore !== null
                ? `${analytics.avgAtsScore}/100`
                : '—'}
            </p>
            <span className="font-body text-label-sm text-slate-400">
              Across cached analyses
            </span>
          </div>
        </section>

        {/* Cache Management */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-headline-sm text-[#0F172A]">
              CV Analysis Cache Management
            </h2>
            <p className="font-body text-body-sm text-slate-500">
              Clear stored <code>ats_score</code>, <code>ats_findings</code>, and{' '}
              <code>weaknesses</code> in PostgreSQL so cached CV results can be
              refreshed after prompt or scoring updates.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClearCache}
            disabled={isClearingCache}
            className="shrink-0 px-4 py-2.5 rounded-lg border border-red-200 bg-red-50 text-red-700 font-headline text-label-md hover:bg-red-100 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {isClearingCache ? 'Clearing Cache...' : 'Clear Analysis Cache'}
          </button>
        </section>

        {/* Add New Job Form */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col gap-5">
          <div>
            <h2 className="font-headline text-headline-sm text-[#0F172A]">
              Add New Job Benchmark
            </h2>
            <p className="font-body text-body-sm text-slate-500">
              Insert a new Pakistani company or institution role directly into the
              active PostgreSQL job catalog.
            </p>
          </div>

          <form onSubmit={handleAddJob} className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="font-body text-label-md text-slate-700">
                Job Title *
              </span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Robotics & ROS2 Engineer"
                className="px-3.5 py-2 rounded-lg border border-slate-300 font-body text-body-md focus:outline-none focus:border-[#10B981]"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-body text-label-md text-slate-700">
                Institution / Company *
              </span>
              <input
                type="text"
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="e.g., NCAI / Systems Limited"
                className="px-3.5 py-2 rounded-lg border border-slate-300 font-body text-body-md focus:outline-none focus:border-[#10B981]"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-body text-label-md text-slate-700">
                Sector *
              </span>
              <select
                value={sector}
                onChange={(e) => setSector(e.target.value)}
                className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white font-body text-body-md focus:outline-none focus:border-[#10B981]"
              >
                {sectors.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-body text-label-md text-slate-700">
                City *
              </span>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g., Islamabad, Lahore, Karachi"
                className="px-3.5 py-2 rounded-lg border border-slate-300 font-body text-body-md focus:outline-none focus:border-[#10B981]"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-body text-label-md text-slate-700">
                Mandatory License (optional, comma-separated)
              </span>
              <input
                type="text"
                value={mandatoryLicense}
                onChange={(e) => setMandatoryLicense(e.target.value)}
                placeholder="e.g., PEC, PMDC, Bar Council"
                className="px-3.5 py-2 rounded-lg border border-slate-300 font-body text-body-md focus:outline-none focus:border-[#10B981]"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-body text-label-md text-slate-700">
                Required Skills (comma-separated)
              </span>
              <input
                type="text"
                value={requiredSkills}
                onChange={(e) => setRequiredSkills(e.target.value)}
                placeholder="e.g., Python, ROS2, Computer Vision"
                className="px-3.5 py-2 rounded-lg border border-slate-300 font-body text-body-md focus:outline-none focus:border-[#10B981]"
              />
            </label>

            <label className="flex flex-col gap-1.5">
              <span className="font-body text-label-md text-slate-700">
                Application URL (optional)
              </span>
              <input
                type="text"
                value={applicationUrl}
                onChange={(e) => setApplicationUrl(e.target.value)}
                placeholder="https://..."
                className="px-3.5 py-2 rounded-lg border border-slate-300 font-body text-body-md focus:outline-none focus:border-[#10B981]"
              />
            </label>

            <div className="flex items-end justify-between gap-4 pt-2">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isRemote}
                  onChange={(e) => setIsRemote(e.target.checked)}
                  className="w-4 h-4 accent-[#10B981]"
                />
                <span className="font-body text-body-md text-slate-700">
                  Remote eligible
                </span>
              </label>

              <button
                type="submit"
                disabled={isSubmittingJob}
                className="px-5 py-2.5 rounded-lg bg-[#0F172A] text-white font-headline text-label-md hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
              >
                {isSubmittingJob ? 'Adding Job...' : 'Add Job'}
              </button>
            </div>
          </form>
        </section>

        {/* Jobs Catalog & Delete */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-headline text-headline-sm text-[#0F172A]">
                Job Catalog ({filteredJobs.length})
              </h2>
              <p className="font-body text-body-sm text-slate-500">
                Search and remove outdated or duplicate roles from PostgreSQL.
              </p>
            </div>

            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, company, sector, city..."
              className="w-full sm:w-72 px-3.5 py-2 rounded-lg border border-slate-300 font-body text-body-sm focus:outline-none focus:border-[#10B981]"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 font-body text-label-sm uppercase tracking-wider text-slate-500">
                  <th className="py-3 pr-4">Role &amp; Institution</th>
                  <th className="py-3 pr-4">Sector</th>
                  <th className="py-3 pr-4">City</th>
                  <th className="py-3 pr-4">Licenses &amp; Skills</th>
                  <th className="py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-body text-body-sm">
                {filteredJobs.map((job) => (
                  <tr key={job.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-4">
                      <div className="font-headline text-body-md text-[#0F172A]">
                        {job.title}
                      </div>
                      <div className="text-slate-500">{job.company}</div>
                    </td>
                    <td className="py-3 pr-4">
                      <span className="inline-block px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-label-sm">
                        {job.sector}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-slate-600">
                      {job.city}
                      {job.isRemote ? ' · Remote' : ''}
                    </td>
                    <td className="py-3 pr-4">
                      <div className="flex flex-wrap gap-1">
                        {job.mandatoryLicenses.map((lic) => (
                          <span
                            key={lic}
                            className="px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-800 text-label-sm"
                          >
                            {lic}
                          </span>
                        ))}
                        {job.mandatorySkills.slice(0, 4).map((skill) => (
                          <span
                            key={skill}
                            className="px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 text-label-sm"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteJob(job)}
                        disabled={deletingId === job.id}
                        className="px-3 py-1.5 rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-label-sm font-medium disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        {deletingId === job.id ? 'Deleting...' : 'Delete'}
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredJobs.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-8 text-center text-slate-500 font-body text-body-md"
                    >
                      No jobs match your search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
