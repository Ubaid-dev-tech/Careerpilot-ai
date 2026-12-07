export interface StructuredCV {
  name: string;
  city: string;
  education: Array<{
    degree: string;
    institution: string;
    year?: string;
    cgpa?: string;
  }>;
  skills: string[];
  experience_years: number;
  projects: Array<{
    title: string;
    description: string;
    technologies?: string[];
  }>;
  certifications: string[];
}

export interface SubScore {
  name: string;
  score: number;
  maxScore?: number;
  points?: number;
  status: 'Pass' | 'Warning' | 'Needs Work';
  note: string;
}

export interface WeaknessFinding {
  category: string;
  title: string;
  impact: 'High Impact' | 'Medium Impact' | 'Formatting Risk';
  evidence: string;
  improvement: string;
  quote?: string;
  issue?: string;
  improvedRewrite?: string;
}

export interface CareerRoleRecommendation {
  roleTitle: string;
  sector: string;
  fitLevel: 'Strong Fit' | 'Emerging Fit';
  whyYouQualify: string;
  nextSkillToUnlock: string;
}

export interface ATSAnalysisResult {
  overallScore: number;
  atsScore?: number;
  badgeLabel: string;
  badgeVariant: 'success' | 'warning' | 'error';
  summary: string;
  overallVerdict?: string;
  subScores: SubScore[];
  strengths?: string[];
  weaknesses: WeaknessFinding[];
  missingKeywords?: string[];
  recommendedRoles?: CareerRoleRecommendation[];
  matchedRoles?: CareerRoleRecommendation[];
  cvRelevantSectors?: string[];
}

export type EligibilityTier =
  | 'eligible_strong'
  | 'partial_match'
  | 'missing_license'
  | 'low_skill';

export interface JobRecommendation {
  id: string | number;
  title: string;
  company: string;
  sector: string;
  city: string;
  workMode: string;
  matchScore: number;
  eligibilityStatus: string;
  eligibilityTier: EligibilityTier;
  isEligible: boolean;
  matchedSkills: string[];
  missingSkills: string[];
  scoreBreakdown: {
    skillOverlapScore: number;
    experienceFitScore: number;
    educationFitScore: number;
    locationMatchScore: number;
  };
  explanation: string;
  applyUrl?: string | null;
}

export interface UploadResponse {
  resumeId: number | string;
  fileName: string;
  fileHash?: string;
  rawText: string;
  structured: StructuredCV;
  normalizedSkills: string[];
}
