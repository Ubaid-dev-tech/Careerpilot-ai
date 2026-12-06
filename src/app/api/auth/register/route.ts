import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import nodemailer from 'nodemailer';
import { getPool } from '@/lib/db';
import { ensureAuthTables } from '@/lib/auth';

export const runtime = 'nodejs';

async function sendVerificationEmail(toEmail: string, name: string, code: string) {
  const smtpUser = process.env.SMTP_EMAIL;
  const smtpPass = process.env.SMTP_PASSWORD;

  if (!smtpUser || !smtpPass) {
    console.log(
      `[CareerPilot AI Dev OTP] Verification code for ${toEmail}: ${code}`
    );
    return;
  }

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });

  await transporter.sendMail({
    from: `"CareerPilot AI" <${smtpUser}>`,
    to: toEmail,
    subject: 'Your CareerPilot AI 6-Digit Verification Code',
    text: `Hi ${name},\n\nYour CareerPilot AI verification code is: ${code}\n\nEnter this 6-digit code in the Sign Up modal to verify your email and activate your account.\n`,
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
        <h2 style="color: #0F172A; margin-top: 0;">Verify your CareerPilot AI account</h2>
        <p style="color: #475569;">Hi ${name},</p>
        <p style="color: #475569;">Use the 6-digit verification code below to confirm your email address:</p>
        <div style="font-size: 28px; font-weight: 700; letter-spacing: 6px; color: #0F172A; background: #F8FAFC; border: 1px solid #CBD5E1; border-radius: 8px; padding: 14px 20px; text-align: center; margin: 20px 0;">
          ${code}
        </div>
        <p style="color: #64748B; font-size: 13px;">If you did not request this, you can safely ignore this email.</p>
      </div>
    `,
  });
}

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

    const existing = await pool.query<{ id: string; is_verified: boolean }>(
      `SELECT id, is_verified FROM users WHERE email = $1`,
      [email]
    );

    if (existing.rows.length > 0 && existing.rows[0].is_verified) {
      return NextResponse.json(
        { error: 'An account with this email already exists. Please sign in.' },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const otpCode = Math.floor(100000 + Math.random() * 900000).toString();

    if (existing.rows.length > 0 && !existing.rows[0].is_verified) {
      await pool.query(
        `UPDATE users
         SET name = $1,
             password_hash = $2,
             is_verified = false,
             verification_code = $3,
             provider = 'credentials'
         WHERE email = $4`,
        [name, passwordHash, otpCode, email]
      );
    } else {
      await pool.query(
        `INSERT INTO users (name, email, password_hash, provider, is_verified, verification_code)
         VALUES ($1, $2, $3, 'credentials', false, $4)`,
        [name, email, passwordHash, otpCode]
      );
    }

    await sendVerificationEmail(email, name, otpCode);

    return NextResponse.json(
      {
        success: true,
        requiresVerification: true,
        email,
        message: 'A 6-digit verification code has been sent to your email.',
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Error in /api/auth/register:', err);
    const message =
      err instanceof Error ? err.message : 'Failed to create account.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
