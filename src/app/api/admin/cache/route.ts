import { NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { requireAdminSession } from '@/lib/adminAuth';

export const runtime = 'nodejs';

export async function DELETE() {
  if (!(await requireAdminSession())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const pool = getPool();
    const res = await pool.query(
      `UPDATE resumes
       SET ats_score = NULL,
           ats_findings = NULL,
           weaknesses = NULL
       WHERE ats_score IS NOT NULL
          OR ats_findings IS NOT NULL
          OR weaknesses IS NOT NULL`
    );

    return NextResponse.json({
      clearedCount: res.rowCount ?? 0,
    });
  } catch (err) {
    console.error('Error in DELETE /api/admin/cache:', err);
    return NextResponse.json(
      { error: 'Failed to clear CV analysis cache.' },
      { status: 500 }
    );
  }
}
