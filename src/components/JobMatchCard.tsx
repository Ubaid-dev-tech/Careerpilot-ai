'use client';

import React from 'react';
import { motion } from 'framer-motion';
import type { EligibilityTier, JobRecommendation } from '@/types/careerpilot';

const AVATAR_STYLES = [
  'bg-[#0F172A] text-white',
  'bg-[#10B981] text-white',
  'bg-indigo-700 text-white',
  'bg-teal-700 text-white',
  'bg-slate-800 text-emerald-300',
  'bg-blue-700 text-white',
] as const;

function getCompanyInitials(company: string): string {
  const cleaned = company
    .replace(/\(.*?\)/g, '')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'CP';
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

function getAvatarStyle(company: string): string {
  let hash = 0;
  for (let i = 0; i < company.length; i += 1) {
    hash = (hash * 31 + company.charCodeAt(i)) >>> 0;
  }
  return AVATAR_STYLES[hash % AVATAR_STYLES.length];
}

function getStatusPillConfig(tier: EligibilityTier): {
  classes: string;
  icon: string;
} {
  switch (tier) {
    case 'eligible_strong':
      return {
        classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        icon: 'check_circle',
      };
    case 'partial_match':
      return {
        classes: 'bg-blue-50 text-blue-700 border-blue-200',
        icon: 'tune',
      };
    case 'missing_license':
      return {
        classes: 'bg-amber-50 text-amber-800 border-amber-200',
        icon: 'warning',
      };
    case 'low_skill':
    default:
      return {
        classes: 'bg-slate-100 text-slate-700 border-slate-200',
        icon: 'info',
      };
  }
}

interface JobMatchCardProps {
  job: JobRecommendation;
  onApply?: (job: JobRecommendation) => void;
  isApplied?: boolean;
}

export default function JobMatchCard({
  job,
  onApply,
  isApplied = false,
}: JobMatchCardProps) {
  const initials = getCompanyInitials(job.company);
  const avatarStyle = getAvatarStyle(job.company);
  const statusConfig = getStatusPillConfig(job.eligibilityTier);

  const {
    skillOverlapScore,
    experienceFitScore,
    educationFitScore,
    locationMatchScore,
  } = job.scoreBreakdown;

  const totalBreakdown = Math.max(
    1,
    skillOverlapScore +
      experienceFitScore +
      educationFitScore +
      locationMatchScore
  );

  const segments = [
    {
      label: 'Skills',
      value: skillOverlapScore,
      max: 55,
      color: 'bg-[#10B981]',
      dot: 'bg-[#10B981]',
    },
    {
      label: 'Exp',
      value: experienceFitScore,
      max: 15,
      color: 'bg-[#0F172A]',
      dot: 'bg-[#0F172A]',
    },
    {
      label: 'Edu',
      value: educationFitScore,
      max: 15,
      color: 'bg-blue-500',
      dot: 'bg-blue-500',
    },
    {
      label: 'Location',
      value: locationMatchScore,
      max: 15,
      color: 'bg-slate-400',
      dot: 'bg-slate-400',
    },
  ];

  return (
    <motion.article
      whileHover={{ y: -3 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className="bg-white border border-slate-200 hover:border-[#10B981]/60 rounded-xl p-4 sm:p-6 flex flex-col justify-between gap-5 min-w-0 h-auto shadow-sm hover:shadow-md transition-colors duration-200"
    >
      <div className="flex flex-col gap-4 min-w-0">
        <header className="flex flex-wrap items-start justify-between gap-3 min-w-0">
          <div className="flex items-start gap-3.5 min-w-0 flex-1">
            <div
              className={`w-11 h-11 rounded-xl ${avatarStyle} flex items-center justify-center font-headline text-label-lg tracking-tight shrink-0 shadow-sm`}
              aria-hidden="true"
            >
              {initials}
            </div>
            <div className="flex flex-col gap-0.5 min-w-0">
              <h3 className="font-headline text-headline-sm text-[#0F172A] leading-snug break-words whitespace-normal">
                {job.title}
              </h3>
              <p className="font-body text-body-md text-slate-600 break-words whitespace-normal">
                {job.company} · {job.city}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#0F172A] text-white tabular-nums shrink-0">
            <span className="font-body text-label-md">
              {job.matchScore}% Match
            </span>
          </span>
        </header>

        <div>
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border ${statusConfig.classes}`}
          >
            <span
              className="material-symbols-outlined text-body-md"
              aria-hidden="true"
            >
              {statusConfig.icon}
            </span>
            <span className="font-body text-label-md">
              {job.eligibilityStatus}
            </span>
          </span>
        </div>

        <div className="flex flex-col gap-2">
          <span className="font-body text-label-md text-slate-500">
            Matched Skills
          </span>
          <div className="flex flex-wrap gap-2">
            {job.matchedSkills.length > 0 ? (
              job.matchedSkills.map((skill) => (
                <span
                  key={skill}
                  className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 font-body text-label-md"
                >
                  {skill}
                </span>
              ))
            ) : (
              <span className="font-body text-body-sm text-slate-500">
                None detected
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="font-body text-label-md text-slate-500">
            Missing Skills
          </span>
          <div className="flex flex-wrap gap-2">
            {job.missingSkills.length > 0 ? (
              job.missingSkills.map((skill) => (
                <span
                  key={skill}
                  className="px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200/80 font-body text-label-md"
                >
                  {skill}
                </span>
              ))
            ) : (
              <span className="font-body text-body-sm text-emerald-700">
                All required skills matched
              </span>
            )}
          </div>
        </div>

        <p className="pt-4 border-t border-[#F1F5F9] font-body text-body-md text-slate-600 leading-relaxed min-w-0 break-words whitespace-normal">
          <strong className="text-[#0F172A]">Why You Match:</strong>{' '}
          {job.explanation}
        </p>

        {/* Segmented Visual Bar for Skills / Exp / Edu / Location */}
        <div className="pt-4 border-t border-[#F1F5F9]">
          <div className="bg-[#F8FAFC] border border-slate-200/80 rounded-lg p-3.5 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-body text-label-sm uppercase tracking-wide text-slate-500">
                Match Score Breakdown
              </span>
              <span className="font-body text-label-sm text-[#0F172A] tabular-nums">
                {totalBreakdown}/100 pts
              </span>
            </div>

            <div
              className="h-2.5 w-full rounded-full bg-slate-200/80 overflow-hidden flex gap-0.5"
              role="img"
              aria-label={`Skills ${skillOverlapScore} of 55, Experience ${experienceFitScore} of 15, Education ${educationFitScore} of 15, Location ${locationMatchScore} of 15`}
            >
              {segments.map((seg) => (
                <div
                  key={seg.label}
                  className={`h-full ${seg.color} first:rounded-l-full last:rounded-r-full transition-all duration-300`}
                  style={{ width: `${seg.value}%` }}
                  title={`${seg.label}: ${seg.value}/${seg.max}`}
                />
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-slate-600 font-body text-body-sm tabular-nums">
              {segments.map((seg) => (
                <span key={seg.label} className="inline-flex items-center gap-1.5">
                  <span
                    className={`w-2 h-2 rounded-full ${seg.dot}`}
                    aria-hidden="true"
                  />
                  <span>
                    {seg.label} {seg.value}/{seg.max}
                  </span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <footer className="pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
        <span className="font-body text-body-sm text-slate-500">
          {job.workMode}
        </span>
        {onApply ? (
          <button
            type="button"
            onClick={() => onApply(job)}
            className={`inline-flex items-center gap-1.5 font-body text-label-lg cursor-pointer transition-colors duration-150 ${
              isApplied
                ? 'text-[#10B981] hover:text-emerald-700'
                : 'text-[#0F172A] hover:text-[#10B981]'
            }`}
          >
            <span>{isApplied ? 'Applied · View Form' : 'Apply Now'}</span>
            <span
              className="material-symbols-outlined text-body-lg"
              aria-hidden="true"
            >
              {isApplied ? 'check_circle' : 'arrow_forward'}
            </span>
          </button>
        ) : (
          <a
            href={job.applyUrl || '#jobs'}
            target={
              job.applyUrl && job.applyUrl.startsWith('http')
                ? '_blank'
                : undefined
            }
            rel={
              job.applyUrl && job.applyUrl.startsWith('http')
                ? 'noopener noreferrer'
                : undefined
            }
            className="inline-flex items-center gap-1.5 font-body text-label-lg text-[#0F172A] hover:text-[#10B981] transition-colors duration-150"
          >
            <span>Apply Now</span>
            <span
              className="material-symbols-outlined text-body-lg"
              aria-hidden="true"
            >
              arrow_forward
            </span>
          </a>
        )}
      </footer>
    </motion.article>
  );
}
