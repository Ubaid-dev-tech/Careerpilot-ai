import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import type { ATSAnalysisResult, StructuredCV } from '@/types/careerpilot';

export interface ExportReportOptions {
  fileName: string;
  ats: ATSAnalysisResult;
  profile?: StructuredCV | null;
  preferTextFallback?: boolean;
}

const EXPORT_WIDTH = 900;
const PAGE_WIDTH_MM = 210;
const PAGE_HEIGHT_MM = 297;
const MARGIN_MM = 10;
const FOOTER_HEIGHT_MM = 10;
const CONTENT_WIDTH_MM = PAGE_WIDTH_MM - MARGIN_MM * 2; // 190mm
const USABLE_BOTTOM_MM = PAGE_HEIGHT_MM - MARGIN_MM - FOOTER_HEIGHT_MM; // 277mm
const PX_TO_MM = CONTENT_WIDTH_MM / EXPORT_WIDTH;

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

function addPageFooters(doc: jsPDF): void {
  const totalPages = doc.getNumberOfPages();
  for (let page = 1; page <= totalPages; page += 1) {
    doc.setPage(page);
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.25);
    doc.line(
      MARGIN_MM,
      PAGE_HEIGHT_MM - 13,
      PAGE_WIDTH_MM - MARGIN_MM,
      PAGE_HEIGHT_MM - 13
    );

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      'CareerPilot AI • ATS & Career Report',
      MARGIN_MM,
      PAGE_HEIGHT_MM - 7
    );
    doc.text(
      `Page ${page} of ${totalPages}`,
      PAGE_WIDTH_MM - MARGIN_MM,
      PAGE_HEIGHT_MM - 7,
      { align: 'right' }
    );
  }
}

async function captureNodeToPng(node: HTMLElement): Promise<string> {
  const pixelRatio =
    typeof window !== 'undefined' && window.innerWidth < 768 ? 1.5 : 2;
  const filter = (el: HTMLElement) =>
    !(el instanceof HTMLElement && el.dataset?.pdfIgnore === 'true');

  try {
    return await toPng(node, {
      pixelRatio,
      cacheBust: true,
      skipFonts: false,
      backgroundColor: '#ffffff',
      filter,
    });
  } catch {
    return await toPng(node, {
      pixelRatio,
      cacheBust: true,
      skipFonts: true,
      backgroundColor: '#ffffff',
      filter,
    });
  }
}

