import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import type { SchoolSettings, StudentDraft } from '../types/rapor';
import { buildFileName } from './docxExport';

export async function exportRaporPdf(
  sheetsContainer: HTMLElement,
  settings: SchoolSettings,
  draft: StudentDraft
): Promise<void> {
  const sheets = Array.from(sheetsContainer.querySelectorAll<HTMLElement>('.rapor-sheet'));
  if (sheets.length === 0) {
    throw new Error('Halaman pratinjau rapor tidak ditemukan.');
  }

  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidthMm = 210;
  const pageHeightMm = 297;

  // Render offscreen clones at unscaled 100% A4 width.
  // Using html2canvas on our div-based layout avoids SVG foreignObject font/justify clipping bugs
  // on mobile browsers while keeping exact DOM line-wrap metrics.
  const sandbox = document.createElement('div');
  sandbox.style.position = 'fixed';
  sandbox.style.left = '-10000px';
  sandbox.style.top = '0';
  sandbox.style.width = '210mm';
  sandbox.style.background = '#ffffff';
  sandbox.style.pointerEvents = 'none';
  sandbox.style.zIndex = '-1';
  document.body.appendChild(sandbox);

  try {
    for (let i = 0; i < sheets.length; i++) {
      const clone = sheets[i].cloneNode(true) as HTMLElement;
      clone.style.margin = '0';
      clone.style.boxShadow = 'none';
      clone.style.minHeight = '297mm';
      clone.style.height = 'auto';
      sandbox.innerHTML = '';
      sandbox.appendChild(clone);

      // Ensure all images inside clone are decoded before capture
      const imgs = Array.from(clone.querySelectorAll('img'));
      await Promise.all(
        imgs.map((img) =>
          img.complete
            ? Promise.resolve()
            : new Promise<void>((res) => {
                img.onload = () => res();
                img.onerror = () => res();
              })
        )
      );

      await new Promise((r) => requestAnimationFrame(() => r(undefined)));

      const canvas = await html2canvas(clone, {
        scale: 2.2,
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.94);
      const imgProps = pdf.getImageProperties(imgData);
      const rawHeightMm = (imgProps.height * pageWidthMm) / imgProps.width;

      // If a page with very long narrative slightly exceeds 297mm, scale it down proportionally
      // to fit inside A4 so the bottom never gets cropped.
      let drawW = pageWidthMm;
      let drawH = rawHeightMm;
      let offsetX = 0;
      if (rawHeightMm > pageHeightMm) {
        const shrink = pageHeightMm / rawHeightMm;
        drawW = pageWidthMm * shrink;
        drawH = pageHeightMm;
        offsetX = (pageWidthMm - drawW) / 2;
      }

      if (i > 0) pdf.addPage();
      pdf.addImage(imgData, 'JPEG', offsetX, 0, drawW, drawH, undefined, 'FAST');
    }

    pdf.save(buildFileName(settings, draft, 'pdf'));
  } finally {
    document.body.removeChild(sandbox);
  }
}
