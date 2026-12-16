import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { ensureAnalysisCacheTable, getPool } from '@/lib/db';
import { analyzeCVComprehensive } from '@/lib/gemini';
import { checkAndIncrementAiRateLimit } from '@/lib/rateLimit';
import { AnalyzeCvRequestSchema } from '@/lib/validators';
import type {
  CareerRoleRecommendation,
  StructuredCV,
} from '@/types/careerpilot';

export const runtime = 'nodejs';
export const maxDuration = 60;

const SECTOR_KEYWORD_RULES: Array<{ sector: string; pattern: RegExp }> = [
  {
    sector: 'IT & Software',
    pattern:
      /\b(software|computer science|cs|se|full.?stack|frontend|backend|react|next\.js|node\.js|typescript|javascript|java|python|c\+\+|devops|cloud|aws|docker|kubernetes|sql|web|mobile|flutter)\b/i,
  },
  {
    sector: 'Robotics, AI & Data',
    pattern:
      /\b(robotics|artificial intelligence|machine learning|deep learning|data science|data analyst|nlp|computer vision|ros|ros2|pytorch|tensorflow|scikit|pandas|llm|rag|autonomous|embedded ai|mechatronics)\b/i,
  },
  {
    sector: 'Engineering',
    pattern:
      /\b(engineering|electrical|mechanical|civil|mechatronics|industrial|chemical|autocad|solidworks|matlab|simulink|plc|scada|vlsi|embedded|pcb|pec|structural|hvac)\b/i,
  },
  {
    sector: 'Energy, Oil & Gas',
    pattern:
      /\b(power systems|grid|substation|etap|pss\/e|solar|renewable|petroleum|oil|gas|reservoir|drilling|epc|thermal|energy|turbine)\b/i,
  },
  {
    sector: 'Medical & Healthcare',
    pattern:
      /\b(mbbs|bds|medical|clinical|hospital|pmdc|pmc|pharmacy|pharm-d|nursing|pathology|radiology|biomedical|healthcare|public health)\b/i,
  },
  {
    sector: 'Banking & FinTech',
    pattern:
      /\b(fintech|banking|finance|accounting|acca|cfa|ca|audit|risk|treasury|financial|payment|islamic banking|bba|mba)\b/i,
  },
  {
    sector: 'Telecom & Cyber Security',
    pattern:
      /\b(telecom|5g|lte|rf|network|cisco|ccna|cyber\s?security|soc|siem|penetration testing|infosec|iot|mqtt|rtos|firewall)\b/i,
  },
  {
    sector: 'Academia & Research',
    pattern:
      /\b(research|publication|ieee|springer|thesis|lecturer|teaching assistant|research assistant|lab|m\.s\.|master of science|m\.phil|mphil|phd|ph\.d|academia|ncai)\b/i,
  },
  {
    sector: 'E-Commerce & Logistics',
    pattern:
      /\b(e-commerce|ecommerce|supply chain|logistics|procurement|warehouse|erp|sap|shopify|operations)\b/i,
  },
  {
    sector: 'Textile, FMCG & Manufacturing',
    pattern:
      /\b(textile|fmcg|manufacturing|quality assurance|lean|six sigma|production|iso 9001|apparel|garments)\b/i,
  },
  {
    sector: 'Media, Design & Marketing',
    pattern:
      /\b(ui\/ux|figma|graphic design|marketing|seo|content|social media|brand|adobe|video|copywriting)\b/i,
  },
  {
    sector: 'Law & Public Policy',
    pattern:
      /\b(llb|llm|law|legal|corporate law|compliance|policy|governance|litigation|advocate)\b/i,
  },
  {
    sector: 'Agriculture & AgriTech',
    pattern:
      /\b(agriculture|agritech|agronomy|soil|crop|precision farming|gis|remote sensing)\b/i,
  },
  {
    sector: 'Government & Public Sector',
    pattern:
      /\b(public sector|government|css|pms|planning|municipal|civic|regulatory)\b/i,
  },
];

