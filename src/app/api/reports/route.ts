import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions, ensureAuthTables } from '@/lib/auth';
import { getPool } from '@/lib/db';
import { SaveReportRequestSchema } from '@/lib/validators';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const email = session?.user?.email?.trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const pageParam = Number.parseInt(searchParams.get('page') || '1', 10);
    const limitParam = Number.parseInt(searchParams.get('limit') || '20', 10);
    const search = (searchParams.get('search') || '').trim();

    const page = Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1;
    const limit =
      Number.isFinite(limitParam) && limitParam > 0
        ? Math.min(limitParam, 50)
        : 20;
    const offset = (page - 1) * limit;

    await ensureAuthTables();
    const pool = getPool();

    const whereClause = search
      ? 'WHERE user_email = $1 AND cv_filename ILIKE $2'
      : 'WHERE user_email = $1';
    const countParams = search ? [email, `%${search}%`] : [email];
    const countRes = await pool.query<{ total: string }>(
      `SELECT COUNT(*)::text AS total FROM user_reports ${whereClause}`,
      countParams
    );
    const total = Number.parseInt(countRes.rows[0]?.total || '0', 10);
    const totalPages = Math.max(1, Math.ceil(total / limit));

    const queryParams = search
      ? [email, `%${search}%`, limit, offset]
      : [email, limit, offset];
    const limitPlaceholder = search ? '$3' : '$2';
    const offsetPlaceholder = search ? '$4' : '$3';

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
       ${whereClause}
       ORDER BY created_at DESC
       LIMIT ${limitPlaceholder} OFFSET ${offsetPlaceholder}`,
      queryParams
    );

    return NextResponse.json({
      reports: res.rows,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    });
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
