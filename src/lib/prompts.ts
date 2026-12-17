import type { StructuredCV } from '@/types/careerpilot';

export function buildStructuredCvPrompt(
  rawText: string,
  hasAttachment: boolean
): string {
  return `You are a strict, zero-hallucination CV parser. Extract structured information from the candidate's CV.
${hasAttachment ? 'A CV file (PDF or photo) is attached directly. Read multi-column layouts, tables, headers, and sidebars directly from the visual layout, cross-referencing with any extracted text below.' : ''}

STRICT GROUNDING RULES:
1. Extract ONLY information explicitly present in the CV. NEVER invent, infer, or fabricate skills, projects, degrees, certifications, or experience.
2. If a field is not present, use "" for strings, 0 for experience_years, or [] for arrays.
3. For experience_years, compute total years of professional/internship work experience as a number (0 if fresh graduate or none).
4. Include Pakistani and global regulatory/professional registrations in certifications if present (e.g., PEC, PMDC, ACCA, ICAP, CFA, AWS, etc.).

EXTRACTED CV TEXT:
"""
${rawText.slice(0, 25000)}
"""`;
}

export interface ComprehensiveAnalysisPromptInput {
  rawText: string;
  structured: StructuredCV;
  marketKeywords: string[];
  studentOrFresh: boolean;
  sectors: readonly string[];
}

export function buildComprehensiveAnalysisPrompt({
  rawText,
  structured,
  marketKeywords,
  studentOrFresh,
  sectors,
}: ComprehensiveAnalysisPromptInput): string {
  return `You are CareerPilot AI, an expert ATS auditor and career advisor calibrated for both Pakistani hiring standards (HEC-recognized degrees, PEC registration for engineers, PMDC/PMC for medical, ICAP/ACCA for finance, local & remote tech) and global hiring standards.

Evaluate the candidate's CV using the TRANSPARENT 100-POINT RUBRIC below (score each section independently; the application computes the total in code):
1. quantifiedImpact (0 to 30 pts): Measurable outcomes, metrics (%, PKR/USD, latency, scale, throughput), and concrete project/work impact rather than passive duties.
2. roleSkillsAlignment (0 to 30 pts): Alignment of candidate's technical/domain skills, certifications/licenses (PEC, PMDC, etc.), and projects with target industry roles.
3. clarityActionVerbs (0 to 20 pts): Strong action verbs, concise bullet structure, absence of vague filler, and clear technical/domain articulation.
4. formattingCompleteness (0 to 20 pts): ATS-safe layout, presence of essential sections (contact, education, skills, projects/experience), and clean readability.

STRICT ACCURACY & GROUNDING RULES:
1. EVERY claim in strengths, weaknesses, matchedRoles[].whyYouQualify, and overallVerdict MUST be directly supported by the CV text below.
2. ONLY cite quotes in weaknesses[].quote that appear VERBATIM in the CV text below. NEVER fabricate, paraphrase, or invent quotes.
3. NEVER move or attribute a skill/technology from one project or role to a different project or role. Keep each project's technologies strictly bound to that project as written in the CV.
4. NEVER add unverified qualifiers or buzzwords such as "production-grade", "enterprise-scale", "mission-critical", or "industry-leading" unless those exact words appear in the CV.
5. NEVER invent metrics, percentages, or user counts. For weaknesses[].improvedRewrite:
   - Use bracketed placeholders (like [X%] or [N ms]) ONLY for quantities that the specific project could realistically measure (never suggest "[N users]" for an offline script, coursework assignment, or simulation without users).
   - End every improvedRewrite with the exact sentence: "Use only numbers you have measured."
6. Return 3 to 5 high-value findings in weaknesses, checking specifically for:
   - Missing project/demo/GitHub links when projects are listed without URLs,
   - Certifications missing a clear credential name/issuer or completion date/year,
   - Possible email address typos (phrase as a polite question, e.g., "Is your email address spelled correctly? Found '...' — did you mean '...'?", NOT as a hard error).
7. Calibrate missingKeywords strictly to the candidate's actual domain and target roles (compare against active market keywords when relevant).
8. Recommend 5 to 6 realistic matchedRoles grounded strictly in the CV's education, skills, and projects:
   - ${studentOrFresh ? 'Because the candidate is a student or fresh/early-career graduate, recommend ONLY Intern, Trainee, or Junior/Associate roles (never Senior, Lead, or Mid-level roles).' : 'Match role seniority strictly to the candidate’s verified experience.'}
   - Map EVERY role's sector to the most accurate value from: ${sectors.join(', ')}.

ACTIVE MARKET KEYWORDS REFERENCE:
${marketKeywords.join(', ') || 'General Pakistani & global industry standards'}

STRUCTURED PROFILE:
${JSON.stringify(structured, null, 2)}

RAW CV TEXT:
"""
${rawText.slice(0, 25000)}
"""`;
}
