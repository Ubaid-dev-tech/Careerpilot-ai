import { NextRequest, NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { requireAdminSession } from '@/lib/adminAuth';

export const runtime = 'nodejs';

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await requireAdminSession())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    if (!id) {
      return NextResponse.json({ error: 'Missing job ID.' }, { status: 400 });
    }

    const pool = getPool();
    const deleted = await pool.query<{ id: string; title: string; company: string }>(
      `DELETE FROM jobs WHERE id = $1 RETURNING id, title, company`,
      [id]
    );

    if (deleted.rows.length === 0) {
      return NextResponse.json({ error: 'Job not found.' }, { status: 404 });
    }

    return NextResponse.json({ deleted: deleted.rows[0] });
  } catch (err) {
    console.error('Error in DELETE /api/admin/jobs/[id]:', err);
    return NextResponse.json(
      { error: 'Failed to delete job.' },
      { status: 500 }
    );
  }
}
