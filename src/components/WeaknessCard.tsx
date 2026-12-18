'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import type { WeaknessFinding } from '@/types/careerpilot';

function getImpactIcon(impact: WeaknessFinding['impact']) {
  if (impact === 'High Impact') return 'warning';
  if (impact === 'Formatting Risk') return 'table_rows';
  return 'edit_note';
}

interface WeaknessCardProps {
  weakness: WeaknessFinding;
}

export default function WeaknessCard({ weakness }: WeaknessCardProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyTip = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(weakness.improvement);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = weakness.improvement;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <motion.article
      data-pdf-card
      whileHover={{ y: -3 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      className="bg-white border border-editorial-line hover:border-editorial-accent/60 rounded-[20px] p-4 sm:p-6 flex flex-col gap-4 min-w-0 h-auto shadow-xs hover:shadow-md transition-colors duration-200"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 min-w-0">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-editorial-ink text-white font-body text-label-md break-words whitespace-normal">
            {weakness.category}
          </span>
          <h3 className="font-display text-headline-sm font-semibold text-editorial-ink min-w-0 break-words whitespace-normal">
            {weakness.title}
          </h3>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 whitespace-nowrap">
          <span
            className="material-symbols-outlined text-body-md text-amber-600"
            aria-hidden="true"
          >
            {getImpactIcon(weakness.impact)}
          </span>
          <span className="font-body text-label-md">{weakness.impact}</span>
        </span>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Distinct left-bordered monospace/quote callout box */}
        <div className="bg-editorial-canvas border border-editorial-line border-l-4 border-l-editorial-accent rounded-r-xl p-4 flex flex-col gap-2">
          <div className="flex items-center gap-1.5">
            <span
              className="material-symbols-outlined text-body-md text-editorial-muted"
              aria-hidden="true"
            >
              format_quote
            </span>
            <span className="font-body text-label-md uppercase tracking-wide text-editorial-muted">
              Evidence Quoted from CV
            </span>
          </div>
          <blockquote className="font-mono text-mono-sm text-editorial-ink leading-relaxed min-w-0 break-words whitespace-normal">
            {weakness.evidence}
          </blockquote>
        </div>

        {/* Actionable Improvement Tip with Copy Button */}
        <div className="bg-editorial-accent/5 border border-editorial-accent/20 rounded-xl p-4 flex flex-col justify-between gap-3">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-body text-label-md uppercase tracking-wide text-editorial-accent">
                Actionable Improvement Tip
              </span>
              <button
                type="button"
                data-pdf-ignore="true"
                onClick={handleCopyTip}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-body text-label-sm font-medium border shadow-xs transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-editorial-accent active:scale-[0.98] ${
                  copied
                    ? 'bg-editorial-accent text-white border-editorial-accent'
                    : 'bg-white text-[#0F172A] border-slate-300 hover:border-[#10B981] hover:bg-slate-50 hover:text-emerald-700 active:bg-slate-100'
                }`}
              >
                <span
                  className="material-symbols-outlined text-body-sm"
                  aria-hidden="true"
                >
                  {copied ? 'check' : 'content_copy'}
                </span>
                <span>{copied ? 'Copied!' : 'Copy Suggestion'}</span>
              </button>
            </div>
            <p className="font-body text-body-md text-emerald-950 leading-relaxed min-w-0 break-words whitespace-normal">
              {weakness.improvement}
            </p>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
