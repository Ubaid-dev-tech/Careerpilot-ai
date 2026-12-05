import { NextRequest, NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { loadSkillNormalizationMap, normalizeSkills } from '@/lib/skills';
import type { JobRecommendation, StructuredCV } from '@/types/careerpilot';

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
  'BAR COUNCIL': /\b(bar council|punjab bar|sindh bar|kpk bar|islamabad bar|pakistan bar|advocate|bar-at-law)\b/i,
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

function computeEducationFit(
  educationRequired: string | null,
  candidateEducation: StructuredCV['education']
): number {
  if (!educationRequired || educationRequired.trim() === '') return 15;
  if (!candidateEducation || candidateEducation.length === 0) return 4;

  const reqLower = educationRequired.toLowerCase();
  const candText = candidateEducation
    .map((e) => `${e.degree} ${e.institution}`)
    .join(' ')
    .toLowerCase();

  // Direct degree/domain keyword overlap
  const stopWords = new Set(['bs', 'be', 'b.e', 'b.s', 'ms', 'in', 'or', 'and', 'of', '/']);
  const reqTokens = reqLower
    .split(/[\s,/]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 1 && !stopWords.has(t));

  const matchedTokens = reqTokens.filter((t) => candText.includes(t));
  if (matchedTokens.length >= 2) return 15;
  if (matchedTokens.length === 1) return 11;

  // Check bachelor/master level match
  if (/\b(bs|be|b\.e|b\.s|bachelor|mbbs)\b/i.test(candText)) {
    return 6;
  }
  return 3;
}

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

      // 1. Hard eligibility check for mandatory licenses (e.g., PEC, PMDC)
      const missingLicenses = mandatoryLicenses.filter(
        (lic) => !hasLicense(lic, rawText!, structured!)
      );
      const isEligible = missingLicenses.length === 0;
      const eligibilityStatus = isEligible
        ? 'Eligible'
        : `Missing Mandatory License: ${missingLicenses.join(', ')}`;

      // 2. Skill overlap (55 points max: 40 mandatory + 15 preferred)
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

      if (!isEligible) {
        for (const lic of missingLicenses) {
          missingSkills.unshift(`${lic} Registration`);
        }
      }

      const mandatoryRatio =
        mandatorySkills.length > 0
          ? mandatoryMatchedCount / mandatorySkills.length
          : 1;
      const preferredRatio =
        preferredSkills.length > 0
          ? preferredMatchedCount / preferredSkills.length
          : 1;
      const skillOverlapScore = Math.round(
        mandatoryRatio * 40 + preferredRatio * 15
      );

      // 3. Experience fit (15 points max)
      const minExp = Number(job.experience_min ?? 0);
      let experienceFitScore = 15;
      if (candidateExp < minExp) {
        const gap = minExp - candidateExp;
        experienceFitScore = gap <= 0.5 ? 10 : gap <= 1 ? 6 : 2;
      }

      // 4. Education fit (15 points max)
      const educationFitScore = computeEducationFit(
        job.education_required,
        structured!.education
      );

      // 5. Pakistani city / remote match (15 points max)
      const jobCity = (job.city || '').trim().toLowerCase();
      let locationMatchScore = 6; // Default Pakistan-wide baseline
      if (job.is_remote) {
        locationMatchScore = 15;
      } else if (candidateCity && jobCity && candidateCity.includes(jobCity)) {
        locationMatchScore = 15;
      } else if (candidateCity && jobCity && jobCity.includes(candidateCity)) {
        locationMatchScore = 15;
      } else if (!candidateCity) {
        locationMatchScore = 8;
      }

      const rawMatchScore = Math.min(
        100,
        Math.max(
          0,
          skillOverlapScore +
            experienceFitScore +
            educationFitScore +
            locationMatchScore
        )
      );
      const matchScore =
        matchedSkills.length === 0 ? Math.min(rawMatchScore, 35) : rawMatchScore;

      const locationNote = job.is_remote
        ? 'Remote work across Pakistan available'
        : candidateCity && candidateCity.includes(jobCity)
        ? `Matches your city (${job.city})`
        : `Based in ${job.city}`;

      const explanationParts: string[] = [];
      if (!isEligible) {
        explanationParts.push(
          `Ineligible right now because ${missingLicenses.join(', ')} registration is mandatory for this role.`
        );
      }
      if (matchedSkills.length > 0) {
        explanationParts.push(
          `Matched ${matchedSkills.length} key skill${matchedSkills.length > 1 ? 's' : ''} (${matchedSkills.slice(0, 3).join(', ')}).`
        );
      } else {
        explanationParts.push(
          `No direct overlap with required skills (${mandatorySkills.join(', ') || 'core domain skills'}).`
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

    // Sort: Eligible jobs first, then by matchScore descending
    recommendations.sort((a, b) => {
      if (a.isEligible !== b.isEligible) {
        return a.isEligible ? -1 : 1;
      }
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
