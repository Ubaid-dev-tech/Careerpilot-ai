import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import type { ATSAnalysisResult, StructuredCV } from '@/types/careerpilot';

export interface ExportReportOptions {
  fileName: string;
  ats: ATSAnalysisResult;
  profile?: StructuredCV | null;
  preferTextFallback?: boolean;
}

function sanitizeReportFileName(fileName: string): string {
  const baseName =
    fileName
      .replace(/\.(pdf|docx)$/i, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'CV';
  return `CareerPilot_Report_${baseName}.pdf`;
}

function triggerBlobDownload(doc: jsPDF, outputFileName: string): void {
  const blob = doc.output('blob');
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = outputFileName;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

async function captureNodeToPng(node: HTMLElement): Promise<string> {
  const pixelRatio =
    typeof window !== 'undefined' && window.innerWidth < 768 ? 1.5 : 2;
  try {
    return await toPng(node, {
      pixelRatio,
      cacheBust: true,
      skipFonts: false,
      backgroundColor: '#ffffff',
    });
  } catch {
    // Safe fallback if any external font/icon stylesheet fails CORS inlining
    return await toPng(node, {
      pixelRatio,
      cacheBust: true,
      skipFonts: true,
      backgroundColor: '#ffffff',
    });
  }
}

function loadImageDimensions(
  dataUrl: string
): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () =>
      resolve({ width: img.naturalWidth || 860, height: img.naturalHeight || 200 });
    img.onerror = () => reject(new Error('Failed to decode captured section image.'));
    img.src = dataUrl;
  });
}

function buildTextPdf(
  doc: jsPDF,
  fileName: string,
  ats: ATSAnalysisResult,
  profile?: StructuredCV | null
): void {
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
  doc.text(`CV File: ${fileName}  |  Generated: ${generatedAt}`, margin, 58);

  y = 108;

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
      writeWrapped(`  ${sub.note}`, margin + 8, maxWidth - 12, 9.5, 13, [71, 85, 105]);
      y += 4;
    }
  }

  if (Array.isArray(ats.strengths) && ats.strengths.length > 0) {
    drawSectionHeading('Key Strengths');
    for (const s of ats.strengths) {
      writeWrapped(`✓ ${s}`, margin + 4, maxWidth - 8, 10, 14, [15, 23, 42]);
    }
  }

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
        writeWrapped(`Issue: ${w.issue}`, margin + 10, maxWidth - 16, 9.5, 13, [180, 83, 9]);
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

  if (Array.isArray(ats.missingKeywords) && ats.missingKeywords.length > 0) {
    drawSectionHeading('Missing Industry Keywords');
    writeWrapped(ats.missingKeywords.join(', '), margin + 4, maxWidth - 8, 10, 14, [15, 23, 42]);
  }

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
}

export async function exportReportPdf({
  fileName,
  ats,
  profile,
  preferTextFallback = false,
}: ExportReportOptions): Promise<void> {
  const outputFileName = sanitizeReportFileName(fileName);
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });

  const domSections =
    !preferTextFallback && typeof document !== 'undefined'
      ? Array.from(document.querySelectorAll<HTMLElement>('[data-pdf-section]'))
      : [];

  if (domSections.length === 0) {
    buildTextPdf(doc, fileName, ats, profile);
    triggerBlobDownload(doc, outputFileName);
    return;
  }

  // Render into a clean off-screen fixed-width (860px) light-background container
  // so mobile devices produce the exact crisp desktop layout.
  const host = document.createElement('div');
  host.style.position = 'fixed';
  host.style.left = '-99999px';
  host.style.top = '0';
  host.style.width = '860px';
  host.style.backgroundColor = '#ffffff';
  host.style.color = '#0f172a';
  host.style.colorScheme = 'light';
  host.style.padding = '24px';
  host.style.boxSizing = 'border-box';
  host.style.zIndex = '-1';

  try {
    const header = document.createElement('div');
    header.style.backgroundColor = '#0f172a';
    header.style.color = '#ffffff';
    header.style.padding = '20px 24px';
    header.style.borderRadius = '12px';
    header.style.marginBottom = '16px';
    const dateStr = new Date().toLocaleDateString('en-PK', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    header.innerHTML = `
      <div style="font-size:20px;font-weight:700;margin-bottom:4px;">CareerPilot AI — ATS &amp; Career Report</div>
      <div style="font-size:12px;color:#a7f3d0;">CV: ${fileName.replace(/</g, '&lt;')} &nbsp;|&nbsp; Generated: ${dateStr}</div>
    `;
    host.appendChild(header);

    const blocksToCapture: HTMLElement[] = [header];

    for (const section of domSections) {
      const clone = section.cloneNode(true) as HTMLElement;
      clone.style.width = '100%';
      clone.style.maxWidth = '812px';
      clone.style.backgroundColor = '#ffffff';
      clone.style.color = '#0f172a';
      clone.style.marginBottom = '16px';

      // Force Framer Motion elements visible (avoid opacity: 0 on off-screen clones)
      clone.querySelectorAll<HTMLElement>('*').forEach((el) => {
        if (el.style.opacity === '0') {
          el.style.opacity = '1';
        }
        el.style.transform = 'none';
      });
      // Hide interactive-only buttons inside PDF export
      clone.querySelectorAll<HTMLElement>('[data-pdf-hide]').forEach((el) => {
        el.style.display = 'none';
      });

      host.appendChild(clone);

      // Capture individual cards/sub-blocks if marked, otherwise capture the section
      const subCards = Array.from(
        clone.querySelectorAll<HTMLElement>('[data-pdf-card]')
      );
      if (subCards.length > 0) {
        const sectionHeader = clone.querySelector<HTMLElement>('[data-pdf-header]');
        if (sectionHeader) blocksToCapture.push(sectionHeader);
        blocksToCapture.push(...subCards);
      } else {
        blocksToCapture.push(clone);
      }
    }

    document.body.appendChild(host);

    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 28;
    const usableWidth = pageWidth - margin * 2;
    let cursorY = margin;

    for (const block of blocksToCapture) {
      const dataUrl = await captureNodeToPng(block);
      const { width, height } = await loadImageDimensions(dataUrl);
      const renderedWidth = usableWidth;
      const renderedHeight = (height / width) * renderedWidth;

      if (cursorY + renderedHeight > pageHeight - margin && cursorY > margin) {
        doc.addPage();
        cursorY = margin;
      }

      // If a single block is taller than one page, scale it to fit cleanly
      const maxPageContentHeight = pageHeight - margin * 2;
      const finalHeight = Math.min(renderedHeight, maxPageContentHeight);
      const finalWidth =
        renderedHeight > maxPageContentHeight
          ? (renderedWidth * maxPageContentHeight) / renderedHeight
          : renderedWidth;

      doc.addImage(
        dataUrl,
        'PNG',
        margin,
        cursorY,
        finalWidth,
        finalHeight,
        undefined,
        'FAST'
      );
      cursorY += finalHeight + 10;
    }

    triggerBlobDownload(doc, outputFileName);
  } finally {
    if (host.parentNode) {
      host.parentNode.removeChild(host);
    }
  }
}
