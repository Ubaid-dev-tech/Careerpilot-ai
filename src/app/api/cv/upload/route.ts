import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getPool } from '@/lib/db';
import { extractStructuredCV } from '@/lib/gemini';
import { loadSkillNormalizationMap, normalizeSkills } from '@/lib/skills';
import { checkAndIncrementAiRateLimit } from '@/lib/rateLimit';

export const runtime = 'nodejs';
export const maxDuration = 60;

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const UNREADABLE_FILE_ERROR =
  'Could not read text from this file. Please upload a clear PDF, DOCX, or CV photo (JPG/PNG/WEBP).';

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: 'Please sign in to upload and analyze your CV.' },
        { status: 401 }
      );
    }

    const formData = await req.formData();
    const file = formData.get('file');

    if (!file || !(file instanceof File)) {
      return NextResponse.json(
        { error: 'Please upload a PDF, DOCX, or CV photo (JPG/PNG/WEBP).' },
        { status: 400 }
      );
    }

    if (file.size === 0) {
      return NextResponse.json(
        { error: UNREADABLE_FILE_ERROR },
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

    if (buffer.length === 0) {
      return NextResponse.json(
        { error: UNREADABLE_FILE_ERROR },
        { status: 400 }
      );
    }

    const fileHash = crypto.createHash('sha256').update(buffer).digest('hex');

    let rawText = '';
    let attachment: { data: string; mimeType: string } | undefined;

    const isPdfMagic =
      buffer.length >= 4 && buffer.subarray(0, 4).toString('ascii') === '%PDF';
    const isZipMagic =
      buffer.length >= 4 &&
      buffer[0] === 0x50 &&
      buffer[1] === 0x4b &&
      buffer[2] === 0x03 &&
      buffer[3] === 0x04;
    const isJpegMagic =
      buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff;
    const isPngMagic =
      buffer.length >= 4 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47;
    const isWebpMagic =
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP';

    const isPdf =
      lowerName.endsWith('.pdf') ||
      file.type === 'application/pdf' ||
      file.type === 'application/x-pdf' ||
      isPdfMagic;
    const isDocx =
      !isPdf &&
      (lowerName.endsWith('.docx') ||
        file.type ===
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
        isZipMagic);

    let imageMimeType: string | null = null;
    if (!isPdf && !isDocx) {
      if (isJpegMagic || lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg') || file.type === 'image/jpeg') {
        imageMimeType = 'image/jpeg';
      } else if (isPngMagic || lowerName.endsWith('.png') || file.type === 'image/png') {
        imageMimeType = 'image/png';
      } else if (isWebpMagic || lowerName.endsWith('.webp') || file.type === 'image/webp') {
        imageMimeType = 'image/webp';
      }
    }
    const isImage = Boolean(imageMimeType);

    if (isPdf) {
      attachment = { data: buffer.toString('base64'), mimeType: 'application/pdf' };
      try {
        const pdfParseModule = await import('pdf-parse');
        const pdfParse = (
          'default' in pdfParseModule ? pdfParseModule.default : pdfParseModule
        ) as (dataBuffer: Buffer) => Promise<{ text: string }>;
        const parsed = await pdfParse(buffer);
        rawText = parsed.text || '';
      } catch (parseErr) {
        console.warn('pdf-parse failed, falling back to Gemini multimodal PDF:', parseErr);
        rawText = '';
      }
    } else if (isDocx) {
      try {
        const mammoth = await import('mammoth');
        const result = await mammoth.extractRawText({ buffer });
        rawText = result.value || '';
      } catch {
        return NextResponse.json(
          { error: UNREADABLE_FILE_ERROR },
          { status: 400 }
        );
      }
    } else if (isImage && imageMimeType) {
      attachment = { data: buffer.toString('base64'), mimeType: imageMimeType };
      rawText = '';
    } else {
      return NextResponse.json(
        { error: 'Unsupported file format. Please upload a PDF, DOCX, or CV photo (JPG/PNG/WEBP).' },
        { status: 400 }
      );
    }

    let cleanedText = rawText.replace(/\u0000/g, '').trim();
    if (!isPdf && !isImage && cleanedText.length < 30) {
      return NextResponse.json(
        { error: UNREADABLE_FILE_ERROR },
        { status: 400 }
      );
    }

    const rateLimit = await checkAndIncrementAiRateLimit(req);
    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          error:
            rateLimit.subjectType === 'guest'
              ? `Guest daily limit (${rateLimit.limit}/day) reached. Sign in for up to 20 analyses per day.`
              : `Daily AI analysis limit (${rateLimit.limit}/day) reached. Please try again tomorrow.`,
        },
        { status: 429 }
      );
    }

    const structured = await extractStructuredCV(cleanedText, attachment);

    if (cleanedText.length < 30) {
      const synthesized = [
        structured.name,
        structured.city,
        ...(structured.education || []).map((e) => `${e.degree} ${e.institution} ${e.year}`),
        ...(structured.skills || []),
        ...(structured.projects || []).map((p) => `${p.title}: ${p.description}`),
        ...(structured.certifications || []),
      ]
        .filter(Boolean)
        .join('\n')
        .trim();

      if (synthesized.length < 30) {
        return NextResponse.json(
          { error: UNREADABLE_FILE_ERROR },
          { status: 400 }
        );
      }
      cleanedText = synthesized;
    }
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
      fileHash,
      rawText: cleanedText,
      structured,
      normalizedSkills,
    });
  } catch (err) {
    console.error('Error in /api/cv/upload:', err);
    return NextResponse.json(
      { error: 'Failed to process uploaded CV. Please try again.' },
      { status: 500 }
    );
  }
}
