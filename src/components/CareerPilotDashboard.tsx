'use client';

import React, { useRef, useState } from 'react';
import type {
  ATSAnalysisResult,
  JobRecommendation,
  StructuredCV,
  WeaknessFinding,
} from '@/types/careerpilot';

const SAMPLE_ATS: ATSAnalysisResult = {
  overallScore: 78,
  badgeLabel: 'ATS Compatible (Good)',
  badgeVariant: 'success',
  summary:
    'Strong academic baseline; resolving 2 formatting & license gaps can lift score to 90+.',
  subScores: [
    {
      name: 'Readability',
      score: 88,
      status: 'Pass',
      note: 'Clear bullet hierarchy and active technical verbs.',
    },
    {
      name: 'Section Completeness',
      score: 84,
      status: 'Pass',
      note: 'Education, FYP, internships, and contact info present.',
    },
    {
      name: 'Formatting Safety',
      score: 64,
      status: 'Warning',
      note: 'Two-column skills table may scramble in older ATS parsers.',
    },
    {
      name: 'Keyword Density',
      score: 76,
      status: 'Pass',
      note: 'Good MATLAB, PLC, and Python coverage; missing PEC ID.',
    },
  ],
  weaknesses: [
    {
      category: 'Header & Registration',
      title: 'Missing PEC Registration Number',
      impact: 'High Impact',
      evidence:
        '"Muhammad Hamza Tariq | B.E. Electrical Engineering (NUST, 2025) | Lahore, Pakistan"',
      improvement:
        'Add your PEC Registration ID (e.g., PEC Reg: ELECT/58492) directly in the header so automated screens for public-sector and EPC roles mark you eligible.',
    },
    {
      category: 'Internship Experience',
      title: 'Duty-Focused Bullet Without Quantified Output',
      impact: 'Medium Impact',
      evidence:
        '"Worked with senior engineers on substation testing and helped prepare daily load reports."',
      improvement:
        'Rewrite with measurable scope: "Assisted in 132kV substation relay testing and automated daily load-flow reports in Excel/MATLAB, cutting prep time by 30%."',
    },
    {
      category: 'Skills & Layout',
      title: 'Multi-Column Table Blocks ATS Keyword Extraction',
      impact: 'Formatting Risk',
      evidence:
        '"[2-Column Table] Tools: MATLAB | Simulink | ETAP || Languages: Python | C++"',
      improvement:
        'Replace the 2-column table with comma-separated single-line categories (e.g., "Simulation & Power: MATLAB, Simulink, ETAP") for 100% ATS parsing accuracy.',
    },
  ],
  recommendedRoles: [
    {
      roleTitle: 'Graduate Power Systems Engineer',
      sector: 'Energy, Oil & Gas',
      fitLevel: 'Strong Fit',
      whyYouQualify:
        'Backed by your 132kV substation internship, ETAP load-flow simulation, and BE Electrical Engineering degree.',
      nextSkillToUnlock: 'SCADA HMI',
    },
    {
      roleTitle: 'Junior Grid & Protection Engineer',
      sector: 'Engineering',
      fitLevel: 'Strong Fit',
      whyYouQualify:
        'Directly supported by your Simulink relay protection coursework and AutoCAD drafting experience.',
      nextSkillToUnlock: 'PSS/E',
    },
    {
      roleTitle: 'Associate Embedded Systems Engineer',
      sector: 'IT & Software',
      fitLevel: 'Emerging Fit',
      whyYouQualify:
        'Your Python telemetry scripts and smart-meter hardware prototype translate well to IoT device engineering.',
      nextSkillToUnlock: 'RTOS / MQTT',
    },
  ],
};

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
] as const;

const CITY_FILTERS = [
  'All Cities',
  'Lahore',
  'Islamabad',
  'Karachi',
  'Faisalabad',
  'Remote',
] as const;

