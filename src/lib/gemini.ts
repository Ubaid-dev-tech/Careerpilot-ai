import { GoogleGenAI, Type, type Schema } from '@google/genai';
import type {
  CareerRoleRecommendation,
  StructuredCV,
  SubScore,
  WeaknessFinding,
} from '@/types/careerpilot';

// Note: gemini-2.5-flash is deprecated; using gemini-4-hydrogen as primary model.
const PRIMARY_MODEL = 'gemini-4-hydrogen';
const MODEL_FALLBACK_CHAIN = [
  PRIMARY_MODEL,
  'gemini-4-argon',
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-4-neon',
] as const;

type GeminiContents = Parameters<
  GoogleGenAI['models']['generateContent']
>[0]['contents'];

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY environment variable is not set.');
  }
  return new GoogleGenAI({ apiKey });
}

function isFallbackableError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  const status =
    typeof err === 'object' && err !== null && 'status' in err
      ? Number((err as { status?: unknown }).status)
      : undefined;

  return (
    status === 503 ||
    status === 429 ||
    status === 500 ||
    status === 404 ||
    /503|429|500|404|UNAVAILABLE|RESOURCE_EXHAUSTED|NOT_FOUND|high demand|overloaded|try again|ETIMEDOUT|ECONNRESET|fetch failed/i.test(
      msg
    )
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateJsonWithFallback(
  contents: GeminiContents,
  temperature: number,
  responseSchema?: Schema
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
            ...(responseSchema ? { responseSchema } : {}),
            temperature,
          },
        });
        return response.text ?? '';
      } catch (err) {
        lastError = err;
        if (!isFallbackableError(err)) {
          throw err;
        }
        if (attempt === 0) {
          const baseDelay = 800 * 2 ** attempt;
          const jitter = Math.floor(Math.random() * 400);
          await sleep(baseDelay + jitter);
        }
      }
    }
    console.warn(`Model ${model} unavailable after 2 attempts, falling back...`);
  }

  if (lastError && isFallbackableError(lastError)) {
    throw new Error(
      'AI analysis service is temporarily busy due to high demand. Please wait a few seconds and try again.'
    );
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('All Gemini models are temporarily unavailable. Please try again shortly.');
}

export function safeParseJson<T>(text: string): T {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned) as T;
}

export function clampScore(value: unknown, min: number, max: number): number {
  if (typeof value !== 'number' || Number.isNaN(value) || !Number.isFinite(value)) {
    return min;
  }
  return Math.min(max, Math.max(min, Math.round(value)));
}

const STRUCTURED_CV_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING },
    city: { type: Type.STRING },
    education: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          degree: { type: Type.STRING },
          institution: { type: Type.STRING },
          year: { type: Type.STRING },
          cgpa: { type: Type.STRING },
        },
        required: ['degree', 'institution'],
      },
    },
    skills: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    experience_years: { type: Type.NUMBER },
    projects: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          description: { type: Type.STRING },
          technologies: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: ['title', 'description'],
      },
    },
    certifications: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: [
    'name',
    'city',
    'education',
    'skills',
    'experience_years',
    'projects',
    'certifications',
  ],
};

export async function extractStructuredCV(
  rawText: string,
  pdfBase64?: string
): Promise<StructuredCV> {
  const prompt = `You are a strict, zero-hallucination CV parser. Extract structured information from the candidate's CV.
${pdfBase64 ? 'A PDF file is attached directly. Read multi-column layouts, tables, headers, and sidebars directly from the PDF visual layout, cross-referencing with the extracted text below.' : ''}

STRICT GROUNDING RULES:
1. Extract ONLY information explicitly present in the CV. NEVER invent, infer, or fabricate skills, projects, degrees, certifications, or experience.
2. If a field is not present, use "" for strings, 0 for experience_years, or [] for arrays.
3. For experience_years, compute total years of professional/internship work experience as a number (0 if fresh graduate or none).
4. Include Pakistani and global regulatory/professional registrations in certifications if present (e.g., PEC, PMDC, ACCA, ICAP, CFA, AWS, etc.).

EXTRACTED CV TEXT:
"""
${rawText.slice(0, 25000)}
"""`;

  const contents: GeminiContents = pdfBase64
    ? [
        {
          inlineData: {
            mimeType: 'application/pdf',
            data: pdfBase64,
          },
        },
        { text: prompt },
      ]
    : prompt;

  const text =
    (await generateJsonWithFallback(contents, 0.1, STRUCTURED_CV_SCHEMA)) || '{}';
  const parsed = safeParseJson<Partial<StructuredCV>>(text);

  return {
    name:
      typeof parsed.name === 'string' && parsed.name.trim()
        ? parsed.name.trim()
        : 'Candidate',
    city: typeof parsed.city === 'string' ? parsed.city.trim() : '',
    education: Array.isArray(parsed.education) ? parsed.education : [],
    skills: Array.isArray(parsed.skills)
      ? parsed.skills.filter(
          (s): s is string => typeof s === 'string' && s.trim().length > 0
        )
      : [],
    experience_years:
      typeof parsed.experience_years === 'number' &&
      !Number.isNaN(parsed.experience_years) &&
      Number.isFinite(parsed.experience_years)
        ? Math.max(0, parsed.experience_years)
        : 0,
    projects: Array.isArray(parsed.projects) ? parsed.projects : [],
    certifications: Array.isArray(parsed.certifications)
      ? parsed.certifications.filter(
          (c): c is string => typeof c === 'string' && c.trim().length > 0
        )
      : [],
  };
}