function buildTextPdf(
  doc: jsPDF,
  fileName: string,
  ats: ATSAnalysisResult,
  profile?: StructuredCV | null
): void {
  const margin = MARGIN_MM;
  const maxWidth = CONTENT_WIDTH_MM;
  let y = 16;

  const ensureSpace = (needed: number) => {
    if (y + needed > USABLE_BOTTOM_MM) {
      doc.addPage();
      y = 16;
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
    ensureSpace(14);
    y += 3;
    doc.setFillColor(241, 245, 249);
    doc.roundedRect(margin, y - 5, maxWidth, 8, 1.5, 1.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(title, margin + 3, y + 0.5);
    y += 7;
  };

  doc.setFillColor(15, 23, 42);
  doc.roundedRect(margin, margin, maxWidth, 24, 2.5, 2.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(255, 255, 255);
  doc.text('CareerPilot AI — ATS & Career Report', margin + 5, margin + 10);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(167, 243, 208);
  const generatedAt = new Date().toLocaleDateString('en-PK', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  doc.text(
    `CV File: ${fileName}  |  Generated: ${generatedAt}`,
    margin + 5,
    margin + 18
  );

  y = margin + 30;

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
      10,
      5,
      [15, 23, 42],
      'bold'
    );
    y += 2;
  }

  const overallScore = ats.atsScore ?? ats.overallScore ?? 0;
  const verdict = ats.overallVerdict || ats.summary || '';
  ensureSpace(24);
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, y, maxWidth, 20, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(16, 185, 129);
  doc.text(`${overallScore}/100`, margin + 5, y + 12.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(ats.badgeLabel || 'ATS Readiness Assessment', margin + 36, y + 8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  const verdictLines = doc.splitTextToSize(verdict, maxWidth - 40) as string[];
  doc.text(verdictLines.slice(0, 2), margin + 36, y + 14);
  y += 25;

  if (Array.isArray(ats.subScores) && ats.subScores.length > 0) {
    drawSectionHeading('100-Point Rubric Breakdown');
    for (const sub of ats.subScores) {
      ensureSpace(12);
      writeWrapped(
        `• ${sub.name}: ${sub.score}% (${sub.status})`,
        margin + 2,
        maxWidth - 4,
        9.5,
        4.5,
        [15, 23, 42],
        'bold'
      );
      writeWrapped(
        `  ${sub.note}`,
        margin + 4,
        maxWidth - 6,
        8.5,
        4,
        [71, 85, 105]
      );
      y += 1.5;
    }
  }

  if (Array.isArray(ats.strengths) && ats.strengths.length > 0) {
    drawSectionHeading('Key Strengths');
    for (const s of ats.strengths) {
      writeWrapped(`✓ ${s}`, margin + 2, maxWidth - 4, 9, 4.5, [15, 23, 42]);
    }
  }

  if (Array.isArray(ats.weaknesses) && ats.weaknesses.length > 0) {
    drawSectionHeading('Evidence-Based Weaknesses & Improved Rewrites');
    for (const w of ats.weaknesses) {
      ensureSpace(18);
      writeWrapped(
        `[${w.impact}] ${w.category} — ${w.title}`,
        margin + 2,
        maxWidth - 4,
        9.5,
        4.5,
        [15, 23, 42],
        'bold'
      );
      const quote = w.quote || w.evidence;
      if (quote) {
        writeWrapped(
          `Quoted from CV: "${quote}"`,
          margin + 4,
          maxWidth - 6,
          8.5,
          4,
          [71, 85, 105]
        );
      }
      if (w.issue && w.issue !== w.title) {
        writeWrapped(
          `Issue: ${w.issue}`,
          margin + 4,
          maxWidth - 6,
          8.5,
          4,
          [180, 83, 9]
        );
      }
      const rewrite = w.improvedRewrite || w.improvement;
      if (rewrite) {
        writeWrapped(
          `Improved Rewrite: ${rewrite}`,
          margin + 4,
          maxWidth - 6,
          8.5,
          4,
          [6, 95, 70]
        );
      }
      y += 2;
    }
  }

  if (Array.isArray(ats.missingKeywords) && ats.missingKeywords.length > 0) {
    drawSectionHeading('Missing Industry Keywords');
    writeWrapped(
      ats.missingKeywords.join(', '),
      margin + 2,
      maxWidth - 4,
      9,
      4.5,
      [15, 23, 42]
    );
  }

  const roles = ats.matchedRoles || ats.recommendedRoles || [];
  if (roles.length > 0) {
    drawSectionHeading('Matched Career Roles');
    for (const role of roles) {
      ensureSpace(14);
      writeWrapped(
        `• ${role.roleTitle} (${role.sector} · ${role.fitLevel})`,
        margin + 2,
        maxWidth - 4,
        9.5,
        4.5,
        [15, 23, 42],
        'bold'
      );
      writeWrapped(
        `  Why you qualify: ${role.whyYouQualify}`,
        margin + 4,
        maxWidth - 6,
        8.5,
        4,
        [71, 85, 105]
      );
      writeWrapped(
        `  Next skill to unlock: ${role.nextSkillToUnlock}`,
        margin + 4,
        maxWidth - 6,
        8.5,
        4,
        [6, 95, 70]
      );
      y += 1.5;
    }
  }
}

interface CaptureBlock {
  element: HTMLElement;
  keepWithNext?: boolean;
}

export async function exportReportPdf({
  fileName,
  ats,
  profile,
  preferTextFallback = false,
}: ExportReportOptions): Promise<void> {
  const outputFileName = sanitizeReportFileName(fileName);
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });

  const domSections =
    !preferTextFallback && typeof document !== 'undefined'
      ? Array.from(document.querySelectorAll<HTMLElement>('[data-pdf-section]'))
      : [];

  if (domSections.length === 0) {
    buildTextPdf(doc, fileName, ats, profile);
    addPageFooters(doc);
    triggerBlobDownload(doc, outputFileName);
    return;
  }

  const host = document.createElement('div');
  host.style.position = 'fixed';
  host.style.left = '-99999px';
  host.style.top = '0';
  host.style.width = `${EXPORT_WIDTH}px`;
  host.style.backgroundColor = '#ffffff';
  host.style.color = '#0f172a';
  host.style.colorScheme = 'light';
  host.style.padding = '0';
  host.style.margin = '0';
  host.style.boxSizing = 'border-box';
  host.style.zIndex = '-1';

  try {
    const header = document.createElement('div');
    header.style.width = `${EXPORT_WIDTH}px`;
    header.style.backgroundColor = '#0f172a';
    header.style.color = '#ffffff';
    header.style.fontFamily =
      'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    header.style.padding = '20px 24px';
    header.style.borderRadius = '12px';
    header.style.boxSizing = 'border-box';
    header.style.marginBottom = '12px';
    const dateStr = new Date().toLocaleDateString('en-PK', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    const candidateLine = profile
      ? ` &nbsp;|&nbsp; ${(profile.name || 'Candidate').replace(/</g, '&lt;')}${
          profile.city ? ` (${profile.city.replace(/</g, '&lt;')})` : ''
        }`
      : '';
    header.innerHTML = `
      <div style="font-size:20px;font-weight:700;line-height:1.35;color:#ffffff;margin-bottom:6px;">CareerPilot AI — ATS &amp; Career Report</div>
      <div style="font-size:13px;font-weight:500;line-height:1.45;color:#e2e8f0;">CV: ${fileName.replace(
        /</g,
        '&lt;'
      )}${candidateLine} &nbsp;|&nbsp; Generated: ${dateStr}</div>
    `;
    host.appendChild(header);

    const blocks: CaptureBlock[] = [{ element: header }];

    for (const section of domSections) {
      const clone = section.cloneNode(true) as HTMLElement;
      clone.style.width = `${EXPORT_WIDTH}px`;
      clone.style.maxWidth = `${EXPORT_WIDTH}px`;
      clone.style.boxSizing = 'border-box';
      clone.style.backgroundColor = '#ffffff';
      clone.style.color = '#0f172a';

      clone.querySelectorAll<HTMLElement>('*').forEach((el) => {
        if (el.style.opacity === '0') {
          el.style.opacity = '1';
        }
        el.style.transform = 'none';
      });
      clone
        .querySelectorAll<HTMLElement>('[data-pdf-bar-fill]')
        .forEach((bar) => {
          const pct = Math.max(
            0,
            Math.min(100, Number(bar.dataset.pdfBarFill || 0))
          );
          bar.style.width = `${pct}%`;
          bar.style.minWidth = pct > 0 ? '4px' : '0px';
          bar.style.height = '100%';
          bar.style.backgroundColor = bar.dataset.pdfBarColor || '#10B981';
          bar.style.opacity = '1';
        });
      clone
        .querySelectorAll<HTMLElement>('[data-pdf-score-value]')
        .forEach((el) => {
          if (el.dataset.pdfScoreValue !== undefined) {
            el.textContent = el.dataset.pdfScoreValue;
          }
        });
      clone
        .querySelectorAll<SVGElement>('[data-pdf-ring-offset]')
        .forEach((circle) => {
          if (circle.dataset.pdfRingOffset !== undefined) {
            circle.setAttribute('stroke-dashoffset', circle.dataset.pdfRingOffset);
            circle.style.strokeDashoffset = circle.dataset.pdfRingOffset;
          }
        });
      clone
        .querySelectorAll<HTMLElement>('[data-pdf-ignore="true"], [data-pdf-hide]')
        .forEach((el) => el.remove());

      const cards = Array.from(
        clone.querySelectorAll<HTMLElement>('[data-pdf-card]')
      );
      const sectionHeader = clone.querySelector<HTMLElement>('[data-pdf-header]');

      if (cards.length === 0) {
        host.appendChild(clone);
        blocks.push({ element: clone });
        continue;
      }

      const layoutMode = section.dataset.pdfLayout || 'stack';
      const rows: HTMLElement[] = [];

      if (layoutMode === 'grid-2') {
        for (let i = 0; i < cards.length; i += 2) {
          const row = document.createElement('div');
          row.style.width = `${EXPORT_WIDTH}px`;
          row.style.display = 'grid';
          row.style.gridTemplateColumns = 'repeat(2, minmax(0, 1fr))';
          row.style.gap = '14px';
          row.style.boxSizing = 'border-box';
          row.style.backgroundColor = '#ffffff';
          row.style.paddingBottom = '4px';

          const first = cards[i];
          first.style.height = 'auto';
          row.appendChild(first);

          if (i + 1 < cards.length) {
            const second = cards[i + 1];
            second.style.height = 'auto';
            row.appendChild(second);
          }

          host.appendChild(row);
          rows.push(row);
        }
      } else {
        for (const card of cards) {
          const row = document.createElement('div');
          row.style.width = `${EXPORT_WIDTH}px`;
          row.style.boxSizing = 'border-box';
          row.style.backgroundColor = '#ffffff';
          card.style.width = '100%';
          card.style.height = 'auto';
          row.appendChild(card);
          host.appendChild(row);
          rows.push(row);
        }
      }

      if (sectionHeader && rows.length > 0) {
        sectionHeader.style.width = `${EXPORT_WIDTH}px`;
        sectionHeader.style.boxSizing = 'border-box';
        sectionHeader.style.backgroundColor = '#ffffff';
        sectionHeader.style.color = '#0f172a';
        sectionHeader.style.padding = '8px 4px 10px 4px';
        sectionHeader.style.display = 'flex';
        sectionHeader.style.flexWrap = 'nowrap';
        sectionHeader.style.alignItems = 'flex-end';
        sectionHeader.style.justifyContent = 'space-between';
        host.appendChild(sectionHeader);
        blocks.push({ element: sectionHeader, keepWithNext: true });
      }
      for (const row of rows) {
        blocks.push({ element: row });
      }
    }

    document.body.appendChild(host);

    const measured = blocks.map((b) => ({
      element: b.element,
      keepWithNext: Boolean(b.keepWithNext),
      widthMm: b.element.offsetWidth * PX_TO_MM,
      heightMm: b.element.offsetHeight * PX_TO_MM,
    }));

    let cursorY = MARGIN_MM;
    const gapMm = 3.5;

    for (let i = 0; i < measured.length; i += 1) {
      const current = measured[i];
      const next = i + 1 < measured.length ? measured[i + 1] : null;
      const requiredHeightMm =
        current.keepWithNext && next
          ? current.heightMm + gapMm + next.heightMm
          : current.heightMm;

      if (cursorY + requiredHeightMm > USABLE_BOTTOM_MM && cursorY > MARGIN_MM) {
        doc.addPage();
        cursorY = MARGIN_MM;
      }

      const dataUrl = await captureNodeToPng(current.element);
      const maxPageContentMm = USABLE_BOTTOM_MM - MARGIN_MM;
      const drawHeightMm = Math.min(current.heightMm, maxPageContentMm);
      const drawWidthMm =
        current.heightMm > maxPageContentMm
          ? (current.widthMm * maxPageContentMm) / current.heightMm
          : current.widthMm;

      doc.addImage(
        dataUrl,
        'PNG',
        MARGIN_MM,
        cursorY,
        drawWidthMm,
        drawHeightMm,
        undefined,
        'FAST'
      );
      cursorY += drawHeightMm + gapMm;
    }

    addPageFooters(doc);
    triggerBlobDownload(doc, outputFileName);
  } finally {
    if (host.parentNode) {
      host.parentNode.removeChild(host);
    }
  }
}
