import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions, ensureAuthTables } from '@/lib/auth';
import { getPool } from '@/lib/db';
import { UpdateProfileRequestSchema } from '@/lib/validators';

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

    const userRes = await pool.query<{
      id: string;
      name: string;
      email: string;
      provider: string;
      preferred_language: string | null;
      target_sector: string | null;
      created_at: string;
    }>(
      `SELECT id, name, email, provider, preferred_language, target_sector, created_at
       FROM users
       WHERE email = $1`,
      [email]
    );

    const user = userRes.rows[0] || {
      id: '',
      name: session?.user?.name || 'User',
      email,
      provider: 'google',
      preferred_language: 'en',
      target_sector: '',
      created_at: new Date().toISOString(),
    };

    const reportsRes = await pool.query<{
      id: string;
      cv_filename: string;
      ats_score: number;
      created_at: string;
    }>(
      `SELECT id, cv_filename, ats_score, created_at
       FROM user_reports
       WHERE user_email = $1
       ORDER BY created_at ASC
       LIMIT 30`,
      [email]
    );

    const reports = reportsRes.rows;
    const totalReports = reports.length;
    const scores = reports.map((r) => Number(r.ats_score) || 0);
    const bestScore = totalReports > 0 ? Math.max(...scores) : 0;
    const avgScore =
      totalReports > 0
        ? Math.round(scores.reduce((a, b) => a + b, 0) / totalReports)
        : 0;
    const latestScore = totalReports > 0 ? scores[scores.length - 1] : 0;

    return NextResponse.json({
      profile: {
        name: user.name,
        email: user.email,
        provider: user.provider,
        preferred_language: user.preferred_language || 'en',
        target_sector: user.target_sector || '',
        created_at: user.created_at,
      },
      insights: {
        totalReports,
        bestScore,
        avgScore,
        latestScore,
        trend: reports.map((r) => ({
          id: r.id,
          cv_filename: r.cv_filename,
          ats_score: Number(r.ats_score) || 0,
          created_at: r.created_at,
        })),
      },
    });
  } catch (err) {
    console.error('Error in GET /api/profile:', err);
    return NextResponse.json(
      { error: 'Failed to load profile.' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const email = session?.user?.email?.trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const parsed = UpdateProfileRequestSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid profile data.' },
        { status: 400 }
      );
    }

    await ensureAuthTables();
    const pool = getPool();

    const updated = await pool.query<{
      name: string;
      email: string;
      preferred_language: string;
      target_sector: string;
    }>(
      `UPDATE users
       SET name = $1, preferred_language = $2, target_sector = $3
       WHERE email = $4
       RETURNING name, email, preferred_language, target_sector`,
      [
        parsed.data.name,
        parsed.data.preferred_language,
        parsed.data.target_sector,
        email,
      ]
    );

    if (updated.rows.length === 0) {
      return NextResponse.json({ error: 'User not found.' }, { status: 404 });
    }

    return NextResponse.json({ profile: updated.rows[0] });
  } catch (err) {
    console.error('Error in PATCH /api/profile:', err);
    return NextResponse.json(
      { error: 'Failed to update profile.' },
      { status: 500 }
    );
  }
}