const PAKISTANI_SECTORS = [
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

const COMPREHENSIVE_ANALYSIS_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    atsScore: { type: Type.INTEGER },
    subScores: {
      type: Type.OBJECT,
      properties: {
        quantifiedImpact: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.INTEGER },
            note: { type: Type.STRING },
          },
          required: ['score', 'note'],
        },
        roleSkillsAlignment: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.INTEGER },
            note: { type: Type.STRING },
          },
          required: ['score', 'note'],
        },
        clarityActionVerbs: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.INTEGER },
            note: { type: Type.STRING },
          },
          required: ['score', 'note'],
        },
        formattingCompleteness: {
          type: Type.OBJECT,
          properties: {
            score: { type: Type.INTEGER },
            note: { type: Type.STRING },
          },
          required: ['score', 'note'],
        },
      },
      required: [
        'quantifiedImpact',
        'roleSkillsAlignment',
        'clarityActionVerbs',
        'formattingCompleteness',
      ],
    },
    strengths: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    weaknesses: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          category: { type: Type.STRING },
          title: { type: Type.STRING },
          impact: {
            type: Type.STRING,
            enum: ['High Impact', 'Medium Impact', 'Formatting Risk'],
          },
          quote: { type: Type.STRING },
          issue: { type: Type.STRING },
          improvedRewrite: { type: Type.STRING },
        },
        required: [
          'category',
          'title',
          'impact',
          'quote',
          'issue',
          'improvedRewrite',
        ],
      },
    },
    missingKeywords: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    matchedRoles: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          roleTitle: { type: Type.STRING },
          sector: { type: Type.STRING },
          fitLevel: {
            type: Type.STRING,
            enum: ['Strong Fit', 'Emerging Fit'],
          },
          whyYouQualify: { type: Type.STRING },
          nextSkillToUnlock: { type: Type.STRING },
        },
        required: [
          'roleTitle',
          'sector',
          'fitLevel',
          'whyYouQualify',
          'nextSkillToUnlock',
        ],
      },
    },
    overallVerdict: { type: Type.STRING },
  },
  required: [
    'atsScore',
    'subScores',
    'strengths',
    'weaknesses',
    'missingKeywords',
    'matchedRoles',
    'overallVerdict',
  ],
};

interface RawComprehensiveAnalysis {
  atsScore: number;
  subScores: {
    quantifiedImpact: { score: number; note: string };
    roleSkillsAlignment: { score: number; note: string };
    clarityActionVerbs: { score: number; note: string };
    formattingCompleteness: { score: number; note: string };
  };
  strengths: string[];
  weaknesses: Array<{
    category: string;
    title: string;
    impact: 'High Impact' | 'Medium Impact' | 'Formatting Risk';
    quote: string;
    issue: string;
    improvedRewrite: string;
  }>;
  missingKeywords: string[];
  matchedRoles: CareerRoleRecommendation[];
  overallVerdict: string;
}

export interface ComprehensiveCVAnalysis {
  atsScore: number;
  overallScore: number;
  badgeLabel: string;
  badgeVariant: 'success' | 'warning' | 'error';
  summary: string;
  overallVerdict: string;
  subScores: SubScore[];
  strengths: string[];
  weaknesses: WeaknessFinding[];
  missingKeywords: string[];
  matchedRoles: CareerRoleRecommendation[];
  recommendedRoles: CareerRoleRecommendation[];
}

function toSubScoreStatus(pct: number): 'Pass' | 'Warning' | 'Needs Work' {
  if (pct >= 75) return 'Pass';
  if (pct >= 55) return 'Warning';
  return 'Needs Work';
}