function extractCVRelevantSectors(
  rawText: string,
  structured: StructuredCV,
  recommendedRoles: CareerRoleRecommendation[],
  activeDbSectors: string[]
): string[] {
  const sectorSet = new Set<string>();
  const dbSectorLookup = new Map(
    activeDbSectors.map((s) => [s.toLowerCase(), s])
  );

  const addCanonical = (sector: string) => {
    const trimmed = sector.trim();
    if (!trimmed) return;
    const canonical = dbSectorLookup.get(trimmed.toLowerCase()) || trimmed;
    sectorSet.add(canonical);
  };

  for (const role of recommendedRoles) {
    if (role.sector) {
      addCanonical(role.sector);
    }
  }

  const credentialsText = [
    ...(structured.education || []).map((e) => `${e.degree} ${e.institution}`),
    ...(structured.skills || []),
    ...(structured.certifications || []),
  ].join(' ');

  const profileText = [
    credentialsText,
    ...(structured.projects || []).map(
      (p) => `${p.title} ${p.description} ${(p.technologies || []).join(' ')}`
    ),
    rawText.slice(0, 4000),
  ].join(' ');

  for (const rule of SECTOR_KEYWORD_RULES) {
    if (rule.sector === 'Medical & Healthcare') {
      const hasExplicitMedicalCred =
        /\b(mbbs|bds|pmdc|fcps|pharm-d|doctor of pharmacy|bsn|dpt|house officer|medical officer|registered nurse)\b/i.test(
          profileText
        ) ||
        /\b(medical|clinical|pharmacy|nursing|pathology|radiology|healthcare|public health)\b/i.test(
          credentialsText
        );
      if (hasExplicitMedicalCred) {
        addCanonical(rule.sector);
      }
      continue;
    }

    if (rule.sector === 'Law & Public Policy') {
      const hasExplicitLawCred =
        /\b(ll\.?b|ll\.m|master of laws|bar council|advocate|litigation|corporate law|legal counsel|paralegal|jurisprudence|contract law|attorney|lawyer|judiciary)\b/i.test(
          profileText
        ) || /\b(law|legal)\b/i.test(credentialsText);
      if (hasExplicitLawCred) {
        addCanonical(rule.sector);
      }
      continue;
    }

    if (rule.pattern.test(profileText)) {
      addCanonical(rule.sector);
    }
  }

  return Array.from(sectorSet);
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: 'Please sign in to run an ATS analysis.' },
        { status: 401 }
      );
    }

    const parsedBody = AnalyzeCvRequestSchema.safeParse(await req.json());
    if (!parsedBody.success) {
      return NextResponse.json(
        { error: 'Invalid analysis request payload.' },
        { status: 400 }
      );
    }
    const body = parsedBody.data;
    const resumeId: string | undefined = body.resumeId;
    const fileHashInput: string | undefined = body.fileHash;
    const targetSector: string = body.targetSector;
    const targetRole: string = body.targetRole;
    let rawText: string | undefined = body.rawText;
    let structured: StructuredCV | undefined = body.structured as
      | StructuredCV
      | undefined;

    const pool = getPool();
    await ensureAnalysisCacheTable();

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
        { error: 'Missing CV text or structured profile for analysis.' },
        { status: 400 }
      );
    }

    const filterKey = `${targetSector}|${targetRole}`.toLowerCase();
    const baseKey =
      typeof fileHashInput === 'string' && fileHashInput.trim().length > 0
        ? fileHashInput.trim()
        : rawText;
    const cacheHash = crypto
      .createHash('sha256')
      .update(`${baseKey}|${filterKey}`)
      .digest('hex');

    const cachedRes = await pool.query<{ analysis_json: Record<string, unknown> }>(
      `SELECT analysis_json FROM cv_analysis_cache WHERE file_hash = $1`,
      [cacheHash]
    );

    if (cachedRes.rows.length > 0 && cachedRes.rows[0].analysis_json) {
      const cachedResult = cachedRes.rows[0].analysis_json;
      if (resumeId) {
        await pool.query(
          `UPDATE resumes
           SET ats_score = $1,
               ats_findings = $2::jsonb,
               weaknesses = $3::jsonb
           WHERE id = $4`,
          [
            Number(cachedResult.overallScore ?? cachedResult.atsScore ?? 0),
            JSON.stringify({
              atsScore: cachedResult.atsScore,
              badgeLabel: cachedResult.badgeLabel,
              badgeVariant: cachedResult.badgeVariant,
              summary: cachedResult.summary,
              overallVerdict: cachedResult.overallVerdict,
              subScores: cachedResult.subScores,
              strengths: cachedResult.strengths,
              missingKeywords: cachedResult.missingKeywords,
            }),
            JSON.stringify(cachedResult.weaknesses ?? []),
            resumeId,
          ]
        );
      }

      return NextResponse.json({
        resumeId: resumeId ?? null,
        cached: true,
        ...cachedResult,
      });
    }

    const jobsRes = await pool.query<{
      sector: string | null;
      mandatory_skills: string[] | null;
      preferred_skills: string[] | null;
    }>(
      `SELECT sector, mandatory_skills, preferred_skills FROM jobs WHERE status = 'active'`
    );

    const marketKeywords: string[] = [];
    const activeDbSectorsSet = new Set<string>();
    for (const job of jobsRes.rows) {
      if (job.sector) {
        activeDbSectorsSet.add(job.sector);
      }
      if (Array.isArray(job.mandatory_skills)) {
        marketKeywords.push(...job.mandatory_skills);
      }
      if (Array.isArray(job.preferred_skills)) {
        marketKeywords.push(...job.preferred_skills);
      }
    }

    const rateLimit = await checkAndIncrementAiRateLimit(req);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          error:
            rateLimit.subjectType === 'guest'
              ? `Guest daily limit (${rateLimit.limit}/day) reached. Sign in for up to 20 analyses per day.`
              : `Daily AI analysis limit (${rateLimit.limit}/day) reached. Please try again tomorrow.`,
        },
        { status: 429 }
      );
    }

    const analysis = await analyzeCVComprehensive(
      rawText,
      structured,
      marketKeywords
    );

    const { fromFallback, ...cleanAnalysis } = analysis;

    const cvRelevantSectors = extractCVRelevantSectors(
      rawText,
      structured,
      cleanAnalysis.matchedRoles,
      Array.from(activeDbSectorsSet)
    );

    const result = {
      ...cleanAnalysis,
      cvRelevantSectors,
    };

    if (!fromFallback) {
      await pool.query(
        `INSERT INTO cv_analysis_cache (file_hash, analysis_json)
         VALUES ($1, $2::jsonb)
         ON CONFLICT (file_hash) DO NOTHING`,
        [cacheHash, JSON.stringify(result)]
      );
    }

    if (resumeId) {
      await pool.query(
        `UPDATE resumes
         SET ats_score = $1,
             ats_findings = $2::jsonb,
             weaknesses = $3::jsonb
         WHERE id = $4`,
        [
          result.overallScore,
          JSON.stringify({
            atsScore: result.atsScore,
            badgeLabel: result.badgeLabel,
            badgeVariant: result.badgeVariant,
            summary: result.summary,
            overallVerdict: result.overallVerdict,
            subScores: result.subScores,
            strengths: result.strengths,
            missingKeywords: result.missingKeywords,
          }),
          JSON.stringify(result.weaknesses),
          resumeId,
        ]
      );
    }

    return NextResponse.json({
      resumeId: resumeId ?? null,
      ...result,
    });
  } catch (err) {
    console.error('Error in /api/cv/analyze:', err);
    return NextResponse.json(
      { error: 'Analysis failed. Please try again in a moment.' },
      { status: 500 }
    );
  }
}
