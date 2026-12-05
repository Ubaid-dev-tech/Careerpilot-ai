import { NextRequest, NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { loadSkillNormalizationMap, normalizeSkills } from '@/lib/skills';
import type {
  EligibilityTier,
  JobRecommendation,
  StructuredCV,
} from '@/types/careerpilot';

export const runtime = 'nodejs';

interface JobRow {
  id: string;
  title: string;
  company: string;
  sector: string;
  city: string;
  country: string;
  is_remote: boolean;
  experience_min: string | number | null;
  education_required: string | null;
  mandatory_licenses: string[] | null;
  mandatory_skills: string[] | null;
  preferred_skills: string[] | null;
  description: string;
  application_url: string;
}

const LICENSE_PATTERNS: Record<string, RegExp> = {
  PEC: /\b(pec|pakistan engineering council)\b/i,
  PMDC: /\b(pmdc|pmc|pakistan medical (and dental|&) council|pakistan medical commission)\b/i,
};

function hasLicense(
  license: string,
  rawText: string,
  structured: StructuredCV
): boolean {
  const combined = [
    rawText,
    ...(structured.certifications || []),
    ...(structured.skills || []),
  ].join(' ');

  const pattern = LICENSE_PATTERNS[license.toUpperCase()];
  if (pattern) {
    return pattern.test(combined);
  }
  const escaped = license.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`\\b${escaped}\\b`, 'i').test(combined);
}

function computeEducationMetrics(
  educationRequired: string | null,
  candidateEducation: StructuredCV['education']
): { eduBase: number; domainRelevance: number } {
  if (!educationRequired || educationRequired.trim() === '') {
    return { eduBase: 15, domainRelevance: 1.0 };
  }
  if (!candidateEducation || candidateEducation.length === 0) {
    return { eduBase: 3, domainRelevance: 0.2 };
  }

  const reqLower = educationRequired.toLowerCase();
  const candText = candidateEducation
    .map((e) => `${e.degree} ${e.institution}`)
    .join(' ')
    .toLowerCase();

  const stopWords = new Set(['bs', 'be', 'b.e', 'b.s', 'ms', 'in', 'or', 'and', 'of', '/']);
  const reqTokens = reqLower
    .split(/[\s,/]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 1 && !stopWords.has(t));

  const matchedTokens = reqTokens.filter((t) => candText.includes(t));
  if (matchedTokens.length >= 2) {
    return { eduBase: 15, domainRelevance: 1.0 };
  }
  if (matchedTokens.length === 1) {
    return { eduBase: 11, domainRelevance: 0.65 };
  }

  if (/\b(bs|be|b\.e|b\.s|bachelor|mbbs)\b/i.test(candText)) {
    return { eduBase: 5, domainRelevance: 0.3 };
  }
  return { eduBase: 2, domainRelevance: 0.15 };
}

