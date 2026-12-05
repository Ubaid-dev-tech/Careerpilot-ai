import { GoogleGenAI } from '@google/genai';
import type {
  CareerRoleRecommendation,
  StructuredCV,
  WeaknessFinding,
} from '@/types/careerpilot';

const MODEL_FALLBACK_CHAIN = [
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-4-hydrogen',
] as const;

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY environment variable is not set.');
  }
  return new GoogleGenAI({ apiKey });
}

function isTransientModelError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  const status =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : undefined;

  return (
    status === 503 ||
    status === 429 ||
    status === 500 ||
    /503|429|UNAVAILABLE|RESOURCE_EXHAUSTED|high demand|overloaded|try again/i.test(
      msg
    )
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateJsonWithFallback(
  contents: string,
  temperature: number
): Promise<string> {
  const ai = getClient();
  let lastError: unknown;

  for (const model of MODEL_FALLBACK_CHAIN) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents,
          config: {
            responseMimeType: 'application/json',
            temperature,
          },
        });
        return response.text ?? '';
      } catch (err) {
        lastError = err;
        if (!isTransientModelError(err)) {
          throw err;
        }
        if (attempt === 0) {
          const jitter = Math.floor(Math.random() * 400);
          await sleep(800 + jitter);
        }
      }
    }
    console.warn(`Model ${model} unavailable after retries, falling back...`);
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('All Gemini models are temporarily unavailable. Please try again shortly.');
}

function safeParseJson<T>(text: string): T {
  const cleaned = text
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned) as T;
}

export async function extractStructuredCV(rawText: string): Promise<StructuredCV> {
  const prompt = `You are a strict CV parser. Extract structured information from the CV text below.
RULES:
1. Extract ONLY information explicitly present in the CV text. NEVER invent or infer fake skills, projects, degrees, or experience.
2. Return valid JSON matching this exact schema:
{
  "name": "string (full name, or 'Unknown' if not found)",
  "city": "string (city in Pakistan or elsewhere if mentioned, else '')",
  "education": [
    { "degree": "string", "institution": "string", "year": "string", "cgpa": "string" }
  ],
  "skills": ["string (exact technical, domain, or license skills mentioned)"],
  "experience_years": number (total years of professional/internship experience as a number, 0 if fresh graduate or none),
  "projects": [
    { "title": "string", "description": "string", "technologies": ["string"] }
  ],
  "certifications": ["string (certifications, licenses like PEC, PMDC, etc.)"]
}

CV TEXT:
"""
${rawText.slice(0, 25000)}
"""`;

  const text = (await generateJsonWithFallback(prompt, 0.1)) || '{}';
  const parsed = safeParseJson<Partial<StructuredCV>>(text);

  return {
    name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim() : 'Candidate',
    city: typeof parsed.city === 'string' ? parsed.city.trim() : '',
    education: Array.isArray(parsed.education) ? parsed.education : [],
    skills: Array.isArray(parsed.skills)
      ? parsed.skills.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
      : [],
    experience_years:
      typeof parsed.experience_years === 'number' && !Number.isNaN(parsed.experience_years)
        ? parsed.experience_years
        : 0,
    projects: Array.isArray(parsed.projects) ? parsed.projects : [],
    certifications: Array.isArray(parsed.certifications)
      ? parsed.certifications.filter((c): c is string => typeof c === 'string' && c.trim().length > 0)
      : [],
  };
}

