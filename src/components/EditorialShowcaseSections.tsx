'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import HlsBackgroundVideo from '@/components/HlsBackgroundVideo';

gsap.registerPlugin(ScrollTrigger);

interface EditorialShowcaseProps {
  onJumpToUpload: () => void;
  onJumpToJobs: () => void;
}

const BENTO_CAPABILITIES = [
  {
    id: 'ats-rubric',
    title: '100-Point ATS Audit',
    subtitle: 'Quantified Impact · Skills Alignment · Clarity · Formatting',
    metric: '30 / 30 / 20 / 20',
    span: 'md:col-span-7',
    aspect: 'aspect-[16/10]',
    tag: 'Core Engine',
    gradient: 'from-[#1a2230] via-[#12161f] to-[#0d1016]',
  },
  {
    id: 'weakness-evidence',
    title: 'Quoted CV Evidence',
    subtitle: 'Zero-hallucination verbatim quotes & rewrite prompts',
    metric: 'Verbatim Grounded',
    span: 'md:col-span-5',
    aspect: 'aspect-[4/3] md:aspect-auto md:h-full',
    tag: 'Diagnostics',
    gradient: 'from-[#1b242c] via-[#13171d] to-[#0e1116]',
  },
  {
    id: 'licensing-checks',
    title: 'PEC & PMDC Licensing',
    subtitle: 'Deterministic Pakistani engineering & medical eligibility',
    metric: 'Local Rules',
    span: 'md:col-span-5',
    aspect: 'aspect-[4/3] md:aspect-auto md:h-full',
    tag: 'Compliance',
    gradient: 'from-[#1f2029] via-[#14151b] to-[#0d0e12]',
  },
  {
    id: 'job-matcher',
    title: 'Pakistan Job Matching',
    subtitle: 'PostgreSQL catalog across Lahore, Islamabad & Karachi',
    metric: '24 Sectors',
    span: 'md:col-span-7',
    aspect: 'aspect-[16/10]',
    tag: 'Matching',
    gradient: 'from-[#16222c] via-[#11171e] to-[#0b0f14]',
  },
] as const;

const PIPELINE_JOURNAL = [
  {
    step: '01',
    title: 'Multimodal PDF & DOCX Extraction with Magic-Byte Safety',
    readTime: 'Step 1 · Validation',
    date: 'Node.js Runtime',
  },
  {
    step: '02',
    title: 'Zero-Hallucination Gemini JSON Schema & Fallback Chain',
    readTime: 'Step 2 · AI Pipeline',
    date: 'prompts.ts',
  },
  {
    step: '03',
    title: 'SHA-256 Analysis Caching & Per-User Daily Rate Limits',
    readTime: 'Step 3 · Cost Control',
    date: 'PostgreSQL',
  },
  {
    step: '04',
    title: 'Owner-Scoped Saved Reports, PDF Export & Score Trends',
    readTime: 'Step 4 · Persistence',
    date: 'Insights',
  },
] as const;

const EXPLORATION_ITEMS = [
  {
    title: 'ATS Score Ring & Rubric',
    category: 'Diagnostics UI',
    detail: 'Animated circular SVG gauge + 4 independent rubric bars.',
    rotate: '-rotate-2',
    col: 'left',
  },
  {
    title: 'Verbatim Weakness Cards',
    category: 'Grounding',
    detail: 'Exact CV quotes paired with measurable rewrite templates.',
    rotate: 'rotate-2',
    col: 'right',
  },
  {
    title: 'Sector & City Filters',
    category: 'Job Catalog',
    detail: 'Filter verified roles across 24 Pakistani industries.',
    rotate: 'rotate-1',
    col: 'left',
  },
  {
    title: 'Progress Trend Chart',
    category: 'Insights',
    detail: 'Track ATS improvements across saved CV revisions.',
    rotate: '-rotate-2',
    col: 'right',
  },
  {
    title: 'PDF Audit Export',
    category: 'Reporting',
    detail: 'One-click executive PDF report for mentors and applications.',
    rotate: '-rotate-1',
    col: 'left',
  },
  {
    title: 'Accuracy Feedback Loop',
    category: 'Evaluation',
    detail: 'Inline "Was this accurate?" telemetry persisted to PostgreSQL.',
    rotate: 'rotate-2',
    col: 'right',
  },
] as const;

