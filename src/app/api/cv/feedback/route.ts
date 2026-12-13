import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions, ensureAuthTables } from '@/lib/auth';
import { getPool } from '@/lib/db';
import { FeedbackRequestSchema } from '@/lib/validators';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    const email = session?.user?.email?.trim().toLowerCase() || null;

    const parsed = FeedbackRequestSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid feedback payload.' },
        { status: 400 }
      );
    }

    await ensureAuthTables();
    const pool = getPool();

    await pool.query(
      `INSERT INTO ai_feedback (user_email, cv_filename, ats_score, was_correct, comment)
       VALUES ($1, $2, $3, $4, $5)`,
      [
        email,
        parsed.data.cv_filename,
        Math.round(parsed.data.ats_score),
        parsed.data.was_correct,
        parsed.data.comment,
      ]
    );

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    console.error('Error in POST /api/cv/feedback:', err);
    return NextResponse.json(
      { error: 'Failed to record feedback.' },
      { status: 500 }
    );
  }
}