const SAMPLE_JOBS: JobRecommendation[] = [
  {
    id: 'sample-1',
    title: 'Graduate Trainee Engineer — Power Systems',
    company: 'Engro Energy Limited',
    sector: 'Energy, Oil & Gas',
    city: 'Karachi',
    workMode: 'Full-time · On-site',
    matchScore: 92,
    eligibilityStatus: 'Eligible (Strong Fit)',
    eligibilityTier: 'eligible_strong',
    isEligible: true,
    matchedSkills: ['MATLAB', 'ETAP', 'Substation Testing'],
    missingSkills: ['SCADA HMI'],
    scoreBreakdown: {
      skillOverlapScore: 48,
      experienceFitScore: 15,
      educationFitScore: 15,
      locationMatchScore: 14,
    },
    explanation:
      'Your 132kV substation internship and ETAP load-flow project directly align with Engro’s graduate rotation requirements.',
    applyUrl: '#jobs',
  },
  {
    id: 'sample-2',
    title: 'Junior Electrical Engineer — Grid Design',
    company: 'NESPAK',
    sector: 'Engineering',
    city: 'Lahore',
    workMode: 'Full-time · On-site',
    matchScore: 86,
    eligibilityStatus: 'Missing Mandatory License: PEC',
    eligibilityTier: 'missing_license',
    isEligible: false,
    matchedSkills: ['Simulink', 'Relay Protection', 'AutoCAD'],
    missingSkills: ['PEC Registration', 'PSS/E'],
    scoreBreakdown: {
      skillOverlapScore: 41,
      experienceFitScore: 15,
      educationFitScore: 15,
      locationMatchScore: 15,
    },
    explanation:
      'Strong academic fit on grid protection and AutoCAD drafting; add your active PEC number before applying.',
    applyUrl: '#jobs',
  },
  {
    id: 'sample-3',
    title: 'Associate Embedded Systems Engineer',
    company: 'Jazz Pakistan (Digital Labs)',
    sector: 'Telecom & Cyber Security',
    city: 'Islamabad',
    workMode: 'Full-time · Hybrid',
    matchScore: 81,
    eligibilityStatus: 'Eligible (Strong Fit)',
    eligibilityTier: 'eligible_strong',
    isEligible: true,
    matchedSkills: ['Python', 'C++', 'IoT Sensors'],
    missingSkills: ['MQTT', 'RTOS'],
    scoreBreakdown: {
      skillOverlapScore: 40,
      experienceFitScore: 15,
      educationFitScore: 15,
      locationMatchScore: 11,
    },
    explanation:
      'Your Python telemetry scripts and final-year smart-meter hardware prototype match Jazz’s IoT gateway team.',
    applyUrl: '#jobs',
  },
  {
    id: 'sample-4',
    title: 'Junior Automation & Data Analyst',
    company: 'Systems Limited',
    sector: 'IT & Software',
    city: 'Lahore',
    workMode: 'Full-time · Hybrid',
    matchScore: 77,
    eligibilityStatus: 'Eligible (Strong Fit)',
    eligibilityTier: 'eligible_strong',
    isEligible: true,
    matchedSkills: ['Python', 'MATLAB', 'Excel Modeling'],
    missingSkills: ['SQL', 'Power BI'],
    scoreBreakdown: {
      skillOverlapScore: 37,
      experienceFitScore: 15,
      educationFitScore: 10,
      locationMatchScore: 15,
    },
    explanation:
      'Solid quantitative and Python scripting background; completing a weekend SQL refresher will boost interview odds.',
    applyUrl: '#jobs',
  },
];

