import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions, ensureAuthTables } from '@/lib/auth';
import { getPool } from '@/lib/db';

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

    const body = await req.json();
    const cvFilename =
      typeof body.cv_filename === 'string' && body.cv_filename.trim()
        ? body.cv_filename.trim()
        : 'Uploaded_CV';
    const atsScore =
      typeof body.ats_score === 'number' ? Math.round(body.ats_score) : 0;
    const analysisJson = body.analysis_json ?? {};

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
