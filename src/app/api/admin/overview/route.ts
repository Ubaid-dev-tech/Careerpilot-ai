import { NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { requireAdminSession } from '@/lib/adminAuth';

export const runtime = 'nodejs';

export async function GET() {
  if (!(await requireAdminSession())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const pool = getPool();
    const [jobStatsRes, resumeStatsRes, jobsRes, sectorsRes] = await Promise.all([
      pool.query<{ total_jobs: number; total_sectors: number }>(
        `SELECT COUNT(*)::int AS total_jobs,
                COUNT(DISTINCT sector)::int AS total_sectors
         FROM jobs
         WHERE status = 'active'`
      ),
      pool.query<{
        total_resumes: number;
        cached_analyses: number;
        avg_ats_score: number | null;
      }>(
        `SELECT COUNT(*)::int AS total_resumes,
                COUNT(*) FILTER (WHERE ats_score IS NOT NULL OR ats_findings IS NOT NULL)::int AS cached_analyses,
                ROUND(AVG(ats_score))::int AS avg_ats_score
         FROM resumes`
      ),
      pool.query<{
        id: string;
        title: string;
        company: string;
        sector: string;
        city: string;
        is_remote: boolean;
        mandatory_licenses: string[] | null;
        mandatory_skills: string[] | null;
        source_name: string | null;
        posted_at: string | null;
      }>(
        `SELECT id, title, company, sector, city, is_remote,
                mandatory_licenses, mandatory_skills, source_name,
                posted_at::text
         FROM jobs
         WHERE status = 'active'
         ORDER BY posted_at DESC NULLS LAST, company ASC`
      ),
      pool.query<{ sector: string }>(
        `SELECT DISTINCT sector
         FROM jobs
         WHERE status = 'active' AND sector IS NOT NULL
         ORDER BY sector ASC`
      ),
    ]);

    return NextResponse.json({
      analytics: {
        totalJobs: jobStatsRes.rows[0]?.total_jobs ?? 0,
        totalSectors: jobStatsRes.rows[0]?.total_sectors ?? 0,
        totalResumes: resumeStatsRes.rows[0]?.total_resumes ?? 0,
        cachedAnalyses: resumeStatsRes.rows[0]?.cached_analyses ?? 0,
        avgAtsScore: resumeStatsRes.rows[0]?.avg_ats_score ?? null,
      },
      jobs: jobsRes.rows.map((j) => ({
        id: j.id,
        title: j.title,
        company: j.company,
        sector: j.sector,
        city: j.city,
        isRemote: j.is_remote,
        mandatoryLicenses: Array.isArray(j.mandatory_licenses)
          ? j.mandatory_licenses
          : [],
        mandatorySkills: Array.isArray(j.mandatory_skills)
          ? j.mandatory_skills
          : [],
        sourceName: j.source_name,
        postedAt: j.posted_at,
      })),
      sectors: sectorsRes.rows.map((r) => r.sector),
    });
  } catch (err) {
    console.error('Error in GET /api/admin/overview:', err);
    return NextResponse.json(
      { error: 'Failed to load admin overview.' },
      { status: 500 }
    );
  }
}
