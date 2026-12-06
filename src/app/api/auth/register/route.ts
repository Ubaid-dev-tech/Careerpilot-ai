import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getPool } from '@/lib/db';
import { ensureAuthTables } from '@/lib/auth';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email =
      typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!name || name.length < 2) {
      return NextResponse.json(
        { error: 'Please enter your full name (at least 2 characters).' },
        { status: 400 }
      );
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters long.' },
        { status: 400 }
      );
    }

    await ensureAuthTables();
    const pool = getPool();

    const existing = await pool.query<{ id: string }>(
      `SELECT id FROM users WHERE email = $1`,
      [email]
    );
    if (existing.rows.length > 0) {
      return NextResponse.json(
        { error: 'An account with this email already exists. Please sign in.' },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const inserted = await pool.query<{
      id: string;
      name: string;
      email: string;
    }>(
      `INSERT INTO users (name, email, password_hash, provider)
       VALUES ($1, $2, $3, 'credentials')
       RETURNING id, name, email`,
      [name, email, passwordHash]
    );

    return NextResponse.json(
      { user: inserted.rows[0] },
      { status: 201 }
    );
  } catch (err) {
    console.error('Error in /api/auth/register:', err);
    const message =
      err instanceof Error ? err.message : 'Failed to create account.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