function getImpactIcon(impact: WeaknessFinding['impact']) {
  if (impact === 'High Impact') return 'warning';
  if (impact === 'Formatting Risk') return 'table_rows';
  return 'edit_note';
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
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scoreSectionRef = useRef<HTMLElement | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<string>(
    'Hamza_Tariq_BE_Electrical_CV.pdf'
  );
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusText, setStatusText] = useState<string>(
    'Showing analysis for uploaded sample CV'
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [validationNotice, setValidationNotice] = useState<string | null>(null);

  const [profile, setProfile] = useState<StructuredCV | null>(null);
  const [ats, setAts] = useState<ATSAnalysisResult>(SAMPLE_ATS);
  const [jobs, setJobs] = useState<JobRecommendation[]>(SAMPLE_JOBS);
  const [hasLiveResult, setHasLiveResult] = useState(false);
  const [selectedSector, setSelectedSector] = useState<string>('All Sectors');
  const [selectedCity, setSelectedCity] = useState<string>('All Cities');
  const [showAllJobs, setShowAllJobs] = useState(false);

  const handleFileSelected = (file: File | null | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    setValidationNotice(null);

    const lowerName = file.name.toLowerCase();
    const isPdf =
      lowerName.endsWith('.pdf') || file.type === 'application/pdf';
    const isDocx =
      lowerName.endsWith('.docx') ||
      file.type ===
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

    if (!isPdf && !isDocx) {
      setSelectedFile(null);
      const msg = `"${file.name}" is not a supported format. Please upload a PDF (.pdf) or Word (.docx) CV file.`;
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
    setStatusText('Extracting CV text & normalizing skills with Gemini...');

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
      setStatusText(
        'Computing ATS-readiness score, evidence-based weaknesses & Pakistani job matches...'
      );

      const [analyzeRes, jobsRes] = await Promise.all([
        fetch('/api/cv/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            resumeId: uploadData.resumeId,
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

      setAts({
        overallScore: analyzeData.overallScore,
        badgeLabel: analyzeData.badgeLabel,
        badgeVariant: analyzeData.badgeVariant,
        summary: analyzeData.summary,
        subScores: analyzeData.subScores,
        weaknesses: analyzeData.weaknesses,
        recommendedRoles: analyzeData.recommendedRoles || [],
      });
      setJobs(jobsData.recommendations || []);
      setSelectedSector('All Sectors');
      setSelectedCity('All Cities');
      setShowAllJobs(false);
      setHasLiveResult(true);
      setStatusText(`Analysis complete for ${uploadData.fileName}`);

      if (hasMissingKeyCVSections(uploadData.structured)) {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        scoreSectionRef.current?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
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

  const circumference = 314.16;
  const strokeDashoffset = circumference * (1 - ats.overallScore / 100);
  const filteredJobs = jobs.filter((job) => {
    const sectorMatch =
      selectedSector === 'All Sectors' ||
      job.sector.toLowerCase() === selectedSector.toLowerCase();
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

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Header */}
      <header className="bg-light-surface-container-lowest border-b border-light-outline-variant">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <a href="#top" className="flex items-center gap-3">
            <span
              className="w-10 h-10 rounded-md bg-light-primary text-light-on-primary flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <svg
                className="w-6 h-6"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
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
            <div className="flex flex-col">
              <span className="font-headline text-headline-sm text-light-primary">
                CareerPilot AI
              </span>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Pakistan Career Intelligence
              </span>
            </div>
          </a>

          <nav
            className="hidden md:flex items-center gap-6"
            aria-label="Primary sections"
          >
            <a
              href="#upload"
              className="font-body text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
            >
              CV Upload
            </a>
            <a
              href="#ats-score"
              className="font-body text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
            >
              ATS Score
            </a>
            <a
              href="#weaknesses"
              className="font-body text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
            >
              Improvements
            </a>
            <a
              href="#jobs"
              className="font-body text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change"
            >
              Matched Jobs
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success-container text-on-success-container">
              <span
                className="w-2 h-2 rounded-full bg-success"
                aria-hidden="true"
              />
              <span className="font-body text-label-md">HEC &amp; PEC Ready</span>
            </span>
          </div>
        </div>
      </header>

      <main
        id="top"
        className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 flex flex-col gap-12"
      >
        {hasLiveResult && hasMissingKeyCVSections(profile) && (
          <div
            role="alert"
              className="bg-warning-container border border-warning/30 text-on-warning-container px-5 py-4 rounded-lg font-body text-body-md flex items-center gap-3"
            >
              <span
                className="material-symbols-outlined text-headline-sm text-warning shrink-0"
                aria-hidden="true"
              >
                warning
              </span>
            <span>
              This document does not appear to be a standard CV — key sections are missing.
            </span>
          </div>
        )}

        {/* 1. Hero & CV Upload Section */}
        <section
          id="upload"
          className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
        >
          <div className="lg:col-span-6 flex flex-col gap-4">
            <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-light-surface-container-low border border-light-outline-variant">
              <span
                className="material-symbols-outlined text-body-md text-light-secondary"
                aria-hidden="true"
              >
                verified
              </span>
              <span className="font-body text-label-md text-light-primary">
                Built for Pakistani Students &amp; Graduates
              </span>
            </div>

            <h1 className="font-headline text-display-lg text-light-primary text-balance">
              Evidence-Based CV Analysis &amp; Pakistani Job Matching
            </h1>

            <p className="font-body text-body-lg text-light-on-surface-variant text-pretty max-w-prose">
              Upload your CV to receive a transparent ATS-readiness breakdown,
              line-by-line evidence of weak phrasing, and verified job matches
              across Lahore, Islamabad, and Karachi.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <div className="flex items-center gap-2 text-light-on-surface-variant">
                <span
                  className="material-symbols-outlined text-body-lg text-light-secondary"
                  aria-hidden="true"
                >
                  check_circle
                </span>
                <span className="font-body text-body-md">
                  Quoted CV Evidence
                </span>
              </div>
              <div className="flex items-center gap-2 text-light-on-surface-variant">
                <span
                  className="material-symbols-outlined text-body-lg text-light-secondary"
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

          <div className="lg:col-span-6 flex flex-col gap-4">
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
                  ? 'border-light-secondary'
                  : 'border-light-outline-variant hover:border-light-secondary'
              } bg-light-surface-container-low rounded-lg p-6 flex flex-col items-center text-center gap-4 transition-colors duration-state-change`}
            >
              <div className="w-12 h-12 rounded-full bg-light-surface-container-lowest border border-light-outline-variant flex items-center justify-center text-light-primary">
                <span
                  className="material-symbols-outlined text-headline-md"
                  aria-hidden="true"
                >
                  upload_file
                </span>
              </div>

              <div className="flex flex-col gap-1">
                <p className="font-headline text-headline-sm text-light-on-surface">
                  Drag and drop your CV here
                </p>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Accepts PDF and DOCX files up to 5 MB
                </p>
              </div>

              <label
                htmlFor="cv-file-input"
                className="inline-flex items-center gap-2 px-4 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-primary hover:bg-light-surface-container cursor-pointer transition-colors duration-state-change"
              >
                <span
                  className="material-symbols-outlined text-body-lg"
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
                  accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  className="sr-only"
                  onChange={(e) => handleFileSelected(e.target.files?.[0])}
                />
              </label>

              <div className="w-full bg-light-surface-container-lowest border border-light-outline-variant rounded-md px-4 py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="material-symbols-outlined text-body-lg text-light-secondary shrink-0"
                    aria-hidden="true"
                  >
                    description
                  </span>
                  <span className="font-mono text-mono-sm text-light-on-surface truncate">
                    {selectedFileName}
                  </span>
                </div>
                <span className="font-body text-label-md text-on-success-container bg-success-container px-2.5 py-0.5 rounded-full shrink-0">
                  {isProcessing
                    ? 'Analyzing'
                    : selectedFile
                    ? 'Ready'
                    : 'Sample'}
                </span>
              </div>
            </div>

            {validationNotice && (
              <div
                role="status"
                className="bg-warning-container text-on-warning-container px-4 py-3 rounded-md font-body text-body-md flex items-center gap-2"
              >
                <span
                  className="material-symbols-outlined text-body-lg shrink-0"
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
                className="bg-light-error-container text-light-on-error-container px-4 py-3 rounded-md font-body text-body-md flex items-center gap-2"
              >
                <span
                  className="material-symbols-outlined text-body-lg shrink-0"
                  aria-hidden="true"
                >
                  error
                </span>
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="flex items-center justify-between gap-4">
              <span className="font-body text-body-sm text-light-on-surface-variant">
                {statusText}
              </span>
              <button
                type="button"
                disabled={isProcessing}
                onClick={handleAnalyze}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-secondary transition-colors duration-state-change ease-state-change cursor-pointer shrink-0"
              >
                <span
                  className="material-symbols-outlined text-body-lg"
                  aria-hidden="true"
                >
                  {isProcessing ? 'hourglass_top' : 'auto_awesome'}
                </span>
                <span className="font-body text-label-lg">
                  {isProcessing ? 'Analyzing...' : 'Analyze My CV'}
                </span>
              </button>
            </div>
          </div>
        </section>

        {/* Extracted Profile Summary Strip (shown after real CV upload) */}
        {hasLiveResult && profile && (
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-col gap-0.5">
                <span className="font-body text-label-md text-light-on-surface-variant">
                  Extracted Candidate Profile (Saved to Neon)
                </span>
                <h2 className="font-headline text-headline-sm text-light-primary">
                  {profile.name}
                  {profile.city ? ` · ${profile.city}` : ''}
                  {` · ${profile.experience_years} yr${profile.experience_years === 1 ? '' : 's'} experience`}
                </h2>
              </div>
              {profile.certifications.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {profile.certifications.map((cert, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-1 rounded-full bg-light-surface-container-low border border-light-outline-variant font-body text-label-md text-light-primary"
                    >
                      {cert}
                    </span>
                  ))}
                </div>
              )}
            </div>
            {profile.skills.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-body text-label-md text-light-on-surface-variant mr-1">
                  Normalized Skills:
                </span>
                {profile.skills.map((skill, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded-full bg-light-surface-container-low border border-light-outline-variant font-body text-label-md text-light-on-surface"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            )}
          </section>
        )}

        {/* 2. ATS-Readiness Score Card */}
        <section
          ref={scoreSectionRef}
          id="ats-score"
          className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-8 flex flex-col gap-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-light-outline-variant pb-5">
            <div className="flex flex-col gap-1">
              <h2 className="font-headline text-headline-md text-light-primary">
                CareerPilot Transparent ATS-Readiness Assessment
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Weighted audit across parsing safety, structure, readability,
                and Pakistani industry keywords
              </p>
            </div>
            <span
              role="status"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full ${
                ats.badgeVariant === 'success'
                  ? 'bg-success-container text-on-success-container'
                  : ats.badgeVariant === 'warning'
                  ? 'bg-warning-container text-on-warning-container'
                  : 'bg-light-error-container text-light-on-error-container'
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
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Circular Score */}
            <div className="lg:col-span-4 flex flex-col items-center justify-center gap-3 p-6 bg-light-surface-container-low rounded-md border border-light-outline-variant">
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
                    className="stroke-light-surface-variant"
                    strokeWidth="10"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="50"
                    fill="none"
                    className={
                      ats.overallScore >= 65
                        ? 'stroke-light-secondary'
                        : 'stroke-warning'
                    }
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-headline text-display-lg text-light-primary tabular-nums">
                    {ats.overallScore}
                  </span>
                  <span className="font-body text-label-md text-light-on-surface-variant tabular-nums">
                    out of 100
                  </span>
                </div>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant text-center">
                {ats.summary}
              </p>
            </div>

            {/* 4 Sub-score Bars */}
            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
              {ats.subScores.map((sub) => {
                const isPass = sub.status === 'Pass';
                return (
                  <div
                    key={sub.name}
                    className="bg-light-surface-container-low border border-light-outline-variant rounded-md p-5 flex flex-col gap-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-headline text-headline-sm text-light-on-surface">
                        {sub.name}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full ${
                          isPass
                            ? 'bg-success-container text-on-success-container'
                            : 'bg-warning-container text-on-warning-container'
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
                      <div className="flex-1 h-2.5 rounded-full bg-light-surface-variant overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isPass ? 'bg-light-secondary' : 'bg-warning'
                          }`}
                          style={{ width: `${sub.score}%` }}
                        />
                      </div>
                      <span
                        className={`font-body text-label-lg tabular-nums ${
                          isPass ? 'text-light-primary' : 'text-warning'
                        }`}
                      >
                        {sub.score}%
                      </span>
                    </div>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {sub.note}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 3. CV Weaknesses & Improvements Panel */}
        <section id="weaknesses" className="flex flex-col gap-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-col gap-1">
              <h2 className="font-headline text-headline-lg text-light-primary">
                CV Weaknesses &amp; Improvements
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Exact issues detected in your uploaded CV, paired with quoted
                evidence and actionable fixes.
              </p>
            </div>
            <span className="font-body text-label-md text-light-on-surface-variant bg-light-surface-container-lowest border border-light-outline-variant px-3 py-1.5 rounded-full tabular-nums">
              {ats.weaknesses.length} Finding
              {ats.weaknesses.length === 1 ? '' : 's'} Prioritized
            </span>
          </div>

          <div className="grid grid-cols-1 gap-5">
            {ats.weaknesses.map((w, idx) => (
              <article
                key={idx}
                className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col gap-4"
              >
                <header className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-light-primary text-light-on-primary font-body text-label-md whitespace-nowrap">
                      {w.category}
                    </span>
                    <h3 className="font-headline text-headline-sm text-light-on-surface">
                      {w.title}
                    </h3>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-warning-container text-on-warning-container whitespace-nowrap">
                    <span
                      className="material-symbols-outlined text-body-md"
                      aria-hidden="true"
                    >
                      {getImpactIcon(w.impact)}
                    </span>
                    <span className="font-body text-label-md">{w.impact}</span>
                  </span>
                </header>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-light-surface-container-low border border-light-outline-variant rounded-md p-4 flex flex-col gap-1.5">
                    <span className="font-body text-label-md text-light-on-surface-variant">
                      Evidence Quoted from CV
                    </span>
                    <p className="font-mono text-mono-sm text-light-on-surface">
                      {w.evidence}
                    </p>
                  </div>

                  <div className="bg-success-container rounded-md p-4 flex flex-col gap-1.5">
                    <span className="font-body text-label-md text-on-success-container">
                      Actionable Improvement Tip
                    </span>
                    <p className="font-body text-body-md text-on-success-container">
                      {w.improvement}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* 3.5 Recommended Career Roles & Paths Based on Your CV */}
        {ats.recommendedRoles && ats.recommendedRoles.length > 0 && (
          <section id="career-roles" className="flex flex-col gap-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex flex-col gap-1">
                <h2 className="font-headline text-headline-lg text-light-primary">
                  Recommended Career Roles &amp; Paths Based on Your CV
                </h2>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Specific job titles grounded strictly in your verified education,
                  skills, and projects.
                </p>
              </div>
              <span className="font-body text-label-md text-light-primary bg-light-surface-container-lowest border border-light-outline-variant px-3 py-1.5 rounded-full tabular-nums">
                {ats.recommendedRoles.length} Career Paths
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
              {ats.recommendedRoles.map((role, idx) => (
                <article
                  key={`${role.roleTitle}-${idx}`}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col justify-between gap-4 h-full"
                >
                  <div className="flex flex-col gap-3">
                    <header className="flex items-start justify-between gap-3">
                      <div className="flex flex-col gap-1">
                        <span className="font-body text-label-md text-light-secondary">
                          {role.sector}
                        </span>
                        <h3 className="font-headline text-headline-sm text-light-on-surface">
                          {role.roleTitle}
                        </h3>
                      </div>
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full font-body text-label-md whitespace-nowrap shrink-0 ${
                          role.fitLevel === 'Strong Fit'
                            ? 'bg-success-container text-on-success-container'
                            : 'bg-warning-container text-on-warning-container'
                        }`}
                      >
                        {role.fitLevel}
                      </span>
                    </header>

                    <div className="bg-light-surface-container-low border border-light-outline-variant rounded-md p-3.5 flex flex-col gap-1">
                      <span className="font-body text-label-md text-light-on-surface-variant">
                        Why You Qualify (Evidence from CV)
                      </span>
                      <p className="font-body text-body-sm text-light-on-surface">
                        {role.whyYouQualify}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-light-outline-variant flex items-center justify-between gap-2">
                    <span className="font-body text-label-md text-light-on-surface-variant">
                      1 Skill to Unlock Next:
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-light-primary text-light-on-primary font-body text-label-md">
                      {role.nextSkillToUnlock}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* 4. Pakistani Job Recommendations Grid */}
        <section id="jobs" className="flex flex-col gap-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-col gap-1">
              <h2 className="font-headline text-headline-lg text-light-primary">
                Pakistani Job Recommendations
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Matched against live roles across 14 sectors in Lahore, Islamabad,
                Karachi, Faisalabad, Peshawar, and Remote with transparent skill and
                licensing checks.
              </p>
            </div>
            <span className="font-body text-label-md text-light-primary bg-light-surface-container-lowest border border-light-outline-variant px-3 py-1.5 rounded-full tabular-nums">
              {eligibleCount} Eligible / {jobs.length} Total Roles
            </span>
          </div>

          {/* Sector & City Filters */}
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-5 flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <span className="font-body text-label-md text-light-on-surface-variant">
                Filter by Sector
              </span>
              <div className="flex flex-wrap gap-2">
                {SECTOR_FILTERS.map((sector) => {
                  const isActive = selectedSector === sector;
                  return (
                    <button
                      key={sector}
                      type="button"
                      onClick={() => {
                        setSelectedSector(sector);
                        setShowAllJobs(false);
                      }}
                      className={`px-3 py-1.5 rounded-full font-body text-label-md transition-colors duration-state-change cursor-pointer border ${
                        isActive
                          ? 'bg-light-primary text-light-on-primary border-light-primary'
                          : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant hover:border-light-secondary'
                      }`}
                    >
                      {sector}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-light-outline-variant">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-body text-label-md text-light-on-surface-variant mr-1">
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
                      className={`px-3 py-1 rounded-full font-body text-label-md transition-colors duration-state-change cursor-pointer border ${
                        isActive
                          ? 'bg-light-secondary text-light-on-secondary border-light-secondary'
                          : 'bg-light-surface-container-low text-light-on-surface border-light-outline-variant hover:border-light-secondary'
                      }`}
                    >
                      {city}
                    </button>
                  );
                })}
              </div>
              <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                Showing {visibleJobs.length} of {filteredJobs.length} matching jobs
              </span>
            </div>
          </div>

          {filteredJobs.length === 0 ? (
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-8 text-center flex flex-col items-center gap-3">
              <p className="font-body text-body-md text-light-on-surface-variant">
                No jobs match the selected sector and city filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedSector('All Sectors');
                  setSelectedCity('All Cities');
                }}
                className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-body text-label-md cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                {visibleJobs.map((job) => (
              <article
                key={job.id}
                className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-6 flex flex-col justify-between gap-5 h-full"
              >
                <div className="flex flex-col gap-4">
                  <header className="flex items-start justify-between gap-3">
                    <div className="flex flex-col gap-1">
                      <h3 className="font-headline text-headline-sm text-light-on-surface">
                        {job.title}
                      </h3>
                      <p className="font-body text-body-md text-light-on-surface-variant">
                        {job.company} · {job.city}
                      </p>
                    </div>
                    <span className="inline-flex items-center px-3 py-1 rounded-full bg-light-primary text-light-on-primary tabular-nums shrink-0">
                      <span className="font-body text-label-md">
                        {job.matchScore}% Match
                      </span>
                    </span>
                  </header>

                  <div>
                    {job.eligibilityTier === 'eligible_strong' ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success-container text-on-success-container">
                        <span
                          className="material-symbols-outlined text-body-md"
                          aria-hidden="true"
                        >
                          check_circle
                        </span>
                        <span className="font-body text-label-md">
                          {job.eligibilityStatus}
                        </span>
                      </span>
                    ) : job.eligibilityTier === 'partial_match' ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 text-blue-800">
                        <span
                          className="material-symbols-outlined text-body-md"
                          aria-hidden="true"
                        >
                          tune
                        </span>
                        <span className="font-body text-label-md">
                          {job.eligibilityStatus}
                        </span>
                      </span>
                    ) : job.eligibilityTier === 'missing_license' ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-warning-container text-on-warning-container">
                        <span
                          className="material-symbols-outlined text-body-md"
                          aria-hidden="true"
                        >
                          warning
                        </span>
                        <span className="font-body text-label-md">
                          {job.eligibilityStatus}
                        </span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-surface-container text-light-on-surface-variant border border-light-outline-variant">
                        <span
                          className="material-symbols-outlined text-body-md"
                          aria-hidden="true"
                        >
                          info
                        </span>
                        <span className="font-body text-label-md">
                          {job.eligibilityStatus}
                        </span>
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col gap-2">
                    <span className="font-body text-label-md text-light-on-surface-variant">
                      Matched Skills
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {job.matchedSkills.length > 0 ? (
                        job.matchedSkills.map((skill) => (
                          <span
                            key={skill}
                            className="px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-body text-label-md"
                          >
                            {skill}
                          </span>
                        ))
                      ) : (
                        <span className="font-body text-body-sm text-light-on-surface-variant">
                          None detected
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <span className="font-body text-label-md text-light-on-surface-variant">
                      Missing Skills
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {job.missingSkills.length > 0 ? (
                        job.missingSkills.map((skill) => (
                          <span
                            key={skill}
                            className="px-2.5 py-1 rounded-full bg-light-error-container text-light-on-error-container font-body text-label-md"
                          >
                            {skill}
                          </span>
                        ))
                      ) : (
                        <span className="font-body text-body-sm text-on-success-container">
                          All required skills matched
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="font-body text-body-md text-light-on-surface-variant">
                    <strong className="text-light-on-surface">
                      Why You Match:
                    </strong>{' '}
                    {job.explanation}
                  </p>

                  <div className="font-body text-body-sm text-light-on-surface-variant bg-light-surface-container-low rounded px-3 py-2 tabular-nums">
                    Score Breakdown: Skills {job.scoreBreakdown.skillOverlapScore}/55 · Exp{' '}
                    {job.scoreBreakdown.experienceFitScore}/15 · Edu{' '}
                    {job.scoreBreakdown.educationFitScore}/15 · Location{' '}
                    {job.scoreBreakdown.locationMatchScore}/15
                  </div>
                </div>

                <footer className="pt-4 border-t border-light-outline-variant flex items-center justify-between">
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    {job.workMode}
                  </span>
                  <a
                    href={job.applyUrl || '#jobs'}
                    target={job.applyUrl && job.applyUrl.startsWith('http') ? '_blank' : undefined}
                    rel={
                      job.applyUrl && job.applyUrl.startsWith('http')
                        ? 'noopener noreferrer'
                        : undefined
                    }
                    className="inline-flex items-center gap-1.5 font-body text-label-lg text-light-primary hover:text-light-secondary transition-colors duration-state-change"
                  >
                    <span>Apply Now</span>
                    <span
                      className="material-symbols-outlined text-body-lg"
                      aria-hidden="true"
                    >
                      arrow_forward
                    </span>
                  </a>
                </footer>
              </article>
                ))}
              </div>

              {filteredJobs.length > 6 && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAllJobs((prev) => !prev)}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-state-change font-body text-label-lg cursor-pointer"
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
      </main>

      {/* Footer */}
      <footer className="bg-light-surface-container-lowest border-t border-light-outline-variant mt-8">
        <div className="max-w-6xl mx-auto px-6 py-6 flex flex-wrap items-center justify-between gap-4">
          <span className="font-body text-body-sm text-light-on-surface-variant">
            CareerPilot AI · Transparent CV Diagnostics &amp; Verified Pakistani
            Job Matching
          </span>
          <span className="font-body text-body-sm text-light-on-surface-variant">
            Lahore · Islamabad · Karachi
          </span>
        </div>
      </footer>
    </div>
  );
}
