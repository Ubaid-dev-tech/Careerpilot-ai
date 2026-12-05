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
      className="bg-white/80 backdrop-blur-sm border border-slate-200/90 rounded-xl px-6 py-5 shadow-sm"
    >
      <div className="flex flex-col gap-3.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="font-body text-label-md uppercase tracking-wider text-slate-500">
            Calibrated for hiring standards across leading Pakistani employers &amp; institutions
          </span>
          <span className="inline-flex items-center gap-1.5 font-body text-label-sm text-slate-500">
            <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" aria-hidden="true" />
            100+ Verified Role Benchmarks
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {TRUSTED_INSTITUTIONS.map((inst) => (
            <div
              key={inst.name}
              className="group inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#F8FAFC] border border-slate-200/80 text-slate-600 grayscale opacity-80 hover:opacity-100 hover:grayscale-0 hover:border-slate-300 hover:bg-white transition-all duration-200"
            >
              <span
                className="w-2 h-2 rounded-sm bg-slate-400 group-hover:bg-[#0F172A] transition-colors"
                aria-hidden="true"
              />
              <span className="font-headline text-label-md text-slate-700 group-hover:text-[#0F172A] tracking-tight">
                {inst.name}
              </span>
              <span className="hidden sm:inline font-body text-label-sm text-slate-400">
                {inst.tag}
              </span>
            </div>
          ))}
        </div>
      </div>
    </motion.section>
  );
}
