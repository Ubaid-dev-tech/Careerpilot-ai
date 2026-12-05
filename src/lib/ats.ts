import type { ATSAnalysisResult, StructuredCV, SubScore } from '@/types/careerpilot';

export function computeATSScore(
  rawText: string,
  structured: StructuredCV,
  marketKeywords: string[]
): Omit<ATSAnalysisResult, 'weaknesses'> {
  const text = rawText.trim();
  const lowerText = text.toLowerCase();
  const words = text.split(/\s+/).filter(Boolean);
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  // 1. Readability (0 - 100)
  let readability = 50;
  if (words.length >= 180 && words.length <= 1200) readability += 25;
  else if (words.length >= 100) readability += 12;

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
  readability += Math.min(15, verbHits * 3);

  const hasMetrics = /\b\d+(%|\+|x|k|ms|sec|kv|mw|users|projects)\b/i.test(text);
  if (hasMetrics) readability += 10;
  readability = Math.min(100, Math.max(20, readability));

  const readabilityNote =
    readability >= 75
      ? 'Clear structure and active technical phrasing detected.'
      : 'Add stronger action verbs and measurable results to improve readability.';

  // 2. Section Completeness (0 - 100)
  let completeness = 20;
  const hasEducation = structured.education.length > 0 || /\beducation\b/i.test(text);
  const hasSkills = structured.skills.length > 0 || /\bskills?\b/i.test(text);
  const hasProjects = structured.projects.length > 0 || /\bprojects?\b/i.test(text);
  const hasExperience =
    structured.experience_years > 0 ||
    /\b(experience|internship|employment|work history)\b/i.test(text);
  const hasContact = /(@|phone|\+92|03\d{2}|linkedin|github)/i.test(text);

  if (hasEducation) completeness += 20;
  if (hasSkills) completeness += 20;
  if (hasProjects) completeness += 15;
  if (hasExperience) completeness += 15;
  if (hasContact) completeness += 10;
  completeness = Math.min(100, completeness);

  const missingSections: string[] = [];
  if (!hasEducation) missingSections.push('Education');
  if (!hasSkills) missingSections.push('Skills');
  if (!hasProjects) missingSections.push('Projects');
  if (!hasExperience) missingSections.push('Experience');

  const completenessNote =
    missingSections.length === 0
      ? 'Education, skills, projects, experience, and contact info present.'
      : `Missing or unclear sections: ${missingSections.join(', ')}.`;

  // 3. Formatting Safety (0 - 100)
  let formatting = 92;
  const multiSpaceLines = lines.filter((l) => /\S\s{4,}\S/.test(l)).length;
  const pipeLines = lines.filter((l) => (l.match(/\|/g) || []).length >= 2).length;
  const nonAsciiRatio =
    text.length > 0 ? (text.replace(/[\x20-\x7E\r\n\t]/g, '').length / text.length) : 0;

  if (multiSpaceLines > 5) formatting -= 18;
  else if (multiSpaceLines > 2) formatting -= 8;

  if (pipeLines > 3) formatting -= 14;
  if (nonAsciiRatio > 0.08) formatting -= 15;
  if (text.length < 300) formatting -= 20;
  formatting = Math.min(100, Math.max(25, formatting));

  const formattingNote =
    formatting >= 75
      ? 'Single-column text extraction is clean and ATS-parser safe.'
      : 'Multi-column spacing or special characters may scramble in older ATS parsers.';

  // 4. Keyword Density (0 - 100)
  const uniqueCandidateSkills = Array.from(
    new Set(structured.skills.map((s) => s.trim().toLowerCase()).filter(Boolean))
  );
  const normalizedMarket = Array.from(
    new Set(marketKeywords.map((k) => k.trim().toLowerCase()).filter(Boolean))
  );

  const marketMatches = normalizedMarket.filter(
    (kw) => uniqueCandidateSkills.includes(kw) || lowerText.includes(kw)
  );

  let keywordScore = 40;
  keywordScore += Math.min(30, uniqueCandidateSkills.length * 4);
  if (normalizedMarket.length > 0) {
    const ratio = marketMatches.length / Math.min(normalizedMarket.length, 8);
    keywordScore += Math.min(30, Math.round(ratio * 30));
  } else {
    keywordScore += 15;
  }
  keywordScore = Math.min(100, Math.max(20, keywordScore));

  const keywordNote =
    uniqueCandidateSkills.length > 0
      ? `Detected ${uniqueCandidateSkills.length} skills (${marketMatches.length} aligned with active Pakistani job listings).`
      : 'Very few technical or domain keywords detected in the CV.';

  const subScores: SubScore[] = [
    {
      name: 'Readability',
      score: readability,
      status: readability >= 75 ? 'Pass' : readability >= 55 ? 'Warning' : 'Needs Work',
      note: readabilityNote,
    },
    {
      name: 'Section Completeness',
      score: completeness,
      status: completeness >= 75 ? 'Pass' : completeness >= 55 ? 'Warning' : 'Needs Work',
      note: completenessNote,
    },
    {
      name: 'Formatting Safety',
      score: formatting,
      status: formatting >= 75 ? 'Pass' : formatting >= 55 ? 'Warning' : 'Needs Work',
      note: formattingNote,
    },
    {
      name: 'Keyword Density',
      score: keywordScore,
      status: keywordScore >= 75 ? 'Pass' : keywordScore >= 55 ? 'Warning' : 'Needs Work',
      note: keywordNote,
    },
  ];

  const overallScore = Math.round(
    readability * 0.25 + completeness * 0.25 + formatting * 0.25 + keywordScore * 0.25
  );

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
      : 'Several key sections or formatting elements need cleanup for reliable ATS parsing.';

  return {
    overallScore,
    badgeLabel,
    badgeVariant,
    summary,
    subScores,
  };
}
