'use client';

import React from 'react';
import { motion } from 'framer-motion';

export type AnalysisStage = 0 | 1 | 2;

const STEPS: Array<{ label: string; detail: string; icon: string }> = [
  {
    label: 'Parsing PDF structure...',
    detail: 'Extracting sections, education, projects, and normalized technical skills',
    icon: 'description',
  },
  {
    label: 'Auditing ATS readiness...',
    detail: 'Evaluating formatting safety, keyword density, and quoted CV evidence',
    icon: 'fact_check',
  },
  {
    label: 'Checking PEC/PMDC gates & matching 45+ Pakistani jobs...',
    detail: 'Scoring eligibility across Lahore, Islamabad, Karachi, and remote roles',
    icon: 'work_history',
  },
];

interface AnalysisLoadingStateProps {
  stage: AnalysisStage;
  fileName: string;
}

export default function AnalysisLoadingState({
  stage,
  fileName,
}: AnalysisLoadingStateProps) {
  const progressPercent = stage === 0 ? 32 : stage === 1 ? 66 : 92;

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.25 }}
      aria-live="polite"
      aria-busy="true"
      className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 md:p-8 shadow-sm flex flex-col gap-6 min-w-0 overflow-hidden"
    >
      {/* Header & Progress Bar */}
      <div className="flex flex-col gap-3 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3 min-w-0">
          <div className="flex items-center gap-3 min-w-0 flex-1 basis-full sm:basis-auto">
            <div className="w-10 h-10 rounded-lg bg-[#0F172A] text-white flex items-center justify-center shrink-0">
              <motion.span
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 2.2, ease: 'linear' }}
                className="material-symbols-outlined text-headline-sm text-[#10B981]"
                aria-hidden="true"
              >
                sync
              </motion.span>
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <h2 className="font-headline text-headline-sm text-[#0F172A] break-words whitespace-normal">
                Running CareerPilot AI Diagnostics
              </h2>
              <p className="font-mono text-mono-sm text-slate-500 truncate w-full max-w-full sm:max-w-md">
                {fileName}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-body text-label-md tabular-nums shrink-0">
            <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
            Step {stage + 1} of {STEPS.length}
          </span>
        </div>

        <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-[#0F172A] to-[#10B981]"
            initial={{ width: '15%' }}
            animate={{ width: `${progressPercent}%` }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
          />
        </div>
      </div>

      {/* Multi-step Indicator */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {STEPS.map((step, index) => {
          const isDone = index < stage;
          const isActive = index === stage;

          return (
            <div
              key={step.label}
              className={`rounded-lg border p-4 flex items-start gap-3 transition-colors duration-200 ${
                isActive
                  ? 'bg-[#F8FAFC] border-[#10B981] shadow-sm'
                  : isDone
                  ? 'bg-emerald-50/40 border-emerald-200'
                  : 'bg-slate-50/60 border-slate-200/80 opacity-60'
              }`}
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                  isDone
                    ? 'bg-[#10B981] text-white'
                    : isActive
                    ? 'bg-[#0F172A] text-[#10B981]'
                    : 'bg-slate-200 text-slate-500'
                }`}
              >
                <span
                  className={`material-symbols-outlined text-body-lg ${
                    isActive ? 'animate-pulse' : ''
                  }`}
                  aria-hidden="true"
                >
                  {isDone ? 'check' : step.icon}
                </span>
              </div>
              <div className="flex flex-col gap-1 min-w-0 flex-1">
                <span
                  className={`font-headline text-label-lg leading-snug break-words whitespace-normal ${
                    isActive || isDone ? 'text-[#0F172A]' : 'text-slate-500'
                  }`}
                >
                  {step.label}
                </span>
                <span className="font-body text-body-sm text-slate-500 break-words whitespace-normal">
                  {step.detail}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Skeleton Shimmer Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
        <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-6 flex flex-col items-center gap-4 animate-pulse">
          <div className="w-32 h-32 rounded-full border-8 border-slate-200 bg-slate-100" />
          <div className="h-3 w-40 rounded bg-slate-200" />
          <div className="h-3 w-28 rounded bg-slate-200" />
        </div>
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4 animate-pulse">
          {[0, 1, 2, 3].map((item) => (
            <div
              key={item}
              className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-5 flex flex-col gap-3"
            >
              <div className="flex justify-between items-center">
                <div className="h-4 w-28 rounded bg-slate-200" />
                <div className="h-5 w-14 rounded-full bg-slate-200" />
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-200" />
              <div className="h-3 w-4/5 rounded bg-slate-200" />
            </div>
          ))}
        </div>
      </div>
    </motion.section>
  );
}
