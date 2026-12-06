import { NextRequest, NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { ensureAuthTables } from '@/lib/auth';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email =
      typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const code = typeof body.code === 'string' ? body.code.trim() : '';

    if (!email || !code || !/^\d{6}$/.test(code)) {
      return NextResponse.json(
        { error: 'Please enter a valid 6-digit verification code.' },
        { status: 400 }
      );
    }

    await ensureAuthTables();
    const pool = getPool();

    const res = await pool.query<{
      id: string;
      verification_code: string | null;
      is_verified: boolean;
    }>(
      `SELECT id, verification_code, is_verified FROM users WHERE email = $1`,
      [email]
    );

    const user = res.rows[0];
    if (!user) {
      return NextResponse.json(
        { error: 'Account not found. Please sign up first.' },
        { status: 404 }
      );
    }

    if (user.is_verified) {
      return NextResponse.json({ verified: true });
    }

    if (!user.verification_code || user.verification_code !== code) {
      return NextResponse.json(
        { error: 'Invalid verification code. Please check and try again.' },
        { status: 400 }
      );
    }

    await pool.query(
      `UPDATE users
       SET is_verified = true,
           verification_code = NULL
       WHERE id = $1`,
      [user.id]
    );

    return NextResponse.json({ verified: true });
  } catch (err) {
    console.error('Error in /api/auth/verify-email:', err);
    return NextResponse.json(
      { error: 'Failed to verify email code.' },
      { status: 500 }
    );
  }
}