export function EditorialCapabilitiesAndJournal({
  onJumpToUpload,
  onJumpToJobs,
}: EditorialShowcaseProps) {
  const explorationsRef = useRef<HTMLElement | null>(null);
  const pinnedContentRef = useRef<HTMLDivElement | null>(null);
  const leftColRef = useRef<HTMLDivElement | null>(null);
  const rightColRef = useRef<HTMLDivElement | null>(null);
  const [lightboxItem, setLightboxItem] = useState<
    (typeof EXPLORATION_ITEMS)[number] | null
  >(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (explorationsRef.current && pinnedContentRef.current) {
        ScrollTrigger.create({
          trigger: explorationsRef.current,
          start: 'top top',
          end: 'bottom bottom',
          pin: pinnedContentRef.current,
          pinSpacing: false,
        });
      }

      if (leftColRef.current && explorationsRef.current) {
        gsap.to(leftColRef.current, {
          y: -140,
          ease: 'none',
          scrollTrigger: {
            trigger: explorationsRef.current,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        });
      }

      if (rightColRef.current && explorationsRef.current) {
        gsap.to(rightColRef.current, {
          y: 120,
          ease: 'none',
          scrollTrigger: {
            trigger: explorationsRef.current,
            start: 'top bottom',
            end: 'bottom top',
            scrub: true,
          },
        });
      }
    });

    return () => ctx.revert();
  }, []);

  const leftItems = EXPLORATION_ITEMS.filter((i) => i.col === 'left');
  const rightItems = EXPLORATION_ITEMS.filter((i) => i.col === 'right');

  return (
    <>
      {/* Section 3: Selected Capabilities (Bento Grid) */}
      <section id="works" className="bg-bg py-12 md:py-16">
        <div className="max-w-[1200px] mx-auto px-6 md:px-10 lg:px-16">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: [0.25, 0.1, 0.25, 1] }}
            viewport={{ once: true, margin: '-100px' }}
            className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10"
          >
            <div>
              <div className="flex items-center gap-3 mb-3">
                <span className="w-8 h-px bg-stroke" aria-hidden="true" />
                <span className="text-xs text-muted uppercase tracking-[0.3em]">
                  Platform Capabilities
                </span>
              </div>
              <h2 className="text-3xl md:text-5xl font-body font-light tracking-tight text-text-primary">
                Featured <span className="font-display italic">modules</span>
              </h2>
              <p className="text-sm md:text-base text-muted mt-2 max-w-md">
                Engineered around real Pakistani hiring standards — from ATS parsing to licensing compliance.
              </p>
            </div>

            <button
              type="button"
              onClick={onJumpToUpload}
              className="hidden md:inline-flex group relative rounded-full p-[1.5px] cursor-pointer"
            >
              <span className="absolute inset-0 rounded-full accent-gradient opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              <span className="relative inline-flex items-center gap-2 rounded-full bg-surface border border-stroke group-hover:border-transparent px-5 py-2.5 text-sm text-text-primary">
                <span>Try CV Audit</span>
                <span aria-hidden="true">→</span>
              </span>
            </button>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 md:gap-6">
            {BENTO_CAPABILITIES.map((card) => (
              <div
                key={card.id}
                onClick={card.id === 'job-matcher' ? onJumpToJobs : onJumpToUpload}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (card.id === 'job-matcher') onJumpToJobs();
                    else onJumpToUpload();
                  }
                }}
                className={`group relative overflow-hidden bg-surface border border-stroke rounded-3xl cursor-pointer ${card.span} ${card.aspect} min-h-[240px]`}
              >
                <div
                  className={`absolute inset-0 bg-gradient-to-br ${card.gradient} transition-transform duration-500 group-hover:scale-105`}
                />
                {/* Halftone overlay */}
                <div
                  className="absolute inset-0 opacity-20 mix-blend-multiply pointer-events-none"
                  style={{
                    backgroundImage:
                      'radial-gradient(circle, #000 1px, transparent 1px)',
                    backgroundSize: '4px 4px',
                  }}
                />
                {/* Default card content */}
                <div className="relative z-10 h-full p-6 md:p-8 flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[11px] uppercase tracking-[0.25em] text-muted border border-stroke rounded-full px-3 py-1 bg-bg/60">
                      {card.tag}
                    </span>
                    <span className="font-mono text-xs text-[#89AACC]">
                      {card.metric}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-2xl md:text-3xl font-display italic text-text-primary">
                      {card.title}
                    </h3>
                    <p className="text-xs md:text-sm text-muted mt-1.5 max-w-md">
                      {card.subtitle}
                    </p>
                  </div>
                </div>

                {/* Hover blur + animated gradient pill */}
                <div className="absolute inset-0 z-20 bg-bg/70 opacity-0 group-hover:opacity-100 backdrop-blur-lg transition-all duration-300 flex items-center justify-center p-6">
                  <div className="relative rounded-full p-[2px] accent-gradient-animated shadow-xl">
                    <div className="rounded-full bg-text-primary text-bg px-5 py-2 text-sm font-medium">
                      Explore —{' '}
                      <span className="font-display italic">{card.title}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 4: AI Pipeline Journal */}
      <section id="journal" className="bg-bg py-16 md:py-24">
        <div className="max-w-[1200px] mx-auto px-6 md:px-10 lg:px-16">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, ease: [0.25, 0.1, 0.25, 1] }}
            viewport={{ once: true, margin: '-100px' }}
            className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10"
          >
            <div>
              <div className="flex items-center gap-3 mb-3">
                <span className="w-8 h-px bg-stroke" aria-hidden="true" />
                <span className="text-xs text-muted uppercase tracking-[0.3em]">
                  Architecture
                </span>
              </div>
              <h2 className="text-3xl md:text-5xl font-body font-light tracking-tight text-text-primary">
                Pipeline <span className="font-display italic">stages</span>
              </h2>
              <p className="text-sm md:text-base text-muted mt-2 max-w-md">
                How every uploaded CV moves from raw file bytes to verified insights.
              </p>
            </div>
            <Link
              href="/privacy"
              className="hidden md:inline-flex group relative rounded-full p-[1.5px]"
            >
              <span className="absolute inset-0 rounded-full accent-gradient opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              <span className="relative inline-flex items-center gap-2 rounded-full bg-surface border border-stroke group-hover:border-transparent px-5 py-2.5 text-sm text-text-primary">
                <span>Data Policy</span>
                <span aria-hidden="true">→</span>
              </span>
            </Link>
          </motion.div>

          <div className="flex flex-col gap-4">
            {PIPELINE_JOURNAL.map((entry) => (
              <div
                key={entry.step}
                onClick={onJumpToUpload}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onJumpToUpload();
                  }
                }}
                className="group flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6 p-4 sm:px-6 bg-surface/30 hover:bg-surface border border-stroke rounded-[40px] sm:rounded-full transition-colors duration-200 cursor-pointer"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span className="w-10 h-10 rounded-full bg-bg border border-stroke flex items-center justify-center font-mono text-xs text-[#89AACC] shrink-0">
                    {entry.step}
                  </span>
                  <span className="text-sm md:text-base text-text-primary font-normal truncate">
                    {entry.title}
                  </span>
                </div>
                <div className="flex items-center gap-4 text-xs text-muted shrink-0 pl-14 sm:pl-0">
                  <span>{entry.readTime}</span>
                  <span className="w-1 h-1 rounded-full bg-stroke" />
                  <span className="font-mono">{entry.date}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 5: Explorations (GSAP ScrollTrigger Parallax Gallery) */}
      <section
        ref={explorationsRef}
        id="explorations"
        className="relative min-h-[220vh] md:min-h-[240vh] bg-bg overflow-hidden py-16"
      >
        <div
          ref={pinnedContentRef}
          className="h-screen flex flex-col items-center justify-center text-center px-6 relative z-10 pointer-events-none"
        >
          <span className="text-xs text-muted uppercase tracking-[0.3em] mb-3">
            Explorations
          </span>
          <h2 className="text-4xl md:text-6xl lg:text-7xl font-body font-light tracking-tight text-text-primary">
            Visual <span className="font-display italic">playground</span>
          </h2>
          <p className="text-sm md:text-base text-muted mt-3 max-w-md">
            Click any diagnostic card to preview what CareerPilot AI generates for every CV.
          </p>
          <button
            type="button"
            onClick={onJumpToUpload}
            className="pointer-events-auto mt-6 inline-flex items-center gap-2 rounded-full bg-surface border border-stroke hover:border-[#89AACC] px-5 py-2.5 text-sm text-text-primary transition-colors cursor-pointer"
          >
            <span>Start Analysis</span>
            <span aria-hidden="true">↗</span>
          </button>
        </div>

        <div className="relative z-20 max-w-[1400px] mx-auto px-6 grid grid-cols-1 sm:grid-cols-2 gap-10 md:gap-40 -mt-[40vh] pb-24">
          <div ref={leftColRef} className="flex flex-col gap-16 md:gap-28 items-center">
            {leftItems.map((item) => (
              <button
                key={item.title}
                type="button"
                onClick={() => setLightboxItem(item)}
                className={`w-full max-w-[320px] aspect-square rounded-3xl bg-surface/90 border border-stroke hover:border-[#89AACC] p-6 flex flex-col justify-between text-left transition-all duration-300 shadow-2xl cursor-pointer ${item.rotate} hover:rotate-0`}
              >
                <span className="text-[11px] uppercase tracking-[0.25em] text-[#89AACC]">
                  {item.category}
                </span>
                <div>
                  <h3 className="text-2xl font-display italic text-text-primary">
                    {item.title}
                  </h3>
                  <p className="text-xs text-muted mt-2 leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              </button>
            ))}
          </div>

          <div
            ref={rightColRef}
            className="flex flex-col gap-16 md:gap-28 items-center sm:pt-32"
          >
            {rightItems.map((item) => (
              <button
                key={item.title}
                type="button"
                onClick={() => setLightboxItem(item)}
                className={`w-full max-w-[320px] aspect-square rounded-3xl bg-surface/90 border border-stroke hover:border-[#89AACC] p-6 flex flex-col justify-between text-left transition-all duration-300 shadow-2xl cursor-pointer ${item.rotate} hover:rotate-0`}
              >
                <span className="text-[11px] uppercase tracking-[0.25em] text-[#89AACC]">
                  {item.category}
                </span>
                <div>
                  <h3 className="text-2xl font-display italic text-text-primary">
                    {item.title}
                  </h3>
                  <p className="text-xs text-muted mt-2 leading-relaxed">
                    {item.detail}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {lightboxItem && (
          <div
            className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-6"
            onClick={() => setLightboxItem(null)}
            role="dialog"
            aria-modal="true"
          >
            <div
              className="max-w-md w-full bg-surface border border-stroke rounded-3xl p-8 flex flex-col gap-4"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="text-xs uppercase tracking-[0.25em] text-[#89AACC]">
                {lightboxItem.category}
              </span>
              <h3 className="text-3xl font-display italic text-text-primary">
                {lightboxItem.title}
              </h3>
              <p className="text-sm text-muted leading-relaxed">
                {lightboxItem.detail}
              </p>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setLightboxItem(null)}
                  className="px-4 py-2 rounded-full border border-stroke text-xs text-muted hover:text-text-primary cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLightboxItem(null);
                    onJumpToUpload();
                  }}
                  className="px-5 py-2 rounded-full bg-text-primary text-bg text-xs font-medium cursor-pointer"
                >
                  Try Live
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Section 6: Stats */}
      <section className="bg-bg py-16 md:py-24 border-t border-stroke">
        <div className="max-w-[1200px] mx-auto px-6 md:px-10 lg:px-16 grid grid-cols-1 sm:grid-cols-3 gap-10 text-center">
          <div>
            <p className="text-5xl md:text-6xl font-display italic text-text-primary">
              100+
            </p>
            <p className="text-xs text-muted uppercase tracking-[0.25em] mt-2">
              Verified Benchmarks
            </p>
          </div>
          <div>
            <p className="text-5xl md:text-6xl font-display italic text-text-primary">
              24
            </p>
            <p className="text-xs text-muted uppercase tracking-[0.25em] mt-2">
              Pakistani Sectors
            </p>
          </div>
          <div>
            <p className="text-5xl md:text-6xl font-display italic text-text-primary">
              100-Pt
            </p>
            <p className="text-xs text-muted uppercase tracking-[0.25em] mt-2">
              Transparent Rubric
            </p>
          </div>
        </div>
      </section>
    </>
  );
}