export async function analyzeCVComprehensive(
  rawText: string,
  structured: StructuredCV,
  marketKeywords: string[]
): Promise<ComprehensiveCVAnalysis> {
  const uniqueMarketKeywords = Array.from(
    new Set(marketKeywords.map((k) => k.trim()).filter(Boolean))
  ).slice(0, 60);

  const prompt = `You are CareerPilot AI, an expert ATS auditor and career advisor calibrated for both Pakistani hiring standards (HEC-recognized degrees, PEC registration for engineers, PMDC/PMC for medical, ICAP/ACCA for finance, local & remote tech) and global hiring standards.

Evaluate the candidate's CV using the TRANSPARENT 100-POINT RUBRIC below:
1. quantifiedImpact (0 to 30 pts): Measurable outcomes, metrics (%, PKR/USD, latency, scale, throughput), and concrete project/work impact rather than passive duties.
2. roleSkillsAlignment (0 to 30 pts): Alignment of candidate's technical/domain skills, certifications/licenses (PEC, PMDC, etc.), and projects with target industry roles.
3. clarityActionVerbs (0 to 20 pts): Strong action verbs, concise bullet structure, absence of vague filler, and clear technical/domain articulation.
4. formattingCompleteness (0 to 20 pts): ATS-safe layout, presence of essential sections (contact, education, skills, projects/experience), and clean readability.
- atsScore MUST equal the exact sum: quantifiedImpact.score + roleSkillsAlignment.score + clarityActionVerbs.score + formattingCompleteness.score (0 to 100).

ZERO-HALLUCINATION GROUNDING RULES:
1. ONLY cite quotes in weaknesses[].quote that appear VERBATIM in the CV text below. NEVER fabricate, paraphrase, or invent quotes.
2. NEVER fabricate experience, degrees, metrics, or skills the candidate does not have.
3. For every weak bullet or gap in weaknesses (return 3 to 5 high-value findings), provide:
   - quote: exact verbatim snippet from the CV
   - issue: clear diagnosis of why it hurts ATS or recruiter screening
   - improvedRewrite: a concrete, copy-pasteable improved rewrite (using placeholders like [X%] or [N users] only if the candidate needs to fill in their own real metric—never invent fake numbers as facts)
4. Calibrate missingKeywords strictly to the candidate's actual domain and target roles (compare against active market keywords when relevant).
5. Recommend 5 to 6 realistic matchedRoles grounded strictly in the CV's education, skills, and projects, mapping each sector to one of:
   ${PAKISTANI_SECTORS.join(', ')}.

ACTIVE MARKET KEYWORDS REFERENCE:
${uniqueMarketKeywords.join(', ') || 'General Pakistani & global industry standards'}

STRUCTURED PROFILE:
${JSON.stringify(structured, null, 2)}

RAW CV TEXT:
"""
${rawText.slice(0, 25000)}
"""`;

  const text =
    (await generateJsonWithFallback(prompt, 0.1, COMPREHENSIVE_ANALYSIS_SCHEMA)) ||
    '{}';
  const parsed = safeParseJson<Partial<RawComprehensiveAnalysis>>(text);

  const qScore = clampScore(parsed.subScores?.quantifiedImpact?.score, 0, 30);
  const rScore = clampScore(parsed.subScores?.roleSkillsAlignment?.score, 0, 30);
  const cScore = clampScore(parsed.subScores?.clarityActionVerbs?.score, 0, 20);
  const fScore = clampScore(parsed.subScores?.formattingCompleteness?.score, 0, 20);

  const atsScore = clampScore(qScore + rScore + cScore + fScore, 0, 100);

  const qPct = clampScore((qScore / 30) * 100, 0, 100);
  const rPct = clampScore((rScore / 30) * 100, 0, 100);
  const cPct = clampScore((cScore / 20) * 100, 0, 100);
  const fPct = clampScore((fScore / 20) * 100, 0, 100);

  const subScores: SubScore[] = [
    {
      name: 'Quantified Impact',
      score: qPct,
      points: qScore,
      maxScore: 30,
      status: toSubScoreStatus(qPct),
      note: `[${qScore}/30 pts] ${parsed.subScores?.quantifiedImpact?.note?.trim() || 'Measures concrete metrics and verifiable outcomes.'}`,
    },
    {
      name: 'Role & Technical Skills Alignment',
      score: rPct,
      points: rScore,
      maxScore: 30,
      status: toSubScoreStatus(rPct),
      note: `[${rScore}/30 pts] ${parsed.subScores?.roleSkillsAlignment?.note?.trim() || 'Measures alignment with target industry roles and credentials.'}`,
    },
    {
      name: 'Clarity & Action Verbs',
      score: cPct,
      points: cScore,
      maxScore: 20,
      status: toSubScoreStatus(cPct),
      note: `[${cScore}/20 pts] ${parsed.subScores?.clarityActionVerbs?.note?.trim() || 'Measures active phrasing and bullet conciseness.'}`,
    },
    {
      name: 'Formatting & Completeness',
      score: fPct,
      points: fScore,
      maxScore: 20,
      status: toSubScoreStatus(fPct),
      note: `[${fScore}/20 pts] ${parsed.subScores?.formattingCompleteness?.note?.trim() || 'Measures ATS layout safety and required CV sections.'}`,
    },
  ];

  let badgeLabel = 'ATS Compatible (Good)';
  let badgeVariant: 'success' | 'warning' | 'error' = 'success';
  if (atsScore >= 85) {
    badgeLabel = 'ATS Compatible (Strong)';
    badgeVariant = 'success';
  } else if (atsScore >= 65) {
    badgeLabel = 'ATS Compatible (Good)';
    badgeVariant = 'success';
  } else if (atsScore >= 45) {
    badgeLabel = 'Needs ATS Optimization';
    badgeVariant = 'warning';
  } else {
    badgeLabel = 'High ATS Parsing Risk';
    badgeVariant = 'error';
  }

  const strengths = Array.isArray(parsed.strengths)
    ? parsed.strengths.filter(
        (s): s is string => typeof s === 'string' && s.trim().length > 0
      )
    : [];

  const weaknesses: WeaknessFinding[] = Array.isArray(parsed.weaknesses)
    ? parsed.weaknesses.slice(0, 6).map((item) => {
        const quote =
          typeof item.quote === 'string' && item.quote.trim()
            ? item.quote.trim()
            : 'Not explicitly quoted';
        const issue =
          typeof item.issue === 'string' && item.issue.trim()
            ? item.issue.trim()
            : 'Needs stronger evidence or clearer phrasing.';
        const improvedRewrite =
          typeof item.improvedRewrite === 'string' && item.improvedRewrite.trim()
            ? item.improvedRewrite.trim()
            : 'Add specific, measurable details using your actual project outcomes.';
        const title =
          typeof item.title === 'string' && item.title.trim()
            ? item.title.trim()
            : issue.slice(0, 80);

        return {
          category: item.category?.trim() || 'CV Quality',
          title,
          impact:
            item.impact === 'High Impact' ||
            item.impact === 'Medium Impact' ||
            item.impact === 'Formatting Risk'
              ? item.impact
              : 'Medium Impact',
          evidence: quote,
          improvement: improvedRewrite,
          quote,
          issue,
          improvedRewrite,
        };
      })
    : [];

  const missingKeywords = Array.isArray(parsed.missingKeywords)
    ? parsed.missingKeywords.filter(
        (k): k is string => typeof k === 'string' && k.trim().length > 0
      )
    : [];

  const matchedRoles: CareerRoleRecommendation[] = Array.isArray(
    parsed.matchedRoles
  )
    ? parsed.matchedRoles.slice(0, 6).map((item) => ({
        roleTitle: item.roleTitle?.trim() || 'Associate Specialist',
        sector: item.sector?.trim() || 'IT & Software',
        fitLevel: item.fitLevel === 'Emerging Fit' ? 'Emerging Fit' : 'Strong Fit',
        whyYouQualify:
          item.whyYouQualify?.trim() ||
          'Supported by foundational skills and academic background in your CV.',
        nextSkillToUnlock:
          item.nextSkillToUnlock?.trim() || 'Domain-specific tooling',
      }))
    : [];

  const overallVerdict =
    typeof parsed.overallVerdict === 'string' && parsed.overallVerdict.trim()
      ? parsed.overallVerdict.trim()
      : atsScore >= 80
      ? 'Strong ATS structure and keyword alignment across core sections.'
      : atsScore >= 60
      ? 'Solid baseline; addressing the flagged evidence and keyword gaps can lift your score.'
      : 'Several key sections or quantified bullets need cleanup for reliable ATS screening.';

  return {
    atsScore,
    overallScore: atsScore,
    badgeLabel,
    badgeVariant,
    summary: overallVerdict,
    overallVerdict,
    subScores,
    strengths,
    weaknesses,
    missingKeywords,
    matchedRoles,
    recommendedRoles: matchedRoles,
  };
}

export async function analyzeCVWeaknesses(
  rawText: string,
  structured: StructuredCV
): Promise<WeaknessFinding[]> {
  const result = await analyzeCVComprehensive(rawText, structured, []);
  return result.weaknesses;
}

export async function recommendCareerRoles(
  rawText: string,
  structured: StructuredCV
): Promise<CareerRoleRecommendation[]> {
  const result = await analyzeCVComprehensive(rawText, structured, []);
  return result.matchedRoles;
}
