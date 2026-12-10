import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions, ensureAuthTables } from '@/lib/auth';
import { getPool } from '@/lib/db';
import { SaveReportRequestSchema } from '@/lib/validators';

export const runtime = 'nodejs';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const email = session?.user?.email?.trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await ensureAuthTables();
    const pool = getPool();
    const res = await pool.query<{
      id: string;
      user_email: string;
      cv_filename: string;
      ats_score: number;
      analysis_json: Record<string, unknown>;
      created_at: string;
    }>(
      `SELECT id, user_email, cv_filename, ats_score, analysis_json, created_at
       FROM user_reports
       WHERE user_email = $1
       ORDER BY created_at DESC
       LIMIT 30`,
      [email]
    );

    return NextResponse.json({ reports: res.rows });
  } catch (err) {
    console.error('Error in GET /api/reports:', err);
    return NextResponse.json(
      { error: 'Failed to load saved reports.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const email = session?.user?.email?.trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const parsed = SaveReportRequestSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid report payload.' },
        { status: 400 }
      );
    }
    const cvFilename = parsed.data.cv_filename;
    const atsScore = Math.round(parsed.data.ats_score);
    const analysisJson = parsed.data.analysis_json;

    await ensureAuthTables();
    const pool = getPool();

    // Ensure user exists in users table (defensive check)
    await pool.query(
      `INSERT INTO users (name, email, image, provider)
       VALUES ($1, $2, $3, 'google')
       ON CONFLICT (email) DO NOTHING`,
      [session?.user?.name || 'User', email, session?.user?.image || null]
    );

    const inserted = await pool.query<{
      id: string;
      user_email: string;
      cv_filename: string;
      ats_score: number;
      analysis_json: Record<string, unknown>;
      created_at: string;
    }>(
      `INSERT INTO user_reports (user_email, cv_filename, ats_score, analysis_json)
       VALUES ($1, $2, $3, $4::jsonb)
       RETURNING id, user_email, cv_filename, ats_score, analysis_json, created_at`,
      [email, cvFilename, atsScore, JSON.stringify(analysisJson)]
    );

    return NextResponse.json({ report: inserted.rows[0] }, { status: 201 });
  } catch (err) {
    console.error('Error in POST /api/reports:', err);
    return NextResponse.json(
      { error: 'Failed to save report.' },
      { status: 500 }
    );
  }
}
