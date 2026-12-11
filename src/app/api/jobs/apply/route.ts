import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getPool } from '@/lib/db';
import { JobApplicationRequestSchema } from '@/lib/validators';

export const runtime = 'nodejs';

let applicationsTableReady = false;

async function ensureJobApplicationsTable(): Promise<void> {
  if (applicationsTableReady) return;
  const pool = getPool();
  await pool.query(`
    CREATE TABLE IF NOT EXISTS job_applications (
      id SERIAL PRIMARY KEY,
      job_id VARCHAR(128) NOT NULL,
      job_title VARCHAR(200) NOT NULL,
      company VARCHAR(200) NOT NULL,
      user_email VARCHAR(320),
      full_name VARCHAR(120) NOT NULL,
      applicant_email VARCHAR(320) NOT NULL,
      phone VARCHAR(40) NOT NULL,
      city VARCHAR(100) DEFAULT '',
      experience_years NUMERIC(4, 1) DEFAULT 0,
      expected_salary_pkr VARCHAR(80) DEFAULT '',
      portfolio_url VARCHAR(500) DEFAULT '',
      cover_note TEXT NOT NULL,
      resume_id VARCHAR(128),
      cv_filename VARCHAR(255) DEFAULT 'Uploaded_CV',
      match_score INTEGER DEFAULT 0,
      status VARCHAR(40) NOT NULL DEFAULT 'submitted',
      created_at TIMESTAMP DEFAULT NOW()
    )
  `);
  applicationsTableReady = true;
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const email = session?.user?.email?.trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ appliedJobIds: [] });
    }

    await ensureJobApplicationsTable();
    const pool = getPool();
    const res = await pool.query<{ job_id: string }>(
      `SELECT DISTINCT job_id FROM job_applications WHERE user_email = $1 OR applicant_email = $1`,
      [email]
    );

    return NextResponse.json({
      appliedJobIds: res.rows.map((r) => String(r.job_id)),
    });
  } catch (err) {
    console.error('Error in GET /api/jobs/apply:', err);
    return NextResponse.json({ appliedJobIds: [] });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = JobApplicationRequestSchema.safeParse(body);

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || 'Invalid application form data.';
      return NextResponse.json({ error: firstIssue }, { status: 400 });
    }

    const session = await getServerSession(authOptions);
    const sessionEmail = session?.user?.email?.trim().toLowerCase() ?? null;

    const data = parsed.data;

    if (data.portfolioUrl && !/^https?:\/\/.+/i.test(data.portfolioUrl)) {
      return NextResponse.json(
        { error: 'Portfolio / LinkedIn URL must start with http:// or https://' },
        { status: 400 }
      );
    }

    await ensureJobApplicationsTable();
    const pool = getPool();

    const result = await pool.query<{
      id: number;
      status: string;
      created_at: string;
    }>(
      `INSERT INTO job_applications (
         job_id,
         job_title,
         company,
         user_email,
         full_name,
         applicant_email,
         phone,
         city,
         experience_years,
         expected_salary_pkr,
         portfolio_url,
         cover_note,
         resume_id,
         cv_filename,
         match_score
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
       RETURNING id, status, created_at`,
      [
        String(data.jobId),
        data.jobTitle,
        data.company,
        sessionEmail,
        data.fullName,
        data.email,
        data.phone,
        data.city,
        data.experienceYears,
        data.expectedSalaryPkr,
        data.portfolioUrl,
        data.coverNote,
        data.resumeId != null ? String(data.resumeId) : null,
        data.cvFilename,
        Math.round(data.matchScore),
      ]
    );

    const row = result.rows[0];
    return NextResponse.json(
      {
        applicationId: `CP-${String(row.id).padStart(5, '0')}`,
        status: row.status,
        submittedAt: row.created_at,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Error in POST /api/jobs/apply:', err);
    return NextResponse.json(
      { error: 'Failed to submit job application. Please try again.' },
      { status: 500 }
    );
  }
}
