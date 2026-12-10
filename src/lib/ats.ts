import type { ATSAnalysisResult, StructuredCV, SubScore } from '@/types/careerpilot';

export const RUBRIC_MAX_SCORES = {
  quantifiedImpact: 30,
  roleSkillsAlignment: 30,
  clarityActionVerbs: 20,
  formattingCompleteness: 20,
} as const;

export interface RubricSectionInput {
  score: number;
  note?: string;
}

export interface RubricSectionsInput {
  quantifiedImpact: RubricSectionInput;
  roleSkillsAlignment: RubricSectionInput;
  clarityActionVerbs: RubricSectionInput;
  formattingCompleteness: RubricSectionInput;
}

export function clampScore(value: unknown, min: number, max: number): number {
  if (typeof value !== 'number' || Number.isNaN(value) || !Number.isFinite(value)) {
    return min;
  }
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function toSubScoreStatus(pct: number): 'Pass' | 'Warning' | 'Needs Work' {
  if (pct >= 75) return 'Pass';
  if (pct >= 55) return 'Warning';
  return 'Needs Work';
}

export function getATSBadgeAndSummary(overallScore: number): {
  badgeLabel: string;
  badgeVariant: 'success' | 'warning' | 'error';
  summary: string;
} {
  let badgeLabel = 'ATS Compatible (Good)';
  let badgeVariant: 'success' | 'warning' | 'error' = 'success';
  if (overallScore >= 85) {
    badgeLabel = 'ATS Compatible (Strong)';
    badgeVariant = 'success';
  } else if (overallScore >= 65) {
    badgeLabel = 'ATS Compatible (Good)';
    badgeVariant = 'success';
  } else if (overallScore >= 45) {
    badgeLabel = 'Needs ATS Optimization';
    badgeVariant = 'warning';
  } else {
    badgeLabel = 'High ATS Parsing Risk';
    badgeVariant = 'error';
  }

  const summary =
    overallScore >= 80
      ? 'Strong ATS structure and keyword alignment across core sections.'
      : overallScore >= 60
      ? 'Solid baseline; addressing the flagged formatting and evidence gaps can lift your score.'
      : 'Several key sections or formatting elements need cleanup for reliable ATS screening.';

  return { badgeLabel, badgeVariant, summary };
}

/**
 * Computes the total ATS score strictly as the sum of the four clamped section
 * scores (max 30, 30, 20, 20) and derives each section percentage from the same values.
 */
export function computeRubricScoreFromSections(
  sections: RubricSectionsInput
): Omit<ATSAnalysisResult, 'weaknesses'> {
  const qPoints = clampScore(
    sections.quantifiedImpact.score,
    0,
    RUBRIC_MAX_SCORES.quantifiedImpact
  );
  const rPoints = clampScore(
    sections.roleSkillsAlignment.score,
    0,
    RUBRIC_MAX_SCORES.roleSkillsAlignment
  );
  const cPoints = clampScore(
    sections.clarityActionVerbs.score,
    0,
    RUBRIC_MAX_SCORES.clarityActionVerbs
  );
  const fPoints = clampScore(
    sections.formattingCompleteness.score,
    0,
    RUBRIC_MAX_SCORES.formattingCompleteness
  );

  const overallScore = qPoints + rPoints + cPoints + fPoints;

  const qPct = clampScore(
    (qPoints / RUBRIC_MAX_SCORES.quantifiedImpact) * 100,
    0,
    100
  );
  const rPct = clampScore(
    (rPoints / RUBRIC_MAX_SCORES.roleSkillsAlignment) * 100,
    0,
    100
  );
  const cPct = clampScore(
    (cPoints / RUBRIC_MAX_SCORES.clarityActionVerbs) * 100,
    0,
    100
  );
  const fPct = clampScore(
    (fPoints / RUBRIC_MAX_SCORES.formattingCompleteness) * 100,
    0,
    100
  );

  const subScores: SubScore[] = [
    {
      name: 'Quantified Impact',
      score: qPct,
      points: qPoints,
      maxScore: RUBRIC_MAX_SCORES.quantifiedImpact,
      status: toSubScoreStatus(qPct),
      note: `[${qPoints}/30 pts] ${
        sections.quantifiedImpact.note?.trim() ||
        'Measures concrete metrics and verifiable outcomes.'
      }`,
    },
    {
      name: 'Role & Technical Skills Alignment',
      score: rPct,
      points: rPoints,
      maxScore: RUBRIC_MAX_SCORES.roleSkillsAlignment,
      status: toSubScoreStatus(rPct),
      note: `[${rPoints}/30 pts] ${
        sections.roleSkillsAlignment.note?.trim() ||
        'Measures alignment with target industry roles and credentials.'
      }`,
    },
    {
      name: 'Clarity & Action Verbs',
      score: cPct,
      points: cPoints,
      maxScore: RUBRIC_MAX_SCORES.clarityActionVerbs,
      status: toSubScoreStatus(cPct),
      note: `[${cPoints}/20 pts] ${
        sections.clarityActionVerbs.note?.trim() ||
        'Measures active phrasing and bullet conciseness.'
      }`,
    },
    {
      name: 'Formatting & Completeness',
      score: fPct,
      points: fPoints,
      maxScore: RUBRIC_MAX_SCORES.formattingCompleteness,
      status: toSubScoreStatus(fPct),
      note: `[${fPoints}/20 pts] ${
        sections.formattingCompleteness.note?.trim() ||
        'Measures ATS layout safety and required CV sections.'
      }`,
    },
  ];

  const { badgeLabel, badgeVariant, summary } = getATSBadgeAndSummary(overallScore);

  return {
    overallScore,
    badgeLabel,
    badgeVariant,
    summary,
    subScores,
  };
}

export function computeATSScore(
  rawText: string,
  structured: StructuredCV,
  marketKeywords: string[]
): Omit<ATSAnalysisResult, 'weaknesses'> {
  const text = rawText.trim();
  const lowerText = text.toLowerCase();
  const words = text.split(/\s+/).filter(Boolean);
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  // 1. Quantified Impact (0 - 30)
  const metricMatches =
    text.match(/\b\d+(?:\.\d+)?(%|\+|x|k|ms|sec|kv|mw|users|projects)\b/gi) || [];
  let qPoints = 8;
  qPoints += Math.min(16, metricMatches.length * 4);
  if (structured.projects.length > 0) qPoints += 6;
  qPoints = clampScore(qPoints, 0, 30);
  const qNote =
    metricMatches.length > 0
      ? `Detected ${metricMatches.length} measurable indicator(s) across your CV.`
      : 'Add concrete, measured outcomes for projects or coursework.';

  // 2. Role & Technical Skills Alignment (0 - 30)
  const uniqueCandidateSkills = Array.from(
    new Set(structured.skills.map((s) => s.trim().toLowerCase()).filter(Boolean))
  );
  const normalizedMarket = Array.from(
    new Set(marketKeywords.map((k) => k.trim().toLowerCase()).filter(Boolean))
  );
  const marketMatches = normalizedMarket.filter(
    (kw) => uniqueCandidateSkills.includes(kw) || lowerText.includes(kw)
  );

  let rPoints = 6;
  rPoints += Math.min(14, uniqueCandidateSkills.length * 2);
  if (normalizedMarket.length > 0) {
    const ratio = marketMatches.length / Math.min(normalizedMarket.length, 8);
    rPoints += Math.min(10, Math.round(ratio * 10));
  } else {
    rPoints += 5;
  }
  rPoints = clampScore(rPoints, 0, 30);
  const rNote =
    uniqueCandidateSkills.length > 0
      ? `Detected ${uniqueCandidateSkills.length} skills (${marketMatches.length} aligned with active Pakistani job listings).`
      : 'Very few technical or domain keywords detected in the CV.';

  // 3. Clarity & Action Verbs (0 - 20)
  const actionVerbs = [
    'developed',
    'built',
    'designed',
    'implemented',
    'managed',
    'led',
    'analyzed',
    'tested',
    'automated',
    'created',
    'optimized',
    'deployed',
    'assisted',
    'conducted',
  ];
  const verbHits = actionVerbs.filter((v) => lowerText.includes(v)).length;
  let cPoints = 6;
  if (words.length >= 180 && words.length <= 1200) cPoints += 6;
  else if (words.length >= 100) cPoints += 3;
  cPoints += Math.min(8, verbHits * 2);
  cPoints = clampScore(cPoints, 0, 20);
  const cNote =
    cPoints >= 15
      ? 'Clear structure and active technical phrasing detected.'
      : 'Use stronger action verbs and concise bullets to improve clarity.';

  // 4. Formatting & Completeness (0 - 20)
  const hasEducation = structured.education.length > 0 || /\beducation\b/i.test(text);
  const hasSkills = structured.skills.length > 0 || /\bskills?\b/i.test(text);
  const hasProjects = structured.projects.length > 0 || /\bprojects?\b/i.test(text);
  const hasContact = /(@|phone|\+92|03\d{2}|linkedin|github)/i.test(text);
  const multiSpaceLines = lines.filter((l) => /\S\s{4,}\S/.test(l)).length;
  const pipeLines = lines.filter((l) => (l.match(/\|/g) || []).length >= 2).length;

  let fPoints = 8;
  if (hasEducation) fPoints += 3;
  if (hasSkills) fPoints += 3;
  if (hasProjects) fPoints += 3;
  if (hasContact) fPoints += 3;
  if (multiSpaceLines > 5) fPoints -= 4;
  if (pipeLines > 3) fPoints -= 3;
  if (text.length < 300) fPoints -= 4;
  fPoints = clampScore(fPoints, 0, 20);

  const missingSections: string[] = [];
  if (!hasEducation) missingSections.push('Education');
  if (!hasSkills) missingSections.push('Skills');
  if (!hasProjects) missingSections.push('Projects');
  const fNote =
    missingSections.length === 0
      ? 'Single-column text extraction is clean with core CV sections present.'
      : `Missing or unclear sections: ${missingSections.join(', ')}.`;

  return computeRubricScoreFromSections({
    quantifiedImpact: { score: qPoints, note: qNote },
    roleSkillsAlignment: { score: rPoints, note: rNote },
    clarityActionVerbs: { score: cPoints, note: cNote },
    formattingCompleteness: { score: fPoints, note: fNote },
  });
}
