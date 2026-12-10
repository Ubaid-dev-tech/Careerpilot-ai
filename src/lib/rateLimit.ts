import { getServerSession } from 'next-auth';
import type { NextRequest } from 'next/server';
import { authOptions } from '@/lib/auth';
import { getPool } from '@/lib/db';

const SIGNED_IN_DAILY_LIMIT = 20;
const GUEST_DAILY_LIMIT = 5;

let rateLimitTableReady = false;

async function ensureRateLimitTable(): Promise<void> {
  if (rateLimitTableReady) return;
  const pool = getPool();
  await pool.query(`
    CREATE TABLE IF NOT EXISTS ai_rate_limits (
      subject_key VARCHAR(320) NOT NULL,
      usage_date DATE NOT NULL DEFAULT CURRENT_DATE,
      request_count INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (subject_key, usage_date)
    );
  `);
  rateLimitTableReady = true;
}

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return req.headers.get('x-real-ip')?.trim() || 'unknown';
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  limit: number;
  subjectType: 'user' | 'guest';
}

/**
 * Enforces a per-user (20/day) or per-IP guest (5/day) AI request quota
 * backed by PostgreSQL so limits persist across serverless invocations.
 */
export async function checkAndIncrementAiRateLimit(
  req: NextRequest
): Promise<RateLimitResult> {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email?.trim().toLowerCase();

  const subjectType: 'user' | 'guest' = email ? 'user' : 'guest';
  const subjectKey = email ? `user:${email}` : `ip:${getClientIp(req)}`;
  const limit = email ? SIGNED_IN_DAILY_LIMIT : GUEST_DAILY_LIMIT;

  await ensureRateLimitTable();
  const pool = getPool();

  const res = await pool.query<{ request_count: number }>(
    `INSERT INTO ai_rate_limits (subject_key, usage_date, request_count)
     VALUES ($1, CURRENT_DATE, 1)
     ON CONFLICT (subject_key, usage_date)
     DO UPDATE SET request_count = ai_rate_limits.request_count + 1
     WHERE ai_rate_limits.request_count < $2
     RETURNING request_count`,
    [subjectKey, limit]
  );

  if (res.rows.length === 0) {
    return {
      allowed: false,
      remaining: 0,
      limit,
      subjectType,
    };
  }

  const count = res.rows[0].request_count;
  return {
    allowed: true,
    remaining: Math.max(0, limit - count),
    limit,
    subjectType,
  };
}
