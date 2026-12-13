'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';

const TARGET_SECTORS = [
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
] as const;

interface TrendPoint {
  id: string;
  cv_filename: string;
  ats_score: number;
  created_at: string;
}

interface ProfileResponse {
  profile: {
    name: string;
    email: string;
    provider: string;
    preferred_language: 'en' | 'ur';
    target_sector: string;
    created_at: string;
  };
  insights: {
    totalReports: number;
    bestScore: number;
    avgScore: number;
    latestScore: number;
    trend: TrendPoint[];
  };
}

export default function ProfilePage() {
  const { status } = useSession();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState<'en' | 'ur'>('en');
  const [targetSector, setTargetSector] = useState('');
  const [insights, setInsights] = useState<ProfileResponse['insights']>({
    totalReports: 0,
    bestScore: 0,
    avgScore: 0,
    latestScore: 0,
    trend: [],
  });

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.replace('/');
      return;
    }
    if (status !== 'authenticated') return;

    let active = true;
    setLoading(true);
    fetch('/api/profile')
      .then(async (res) => {
        const data = (await res.json()) as ProfileResponse & { error?: string };
        if (!res.ok) throw new Error(data.error || 'Failed to load profile.');
        if (!active) return;
        setName(data.profile.name);
        setEmail(data.profile.email);
        setPreferredLanguage(
          data.profile.preferred_language === 'ur' ? 'ur' : 'en'
        );
        setTargetSector(data.profile.target_sector || '');
        setInsights(data.insights);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Unable to load profile.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [status, router]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          preferred_language: preferredLanguage,
          target_sector: targetSector,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save changes.');
      }
      setSuccess('Profile and preferences saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  if (status === 'loading' || loading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="bg-white border border-slate-200 rounded-xl px-6 py-5 shadow-sm font-body text-body-md text-slate-600">
          Loading your profile &amp; insights...
        </div>
      </div>
    );
  }

  const trend = insights.trend;
  const chartW = 560;
  const chartH = 180;
  const padX = 28;
  const padY = 20;
  const plotW = chartW - padX * 2;
  const plotH = chartH - padY * 2;
  const points = trend.map((pt, i) => {
    const x =
      trend.length === 1
        ? padX + plotW / 2
        : padX + (i / (trend.length - 1)) * plotW;
    const y = padY + (1 - Math.max(0, Math.min(100, pt.ats_score)) / 100) * plotH;
    return { x, y, ...pt };
  });
  const polyline = points.map((p) => `${p.x},${p.y}`).join(' ');

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      <header className="sticky top-0 z-30 bg-[#F8FAFC]/80 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 font-headline text-headline-sm text-[#0F172A] hover:text-[#10B981] transition-colors"
          >
            <span className="material-symbols-outlined text-body-lg">
              arrow_back
            </span>
            <span>Back to CareerPilot AI</span>
          </Link>
          <span className="font-body text-label-md text-slate-500">
            Profile &amp; Insights
          </span>
        </div>
      </header>

      <main className="max-w-5xl w-full mx-auto px-6 py-8 flex flex-col gap-6">
        {/* Insights KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <p className="font-body text-label-md text-slate-500">
              Saved CV Audits
            </p>
            <p className="font-headline text-display-sm text-[#0F172A] mt-1 tabular-nums">
              {insights.totalReports}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <p className="font-body text-label-md text-slate-500">
              Average ATS Score
            </p>
            <p className="font-headline text-display-sm text-[#0F172A] mt-1 tabular-nums">
              {insights.avgScore}
              <span className="text-body-md text-slate-400 font-normal">
                /100
              </span>
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <p className="font-body text-label-md text-slate-500">
              Personal Best Score
            </p>
            <p className="font-headline text-display-sm text-[#10B981] mt-1 tabular-nums">
              {insights.bestScore}
              <span className="text-body-md text-slate-400 font-normal">
                /100
              </span>
            </p>
          </div>
        </section>

        {/* ATS Score Trend Chart */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col gap-4">
          <div>
            <h1 className="font-headline text-headline-sm text-[#0F172A]">
              ATS Score Progress Over Time
            </h1>
            <p className="font-body text-body-sm text-slate-500">
              Track how your CV revisions improve across saved audits
            </p>
          </div>

          {trend.length === 0 ? (
            <div className="py-10 text-center bg-[#F8FAFC] border border-slate-200 rounded-lg font-body text-body-sm text-slate-500">
              No saved reports yet. Upload and analyze a CV on the main page to
              see your score trend here.
            </div>
          ) : (
            <div className="w-full overflow-x-auto">
              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="w-full min-w-[320px] h-48"
                role="img"
                aria-label="ATS score trend chart"
              >
                {[0, 50, 100].map((tick) => {
                  const y = padY + (1 - tick / 100) * plotH;
                  return (
                    <g key={tick}>
                      <line
                        x1={padX}
                        y1={y}
                        x2={chartW - padX}
                        y2={y}
                        stroke="#e2e8f0"
                        strokeDasharray="4 4"
                      />
                      <text
                        x={4}
                        y={y + 4}
                        fontSize="10"
                        fill="#64748b"
                      >
                        {tick}
                      </text>
                    </g>
                  );
                })}
                {points.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={polyline}
                  />
                )}
                {points.map((pt, idx) => (
                  <g key={pt.id}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="5"
                      fill="#0F172A"
                      stroke="#10B981"
                      strokeWidth="2"
                    />
                    <text
                      x={pt.x}
                      y={pt.y - 10}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="600"
                      fill="#0F172A"
                    >
                      {pt.ats_score}
                    </text>
                    <text
                      x={pt.x}
                      y={chartH - 4}
                      textAnchor="middle"
                      fontSize="9"
                      fill="#64748b"
                    >
                      #{idx + 1}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          )}
        </section>

        {/* Profile & Preferences Form */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
          <h2 className="font-headline text-headline-sm text-[#0F172A]">
            Profile &amp; Preferences
          </h2>
          <p className="font-body text-body-sm text-slate-500 mt-1">
            Changes are saved to your account and persist across sessions.
          </p>

          <form onSubmit={handleSave} className="mt-5 flex flex-col gap-4 max-w-lg">
            {error && (
              <div className="px-4 py-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-body text-body-sm">
                {error}
              </div>
            )}
            {success && (
              <div className="px-4 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 font-body text-body-sm">
                {success}
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label className="font-body text-label-md text-slate-700">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                disabled
                className="px-3.5 py-2 rounded-lg border border-slate-200 bg-slate-100 text-slate-500 font-body text-body-sm"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="profile-name"
                className="font-body text-label-md text-slate-700"
              >
                Full Name
              </label>
              <input
                id="profile-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-[#0F172A] font-body text-body-sm focus:outline-none focus:border-[#10B981]"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="preferred-language"
                className="font-body text-label-md text-slate-700"
              >
                Preferred Language
              </label>
              <select
                id="preferred-language"
                value={preferredLanguage}
                onChange={(e) =>
                  setPreferredLanguage(e.target.value === 'ur' ? 'ur' : 'en')
                }
                className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-[#0F172A] font-body text-body-sm focus:outline-none focus:border-[#10B981]"
              >
                <option value="en">English</option>
                <option value="ur">Urdu (اردو)</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="target-sector"
                className="font-body text-label-md text-slate-700"
              >
                Primary Target Sector
              </label>
              <select
                id="target-sector"
                value={targetSector}
                onChange={(e) => setTargetSector(e.target.value)}
                className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-[#0F172A] font-body text-body-sm focus:outline-none focus:border-[#10B981]"
              >
                <option value="">All Sectors (Auto-detect from CV)</option>
                {TARGET_SECTORS.map((sec) => (
                  <option key={sec} value={sec}>
                    {sec}
                  </option>
                ))}
              </select>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white font-body text-label-md disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Preferences'}
              </button>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}
