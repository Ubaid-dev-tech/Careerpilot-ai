import { jsPDF } from 'jspdf';
import type { ATSAnalysisResult, StructuredCV } from '@/types/careerpilot';

interface ExportReportOptions {
  fileName: string;
  ats: ATSAnalysisResult;
  profile?: StructuredCV | null;
}

export function exportReportPdf({
  fileName,
  ats,
  profile,
}: ExportReportOptions): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 50;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 48) {
      doc.addPage();
      y = 50;
    }
  };

  const writeWrapped = (
    text: string,
    x: number,
    width: number,
    fontSize: number,
    lineHeight: number,
    color: [number, number, number] = [15, 23, 42],
    style: 'normal' | 'bold' = 'normal'
  ) => {
    doc.setFont('helvetica', style);
    doc.setFontSize(fontSize);
    doc.setTextColor(color[0], color[1], color[2]);
    const lines = doc.splitTextToSize(text, width) as string[];
    for (const line of lines) {
      ensureSpace(lineHeight);
      doc.text(line, x, y);
      y += lineHeight;
    }
  };

  const drawSectionHeading = (title: string) => {
    ensureSpace(34);
    y += 10;
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(margin, y - 14, maxWidth, 22, 4, 4, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(title, margin + 8, y + 1);
    y += 20;
  };

  // Branded Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 84, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text('CareerPilot AI — ATS & Career Report', margin, 36);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(167, 243, 208);
  const generatedAt = new Date().toLocaleDateString('en-PK', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  doc.text(
    `CV File: ${fileName}  |  Generated: ${generatedAt}`,
    margin,
    58
  );

  y = 108;

  // Candidate Summary (if available)
  if (profile) {
    const metaParts = [
      profile.name || 'Candidate',
      profile.city || null,
      `${profile.experience_years ?? 0} yr(s) experience`,
    ].filter(Boolean);
    writeWrapped(
      `Candidate: ${metaParts.join(' · ')}`,
      margin,
      maxWidth,
      11,
      16,
      [15, 23, 42],
      'bold'
    );
    y += 4;
  }

  // Overall ATS Score Box
  const overallScore = ats.atsScore ?? ats.overallScore ?? 0;
  const verdict = ats.overallVerdict || ats.summary || '';
  ensureSpace(72);
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, y, maxWidth, 60, 6, 6, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(16, 185, 129);
  doc.text(`${overallScore}/100`, margin + 14, y + 36);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(ats.badgeLabel || 'ATS Readiness Assessment', margin + 105, y + 24);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  const verdictLines = doc.splitTextToSize(verdict, maxWidth - 120) as string[];
  doc.text(verdictLines.slice(0, 2), margin + 105, y + 40);
  y += 74;

  // Sub-Scores
  if (Array.isArray(ats.subScores) && ats.subScores.length > 0) {
    drawSectionHeading('100-Point Rubric Breakdown');
    for (const sub of ats.subScores) {
      ensureSpace(32);
      writeWrapped(
        `• ${sub.name}: ${sub.score}% (${sub.status})`,
        margin + 4,
        maxWidth - 8,
        10.5,
        14,
        [15, 23, 42],
        'bold'
      );
      writeWrapped(
        `  ${sub.note}`,
        margin + 8,
        maxWidth - 12,
        9.5,
        13,
        [71, 85, 105],
        'normal'
      );
      y += 4;
    }
  }

  // Strengths
  if (Array.isArray(ats.strengths) && ats.strengths.length > 0) {
    drawSectionHeading('Key Strengths');
    for (const s of ats.strengths) {
      writeWrapped(`✓ ${s}`, margin + 4, maxWidth - 8, 10, 14, [15, 23, 42]);
    }
  }

  // Weaknesses & Improved Rewrites
  if (Array.isArray(ats.weaknesses) && ats.weaknesses.length > 0) {
    drawSectionHeading('Evidence-Based Weaknesses & Improved Rewrites');
    for (const w of ats.weaknesses) {
      ensureSpace(54);
      writeWrapped(
        `[${w.impact}] ${w.category} — ${w.title}`,
        margin + 4,
        maxWidth - 8,
        10.5,
        14,
        [15, 23, 42],
        'bold'
      );
      const quote = w.quote || w.evidence;
      if (quote) {
        writeWrapped(
          `Quoted from CV: "${quote}"`,
          margin + 10,
          maxWidth - 16,
          9.5,
          13,
          [71, 85, 105]
        );
      }
      if (w.issue && w.issue !== w.title) {
        writeWrapped(
          `Issue: ${w.issue}`,
          margin + 10,
          maxWidth - 16,
          9.5,
          13,
          [180, 83, 9]
        );
      }
      const rewrite = w.improvedRewrite || w.improvement;
      if (rewrite) {
        writeWrapped(
          `Improved Rewrite: ${rewrite}`,
          margin + 10,
          maxWidth - 16,
          9.5,
          13,
          [6, 95, 70]
        );
      }
      y += 6;
    }
  }

  // Missing Keywords
  if (Array.isArray(ats.missingKeywords) && ats.missingKeywords.length > 0) {
    drawSectionHeading('Missing Industry Keywords');
    writeWrapped(
      ats.missingKeywords.join(', '),
      margin + 4,
      maxWidth - 8,
      10,
      14,
      [15, 23, 42]
    );
  }

  // Matched Roles
  const roles = ats.matchedRoles || ats.recommendedRoles || [];
  if (roles.length > 0) {
    drawSectionHeading('Matched Career Roles');
    for (const role of roles) {
      ensureSpace(40);
      writeWrapped(
        `• ${role.roleTitle} (${role.sector} · ${role.fitLevel})`,
        margin + 4,
        maxWidth - 8,
        10.5,
        14,
        [15, 23, 42],
        'bold'
      );
      writeWrapped(
        `  Why you qualify: ${role.whyYouQualify}`,
        margin + 8,
        maxWidth - 12,
        9.5,
        13,
        [71, 85, 105]
      );
      writeWrapped(
        `  Next skill to unlock: ${role.nextSkillToUnlock}`,
        margin + 8,
        maxWidth - 12,
        9.5,
        13,
        [6, 95, 70]
      );
      y += 4;
    }
  }

  const baseName = fileName
    .replace(/\.(pdf|docx)$/i, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'CV';

  doc.save(`CareerPilot_Report_${baseName}.pdf`);
}
