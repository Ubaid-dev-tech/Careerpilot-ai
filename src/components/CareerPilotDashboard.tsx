'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { AnimatePresence, motion } from 'framer-motion';
import type {
  ATSAnalysisResult,
  JobRecommendation,
  StructuredCV,
} from '@/types/careerpilot';
import { exportReportPdf } from '@/lib/exportReportPdf';
import TrustStrip from '@/components/TrustStrip';
import AnalysisLoadingState, {
  type AnalysisStage,
} from '@/components/AnalysisLoadingState';
import ATSScoreSection from '@/components/ATSScoreSection';
import WeaknessCard from '@/components/WeaknessCard';
import JobMatchCard from '@/components/JobMatchCard';
import AuthModal from '@/components/AuthModal';
import SignOutModal from '@/components/SignOutModal';
import MyReportsDrawer, {
  type SavedReportRecord,
} from '@/components/MyReportsDrawer';
import CareerPilotFooter from '@/components/CareerPilotFooter';

const ALL_RELEVANT_SECTORS = 'All Matched Sectors';
const ALL_DATABASE_SECTORS = 'All Database Sectors';

const SECTOR_FILTERS = [
  'All Sectors',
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

const CITY_FILTERS = [
  'All Cities',
  'Lahore',
  'Islamabad',
  'Karachi',
  'Faisalabad',
  'Remote',
] as const;

const PENDING_REPORT_STORAGE_KEY = 'careerpilot_pending_report_v1';

interface PersistedReportState {
  fileName: string;
  ats: ATSAnalysisResult;
  profile: StructuredCV | null;
  jobs: JobRecommendation[];
  hasLiveResult: boolean;
  statusText: string;
}

function hasMissingKeyCVSections(cv: StructuredCV | null | undefined): boolean {
  if (!cv) return false;
  return (
    (cv.education?.length ?? 0) === 0 &&
    (cv.skills?.length ?? 0) === 0 &&
    (!cv.experience_years || cv.experience_years <= 0) &&
    (cv.projects?.length ?? 0) === 0
  );
}

export default function CareerPilotDashboard() {
  const { data: session, status: sessionStatus } = useSession();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scoreSectionRef = useRef<HTMLElement | null>(null);
  const uploadSectionRef = useRef<HTMLElement | null>(null);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'signup'>('login');
  const [authInitialError, setAuthInitialError] = useState<string | null>(null);
  const [authInitialInfo, setAuthInitialInfo] = useState<string | null>(null);
  const [signOutModalOpen, setSignOutModalOpen] = useState(false);
  const [reportsDrawerOpen, setReportsDrawerOpen] = useState(false);
  const [savedReports, setSavedReports] = useState<SavedReportRecord[]>([]);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportSavedNotice, setReportSavedNotice] = useState(false);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [analysisStage, setAnalysisStage] = useState<AnalysisStage>(0);
  const [statusText, setStatusText] = useState<string>(
    'Upload a PDF or DOCX CV to start your ATS audit and job match.'
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [validationNotice, setValidationNotice] = useState<string | null>(null);

  const [profile, setProfile] = useState<StructuredCV | null>(null);
  const [ats, setAts] = useState<ATSAnalysisResult | null>(null);
  const [jobs, setJobs] = useState<JobRecommendation[]>([]);
  const [hasLiveResult, setHasLiveResult] = useState(false);
  const [selectedSector, setSelectedSector] = useState<string>(ALL_RELEVANT_SECTORS);
  const [showAllDatabaseSectors, setShowAllDatabaseSectors] = useState(false);
  const [selectedCity, setSelectedCity] = useState<string>('All Cities');
  const [showAllJobs, setShowAllJobs] = useState(false);

  const fetchSavedReports = useCallback(async () => {
    if (!session?.user?.email) return;
    setReportsLoading(true);
    try {
      const res = await fetch('/api/reports');
      if (res.ok) {
        const data = await res.json();
        setSavedReports(data.reports || []);
      }
    } catch {
      // ignore background fetch error
    } finally {
      setReportsLoading(false);
    }
  }, [session?.user?.email]);

  useEffect(() => {
    if (reportsDrawerOpen && session?.user?.email) {
      fetchSavedReports();
    }
  }, [reportsDrawerOpen, session?.user?.email, fetchSavedReports]);

  const handleLoadSavedReport = (report: SavedReportRecord) => {
    if (report.analysis_json?.ats) {
      setAts(report.analysis_json.ats);
    }
    if (report.analysis_json?.jobs) {
      setJobs(report.analysis_json.jobs);
    }
    if (report.analysis_json?.profile !== undefined) {
      setProfile(report.analysis_json.profile);
    }
    setSelectedFileName(report.cv_filename);
    setHasLiveResult(true);
    setReportSavedNotice(true);
    setStatusText(`Loaded saved report for ${report.cv_filename}`);
    setTimeout(() => {
      scoreSectionRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 100);
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.sessionStorage.getItem(PENDING_REPORT_STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as PersistedReportState;
        if (saved?.ats && Array.isArray(saved?.jobs) && saved.hasLiveResult) {
          setSelectedFileName(saved.fileName || 'Uploaded_CV.pdf');
          setAts(saved.ats);
          setProfile(saved.profile ?? null);
          setJobs(saved.jobs);
          setHasLiveResult(true);
          if (saved.statusText) {
            setStatusText(saved.statusText);
          }
        }
      }
    } catch {
      // ignore corrupted sessionStorage state
    }

    const params = new URLSearchParams(window.location.search);
    const authError = params.get('authError');
    if (authError === 'NotRegistered') {
      setAuthModalMode('login');
      setAuthInitialError('You have not registered yet. Please sign up first.');
      setAuthModalOpen(true);
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !hasLiveResult || !ats) return;
    try {
      const payload: PersistedReportState = {
        fileName: selectedFileName,
        ats,
        profile,
        jobs,
        hasLiveResult,
        statusText,
      };
      window.sessionStorage.setItem(
        PENDING_REPORT_STORAGE_KEY,
        JSON.stringify(payload)
      );
    } catch {
      // ignore storage quota errors
    }
  }, [hasLiveResult, selectedFileName, ats, profile, jobs, statusText]);

  useEffect(() => {
    if (!isProcessing || analysisStage !== 1) return;
    const timer = setTimeout(() => {
      setAnalysisStage(2);
    }, 1500);
    return () => clearTimeout(timer);
  }, [isProcessing, analysisStage]);

  const handleFileSelected = async (file: File | null | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    setValidationNotice(null);

    const lowerName = (file.name || '').toLowerCase();
    const mime = (file.type || '').toLowerCase();
    let isPdf =
      lowerName.endsWith('.pdf') ||
      mime === 'application/pdf' ||
      mime === 'application/x-pdf' ||
      mime === 'application/acrobat';
    let isDocx =
      lowerName.endsWith('.docx') ||
      mime ===
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

    // Mobile browsers/file pickers often omit extensions or send empty/octet-stream MIME types.
    // Sniff the first 4 magic bytes (%PDF for PDF, PK\x03\x04 for DOCX/ZIP).
    if (!isPdf && !isDocx && file.size >= 4) {
      try {
        const header = new Uint8Array(await file.slice(0, 4).arrayBuffer());
        if (
          header[0] === 0x25 &&
          header[1] === 0x50 &&
          header[2] === 0x44 &&
          header[3] === 0x46
        ) {
          isPdf = true;
        } else if (
          header[0] === 0x50 &&
          header[1] === 0x4b &&
          header[2] === 0x03 &&
          header[3] === 0x04
        ) {
          isDocx = true;
        }
      } catch {
        // ignore header read errors and fall through to validation notice
      }
    }

    if (!isPdf && !isDocx) {
      setSelectedFile(null);
      const msg = `"${file.name || 'Selected file'}" is not a supported format. Please upload a PDF (.pdf) or Word (.docx) CV file.`;
      setValidationNotice(msg);
      setStatusText('Unsupported file format — choose a .pdf or .docx file.');
      return;
    }

    const maxBytes = 5 * 1024 * 1024;
    if (file.size > maxBytes) {
      setSelectedFile(null);
      const sizeMb = (file.size / (1024 * 1024)).toFixed(1);
      const msg = `"${file.name}" is ${sizeMb} MB, which exceeds the 5 MB upload limit. Please compress your CV under 5 MB and try again.`;
      setValidationNotice(msg);
      setStatusText('File exceeds 5 MB limit — please upload a smaller file.');
      return;
    }

    setSelectedFile(file);
    setSelectedFileName(file.name);
    setStatusText('File ready — click Analyze My CV to run diagnostics');
  };

  const handleAnalyze = async () => {
    if (!selectedFile) {
      setErrorMsg('Please choose a PDF or DOCX CV file first.');
      return;
    }

    setErrorMsg(null);
    setIsProcessing(true);
    setAnalysisStage(0);
    setStatusText('Parsing PDF structure...');

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      const uploadRes = await fetch('/api/cv/upload', {
        method: 'POST',
        body: formData,
      });
      const uploadData = await uploadRes.json();

      if (!uploadRes.ok) {
        throw new Error(uploadData.error || 'Failed to upload and parse CV.');
      }

      setProfile(uploadData.structured);
      setAnalysisStage(1);
      setStatusText('Auditing ATS readiness & matching Pakistani jobs...');

      const [analyzeRes, jobsRes] = await Promise.all([
        fetch('/api/cv/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            resumeId: uploadData.resumeId,
            fileHash: uploadData.fileHash,
            rawText: uploadData.rawText,
            structured: uploadData.structured,
          }),
        }),
        fetch('/api/jobs/recommend', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            resumeId: uploadData.resumeId,
            rawText: uploadData.rawText,
            structured: uploadData.structured,
          }),
        }),
      ]);

      const analyzeData = await analyzeRes.json();
      if (!analyzeRes.ok) {
        throw new Error(analyzeData.error || 'Failed to analyze CV.');
      }

      const jobsData = await jobsRes.json();
      if (!jobsRes.ok) {
        throw new Error(jobsData.error || 'Failed to match jobs.');
      }

      const nextAts: ATSAnalysisResult = {
        overallScore: analyzeData.overallScore,
        atsScore: analyzeData.atsScore,
        badgeLabel: analyzeData.badgeLabel,
        badgeVariant: analyzeData.badgeVariant,
        summary: analyzeData.summary,
        overallVerdict: analyzeData.overallVerdict,
        subScores: analyzeData.subScores,
        strengths: analyzeData.strengths || [],
        weaknesses: analyzeData.weaknesses,
        missingKeywords: analyzeData.missingKeywords || [],
        recommendedRoles: analyzeData.recommendedRoles || analyzeData.matchedRoles || [],
        matchedRoles: analyzeData.matchedRoles || analyzeData.recommendedRoles || [],
        cvRelevantSectors: analyzeData.cvRelevantSectors || [],
      };
      const nextJobs: JobRecommendation[] = jobsData.recommendations || [];

      setAts(nextAts);
      setJobs(nextJobs);
      setSelectedSector(ALL_RELEVANT_SECTORS);
      setShowAllDatabaseSectors(false);
      setSelectedCity('All Cities');
      setShowAllJobs(false);
      setHasLiveResult(true);
      setReportSavedNotice(false);
      setStatusText(`Analysis complete for ${uploadData.fileName}`);

      if (session?.user?.email) {
        fetch('/api/reports', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            cv_filename: uploadData.fileName,
            ats_score: nextAts.overallScore,
            analysis_json: {
              profile: uploadData.structured,
              ats: nextAts,
              jobs: nextJobs,
            },
          }),
        })
          .then((r) => {
            if (r.ok) {
              setReportSavedNotice(true);
            }
          })
          .catch(() => {});
      }

      if (hasMissingKeyCVSections(uploadData.structured)) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        setTimeout(() => {
          scoreSectionRef.current?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          });
        }, 120);
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'An unexpected error occurred.';
      setErrorMsg(msg);
      setStatusText('Analysis failed — please check the error message below.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleUploadNewCV = () => {
    uploadSectionRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
    setTimeout(() => {
      fileInputRef.current?.click();
    }, 350);
  };

  const sectorJobCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const job of jobs) {
      const key = job.sector.trim().toLowerCase();
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
  }, [jobs]);

  const { hasLawCredentials, hasMedicalCredentials, alignedSectorSet } =
    useMemo(() => {
      const credentialText = profile
        ? [
            ...(profile.education || []).map(
              (e) => `${e.degree} ${e.institution}`
            ),
            ...(profile.skills || []),
            ...(profile.certifications || []),
          ].join(' ')
        : '';

      const roles = ats?.recommendedRoles || [];
      const lawCreds =
        roles.some(
          (r) => r.sector?.trim().toLowerCase() === 'law & public policy'
        ) ||
        /\b(ll\.?b|ll\.m|master of laws|bar council|advocate|litigation|corporate law|legal counsel|paralegal|jurisprudence|law|legal)\b/i.test(
          credentialText
        );

      const medicalCreds =
        roles.some(
          (r) => r.sector?.trim().toLowerCase() === 'medical & healthcare'
        ) ||
        /\b(mbbs|bds|pmdc|pmc|fcps|pharm-d|doctor of pharmacy|nursing|bsn|dpt|medical|clinical|pharmacy|healthcare)\b/i.test(
          credentialText
        );

      const aligned = new Set<string>();
      const addAligned = (sector: string | undefined) => {
        const lower = sector?.trim().toLowerCase();
        if (!lower) return;
        if (lower === 'law & public policy' && !lawCreds) return;
        if (lower === 'medical & healthcare' && !medicalCreds) return;
        aligned.add(lower);
      };

      for (const s of ats?.cvRelevantSectors || []) addAligned(s);
      for (const role of roles) addAligned(role.sector);

      return {
        hasLawCredentials: lawCreds,
        hasMedicalCredentials: medicalCreds,
        alignedSectorSet: aligned,
      };
    }, [ats?.cvRelevantSectors, ats?.recommendedRoles, profile]);

  const strictlyRelevantJobs = useMemo(() => {
    return jobs.filter((job) => {
      if (job.matchedSkills.length < 1) return false;
      if (job.matchScore < 25) return false;

      const jobSectorLower = job.sector.trim().toLowerCase();
      const statusLower = job.eligibilityStatus.toLowerCase();

      if (
        (jobSectorLower === 'law & public policy' ||
          statusLower.includes('bar council')) &&
        !hasLawCredentials
      ) {
        return false;
      }

      if (
        (jobSectorLower === 'medical & healthcare' ||
          statusLower.includes('pmdc')) &&
        !hasMedicalCredentials
      ) {
        return false;
      }

      if (job.eligibilityTier === 'missing_license') {
        return alignedSectorSet.has(jobSectorLower);
      }

      if (alignedSectorSet.size > 0) {
        return (
          alignedSectorSet.has(jobSectorLower) ||
          (job.matchedSkills.length >= 2 && job.matchScore >= 45)
        );
      }

      return true;
    });
  }, [jobs, alignedSectorSet, hasLawCredentials, hasMedicalCredentials]);

  const relevantSectorJobCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const job of strictlyRelevantJobs) {
      const key = job.sector.trim().toLowerCase();
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
  }, [strictlyRelevantJobs]);

  const cvRelevantSectors = useMemo(() => {
    const relevant = new Map<string, string>();
    for (const job of strictlyRelevantJobs) {
      const trimmed = job.sector.trim();
      if (!trimmed) continue;
      const lower = trimmed.toLowerCase();
      if (!relevant.has(lower)) {
        relevant.set(lower, trimmed);
      }
    }

    return Array.from(relevant.entries())
      .sort(
        (a, b) =>
          (relevantSectorJobCounts.get(b[0]) ?? 0) -
          (relevantSectorJobCounts.get(a[0]) ?? 0)
      )
      .map(([, label]) => label);
  }, [strictlyRelevantJobs, relevantSectorJobCounts]);

  const allDatabaseSectors = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of SECTOR_FILTERS) {
      if (s !== 'All Sectors') {
        map.set(s.toLowerCase(), s);
      }
    }
    for (const job of jobs) {
      const trimmed = job.sector.trim();
      if (trimmed && !map.has(trimmed.toLowerCase())) {
        map.set(trimmed.toLowerCase(), trimmed);
      }
    }
    return Array.from(map.values());
  }, [jobs]);

  const relevantTotalJobsCount = strictlyRelevantJobs.length;

  const filteredJobs = (
    showAllDatabaseSectors || selectedSector === ALL_DATABASE_SECTORS
      ? jobs
      : strictlyRelevantJobs
  ).filter((job) => {
    const jobSectorLower = job.sector.trim().toLowerCase();
    const sectorMatch =
      selectedSector === ALL_DATABASE_SECTORS ||
      selectedSector === ALL_RELEVANT_SECTORS
        ? true
        : jobSectorLower === selectedSector.toLowerCase();
    const cityMatch =
      selectedCity === 'All Cities' ||
      (selectedCity === 'Remote'
        ? job.workMode.toLowerCase().includes('remote') ||
          job.city.toLowerCase().includes('remote')
        : job.city.toLowerCase().includes(selectedCity.toLowerCase()));
    return sectorMatch && cityMatch;
  });

  const visibleJobs = showAllJobs ? filteredJobs : filteredJobs.slice(0, 6);
  const eligibleCount = jobs.filter((j) => j.isEligible).length;

  const handleDownloadPdf = useCallback(async () => {
    setPdfError(null);
    if (!ats) return;
    if (!session?.user) {
      setAuthModalMode('login');
      setAuthInitialError(null);
      setAuthInitialInfo(
        'Please sign in or sign up first to unlock PDF download.'
      );
      setAuthModalOpen(true);
      return;
    }
    try {
      await exportReportPdf({
        fileName: selectedFileName,
        ats,
        profile,
      });
    } catch (err) {
      setPdfError(
        err instanceof Error
          ? err.message
          : 'Failed to generate PDF report. Please try again.'
      );
    }
  }, [session?.user, selectedFileName, ats, profile]);

  const navItems = [
    { label: 'ATS Audit', href: '#ats-score' },
    { label: 'Weaknesses', href: '#weaknesses' },
    { label: 'Career Roles', href: '#career-roles' },
    { label: 'Pakistani Jobs', href: '#jobs' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A] overflow-x-hidden">
      {/* Sticky Glassmorphism Top Navbar */}
      <header className="sticky top-0 z-50 bg-[#F8FAFC]/85 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          <a href="#top" className="flex items-center gap-2.5 sm:gap-3 shrink-0 min-w-0">
            <span
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#0F172A] text-white flex items-center justify-center shrink-0 shadow-sm ring-1 ring-slate-900/10"
              aria-hidden="true"
            >
              <svg
                className="w-5 h-5 text-[#10B981]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="9" />
                <polygon
                  points="15.5 8.5 13.5 13.5 8.5 15.5 10.5 10.5 15.5 8.5"
                  fill="currentColor"
                />
              </svg>
            </span>
            <div className="flex flex-col min-w-0">
              <span className="font-headline text-headline-sm text-[#0F172A] leading-tight truncate">
                CareerPilot AI
              </span>
              <span className="hidden sm:block font-body text-body-sm text-slate-500">
                Pakistan Career Intelligence
              </span>
            </div>
          </a>

          {hasLiveResult && (
            <nav
              className="hidden xl:flex items-center gap-1 bg-white/90 border border-slate-200/90 rounded-full p-1 shadow-sm shrink-0"
              aria-label="Primary sections"
            >
              {navItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="px-3 py-1.5 rounded-full font-body text-label-md text-slate-600 hover:text-[#0F172A] hover:bg-slate-100/90 transition-colors duration-150 whitespace-nowrap"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          )}

          <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2 min-w-0">
            {!hasLiveResult && (
              <span className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/80 whitespace-nowrap">
                <span
                  className="w-2 h-2 rounded-full bg-[#10B981]"
                  aria-hidden="true"
                />
                <span className="font-body text-label-md">HEC &amp; PEC Ready</span>
              </span>
            )}

            {sessionStatus !== 'loading' &&
              (session?.user ? (
                <>
                  <button
                    type="button"
                    onClick={() => setReportsDrawerOpen(true)}
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-full bg-white border border-slate-200 text-[#0F172A] hover:bg-slate-50 transition-colors duration-150 font-body text-label-md cursor-pointer"
                  >
                    <span
                      className="material-symbols-outlined text-body-md text-[#10B981]"
                      aria-hidden="true"
                    >
                      folder_special
                    </span>
                    <span>My Reports</span>
                  </button>
                  <Link
                    href="/profile"
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-white border border-slate-200 text-[#0F172A] hover:bg-slate-50 transition-colors duration-150 font-body text-label-md"
                    title="Profile & ATS Insights"
                  >
                    <span
                      className="material-symbols-outlined text-body-md text-[#10B981]"
                      aria-hidden="true"
                    >
                      insights
                    </span>
                    <span className="hidden sm:inline">Insights</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => setSignOutModalOpen(true)}
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full border border-slate-200 text-slate-600 hover:text-[#0F172A] hover:bg-slate-100 transition-colors duration-150 font-body text-label-md cursor-pointer"
                    title={session.user.email || 'Signed in'}
                  >
                    <span className="hidden sm:inline max-w-[110px] truncate">
                      {session.user.name || session.user.email}
                    </span>
                    <span
                      className="material-symbols-outlined text-body-md"
                      aria-hidden="true"
                    >
                      logout
                    </span>
                  </button>
                </>
              ) : (
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthInitialError(null);
                      setAuthModalMode('login');
                      setAuthModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-full bg-white border border-slate-300 text-[#0F172A] hover:bg-slate-50 transition-colors duration-150 font-body text-label-md cursor-pointer"
                  >
                    <span>Sign In</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthInitialError(null);
                      setAuthModalMode('signup');
                      setAuthModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 rounded-full bg-[#10B981] text-white hover:bg-emerald-600 transition-colors duration-150 font-body text-label-md cursor-pointer shadow-sm"
                  >
                    <span>Sign Up</span>
                  </button>
                </div>
              ))}

            {hasLiveResult && (
              <>
                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white border border-slate-300 text-[#0F172A] hover:bg-slate-50 transition-colors duration-150 font-body text-label-md cursor-pointer shadow-xs"
                >
                  <span
                    className="material-symbols-outlined text-body-md text-[#10B981]"
                    aria-hidden="true"
                  >
                    {session?.user ? 'download' : 'lock'}
                  </span>
                  <span>Download Report</span>
                </button>
                <button
                  type="button"
                  onClick={handleUploadNewCV}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0F172A] text-white hover:bg-slate-800 transition-colors duration-150 font-body text-label-md cursor-pointer shadow-sm"
                >
                  <span
                    className="material-symbols-outlined text-body-md text-[#10B981]"
                    aria-hidden="true"
                  >
                    upload_file
                  </span>
                  <span>Upload New CV</span>
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <main
        id="top"
        className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10 flex flex-col gap-8 sm:gap-10 min-w-0"
      >
        {hasLiveResult && hasMissingKeyCVSections(profile) && (
          <div
            role="alert"
            className="bg-amber-50 border border-amber-200 text-amber-900 px-5 py-4 rounded-xl font-body text-body-md flex items-center gap-3 shadow-sm"
          >
            <span
              className="material-symbols-outlined text-headline-sm text-amber-600 shrink-0"
              aria-hidden="true"
            >
              warning
            </span>
            <span>
              This document does not appear to be a standard CV — key sections are missing.
            </span>
          </div>
        )}

        {sessionStatus === 'loading' ? (
          <section className="bg-white border border-slate-200 rounded-2xl p-10 text-center shadow-sm">
            <p className="font-body text-body-md text-slate-500">
              Loading CareerPilot AI...
            </p>
          </section>
        ) : !session?.user ? (
          <>
            {/* 1. Public Landing Page (Before Authentication) */}
            <section
              id="landing"
              className="relative overflow-hidden bg-white border border-slate-200 rounded-2xl p-6 md:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-sm"
            >
              <div
                className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#10B981]/5 blur-3xl"
                aria-hidden="true"
              />

              <div className="lg:col-span-7 flex flex-col gap-4 relative">
                <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-[#F8FAFC] border border-slate-200">
                  <span
                    className="material-symbols-outlined text-body-md text-[#10B981]"
                    aria-hidden="true"
                  >
                    verified
                  </span>
                  <span className="font-body text-label-md text-[#0F172A]">
                    Built for Pakistani Students &amp; Graduates
                  </span>
                </div>

                <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-[#0F172A] text-balance tracking-tight">
                  Get ATS-Ready and Matched to Verified Pakistani Jobs
                </h1>

                <p className="font-body text-body-lg text-slate-600 text-pretty max-w-prose leading-relaxed">
                  Upload your CV inside your personal dashboard to receive a transparent 100-point ATS audit, quoted evidence of weak phrasing, verified job matches across Pakistan, and downloadable PDF reports.
                </p>

                <div className="flex flex-wrap items-center gap-5 pt-2">
                  <div className="flex items-center gap-2 text-slate-700">
                    <span
                      className="material-symbols-outlined text-body-lg text-[#10B981]"
                      aria-hidden="true"
                    >
                      check_circle
                    </span>
                    <span className="font-body text-body-md">
                      Quoted CV Evidence
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700">
                    <span
                      className="material-symbols-outlined text-body-lg text-[#10B981]"
                      aria-hidden="true"
                    >
                      check_circle
                    </span>
                    <span className="font-body text-body-md">
                      PEC &amp; PMDC License Checks
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700">
                    <span
                      className="material-symbols-outlined text-body-lg text-[#10B981]"
                      aria-hidden="true"
                    >
                      check_circle
                    </span>
                    <span className="font-body text-body-md">
                      Saved History &amp; PDF Export
                    </span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-5 relative">
                <div className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6 md:p-7 flex flex-col gap-4 shadow-sm">
                  <div className="w-11 h-11 rounded-xl bg-[#0F172A] text-white flex items-center justify-center shadow-sm">
                    <span
                      className="material-symbols-outlined text-headline-sm text-[#10B981]"
                      aria-hidden="true"
                    >
                      lock_open
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <h2 className="font-headline text-headline-md text-[#0F172A]">
                      Access Your CV Dashboard
                    </h2>
                    <p className="font-body text-body-md text-slate-600 leading-relaxed">
                      Sign up or sign in to upload your CV, view your ATS audit, track score progress, and download PDF reports.
                    </p>
                  </div>

                  <div className="flex flex-col gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setAuthInitialError(null);
                        setAuthInitialInfo(null);
                        setAuthModalMode('signup');
                        setAuthModalOpen(true);
                      }}
                      className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#10B981] hover:bg-emerald-600 text-white font-body text-label-lg transition-colors cursor-pointer shadow-sm"
                    >
                      <span>Get Started — Sign Up</span>
                      <span className="material-symbols-outlined text-body-lg" aria-hidden="true">
                        arrow_forward
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthInitialError(null);
                        setAuthInitialInfo(null);
                        setAuthModalMode('login');
                        setAuthModalOpen(true);
                      }}
                      className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-[#0F172A] font-body text-label-lg transition-colors cursor-pointer"
                    >
                      <span>Sign In to Existing Account</span>
                    </button>
                  </div>

                  <p className="font-body text-body-sm text-slate-500 text-center">
                    Supports Google OAuth &amp; Email OTP verification
                  </p>
                </div>
              </div>
            </section>

            {/* 3-Step Workflow Overview */}
            <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col gap-2">
                <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-[#10B981]">
                  <span className="material-symbols-outlined text-headline-sm">
                    person_add
                  </span>
                </div>
                <h2 className="font-headline text-headline-sm text-[#0F172A] mt-1">
                  1. Sign Up or Sign In
                </h2>
                <p className="font-body text-body-md text-slate-600 leading-relaxed">
                  Create your secure account with email OTP or Google sign-in so all your CV audits and reports stay private.
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col gap-2">
                <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-[#10B981]">
                  <span className="material-symbols-outlined text-headline-sm">
                    analytics
                  </span>
                </div>
                <h2 className="font-headline text-headline-sm text-[#0F172A] mt-1">
                  2. Upload CV &amp; Run ATS Audit
                </h2>
                <p className="font-body text-body-md text-slate-600 leading-relaxed">
                  Upload any PDF or DOCX up to 5 MB inside the dashboard for a 100-point rubric breakdown and quoted fixes.
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col gap-2">
                <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-[#10B981]">
                  <span className="material-symbols-outlined text-headline-sm">
                    download
                  </span>
                </div>
                <h2 className="font-headline text-headline-sm text-[#0F172A] mt-1">
                  3. Match Jobs &amp; Download PDF
                </h2>
                <p className="font-body text-body-md text-slate-600 leading-relaxed">
                  Explore verified Pakistani jobs with PEC/PMDC checks, track your score trends, and export clean PDF reports.
                </p>
              </div>
            </section>

            {/* Pakistani Employer & Institution Trust Strip */}
            <TrustStrip />
          </>
        ) : (
          <>
            {/* 1. Authenticated Dashboard — Hero & CV Upload Section */}
            <section
              ref={uploadSectionRef}
              id="upload"
              className="relative overflow-hidden bg-white border border-slate-200 rounded-2xl p-6 md:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-sm"
            >
          <div
            className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#10B981]/5 blur-3xl"
            aria-hidden="true"
          />

          <div className="lg:col-span-6 flex flex-col gap-4 relative">
            <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-[#F8FAFC] border border-slate-200">
              <span
                className="material-symbols-outlined text-body-md text-[#10B981]"
                aria-hidden="true"
              >
                verified
              </span>
              <span className="font-body text-label-md text-[#0F172A]">
                Built for Pakistani Students &amp; Graduates
              </span>
            </div>

            <h1 className="font-headline text-display-lg-mobile md:text-display-lg text-[#0F172A] text-balance tracking-tight">
              Get ATS-Ready and Matched to Verified Pakistani Jobs
            </h1>

            <p className="font-body text-body-lg text-slate-600 text-pretty max-w-prose leading-relaxed">
              Upload your CV to receive a transparent ATS-readiness breakdown,
              line-by-line evidence of weak phrasing, and verified job matches
              across Pakistan.
            </p>

            <div className="flex flex-wrap items-center gap-5 pt-2">
              <div className="flex items-center gap-2 text-slate-700">
                <span
                  className="material-symbols-outlined text-body-lg text-[#10B981]"
                  aria-hidden="true"
                >
                  check_circle
                </span>
                <span className="font-body text-body-md">
                  Quoted CV Evidence
                </span>
              </div>
              <div className="flex items-center gap-2 text-slate-700">
                <span
                  className="material-symbols-outlined text-body-lg text-[#10B981]"
                  aria-hidden="true"
                >
                  check_circle
                </span>
                <span className="font-body text-body-md">
                  PEC &amp; PMDC License Checks
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 flex flex-col gap-4 relative">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const file = e.dataTransfer?.files?.[0];
                handleFileSelected(file);
              }}
              className={`border-2 border-dashed ${
                isDragging
                  ? 'border-[#10B981] bg-emerald-50/40'
                  : 'border-slate-300 hover:border-[#10B981] bg-[#F8FAFC]'
              } rounded-xl p-6 flex flex-col items-center text-center gap-4 transition-colors duration-150`}
            >
              <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 shadow-sm flex items-center justify-center text-[#0F172A]">
                <span
                  className="material-symbols-outlined text-headline-md text-[#10B981]"
                  aria-hidden="true"
                >
                  upload_file
                </span>
              </div>

              <div className="flex flex-col gap-1">
                <p className="font-headline text-headline-sm text-[#0F172A]">
                  Drag and drop your CV here
                </p>
                <p className="font-body text-body-md text-slate-500">
                  Accepts PDF and DOCX files up to 5 MB
                </p>
              </div>

              <label
                htmlFor="cv-file-input"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white border border-slate-200 text-[#0F172A] hover:border-[#10B981] hover:bg-slate-50 cursor-pointer transition-colors duration-150 shadow-sm"
              >
                <span
                  className="material-symbols-outlined text-body-lg text-[#0F172A]"
                  aria-hidden="true"
                >
                  folder_open
                </span>
                <span className="font-body text-label-lg">
                  Choose PDF or DOCX
                </span>
                <input
                  ref={fileInputRef}
                  id="cv-file-input"
                  type="file"
                  accept=".pdf,.docx,application/pdf,application/x-pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  className="sr-only"
                  onChange={(e) => {
                    void handleFileSelected(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </label>

              {(selectedFile || hasLiveResult) && selectedFileName ? (
                <div className="w-full bg-white border border-slate-200 rounded-lg px-4 py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="material-symbols-outlined text-body-lg text-[#10B981] shrink-0"
                      aria-hidden="true"
                    >
                      description
                    </span>
                    <span className="font-mono text-mono-sm text-[#0F172A] truncate">
                      {selectedFileName}
                    </span>
                  </div>
                  <span className="font-body text-label-md text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full shrink-0">
                    {isProcessing ? 'Analyzing' : selectedFile ? 'Ready' : 'Analyzed'}
                  </span>
                </div>
              ) : (
                <div className="w-full bg-white/70 border border-slate-200/80 rounded-lg px-4 py-2.5 flex items-center justify-between gap-3">
                  <span className="font-body text-body-sm text-slate-500">
                    No CV selected yet
                  </span>
                  <span className="font-body text-label-sm text-slate-400">
                    PDF / DOCX
                  </span>
                </div>
              )}

              <button
                type="button"
                disabled={isProcessing}
                onClick={handleAnalyze}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#0F172A] text-white hover:bg-slate-800 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#10B981] transition-colors duration-150 cursor-pointer shadow-sm"
              >
                <span
                  className="material-symbols-outlined text-body-lg text-[#10B981]"
                  aria-hidden="true"
                >
                  {isProcessing ? 'hourglass_top' : 'auto_awesome'}
                </span>
                <span className="font-body text-label-lg">
                  {isProcessing ? 'Analyzing...' : 'Analyze My CV'}
                </span>
              </button>
            </div>

            {validationNotice && (
              <div
                role="status"
                className="bg-amber-50 border border-amber-200 text-amber-900 px-4 py-3 rounded-lg font-body text-body-md flex items-center gap-2"
              >
                <span
                  className="material-symbols-outlined text-body-lg text-amber-600 shrink-0"
                  aria-hidden="true"
                >
                  info
                </span>
                <span>{validationNotice}</span>
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="bg-rose-50 border border-rose-200 text-rose-900 px-4 py-3 rounded-lg font-body text-body-md flex items-center gap-2"
              >
                <span
                  className="material-symbols-outlined text-body-lg text-rose-600 shrink-0"
                  aria-hidden="true"
                >
                  error
                </span>
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="flex items-center justify-between gap-4">
              <span className="font-body text-body-sm text-slate-500">
                {statusText}
              </span>
            </div>
          </div>
        </section>

        {/* Pakistani Employer & Institution Trust Strip */}
        <TrustStrip />

        {/* Multi-step Skeleton Loading State during CV Analysis */}
        <AnimatePresence mode="wait">
          {isProcessing && (
            <AnalysisLoadingState
              key="loading-skeleton"
              stage={analysisStage}
              fileName={selectedFileName}
            />
          )}
        </AnimatePresence>

        {!isProcessing && !hasLiveResult && (
          <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col gap-2">
              <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-[#10B981]">
                <span className="material-symbols-outlined text-headline-sm">
                  upload_file
                </span>
              </div>
              <h2 className="font-headline text-headline-sm text-[#0F172A] mt-1">
                1. Upload Your CV
              </h2>
              <p className="font-body text-body-md text-slate-600 leading-relaxed">
                Drop any PDF or DOCX resume up to 5 MB. Files are validated and parsed securely on our server.
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col gap-2">
              <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-[#10B981]">
                <span className="material-symbols-outlined text-headline-sm">
                  analytics
                </span>
              </div>
              <h2 className="font-headline text-headline-sm text-[#0F172A] mt-1">
                2. Transparent 100-Pt ATS Audit
              </h2>
              <p className="font-body text-body-md text-slate-600 leading-relaxed">
                Get exact sub-scores, verbatim CV quotes that need improvement, and copyable rewrite suggestions.
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex flex-col gap-2">
              <div className="w-10 h-10 rounded-lg bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-[#10B981]">
                <span className="material-symbols-outlined text-headline-sm">
                  work_outline
                </span>
              </div>
              <h2 className="font-headline text-headline-sm text-[#0F172A] mt-1">
                3. Verified Jobs Across Pakistan
              </h2>
              <p className="font-body text-body-md text-slate-600 leading-relaxed">
                See matched roles across 24 sectors with PEC/PMDC licensing checks and exact missing-skill gaps.
              </p>
            </div>
          </section>
        )}

        {!isProcessing && hasLiveResult && ats && (
          <>
            {/* Extracted Profile Summary Strip (shown after real CV upload) */}
            {hasLiveResult && profile && (
              <section className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 flex flex-col gap-4 shadow-sm min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-3 min-w-0">
                  <div className="flex flex-col gap-0.5 min-w-0">
                    <span className="font-body text-label-md text-slate-500">
                      Extracted Candidate Profile (Saved to Neon)
                    </span>
                    <h2 className="font-headline text-headline-sm text-[#0F172A] break-words whitespace-normal">
                      {profile.name}
                      {profile.city ? ` · ${profile.city}` : ''}
                      {` · ${profile.experience_years} yr${
                        profile.experience_years === 1 ? '' : 's'
                      } experience`}
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {profile.certifications.map((cert, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 rounded-full bg-[#F8FAFC] border border-slate-200 font-body text-label-md text-[#0F172A]"
                      >
                        {cert}
                      </span>
                    ))}
                    {session?.user ? (
                      reportSavedNotice ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-body text-label-md">
                          <span className="material-symbols-outlined text-body-sm">
                            bookmark_added
                          </span>
                          Saved to My Reports
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await fetch('/api/reports', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                cv_filename: selectedFileName,
                                ats_score: ats.overallScore,
                                analysis_json: { profile, ats, jobs },
                              }),
                            });
                            if (res.ok) setReportSavedNotice(true);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#0F172A] text-white hover:bg-slate-800 font-body text-label-md cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-body-sm">
                            bookmark_add
                          </span>
                          Save Report
                        </button>
                      )
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setAuthModalMode('login');
                          setAuthInitialError(null);
                          setAuthInitialInfo(
                            'Please sign in or sign up first to save your CV report.'
                          );
                          setAuthModalOpen(true);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F8FAFC] border border-slate-200 text-slate-700 hover:bg-slate-100 font-body text-label-md cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-body-sm text-[#10B981]">
                          bookmark_add
                        </span>
                        Sign in to Save Report
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleDownloadPdf}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0F172A] text-white hover:bg-slate-800 font-body text-label-md cursor-pointer shadow-xs"
                    >
                      <span
                        className="material-symbols-outlined text-body-sm text-[#10B981]"
                        aria-hidden="true"
                      >
                        {session?.user ? 'download' : 'lock'}
                      </span>
                      <span>Download PDF</span>
                    </button>
                  </div>
                </div>
                {profile.skills.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-body text-label-md text-slate-500 mr-1">
                      Normalized Skills:
                    </span>
                    {profile.skills.map((skill, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 rounded-full bg-[#F8FAFC] border border-slate-200 font-body text-label-md text-[#0F172A]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* 2. ATS-Readiness Score Card */}
            <ATSScoreSection
              ats={ats}
              sectionRef={scoreSectionRef}
              isSignedIn={Boolean(session?.user)}
              onDownloadPdf={handleDownloadPdf}
            />

            {pdfError && (
              <div
                role="alert"
                className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-xl font-body text-body-md flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="material-symbols-outlined text-body-lg text-rose-600 shrink-0"
                    aria-hidden="true"
                  >
                    error
                  </span>
                  <span className="break-words whitespace-normal">{pdfError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setPdfError(null)}
                  className="text-rose-700 hover:text-rose-950 font-body text-label-md shrink-0 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* 3. CV Weaknesses & Improvements Panel */}
            <section id="weaknesses" data-pdf-section className="flex flex-col gap-6 min-w-0">
              <div data-pdf-header className="flex flex-wrap items-end justify-between gap-4 min-w-0">
                <div className="flex flex-col gap-1 min-w-0">
                  <h2 className="font-headline text-headline-lg text-[#0F172A] break-words whitespace-normal">
                    CV Weaknesses &amp; Improvements
                  </h2>
                  <p className="font-body text-body-md text-slate-600 break-words whitespace-normal">
                    Exact issues detected in your uploaded CV, paired with quoted
                    evidence and actionable fixes.
                  </p>
                </div>
                <span className="font-body text-label-md text-[#0F172A] bg-white border border-slate-200 px-3 py-1.5 rounded-full tabular-nums shadow-sm shrink-0">
                  {ats.weaknesses.length} Finding
                  {ats.weaknesses.length === 1 ? '' : 's'} Prioritized
                </span>
              </div>

              <div className="grid grid-cols-1 gap-5 min-w-0">
                {ats.weaknesses.map((w, idx) => (
                  <WeaknessCard key={`${w.title}-${idx}`} weakness={w} />
                ))}
              </div>
            </section>

            {/* 3.5 Recommended Career Roles & Paths Based on Your CV */}
            {ats.recommendedRoles && ats.recommendedRoles.length > 0 && (
              <section id="career-roles" data-pdf-section data-pdf-layout="grid-2" className="flex flex-col gap-6 min-w-0">
                <div data-pdf-header className="flex flex-wrap sm:flex-nowrap items-end justify-between gap-4 min-w-0">
                  <div className="flex flex-col gap-1 min-w-0 flex-1">
                    <h2 className="font-headline text-headline-lg text-[#0F172A] break-words whitespace-normal">
                      Recommended Career Roles &amp; Paths Based on Your CV
                    </h2>
                    <p className="font-body text-body-md text-slate-600 break-words whitespace-normal">
                      Specific job titles grounded strictly in your verified education,
                      skills, and projects.
                    </p>
                  </div>
                  <span className="font-body text-label-md text-[#0F172A] bg-white border border-slate-200 px-3 py-1.5 rounded-full tabular-nums shadow-sm shrink-0 whitespace-nowrap">
                    {ats.recommendedRoles.length} Career Paths
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch min-w-0">
                  {ats.recommendedRoles.map((role, idx) => (
                    <motion.article
                      key={`${role.roleTitle}-${idx}`}
                      data-pdf-card
                      whileHover={{ y: -3 }}
                      transition={{ duration: 0.18, ease: 'easeOut' }}
                      className="bg-white border border-slate-200 hover:border-[#10B981]/60 rounded-xl p-5 sm:p-6 flex flex-col justify-between gap-4 min-w-0 h-auto shadow-sm hover:shadow-md transition-colors duration-200"
                    >
                      <div className="flex flex-col gap-3">
                        <header className="flex items-start justify-between gap-3">
                          <div className="flex flex-col gap-1">
                            <span className="font-body text-label-md text-[#10B981]">
                              {role.sector}
                            </span>
                            <h3 className="font-headline text-headline-sm text-[#0F172A]">
                              {role.roleTitle}
                            </h3>
                          </div>
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-full font-body text-label-md whitespace-nowrap shrink-0 border ${
                              role.fitLevel === 'Strong Fit'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            {role.fitLevel}
                          </span>
                        </header>

                        <div className="bg-[#F8FAFC] border border-slate-200 rounded-lg p-3.5 flex flex-col gap-1">
                          <span className="font-body text-label-md text-slate-500">
                            Why You Qualify (Evidence from CV)
                          </span>
                          <p className="font-body text-body-sm text-[#0F172A] leading-relaxed">
                            {role.whyYouQualify}
                          </p>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 min-w-0">
                        <span className="font-body text-label-md text-slate-500">
                          Recommended Skill to Add:
                        </span>
                        <span className="px-2.5 py-1 rounded-full bg-[#0F172A] text-white font-body text-label-md break-words whitespace-normal">
                          {role.nextSkillToUnlock}
                        </span>
                      </div>
                    </motion.article>
                  ))}
                </div>
              </section>
            )}

            {/* 4. Pakistani Job Recommendations Grid */}
            <section id="jobs" className="flex flex-col gap-6">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <h2 className="font-headline text-headline-lg text-[#0F172A]">
                    Pakistani Job Recommendations
                  </h2>
                  <p className="font-body text-body-md text-slate-600">
                    Matched against live roles across 24 sectors across Pakistan
                    and Remote with transparent skill and licensing checks.
                  </p>
                </div>
                <span className="font-body text-label-md text-[#0F172A] bg-white border border-slate-200 px-3 py-1.5 rounded-full tabular-nums shadow-sm">
                  {eligibleCount} Eligible / {jobs.length} Total Roles
                </span>
              </div>

              {/* Sector & City Filters */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col gap-4 shadow-sm">
                <div className="flex flex-col gap-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-body text-label-md text-slate-500">
                      Filter by Sector{' '}
                      {!showAllDatabaseSectors && (
                        <span className="text-[#10B981]">
                          · Tailored to your CV
                        </span>
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setShowAllDatabaseSectors((prev) => {
                          const next = !prev;
                          setSelectedSector(
                            next ? ALL_DATABASE_SECTORS : ALL_RELEVANT_SECTORS
                          );
                          setShowAllJobs(false);
                          return next;
                        });
                      }}
                      className="inline-flex items-center gap-1 font-body text-label-sm text-slate-500 hover:text-[#0F172A] underline underline-offset-2 cursor-pointer transition-colors"
                    >
                      <span
                        className="material-symbols-outlined text-body-sm"
                        aria-hidden="true"
                      >
                        {showAllDatabaseSectors ? 'filter_alt' : 'tune'}
                      </span>
                      <span>
                        {showAllDatabaseSectors
                          ? 'Show CV Relevant Sectors Only'
                          : 'Show All Database Sectors'}
                      </span>
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {!showAllDatabaseSectors ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSector(ALL_RELEVANT_SECTORS);
                            setShowAllJobs(false);
                          }}
                          className={`px-3 py-1.5 rounded-full font-body text-label-md transition-colors duration-150 cursor-pointer border tabular-nums ${
                            selectedSector === ALL_RELEVANT_SECTORS
                              ? 'bg-[#0F172A] text-white border-[#0F172A]'
                              : 'bg-[#F8FAFC] text-[#0F172A] border-slate-200 hover:border-[#10B981]'
                          }`}
                        >
                          {ALL_RELEVANT_SECTORS} ({relevantTotalJobsCount})
                        </button>
                        {cvRelevantSectors.map((sector) => {
                          const isActive = selectedSector === sector;
                          const count =
                            relevantSectorJobCounts.get(sector.toLowerCase()) ??
                            0;
                          return (
                            <button
                              key={sector}
                              type="button"
                              onClick={() => {
                                setSelectedSector(sector);
                                setShowAllJobs(false);
                              }}
                              className={`px-3 py-1.5 rounded-full font-body text-label-md transition-colors duration-150 cursor-pointer border tabular-nums ${
                                isActive
                                  ? 'bg-[#0F172A] text-white border-[#0F172A]'
                                  : 'bg-[#F8FAFC] text-[#0F172A] border-slate-200 hover:border-[#10B981]'
                              }`}
                            >
                              {sector} ({count})
                            </button>
                          );
                        })}
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSector(ALL_DATABASE_SECTORS);
                            setShowAllJobs(false);
                          }}
                          className={`px-3 py-1.5 rounded-full font-body text-label-md transition-colors duration-150 cursor-pointer border tabular-nums ${
                            selectedSector === ALL_DATABASE_SECTORS
                              ? 'bg-[#0F172A] text-white border-[#0F172A]'
                              : 'bg-[#F8FAFC] text-[#0F172A] border-slate-200 hover:border-[#10B981]'
                          }`}
                        >
                          {ALL_DATABASE_SECTORS} ({jobs.length})
                        </button>
                        {allDatabaseSectors.map((sector) => {
                          const isActive = selectedSector === sector;
                          const count =
                            sectorJobCounts.get(sector.toLowerCase()) ?? 0;
                          return (
                            <button
                              key={sector}
                              type="button"
                              onClick={() => {
                                setSelectedSector(sector);
                                setShowAllJobs(false);
                              }}
                              className={`px-3 py-1.5 rounded-full font-body text-label-md transition-colors duration-150 cursor-pointer border tabular-nums ${
                                isActive
                                  ? 'bg-[#0F172A] text-white border-[#0F172A]'
                                  : 'bg-[#F8FAFC] text-[#0F172A] border-slate-200 hover:border-[#10B981]'
                              }`}
                            >
                              {sector} ({count})
                            </button>
                          );
                        })}
                      </>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-body text-label-md text-slate-500 mr-1">
                      City:
                    </span>
                    {CITY_FILTERS.map((city) => {
                      const isActive = selectedCity === city;
                      return (
                        <button
                          key={city}
                          type="button"
                          onClick={() => {
                            setSelectedCity(city);
                            setShowAllJobs(false);
                          }}
                          className={`px-3 py-1 rounded-full font-body text-label-md transition-colors duration-150 cursor-pointer border ${
                            isActive
                              ? 'bg-[#10B981] text-white border-[#10B981]'
                              : 'bg-[#F8FAFC] text-[#0F172A] border-slate-200 hover:border-[#10B981]'
                          }`}
                        >
                          {city}
                        </button>
                      );
                    })}
                  </div>
                  <span className="font-body text-body-sm text-slate-500 tabular-nums">
                    Showing {visibleJobs.length} of {filteredJobs.length} matching jobs
                  </span>
                </div>
              </div>

              {filteredJobs.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-8 text-center flex flex-col items-center gap-3 shadow-sm">
                  <p className="font-body text-body-md text-slate-600">
                    No jobs match the selected sector and city filters.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAllDatabaseSectors(false);
                      setSelectedSector(ALL_RELEVANT_SECTORS);
                      setSelectedCity('All Cities');
                    }}
                    className="px-4 py-2 rounded-lg bg-[#0F172A] text-white font-body text-label-md cursor-pointer hover:bg-slate-800 transition-colors"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                    {visibleJobs.map((job) => (
                      <JobMatchCard key={job.id} job={job} />
                    ))}
                  </div>

                  {filteredJobs.length > 6 && (
                    <div className="flex justify-center pt-2">
                      <button
                        type="button"
                        onClick={() => setShowAllJobs((prev) => !prev)}
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#0F172A] text-white hover:bg-slate-800 transition-colors duration-150 font-body text-label-lg cursor-pointer shadow-sm"
                      >
                        <span>
                          {showAllJobs
                            ? 'Show Top 6 Jobs'
                            : `Show All Matching Jobs (${filteredJobs.length})`}
                        </span>
                        <span
                          className="material-symbols-outlined text-body-lg"
                          aria-hidden="true"
                        >
                          {showAllJobs ? 'expand_less' : 'expand_more'}
                        </span>
                      </button>
                    </div>
                  )}
                </>
              )}
            </section>
          </>
        )}
          </>
        )}
      </main>

      {/* CareerPilot AI Editorial Footer */}
      <CareerPilotFooter
        onUploadClick={() => {
          if (session?.user) {
            handleUploadNewCV();
          } else {
            setAuthInitialError(null);
            setAuthInitialInfo(null);
            setAuthModalMode('signup');
            setAuthModalOpen(true);
          }
        }}
      />

      <AuthModal
        isOpen={authModalOpen}
        initialMode={authModalMode}
        initialError={authInitialError}
        initialInfo={authInitialInfo}
        onClose={() => {
          setAuthModalOpen(false);
          setAuthInitialError(null);
          setAuthInitialInfo(null);
        }}
      />

      <SignOutModal
        isOpen={signOutModalOpen}
        onClose={() => setSignOutModalOpen(false)}
      />

      <MyReportsDrawer
        isOpen={reportsDrawerOpen}
        onClose={() => setReportsDrawerOpen(false)}
        reports={savedReports}
        loading={reportsLoading}
        onLoadReport={handleLoadSavedReport}
        onDeleteReport={(deletedId) =>
          setSavedReports((prev) => prev.filter((r) => r.id !== deletedId))
        }
      />
    </div>
  );
}