const TIER_SORT_RANK: Record<EligibilityTier, number> = {
  eligible_strong: 1,
  partial_match: 2,
  missing_license: 3,
  low_skill: 4,
};

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const resumeId: string | undefined = body.resumeId;
    let rawText: string | undefined = body.rawText;
    let structured: StructuredCV | undefined = body.structured;

    const pool = getPool();

    if (resumeId && (!rawText || !structured)) {
      const res = await pool.query<{
        extracted_text: string;
        structured_profile: StructuredCV;
      }>(
        `SELECT extracted_text, structured_profile FROM resumes WHERE id = $1`,
        [resumeId]
      );
      if (res.rows.length === 0) {
        return NextResponse.json({ error: 'Resume not found.' }, { status: 404 });
      }
      rawText = rawText || res.rows[0].extracted_text;
      structured = structured || res.rows[0].structured_profile;
    }

    if (!rawText || !structured) {
      return NextResponse.json(
        { error: 'Missing CV profile for job matching.' },
        { status: 400 }
      );
    }

    const [{ aliasToCanonical }, jobsRes] = await Promise.all([
      loadSkillNormalizationMap(),
      pool.query<JobRow>(
        `SELECT id, title, company, sector, city, country, is_remote,
                experience_min, education_required, mandatory_licenses,
                mandatory_skills, preferred_skills, description, application_url
         FROM jobs
         WHERE status = 'active'`
      ),
    ]);

    const normalizedCandidateSkills = normalizeSkills(
      structured.skills || [],
      aliasToCanonical
    );
    const candidateSkillSet = new Set(
      normalizedCandidateSkills.map((s) => s.toLowerCase())
    );
    const lowerRawText = rawText.toLowerCase();
    const candidateCity = (structured.city || '').trim().toLowerCase();
    const candidateExp = Number(structured.experience_years || 0);

    const recommendations: JobRecommendation[] = jobsRes.rows.map((job: JobRow) => {
      const mandatoryLicenses = Array.isArray(job.mandatory_licenses)
        ? job.mandatory_licenses
        : [];
      const mandatorySkills = Array.isArray(job.mandatory_skills)
        ? job.mandatory_skills
        : [];
      const preferredSkills = Array.isArray(job.preferred_skills)
        ? job.preferred_skills
        : [];

      // 1. Hard license check
      const missingLicenses = mandatoryLicenses.filter(
        (lic) => !hasLicense(lic, rawText!, structured!)
      );
      const licensesMet = missingLicenses.length === 0;

      // 2. Skill overlap (55 points max)
      const matchedSkills: string[] = [];
      const missingSkills: string[] = [];

      const hasSkill = (skillName: string) => {
        const canonical =
          aliasToCanonical.get(skillName.trim().toLowerCase()) ?? skillName.trim();
        return (
          candidateSkillSet.has(canonical.toLowerCase()) ||
          candidateSkillSet.has(skillName.trim().toLowerCase()) ||
          lowerRawText.includes(skillName.trim().toLowerCase())
        );
      };

      let mandatoryMatchedCount = 0;
      for (const s of mandatorySkills) {
        if (hasSkill(s)) {
          mandatoryMatchedCount++;
          matchedSkills.push(s);
        } else {
          missingSkills.push(s);
        }
      }

      let preferredMatchedCount = 0;
      for (const s of preferredSkills) {
        if (hasSkill(s)) {
          preferredMatchedCount++;
          matchedSkills.push(s);
        } else {
          missingSkills.push(s);
        }
      }

      if (!licensesMet) {
        for (const lic of missingLicenses) {
          missingSkills.unshift(`${lic} Registration`);
        }
      }

      let skillOverlapScore = 0;
      if (mandatorySkills.length > 0 && preferredSkills.length > 0) {
        skillOverlapScore = Math.round(
          (mandatoryMatchedCount / mandatorySkills.length) * 40 +
            (preferredMatchedCount / preferredSkills.length) * 15
        );
      } else if (mandatorySkills.length > 0) {
        skillOverlapScore = Math.round(
          (mandatoryMatchedCount / mandatorySkills.length) * 55
        );
      } else if (preferredSkills.length > 0) {
        skillOverlapScore = Math.round(
          (preferredMatchedCount / preferredSkills.length) * 55
        );
      }

      // 3. Experience & Education fit (15 points each)
      const minExp = Number(job.experience_min ?? 0);
      let expBase = 15;
      if (candidateExp < minExp) {
        const gap = minExp - candidateExp;
        expBase = gap <= 0.5 ? 10 : gap <= 1 ? 6 : 2;
      }

      const { eduBase, domainRelevance } = computeEducationMetrics(
        job.education_required,
        structured!.education
      );

      // 4. Pakistani city / remote match (15 points max)
      const jobCity = (job.city || '').trim().toLowerCase();
      const isCityMatch = Boolean(
        candidateCity &&
          jobCity &&
          (candidateCity.includes(jobCity) || jobCity.includes(candidateCity))
      );

      let experienceFitScore = expBase;
      let educationFitScore = eduBase;
      let locationMatchScore = 6;

      if (job.is_remote || isCityMatch) {
        locationMatchScore = 15;
      } else if (!candidateCity) {
        locationMatchScore = 8;
      }

      // When 0 skills match, scale Exp, Edu, and Location proportionally by domain relevance
      // so unrelated jobs naturally score between 10% and 24% instead of clustering at 35%.
      if (matchedSkills.length === 0) {
        experienceFitScore = Math.max(
          3,
          Math.min(8, Math.round(expBase * (0.25 + 0.35 * domainRelevance)))
        );
        educationFitScore = Math.max(
          3,
          Math.min(7, Math.round(eduBase * (0.45 + 0.45 * domainRelevance)))
        );
        locationMatchScore = job.is_remote
          ? 8
          : isCityMatch
          ? 9
          : !candidateCity
          ? 5
          : 4;
      }

      // Exact sum so breakdown always equals matchScore
      const matchScore =
        skillOverlapScore +
        experienceFitScore +
        educationFitScore +
        locationMatchScore;

      // 5. Four accurate eligibility statuses
      let eligibilityTier: EligibilityTier;
      let eligibilityStatus: string;
      let isEligible: boolean;

      if (!licensesMet) {
        eligibilityTier = 'missing_license';
        eligibilityStatus = `Missing Mandatory License: ${missingLicenses.join(', ')}`;
        isEligible = false;
      } else if (matchedSkills.length === 0) {
        eligibilityTier = 'low_skill';
        eligibilityStatus = 'Low Skill Alignment';
        isEligible = false;
      } else if (matchScore < 70) {
        eligibilityTier = 'partial_match';
        eligibilityStatus = 'Partial Match (Skill Gap)';
        isEligible = true;
      } else {
        eligibilityTier = 'eligible_strong';
        eligibilityStatus = 'Eligible (Strong Fit)';
        isEligible = true;
      }

      const locationNote = job.is_remote
        ? 'Remote work across Pakistan available'
        : isCityMatch
        ? `Matches your city (${job.city})`
        : `Based in ${job.city}`;

      const explanationParts: string[] = [];
      if (!licensesMet) {
        explanationParts.push(
          `Ineligible right now because ${missingLicenses.join(', ')} registration is mandatory for this role.`
        );
      } else if (matchedSkills.length === 0) {
        explanationParts.push(
          `Low alignment: none of the required skills (${mandatorySkills.join(', ') || 'core domain skills'}) were found in your CV.`
        );
      } else if (eligibilityTier === 'partial_match') {
        explanationParts.push(
          `Partial match: ${matchedSkills.length} skill${matchedSkills.length > 1 ? 's' : ''} matched (${matchedSkills.slice(0, 3).join(', ')}), but addressing missing skills will strengthen your application.`
        );
      } else {
        explanationParts.push(
          `Strong fit with ${matchedSkills.length} matched skill${matchedSkills.length > 1 ? 's' : ''} (${matchedSkills.slice(0, 3).join(', ')}).`
        );
      }
      explanationParts.push(`${locationNote}.`);

      return {
        id: job.id,
        title: job.title,
        company: job.company,
        sector: job.sector,
        city: job.city,
        workMode: job.is_remote ? 'Full-time · Remote' : 'Full-time · On-site',
        matchScore,
        eligibilityStatus,
        eligibilityTier,
        isEligible,
        matchedSkills: Array.from(new Set(matchedSkills)),
        missingSkills: Array.from(new Set(missingSkills)),
        scoreBreakdown: {
          skillOverlapScore,
          experienceFitScore,
          educationFitScore,
          locationMatchScore,
        },
        explanation: explanationParts.join(' '),
        applyUrl: job.application_url,
      };
    });

    // Sort Order: Eligible (Strong Fit) & Partial Match first, then Missing Mandatory License & Low Skill Alignment
    recommendations.sort((a, b) => {
      const rankDiff =
        TIER_SORT_RANK[a.eligibilityTier] - TIER_SORT_RANK[b.eligibilityTier];
      if (rankDiff !== 0) return rankDiff;
      return b.matchScore - a.matchScore;
    });

    return NextResponse.json({
      recommendations,
    });
  } catch (err) {
    console.error('Error in /api/jobs/recommend:', err);
    const message =
      err instanceof Error ? err.message : 'Failed to recommend jobs.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
