import { NextRequest, NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { computeATSScore } from '@/lib/ats';
import { analyzeCVWeaknesses, recommendCareerRoles } from '@/lib/gemini';
import type { StructuredCV } from '@/types/careerpilot';

export const runtime = 'nodejs';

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
        { error: 'Missing CV text or structured profile for analysis.' },
        { status: 400 }
      );
    }

    const jobsRes = await pool.query<{
      mandatory_skills: string[] | null;
      preferred_skills: string[] | null;
    }>(
      `SELECT mandatory_skills, preferred_skills FROM jobs WHERE status = 'active'`
    );

    const marketKeywords: string[] = [];
    for (const job of jobsRes.rows) {
      if (Array.isArray(job.mandatory_skills)) {
        marketKeywords.push(...job.mandatory_skills);
      }
      if (Array.isArray(job.preferred_skills)) {
        marketKeywords.push(...job.preferred_skills);
      }
    }

    const atsBase = computeATSScore(rawText, structured, marketKeywords);
    const [weaknesses, recommendedRoles] = await Promise.all([
      analyzeCVWeaknesses(rawText, structured),
      recommendCareerRoles(rawText, structured),
    ]);

    const result = {
      ...atsBase,
      weaknesses,
      recommendedRoles,
    };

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
            badgeLabel: result.badgeLabel,
            badgeVariant: result.badgeVariant,
            summary: result.summary,
            subScores: result.subScores,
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
    const message =
      err instanceof Error ? err.message : 'Failed to analyze CV.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