export async function analyzeCVWeaknesses(
  rawText: string,
  structured: StructuredCV
): Promise<WeaknessFinding[]> {
  const prompt = `You are CareerPilot AI, an evidence-based CV reviewer for Pakistani students and graduates.
Identify 3 to 5 real weaknesses in the CV below.

STRICT RULES:
1. Base EVERY weakness strictly on what is actually in the CV text.
2. For each weakness, include an EXACT verbatim quote from the CV text in "evidence". Do NOT fabricate quotes.
3. Look for real issues such as:
   - Skills listed without supporting projects or experience
   - Duty-focused bullets missing measurable outcomes/metrics
   - Missing mandatory Pakistani professional registration (e.g., PEC for engineering, PMDC for medical) if relevant to their degree
   - Formatting issues (e.g., multi-column tables, missing sections, vague project descriptions)
4. NEVER invent fake skills, metrics, or experience in your advice; suggest how the candidate can reframe or add real details they already have.
5. Return a JSON array of objects with this exact schema:
[
  {
    "category": "string (e.g. 'Skills & Projects', 'Experience', 'Header & Registration', 'Formatting & Layout')",
    "title": "string (short descriptive title)",
    "impact": "High Impact" | "Medium Impact" | "Formatting Risk",
    "evidence": "string (exact verbatim quote from the CV text)",
    "improvement": "string (concrete, actionable tip)"
  }
]

STRUCTURED PROFILE:
${JSON.stringify(structured, null, 2)}

RAW CV TEXT:
"""
${rawText.slice(0, 25000)}
"""`;

  const text = (await generateJsonWithFallback(prompt, 0.2)) || '[]';
  const parsed = safeParseJson<WeaknessFinding[]>(text);
  if (!Array.isArray(parsed)) return [];

  return parsed.slice(0, 6).map((item) => ({
    category: item.category || 'CV Quality',
    title: item.title || 'Improvement Opportunity',
    impact:
      item.impact === 'High Impact' ||
      item.impact === 'Medium Impact' ||
      item.impact === 'Formatting Risk'
        ? item.impact
        : 'Medium Impact',
    evidence: item.evidence || 'Not explicitly quoted',
    improvement: item.improvement || 'Add specific, measurable details.',
  }));
}

export async function recommendCareerRoles(
  rawText: string,
  structured: StructuredCV
): Promise<CareerRoleRecommendation[]> {
  const prompt = `You are CareerPilot AI, a Pakistani career intelligence advisor.
Based STRICTLY on the candidate's CV education, skills, and projects below, recommend 5 to 6 specific Career Roles / Job Titles suited for the Pakistani job market.

STRICT RULES:
1. NEVER hallucinate or invent skills, degrees, or projects the candidate does not have.
2. Ground every "whyYouQualify" directly in actual skills, degrees, or projects present in the CV.
3. Map each role to one of these Pakistani sectors where possible:
   - IT & Software
   - Robotics, AI & Data
   - Engineering
   - Energy, Oil & Gas
   - Medical & Healthcare
   - Banking & FinTech
   - Telecom & Cyber Security
   - Academia & Research
   - E-Commerce & Logistics
   - Textile, FMCG & Manufacturing
   - Media, Design & Marketing
   - Law & Public Policy
   - Agriculture & AgriTech
   - Government & Public Sector
4. Return a JSON array of 5 to 6 objects with this exact schema:
[
  {
    "roleTitle": "string (specific role title, e.g. 'Associate Full-Stack Engineer')",
    "sector": "string (one of the 14 sectors above)",
    "fitLevel": "Strong Fit" | "Emerging Fit",
    "whyYouQualify": "string (1-2 sentences citing exact CV skills/projects/education)",
    "nextSkillToUnlock": "string (1 concrete skill to learn next for this role)"
  }
]

STRUCTURED PROFILE:
${JSON.stringify(structured, null, 2)}

RAW CV TEXT:
"""
${rawText.slice(0, 20000)}
"""`;

  const text = (await generateJsonWithFallback(prompt, 0.2)) || '[]';
  const parsed = safeParseJson<CareerRoleRecommendation[]>(text);
  if (!Array.isArray(parsed)) return [];

  return parsed.slice(0, 6).map((item) => ({
    roleTitle: item.roleTitle || 'Associate Specialist',
    sector: item.sector || 'IT & Software',
    fitLevel: item.fitLevel === 'Emerging Fit' ? 'Emerging Fit' : 'Strong Fit',
    whyYouQualify:
      item.whyYouQualify ||
      'Supported by foundational skills and academic background in your CV.',
    nextSkillToUnlock: item.nextSkillToUnlock || 'Domain-specific tooling',
  }));
}
