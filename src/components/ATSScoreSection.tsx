'use client';

import React, { useEffect, useState } from 'react';
import { animate, motion, useMotionValue } from 'framer-motion';
import type { ATSAnalysisResult } from '@/types/careerpilot';

interface ATSScoreSectionProps {
  ats: ATSAnalysisResult;
  sectionRef: React.RefObject<HTMLElement | null>;
  isSignedIn: boolean;
  onDownloadPdf: () => void;
}

export default function ATSScoreSection({
  ats,
  sectionRef,
  isSignedIn,
  onDownloadPdf,
}: ATSScoreSectionProps) {
  const circumference = 314.16;
  const targetOffset = circumference * (1 - ats.overallScore / 100);

  const countValue = useMotionValue(0);
  const [displayScore, setDisplayScore] = useState(0);
  const [feedbackSent, setFeedbackSent] = useState<'yes' | 'no' | null>(null);
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);

  const handleFeedback = async (wasCorrect: boolean) => {
    if (feedbackSubmitting || feedbackSent) return;
    setFeedbackSubmitting(true);
    try {
      const res = await fetch('/api/cv/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cv_filename: 'ATS_Audit',
          ats_score: ats.overallScore,
          was_correct: wasCorrect,
        }),
      });
      if (res.ok) {
        setFeedbackSent(wasCorrect ? 'yes' : 'no');
      }
    } finally {
      setFeedbackSubmitting(false);
    }
  };

  useEffect(() => {
    countValue.set(0);
    setDisplayScore(0);
    const controls = animate(countValue, ats.overallScore, {
      duration: 1.15,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => {
        setDisplayScore(Math.round(latest));
      },
    });
    return () => controls.stop();
  }, [ats.overallScore, countValue]);

  const isHealthyScore = ats.overallScore >= 65;

  return (
    <section
      ref={sectionRef}
      id="ats-score"
      data-pdf-section
      className="bg-surface border border-stroke rounded-3xl p-4 sm:p-6 md:p-8 shadow-2xl flex flex-col gap-6 min-w-0 h-auto"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stroke pb-5 min-w-0">
        <div className="flex flex-col gap-1 min-w-0">
          <h2 className="font-display italic text-3xl text-text-primary break-words whitespace-normal">
            Your ATS-Readiness Assessment
          </h2>
          <p className="font-body text-body-md text-muted break-words whitespace-normal">
            Weighted audit across parsing safety, structure, readability, and
            Pakistani industry keywords
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            role="status"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border ${
              ats.badgeVariant === 'success'
                ? 'bg-emerald-950/60 text-emerald-300 border-emerald-700/60'
                : ats.badgeVariant === 'warning'
                ? 'bg-amber-950/60 text-amber-300 border-amber-700/60'
                : 'bg-rose-950/60 text-rose-300 border-rose-700/60'
            }`}
          >
            <span
              className="material-symbols-outlined text-body-md"
              aria-hidden="true"
            >
              {ats.badgeVariant === 'success' ? 'check_circle' : 'warning'}
            </span>
            <span className="font-body text-label-md">{ats.badgeLabel}</span>
          </span>

          <button
            type="button"
            data-pdf-ignore="true"
            onClick={onDownloadPdf}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-text-primary hover:opacity-90 text-bg font-body text-label-md transition-opacity duration-150 cursor-pointer shadow-sm"
          >
            <span
              className="material-symbols-outlined text-body-md"
              aria-hidden="true"
            >
              {isSignedIn ? 'download' : 'lock'}
            </span>
            <span>Download PDF Report</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Circular Score Ring + Counter */}
        <div className="lg:col-span-4 flex flex-col items-center justify-center gap-3 p-6 bg-bg rounded-2xl border border-stroke">
          <div className="relative w-40 h-40 flex items-center justify-center">
            <svg
              className="w-40 h-40 -rotate-90"
              viewBox="0 0 120 120"
              aria-hidden="true"
            >
              <circle
                cx="60"
                cy="60"
                r="50"
                fill="none"
                className="stroke-stroke"
                strokeWidth="10"
              />
              <motion.circle
                key={`ring-${ats.overallScore}`}
                data-pdf-ring-offset={targetOffset}
                cx="60"
                cy="60"
                r="50"
                fill="none"
                className={
                  isHealthyScore ? 'stroke-[#89AACC]' : 'stroke-amber-400'
                }
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset: targetOffset }}
                transition={{ duration: 1.15, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span
                data-pdf-score-value={ats.overallScore}
                className="font-display italic text-5xl text-text-primary tabular-nums"
              >
                {displayScore}
              </span>
              <span className="font-body text-label-md text-muted tabular-nums">
                out of 100
              </span>
            </div>
          </div>
          <p className="font-body text-body-sm text-muted text-center leading-relaxed break-words whitespace-normal w-full">
            {ats.summary}
          </p>
        </div>

        {/* 4 Sub-score Bars (animated on scroll) */}
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5 min-w-0">
          {ats.subScores.map((sub, idx) => {
            const isPass = sub.status === 'Pass';
            return (
              <motion.div
                key={`${sub.name}-${ats.overallScore}`}
                whileHover={{ y: -3 }}
                transition={{ duration: 0.18, ease: 'easeOut' }}
                className="bg-bg border border-stroke hover:border-[#89AACC]/60 rounded-2xl p-4 sm:p-5 flex flex-col gap-3 min-w-0 h-auto transition-colors duration-200"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
                  <span className="font-headline text-headline-sm text-text-primary min-w-0 break-words whitespace-normal">
                    {sub.name}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border ${
                      isPass
                        ? 'bg-emerald-950/60 text-emerald-300 border-emerald-700/60'
                        : 'bg-amber-950/60 text-amber-300 border-amber-700/60'
                    }`}
                  >
                    <span
                      className="material-symbols-outlined text-body-sm"
                      aria-hidden="true"
                    >
                      {isPass ? 'check_circle' : 'warning'}
                    </span>
                    <span className="font-body text-label-md">
                      {sub.status}
                    </span>
                  </span>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div className="flex-1 h-2.5 rounded-full bg-stroke overflow-hidden">
                    <motion.div
                      data-pdf-bar-fill={sub.score}
                      data-pdf-bar-color={isPass ? '#89AACC' : '#f59e0b'}
                      className={`h-full rounded-full ${
                        isPass ? 'accent-gradient' : 'bg-amber-500'
                      }`}
                      initial={{ width: 0 }}
                      whileInView={{ width: `${sub.score}%` }}
                      viewport={{ once: true, amount: 0.2 }}
                      transition={{
                        duration: 0.8,
                        delay: idx * 0.08,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                    />
                  </div>
                  <span
                    className={`font-body text-label-lg tabular-nums ${
                      isPass ? 'text-text-primary' : 'text-amber-300'
                    }`}
                  >
                    {sub.score}%
                  </span>
                </div>

                <p className="font-body text-body-sm text-muted min-w-0 break-words whitespace-normal">
                  {sub.note}
                </p>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* AI Accuracy Feedback Bar (Guide Section 12.4) */}
      <div
        data-pdf-ignore="true"
        className="pt-4 border-t border-stroke flex flex-wrap items-center justify-between gap-3"
      >
        <p className="font-body text-body-sm text-muted">
          {feedbackSent
            ? 'Thank you! Your feedback helps us measure and improve AI accuracy.'
            : 'Was this ATS audit accurate and helpful?'}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={feedbackSubmitting || feedbackSent !== null}
            onClick={() => handleFeedback(true)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border font-body text-label-md transition-colors cursor-pointer ${
              feedbackSent === 'yes'
                ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-300'
                : 'bg-bg border-stroke text-text-primary hover:border-[#89AACC] disabled:opacity-50'
            }`}
          >
            <span className="material-symbols-outlined text-body-sm">thumb_up</span>
            <span>Yes, accurate</span>
          </button>
          <button
            type="button"
            disabled={feedbackSubmitting || feedbackSent !== null}
            onClick={() => handleFeedback(false)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border font-body text-label-md transition-colors cursor-pointer ${
              feedbackSent === 'no'
                ? 'bg-rose-950/60 border-rose-700/60 text-rose-300'
                : 'bg-bg border-stroke text-text-primary hover:border-rose-500/60 disabled:opacity-50'
            }`}
          >
            <span className="material-symbols-outlined text-body-sm">thumb_down</span>
            <span>Needs work</span>
          </button>
        </div>
      </div>
    </section>
  );
}
