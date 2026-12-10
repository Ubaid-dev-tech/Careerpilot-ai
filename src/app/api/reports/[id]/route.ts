import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions, ensureAuthTables } from '@/lib/auth';
import { getPool } from '@/lib/db';

export const runtime = 'nodejs';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const email = session?.user?.email?.trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;
    if (!UUID_REGEX.test(id)) {
      return NextResponse.json({ error: 'Report not found.' }, { status: 404 });
    }

    await ensureAuthTables();
    const pool = getPool();
    const res = await pool.query(
      `SELECT id, user_email, cv_filename, ats_score, analysis_json, created_at
       FROM user_reports
       WHERE id = $1 AND user_email = $2`,
      [id, email]
    );

    if (res.rows.length === 0) {
      return NextResponse.json({ error: 'Report not found.' }, { status: 404 });
    }

    return NextResponse.json({ report: res.rows[0] });
  } catch (err) {
    console.error('Error in GET /api/reports/[id]:', err);
    return NextResponse.json(
      { error: 'Failed to load report.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    const email = session?.user?.email?.trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;
    if (!UUID_REGEX.test(id)) {
      return NextResponse.json({ error: 'Report not found.' }, { status: 404 });
    }

    await ensureAuthTables();
    const pool = getPool();
    const deleted = await pool.query(
      `DELETE FROM user_reports
       WHERE id = $1 AND user_email = $2
       RETURNING id`,
      [id, email]
    );

    if (deleted.rows.length === 0) {
      return NextResponse.json({ error: 'Report not found.' }, { status: 404 });
    }

    return NextResponse.json({ deletedId: deleted.rows[0].id });
  } catch (err) {
    console.error('Error in DELETE /api/reports/[id]:', err);
    return NextResponse.json(
      { error: 'Failed to delete report.' },
      { status: 500 }
    );
  }
}
