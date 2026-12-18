'use client';

import React from 'react';
import { motion } from 'framer-motion';

const TRUSTED_INSTITUTIONS = [
  { name: 'Systems Limited', tag: 'IT & Cloud' },
  { name: 'Arbisoft', tag: 'Software' },
  { name: 'SUPARCO', tag: 'Space & Robotics' },
  { name: 'NESPAK', tag: 'Engineering' },
  { name: 'AKUH', tag: 'Healthcare' },
  { name: 'State Bank of Pakistan', tag: 'Central Bank' },
  { name: 'Meezan Bank', tag: 'FinTech' },
  { name: 'NUST', tag: 'Academia & R&D' },
  { name: 'LUMS', tag: 'Academia' },
  { name: 'NCAI', tag: 'AI Research' },
  { name: 'Jazz', tag: 'Telecom' },
  { name: 'Nestlé Pakistan', tag: 'FMCG' },
  { name: 'Descon', tag: 'EPC & Energy' },
] as const;

export default function TrustStrip() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.15 }}
      aria-label="Aligned with leading Pakistani employers and institutions"
      className="bg-white border border-editorial-line rounded-[20px] sm:rounded-[24px] px-4 py-4 sm:px-6 sm:py-5 shadow-xs"
    >
      <div className="flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="font-body text-label-md uppercase tracking-wider text-editorial-muted">
            Benchmarked against hiring standards across leading Pakistani employers &amp; institutions
          </span>
          <span className="inline-flex items-center gap-1.5 font-body text-label-sm text-editorial-muted">
            <span className="w-1.5 h-1.5 rounded-full bg-editorial-accent" aria-hidden="true" />
            100+ Verified Role Benchmarks
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {TRUSTED_INSTITUTIONS.map((inst) => (
            <div
              key={inst.name}
              className="group inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-editorial-canvas border border-editorial-line text-editorial-muted hover:border-editorial-ink/30 hover:bg-white transition-all duration-200"
            >
              <span
                className="w-2 h-2 rounded-full bg-editorial-muted/40 group-hover:bg-editorial-accent transition-colors"
                aria-hidden="true"
              />
              <span className="font-display text-label-md text-editorial-ink tracking-tight">
                {inst.name}
              </span>
              <span className="hidden sm:inline font-body text-label-sm text-editorial-muted">
                {inst.tag}
              </span>
            </div>
          ))}
        </div>
      </div>
    </motion.section>
  );
}