export function EditorialFooter({
  onJumpToUpload,
}: {
  onJumpToUpload: () => void;
}) {
  const marqueeRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (marqueeRef.current) {
        gsap.to(marqueeRef.current, {
          xPercent: -50,
          duration: 40,
          ease: 'none',
          repeat: -1,
        });
      }
    });
    return () => ctx.revert();
  }, []);

  const marqueeText = Array.from({ length: 10 })
    .map(() => 'BUILT FOR PAKISTAN’S WORKFORCE • ')
    .join('');

  return (
    <footer
      id="contact"
      className="relative bg-bg pt-16 md:pt-20 pb-8 md:pb-12 overflow-hidden border-t border-stroke"
    >
      <HlsBackgroundVideo flipped />
      <div className="absolute inset-0 bg-black/65 pointer-events-none" />

      <div className="relative z-10 flex flex-col gap-12">
        {/* GSAP Marquee */}
        <div className="w-full overflow-hidden whitespace-nowrap border-y border-white/10 py-4">
          <div
            ref={marqueeRef}
            className="inline-block text-3xl md:text-5xl font-display italic text-text-primary/80 tracking-tight"
          >
            <span>{marqueeText}</span>
            <span>{marqueeText}</span>
          </div>
        </div>

        {/* Center CTA */}
        <div className="max-w-2xl mx-auto px-6 text-center flex flex-col items-center gap-5">
          <span className="text-xs text-muted uppercase tracking-[0.3em]">
            Ready to audit your CV?
          </span>
          <h2 className="text-3xl md:text-5xl font-body font-light text-text-primary">
            Start with <span className="font-display italic">evidence</span>
          </h2>
          <button
            type="button"
            onClick={onJumpToUpload}
            className="group relative inline-flex rounded-full p-[2px] cursor-pointer hover:scale-105 transition-transform"
          >
            <span className="absolute inset-0 rounded-full accent-gradient opacity-80 group-hover:opacity-100 transition-opacity" />
            <span className="relative inline-flex items-center gap-2 rounded-full bg-bg px-7 py-3.5 text-sm text-text-primary">
              <span>Upload CV Now</span>
              <span aria-hidden="true">↗</span>
            </span>
          </button>
        </div>

        {/* Footer Bar */}
        <div className="max-w-[1200px] w-full mx-auto px-6 pt-8 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs text-muted">
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/privacy" className="hover:text-text-primary transition-colors">
              Privacy &amp; Data Use
            </Link>
            <Link href="/profile" className="hover:text-text-primary transition-colors">
              Profile &amp; Insights
            </Link>
            <a
              href="https://github.com/Ubaid-dev-tech/Careerpilot-ai"
              target="_blank"
              rel="noreferrer"
              className="hover:text-text-primary transition-colors"
            >
              GitHub
            </a>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Available across Lahore · Islamabad · Karachi</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
