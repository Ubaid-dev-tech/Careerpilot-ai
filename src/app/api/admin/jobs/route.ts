import { NextRequest, NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { requireAdminSession } from '@/lib/adminAuth';

export const runtime = 'nodejs';

function parseCommaList(val: unknown): string[] {
  if (Array.isArray(val)) {
    return val.map((v) => String(v).trim()).filter(Boolean);
  }
  if (typeof val === 'string') {
    return val
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

export async function POST(req: NextRequest) {
  if (!(await requireAdminSession())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const title = String(body.title || '').trim();
    const company = String(body.company || '').trim();
    const sector = String(body.sector || '').trim();
    const city = String(body.city || '').trim();
    const isRemote = Boolean(body.isRemote);
    const experienceMin = Number(body.experienceMin ?? 0) || 0;
    const educationRequired = String(body.educationRequired || '').trim() || null;
    const mandatoryLicenses = parseCommaList(body.mandatoryLicenses);
    const mandatorySkills = parseCommaList(body.mandatorySkills);
    const preferredSkills = parseCommaList(body.preferredSkills);
    const description =
      String(body.description || '').trim() ||
      `${title} role at ${company} (${sector}) in ${city}.`;
    const applicationUrl = String(body.applicationUrl || '').trim() || '#';

    if (!title || !company || !sector || !city) {
      return NextResponse.json(
        { error: 'Title, company/institution, sector, and city are required.' },
        { status: 400 }
      );
    }

    const pool = getPool();
    const inserted = await pool.query<{
      id: string;
      title: string;
      company: string;
      sector: string;
      city: string;
    }>(
      `INSERT INTO jobs (
         title, company, sector, city, country, is_remote,
         experience_min, education_required, mandatory_licenses,
         mandatory_skills, preferred_skills, description,
         application_url, source_name, posted_at, status
       ) VALUES (
         $1, $2, $3, $4, 'Pakistan', $5,
         $6, $7, $8::jsonb,
         $9::jsonb, $10::jsonb, $11,
         $12, 'CareerPilot Admin', CURRENT_DATE, 'active'
       )
       RETURNING id, title, company, sector, city`,
      [
        title,
        company,
        sector,
        city,
        isRemote,
        experienceMin,
        educationRequired,
        JSON.stringify(mandatoryLicenses),
        JSON.stringify(mandatorySkills),
        JSON.stringify(preferredSkills),
        description,
        applicationUrl,
      ]
    );

    return NextResponse.json({ job: inserted.rows[0] }, { status: 201 });
  } catch (err) {
    console.error('Error in POST /api/admin/jobs:', err);
    return NextResponse.json(
      { error: 'Failed to create job.' },
      { status: 500 }
    );
  }
}
