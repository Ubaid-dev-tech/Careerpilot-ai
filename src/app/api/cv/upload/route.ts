import { NextRequest, NextResponse } from 'next/server';
import { getPool } from '@/lib/db';
import { extractStructuredCV } from '@/lib/gemini';
import { loadSkillNormalizationMap, normalizeSkills } from '@/lib/skills';

export const runtime = 'nodejs';

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file');

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: 'Please upload a PDF or DOCX file.' },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: 'File size exceeds the 5 MB limit.' },
        { status: 400 }
      );
    }

    const fileName = file.name || 'uploaded_cv';
    const lowerName = fileName.toLowerCase();
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    let rawText = '';

    if (lowerName.endsWith('.pdf') || file.type === 'application/pdf') {
      const pdfParseModule = await import('pdf-parse');
      const pdfParse = (
        'default' in pdfParseModule ? pdfParseModule.default : pdfParseModule
      ) as (dataBuffer: Buffer) => Promise<{ text: string }>;
      const parsed = await pdfParse(buffer);
      rawText = parsed.text || '';
    } else if (
      lowerName.endsWith('.docx') ||
      file.type ===
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ) {
      const mammoth = await import('mammoth');
      const result = await mammoth.extractRawText({ buffer });
      rawText = result.value || '';
    } else {
      return NextResponse.json(
        { error: 'Unsupported file format. Please upload a .pdf or .docx file.' },
        { status: 400 }
      );
    }

    const cleanedText = rawText.replace(/\u0000/g, '').trim();
    if (cleanedText.length < 30) {
      return NextResponse.json(
        {
          error:
            'Could not extract sufficient readable text from this file. Please ensure it is a text-based PDF or DOCX.',
        },
        { status: 422 }
      );
    }

    const structured = await extractStructuredCV(cleanedText);
    const { aliasToCanonical } = await loadSkillNormalizationMap();
    const normalizedSkills = normalizeSkills(structured.skills, aliasToCanonical);
    structured.skills = normalizedSkills;

    const pool = getPool();
    const insertResult = await pool.query<{ id: string }>(
      `INSERT INTO resumes (file_name, extracted_text, structured_profile)
       VALUES ($1, $2, $3::jsonb)
       RETURNING id`,
      [fileName, cleanedText, JSON.stringify(structured)]
    );

    const resumeId = insertResult.rows[0].id;

    return NextResponse.json({
      resumeId,
      fileName,
      rawText: cleanedText,
      structured,
      normalizedSkills,
    });
  } catch (err) {
    console.error('Error in /api/cv/upload:', err);
    const message =
      err instanceof Error ? err.message : 'Failed to process uploaded CV.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
