import { toJpeg } from 'html-to-image';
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

  // Wait for web fonts to settle before rendering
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

  // Render offscreen clones at unscaled 100% A4 width via browser-native SVG foreignObject
  // (avoids html2canvas text-baseline downward shift bug completely)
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
      sandbox.innerHTML = '';
      sandbox.appendChild(clone);

      // Wait one animation frame for cloned images & layout to paint
      await new Promise((r) => requestAnimationFrame(() => r(undefined)));

      const imgData = await toJpeg(clone, {
        pixelRatio: 2.5,
        quality: 0.95,
        backgroundColor: '#ffffff',
        cacheBust: false,
      });

      const imgProps = pdf.getImageProperties(imgData);
      const renderedHeightMm = (imgProps.height * pageWidthMm) / imgProps.width;

      if (i > 0) pdf.addPage();
      const fitHeight = Math.min(renderedHeightMm, pageHeightMm);
      pdf.addImage(imgData, 'JPEG', 0, 0, pageWidthMm, fitHeight, undefined, 'FAST');
    }

    pdf.save(buildFileName(settings, draft, 'pdf'));
  } finally {
    document.body.removeChild(sandbox);
  }
}
