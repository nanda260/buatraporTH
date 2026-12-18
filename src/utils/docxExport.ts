import JSZip from 'jszip';
import type { AspectKey, PhotoItem, SchoolSettings, StudentDraft } from '../types/rapor';

const W_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const R_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const WP_NS = 'http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing';
const A_NS = 'http://schemas.openxmlformats.org/drawingml/2006/main';
const PIC_NS = 'http://schemas.openxmlformats.org/drawingml/2006/picture';
const REL_NS = 'http://schemas.openxmlformats.org/package/2006/relationships';
const XML_NS = 'http://www.w3.org/XML/1998/namespace';

const OLD_STUDENT_MEDIA = new Set([
  'media/image3.jpeg',
  'media/image4.jpeg',
  'media/image5.jpeg',
  'media/image7.jpeg',
  'media/image8.jpeg',
  'media/image9.jpeg',
  'media/image10.jpeg',
  'media/image12.jpg',
  'media/image13.jpeg',
  'media/image14.jpg',
  'media/image15.jpg',
  'media/image16.jpeg',
  'media/image17.jpeg',
  'media/image18.jpeg',
  'media/image19.jpeg',
]);

const EMU_PER_INCH = 914400;

export function buildFileName(settings: SchoolSettings, draft: StudentDraft, ext: 'docx' | 'pdf'): string {
  const clean = (s: string) =>
    s
      .trim()
      .replace(/[^a-zA-Z0-9\s-]/g, '')
      .replace(/\s+/g, '_');

  const kelas = clean(settings.kelas || 'TK');
  const nama = clean(draft.namaSiswa || 'Siswa');
  return `Rapor_${kelas}_${nama}.${ext}`;
}

export async function exportRaporDocx(settings: SchoolSettings, draft: StudentDraft): Promise<void> {
  const response = await fetch('/template/contoh_file.docx');
  if (!response.ok) {
    throw new Error('Gagal memuat file template DOCX.');
  }
  const arrayBuffer = await response.arrayBuffer();
  const zip = await JSZip.loadAsync(arrayBuffer);

  const docXmlStr = await zip.file('word/document.xml')?.async('string');
  const relsXmlStr = await zip.file('word/_rels/document.xml.rels')?.async('string');
  if (!docXmlStr || !relsXmlStr) {
    throw new Error('Struktur template DOCX tidak valid.');
  }

  const parser = new DOMParser();
  const docXml = parser.parseFromString(docXmlStr, 'application/xml');
  const relsXml = parser.parseFromString(relsXmlStr, 'application/xml');

  const body = docXml.getElementsByTagNameNS(W_NS, 'body')[0];
  if (!body) throw new Error('Body dokumen tidak ditemukan.');

  // Direct children of body
  const bodyChildren = Array.from(body.childNodes).filter(
    (n): n is Element => n.nodeType === Node.ELEMENT_NODE
  );

  // 1. Update Kop Surat (P[0..4]) — P[0] keeps its logo <w:drawing>
  const kopTexts = [
    settings.kopLine1,
    settings.kopLine2,
    settings.kopLine3,
    settings.kopAddress,
    settings.kopEmail,
  ];
  for (let i = 0; i < 5; i++) {
    const p = bodyChildren[i];
    if (p && p.localName === 'p') {
      setParagraphText(p, kopTexts[i] || '');
    }
  }

  // Locate the 3 tables in body: TBL[0]=Identitas, TBL[1]=4 Aspek, TBL[2]=Refleksi & Absensi
  const tables = bodyChildren.filter((el) => el.localName === 'tbl');
  const tblIdentitas = tables[0];
  const tblAspek = tables[1];
  const tblRefleksi = tables[2];

  // 2. Update Identitas Siswa (tblIdentitas) — keep original compact cell margins so labels stay on 1 line
  if (tblIdentitas) {
    const rows = getDirectChildren(tblIdentitas, 'tr');
    const schoolCell = getCell(rows[1], 1);
    const studentCell = getCell(rows[2], 1);
    setCellText(schoolCell, settings.namaSekolah);
    setCellText(getCell(rows[1], 3), settings.kelas);
    setCellText(studentCell, (draft.namaSiswa || '-').toUpperCase());
    copyParagraphIndent(docXml, schoolCell, studentCell);
    setCellText(getCell(rows[2], 3), settings.fase);
    setCellText(getCell(rows[3], 1), settings.semesterTA);
    setCellText(getCell(rows[3], 3), draft.tinggiBadan ? `${draft.tinggiBadan} Cm` : '- Cm');
    setCellText(getCell(rows[4], 1), settings.guruKelas);
    setCellText(getCell(rows[4], 3), draft.beratBadan ? `${draft.beratBadan} Kg` : '- Kg');
  }

  // Fix fragile floating VML icon (rId8) in P[7] that can drift over "Guru Kelas":
  // remove the floating VML pict from P[7] and place rId8 neatly inline inside TBL[8] R0 header
  const pBetween = bodyChildren.find((el) => {
    if (el.localName !== 'p') return false;
    return el.getElementsByTagNameNS(W_NS, 'pict').length > 0;
  });
  let movedAgamaIcon = false;
  if (pBetween) {
    const picts = Array.from(pBetween.getElementsByTagNameNS(W_NS, 'pict'));
    for (const pict of picts) {
      const parentRun = pict.parentNode;
      if (parentRun && parentRun.parentNode === pBetween) {
        pBetween.removeChild(parentRun);
        movedAgamaIcon = true;
      }
    }
  }

  // Remove old example student photos from zip & rels
  const relsRoot = relsXml.documentElement;
  for (const rel of Array.from(relsRoot.getElementsByTagNameNS(REL_NS, 'Relationship'))) {
    const target = rel.getAttribute('Target') || '';
    if (OLD_STUDENT_MEDIA.has(target)) {
      relsRoot.removeChild(rel);
      zip.remove(`word/${target}`);
    }
  }

  // 3. Update 4 Aspek Narasi & Photos (tblAspek)
  const aspectRowMap: Array<{ key: AspectKey; headerRow: number; narasiRow: number; photoRow: number }> = [
    { key: 'agama', headerRow: 0, narasiRow: 1, photoRow: 2 },
    { key: 'jatiDiri', headerRow: 4, narasiRow: 5, photoRow: 6 },
    { key: 'literasi', headerRow: 8, narasiRow: 9, photoRow: 10 },
    { key: 'p5', headerRow: 11, narasiRow: 12, photoRow: 13 },
  ];

  let nextPhotoNum = 1;
  let nextDocPrId = 1000;

  if (tblAspek) {
    ensureTableCellMargins(docXml, tblAspek, 70, 70, 110, 110);
    const rows = getDirectChildren(tblAspek, 'tr');

    // Clone the left-anchored icon <w:r> from R4 (Jati Diri) into R0 (Nilai Agama)
    // and swap its image to rId8 so both blue headers have identical left-aligned icon layout
    if (movedAgamaIcon) {
      const agamaHeaderCell = getCell(rows[0], 0);
      const agamaHeaderP = getDirectChildren(agamaHeaderCell, 'p')[0];
      const jatiDiriCell = getCell(rows[4], 0);
      const jatiDiriDrawing = jatiDiriCell?.getElementsByTagNameNS(W_NS, 'drawing')[0];
      const jatiDiriRun = jatiDiriDrawing?.parentNode;

      if (agamaHeaderP && jatiDiriRun && jatiDiriRun.nodeType === Node.ELEMENT_NODE) {
        const clonedRun = jatiDiriRun.cloneNode(true) as Element;
        const iconId = String(nextDocPrId++);
        const iconW = String(Math.round(0.86 * EMU_PER_INCH));
        const iconH = String(Math.round(0.76 * EMU_PER_INCH));

        const blip = clonedRun.getElementsByTagNameNS(A_NS, 'blip')[0];
        if (blip) blip.setAttributeNS(R_NS, 'r:embed', 'rId8');

        const docPr = clonedRun.getElementsByTagNameNS(WP_NS, 'docPr')[0];
        if (docPr) {
          docPr.setAttribute('id', iconId);
          docPr.setAttribute('name', 'Ikon Nilai Agama');
        }
        const cNvPr = clonedRun.getElementsByTagNameNS(PIC_NS, 'cNvPr')[0];
        if (cNvPr) {
          cNvPr.setAttribute('id', iconId);
          cNvPr.setAttribute('name', 'Ikon Nilai Agama.png');
        }
        const extent = clonedRun.getElementsByTagNameNS(WP_NS, 'extent')[0];
        if (extent) {
          extent.setAttribute('cx', iconW);
          extent.setAttribute('cy', iconH);
        }
        const ext = clonedRun.getElementsByTagNameNS(A_NS, 'ext')[0];
        if (ext) {
          ext.setAttribute('cx', iconW);
          ext.setAttribute('cy', iconH);
        }
        const posH = clonedRun.getElementsByTagNameNS(WP_NS, 'positionH')[0];
        const posHOffset = posH?.getElementsByTagNameNS(WP_NS, 'posOffset')[0];
        if (posHOffset) posHOffset.textContent = '18000';
        const posV = clonedRun.getElementsByTagNameNS(WP_NS, 'positionV')[0];
        const posVOffset = posV?.getElementsByTagNameNS(WP_NS, 'posOffset')[0];
        if (posVOffset) posVOffset.textContent = '35000';

        agamaHeaderP.appendChild(clonedRun);
      }
    }

    // Update P5 header row title to "Kokurikuler"
    setCellText(getCell(rows[11], 0), 'Kokurikuler');

    for (const item of aspectRowMap) {
      ensureRowCantSplit(docXml, rows[item.headerRow]);
      ensureRowCantSplit(docXml, rows[item.narasiRow]);
      ensureRowCantSplit(docXml, rows[item.photoRow]);
      // Prevent orphan header row at the bottom of a page (glues Header -> Narasi)
      keepRowWithNext(docXml, rows[item.headerRow]);

      const narasiCell = getCell(rows[item.narasiRow], 0);
      setCellNarrative(docXml, narasiCell, draft.narasi[item.key] || '');

      const photoCell = getCell(rows[item.photoRow], 0);
      const photos = draft.fotos[item.key] || [];
      if (photos.length > 0) {
        // Also glue Narasi -> Foto row so an aspect moves cleanly as one unit if it won't fit
        keepRowWithNext(docXml, rows[item.narasiRow]);
      }
      if (photoCell) {
        const addedRids: string[] = [];
        for (const photo of photos.slice(0, 4)) {
          const mediaName = `student_photo_${nextPhotoNum}.jpeg`;
          const rId = `rIdStudentPhoto${nextPhotoNum}`;
          nextPhotoNum++;

          zip.file(`word/media/${mediaName}`, dataUrlToUint8Array(photo.dataUrl));

          const relEl = relsXml.createElementNS(REL_NS, 'Relationship');
          relEl.setAttribute('Id', rId);
          relEl.setAttribute(
            'Type',
            'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image'
          );
          relEl.setAttribute('Target', `media/${mediaName}`);
          relsRoot.appendChild(relEl);
          addedRids.push(rId);
        }

        replaceCellWithPhotos(docXml, photoCell, photos.slice(0, 4), addedRids, () => nextDocPrId++);
      }
    }
  }

  // 4. Update Refleksi Guru & Absensi (tblRefleksi)
  if (tblRefleksi) {
    ensureTableCellMargins(docXml, tblRefleksi, 80, 80, 140, 140);
    const rows = getDirectChildren(tblRefleksi, 'tr');
    keepRowWithNext(docXml, rows[1]); // Refleksi Guru header -> body
    keepRowWithNext(docXml, rows[3]); // Refleksi Orang Tua header -> dotted lines
    keepRowWithNext(docXml, rows[5]); // Absensi header -> values
    ensureRowCantSplit(docXml, rows[2]);
    ensureRowCantSplit(docXml, rows[4]);
    ensureRowCantSplit(docXml, rows[6]);
    const refleksiCell = getCell(rows[2], 0);
    setCellNarrative(docXml, refleksiCell, draft.refleksiGuru || '');

    setCellText(getCell(rows[6], 0), draft.sakit || '-');
    setCellText(getCell(rows[6], 1), draft.izin || '-');
    setCellText(getCell(rows[6], 2), draft.tanpaKeterangan || '-');
  }

  // 5. Update Signature Paragraphs after tblRefleksi
  const refleksiIndex = bodyChildren.indexOf(tblRefleksi);
  if (refleksiIndex !== -1) {
    const sigParagraphs = bodyChildren
      .slice(refleksiIndex + 1)
      .filter((el) => el.localName === 'p');

    for (const p of sigParagraphs) {
      const fullText = p.textContent || '';
      if (fullText.includes('Pati') && fullText.includes('Mengetahui')) {
        // Shift right-column tab stop slightly left so long months like "Desember" never wrap
        shiftRightTabStop(p, '6000');
        replaceTextAfterFirstRun(p, settings.tempatTanggal);
      } else if (fullText.includes('Guru Kelas')) {
        shiftRightTabStop(p, '6000');
      } else if (fullText.includes('Supriyati')) {
        shiftRightTabStop(p, '6000');
        replaceTextAfterFirstRun(p, settings.guruKelas);
      } else if (fullText.includes('Kepala TK')) {
        setParagraphText(p, settings.jabatanKepala);
      } else if (fullText.includes('Hani Musriatun')) {
        setParagraphText(p, settings.kepalaSekolah);
      }
    }
  }

  const serializer = new XMLSerializer();
  zip.file('word/document.xml', serializer.serializeToString(docXml));
  zip.file('word/_rels/document.xml.rels', serializer.serializeToString(relsXml));

  const blob = await zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });

  triggerDownload(blob, buildFileName(settings, draft, 'docx'));
}

function getDirectChildren(parent: Element | undefined, localName: string): Element[] {
  if (!parent) return [];
  return Array.from(parent.childNodes).filter(
    (n): n is Element => n.nodeType === Node.ELEMENT_NODE && (n as Element).localName === localName
  );
}

function getCell(row: Element | undefined, idx: number): Element | undefined {
  return getDirectChildren(row, 'tc')[idx];
}

function setParagraphText(p: Element, newText: string): void {
  const tNodes = Array.from(p.getElementsByTagNameNS(W_NS, 't'));
  if (tNodes.length === 0) return;
  tNodes[0].setAttributeNS(XML_NS, 'xml:space', 'preserve');
  tNodes[0].textContent = newText;
  for (let i = 1; i < tNodes.length; i++) {
    tNodes[i].textContent = '';
  }
}

function shiftRightTabStop(p: Element, newPos: string): void {
  const tabs = Array.from(p.getElementsByTagNameNS(W_NS, 'tab'));
  for (const t of tabs) {
    if (t.parentNode && (t.parentNode as Element).localName === 'tabs') {
      t.setAttributeNS(W_NS, 'w:pos', newPos);
    }
  }
}

function replaceTextAfterFirstRun(p: Element, newRightText: string): void {
  const tNodes = Array.from(p.getElementsByTagNameNS(W_NS, 't'));
  if (tNodes.length < 2) return;
  tNodes[1].setAttributeNS(XML_NS, 'xml:space', 'preserve');
  tNodes[1].textContent = newRightText;
  for (let i = 2; i < tNodes.length; i++) {
    tNodes[i].textContent = '';
  }
}

function copyParagraphIndent(
  doc: Document,
  sourceCell: Element | undefined,
  targetCell: Element | undefined
): void {
  if (!sourceCell || !targetCell) return;
  const srcP = getDirectChildren(sourceCell, 'p')[0];
  const dstP = getDirectChildren(targetCell, 'p')[0];
  if (!srcP || !dstP) return;

  const srcInd = srcP.getElementsByTagNameNS(W_NS, 'ind')[0];
  let dstPPr = getDirectChildren(dstP, 'pPr')[0];
  if (!dstPPr) {
    dstPPr = doc.createElementNS(W_NS, 'w:pPr');
    dstP.insertBefore(dstPPr, dstP.firstChild);
  }
  const existingInd = getDirectChildren(dstPPr, 'ind')[0];
  if (existingInd) dstPPr.removeChild(existingInd);

  if (srcInd) {
    dstPPr.appendChild(srcInd.cloneNode(true));
  } else {
    const ind = doc.createElementNS(W_NS, 'w:ind');
    ind.setAttributeNS(W_NS, 'w:left', '115');
    dstPPr.appendChild(ind);
  }
}

function setCellText(cell: Element | undefined, newText: string): void {
  if (!cell) return;
  const paragraphs = getDirectChildren(cell, 'p');
  if (paragraphs.length === 0) return;
  setParagraphText(paragraphs[0], newText);
  for (let i = 1; i < paragraphs.length; i++) {
    cell.removeChild(paragraphs[i]);
  }
}

function setCellNarrative(docXml: Document, cell: Element | undefined, narrative: string): void {
  if (!cell) return;
  const paragraphs = getDirectChildren(cell, 'p');
  if (paragraphs.length === 0) return;

  const templateP = paragraphs[0];
  const lines = narrative.split(/\r?\n/).filter((l, _idx, arr) => l.trim() !== '' || arr.length === 1);
  if (lines.length === 0) lines.push('');

  // Keep first paragraph, clone its formatting for extra paragraphs
  setParagraphText(templateP, lines[0]);

  // Remove old extra paragraphs
  for (let i = 1; i < paragraphs.length; i++) {
    cell.removeChild(paragraphs[i]);
  }

  for (let i = 1; i < lines.length; i++) {
    const cloneP = templateP.cloneNode(true) as Element;
    setParagraphText(cloneP, lines[i]);
    cell.appendChild(cloneP);
  }
  void docXml;
}

function replaceCellWithPhotos(
  docXml: Document,
  cell: Element,
  photos: PhotoItem[],
  rIds: string[],
  getNextId: () => number
): void {
  // Preserve <w:tcPr> and remove all existing paragraphs
  const existingPs = getDirectChildren(cell, 'p');
  for (const p of existingPs) {
    cell.removeChild(p);
  }

  const p = docXml.createElementNS(W_NS, 'w:p');
  const pPr = docXml.createElementNS(W_NS, 'w:pPr');
  const jc = docXml.createElementNS(W_NS, 'w:jc');
  jc.setAttributeNS(W_NS, 'w:val', 'center');
  const spacing = docXml.createElementNS(W_NS, 'w:spacing');
  spacing.setAttributeNS(W_NS, 'w:before', '80');
  spacing.setAttributeNS(W_NS, 'w:after', '80');
  pPr.appendChild(jc);
  pPr.appendChild(spacing);
  p.appendChild(pPr);

  if (photos.length === 0) {
    cell.appendChild(p);
    return;
  }

  // Bounding box (inches) per photo count; preserve each photo's natural aspect ratio (portrait or landscape)
  let maxWIn = 2.65;
  let maxHIn = 1.95;
  if (photos.length === 1) {
    maxWIn = 3.6;
    maxHIn = 2.55;
  } else if (photos.length === 2) {
    maxWIn = 2.8;
    maxHIn = 2.1;
  } else if (photos.length === 3) {
    maxWIn = 1.9;
    maxHIn = 1.85;
  }

  photos.forEach((photo, idx) => {
    // Line break after 2nd photo when there are 4 photos (2x2 grid)
    if (photos.length === 4 && idx === 2) {
      const brRun = docXml.createElementNS(W_NS, 'w:r');
      const br = docXml.createElementNS(W_NS, 'w:br');
      brRun.appendChild(br);
      p.appendChild(brRun);
    } else if (idx > 0) {
      // Small space between side-by-side photos
      const spRun = docXml.createElementNS(W_NS, 'w:r');
      const spT = docXml.createElementNS(W_NS, 'w:t');
      spT.setAttributeNS(XML_NS, 'xml:space', 'preserve');
      spT.textContent = '  ';
      spRun.appendChild(spT);
      p.appendChild(spRun);
    }

    const srcW = photo.width || 4;
    const srcH = photo.height || 3;
    const fitScale = Math.min(maxWIn / srcW, maxHIn / srcH);
    const wIn = srcW * fitScale;
    const hIn = srcH * fitScale;
    const cx = Math.round(wIn * EMU_PER_INCH);
    const cy = Math.round(hIn * EMU_PER_INCH);

    const r = docXml.createElementNS(W_NS, 'w:r');
    const drawing = createInlineDrawing(docXml, rIds[idx], cx, cy, getNextId(), `Foto ${idx + 1}`);
    r.appendChild(drawing);
    p.appendChild(r);
  });

  cell.appendChild(p);
}

function createInlineDrawing(
  doc: Document,
  rId: string,
  cx: number,
  cy: number,
  docPrId: number,
  name: string
): Element {
  const drawing = doc.createElementNS(W_NS, 'w:drawing');
  const inline = doc.createElementNS(WP_NS, 'wp:inline');
  inline.setAttribute('distT', '45720');
  inline.setAttribute('distB', '45720');
  inline.setAttribute('distL', '45720');
  inline.setAttribute('distR', '45720');

  const extent = doc.createElementNS(WP_NS, 'wp:extent');
  extent.setAttribute('cx', String(cx));
  extent.setAttribute('cy', String(cy));
  inline.appendChild(extent);

  const effectExtent = doc.createElementNS(WP_NS, 'wp:effectExtent');
  effectExtent.setAttribute('l', '0');
  effectExtent.setAttribute('t', '0');
  effectExtent.setAttribute('r', '0');
  effectExtent.setAttribute('b', '0');
  inline.appendChild(effectExtent);

  const docPr = doc.createElementNS(WP_NS, 'wp:docPr');
  docPr.setAttribute('id', String(docPrId));
  docPr.setAttribute('name', name);
  inline.appendChild(docPr);

  const cNvGraphicFramePr = doc.createElementNS(WP_NS, 'wp:cNvGraphicFramePr');
  const graphicFrameLocks = doc.createElementNS(A_NS, 'a:graphicFrameLocks');
  graphicFrameLocks.setAttribute('noChangeAspect', '1');
  cNvGraphicFramePr.appendChild(graphicFrameLocks);
  inline.appendChild(cNvGraphicFramePr);

  const graphic = doc.createElementNS(A_NS, 'a:graphic');
  const graphicData = doc.createElementNS(A_NS, 'a:graphicData');
  graphicData.setAttribute('uri', PIC_NS);

  const pic = doc.createElementNS(PIC_NS, 'pic:pic');

  const nvPicPr = doc.createElementNS(PIC_NS, 'pic:nvPicPr');
  const cNvPr = doc.createElementNS(PIC_NS, 'pic:cNvPr');
  cNvPr.setAttribute('id', String(docPrId));
  cNvPr.setAttribute('name', `${name}.jpeg`);
  const cNvPicPr = doc.createElementNS(PIC_NS, 'pic:cNvPicPr');
  nvPicPr.appendChild(cNvPr);
  nvPicPr.appendChild(cNvPicPr);
  pic.appendChild(nvPicPr);

  const blipFill = doc.createElementNS(PIC_NS, 'pic:blipFill');
  const blip = doc.createElementNS(A_NS, 'a:blip');
  blip.setAttributeNS(R_NS, 'r:embed', rId);
  const stretch = doc.createElementNS(A_NS, 'a:stretch');
  const fillRect = doc.createElementNS(A_NS, 'a:fillRect');
  stretch.appendChild(fillRect);
  blipFill.appendChild(blip);
  blipFill.appendChild(stretch);
  pic.appendChild(blipFill);

  const spPr = doc.createElementNS(PIC_NS, 'pic:spPr');
  const xfrm = doc.createElementNS(A_NS, 'a:xfrm');
  const off = doc.createElementNS(A_NS, 'a:off');
  off.setAttribute('x', '0');
  off.setAttribute('y', '0');
  const ext = doc.createElementNS(A_NS, 'a:ext');
  ext.setAttribute('cx', String(cx));
  ext.setAttribute('cy', String(cy));
  xfrm.appendChild(off);
  xfrm.appendChild(ext);
  const prstGeom = doc.createElementNS(A_NS, 'a:prstGeom');
  prstGeom.setAttribute('prst', 'rect');
  const avLst = doc.createElementNS(A_NS, 'a:avLst');
  prstGeom.appendChild(avLst);
  spPr.appendChild(xfrm);
  spPr.appendChild(prstGeom);
  pic.appendChild(spPr);

  graphicData.appendChild(pic);
  graphic.appendChild(graphicData);
  inline.appendChild(graphic);
  drawing.appendChild(inline);
  return drawing;
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] || '';
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function ensureTableCellMargins(
  doc: Document,
  tbl: Element,
  top: number,
  bottom: number,
  left: number,
  right: number
): void {
  let tblPr = getDirectChildren(tbl, 'tblPr')[0];
  if (!tblPr) {
    tblPr = doc.createElementNS(W_NS, 'w:tblPr');
    tbl.insertBefore(tblPr, tbl.firstChild);
  }
  const existing = getDirectChildren(tblPr, 'tblCellMar')[0];
  if (existing) tblPr.removeChild(existing);

  const mar = doc.createElementNS(W_NS, 'w:tblCellMar');
  const sides: Array<[string, number]> = [
    ['w:top', top],
    ['w:left', left],
    ['w:bottom', bottom],
    ['w:right', right],
  ];
  for (const [tag, val] of sides) {
    const el = doc.createElementNS(W_NS, tag);
    el.setAttributeNS(W_NS, 'w:w', String(val));
    el.setAttributeNS(W_NS, 'w:type', 'dxa');
    mar.appendChild(el);
  }
  tblPr.appendChild(mar);
}

function ensureRowCantSplit(doc: Document, row: Element | undefined): void {
  if (!row) return;
  let trPr = getDirectChildren(row, 'trPr')[0];
  if (!trPr) {
    trPr = doc.createElementNS(W_NS, 'w:trPr');
    row.insertBefore(trPr, row.firstChild);
  }
  if (getDirectChildren(trPr, 'cantSplit').length === 0) {
    trPr.appendChild(doc.createElementNS(W_NS, 'w:cantSplit'));
  }
}

function keepRowWithNext(doc: Document, row: Element | undefined): void {
  if (!row) return;
  for (const tc of getDirectChildren(row, 'tc')) {
    for (const p of getDirectChildren(tc, 'p')) {
      let pPr = getDirectChildren(p, 'pPr')[0];
      if (!pPr) {
        pPr = doc.createElementNS(W_NS, 'w:pPr');
        p.insertBefore(pPr, p.firstChild);
      }
      if (getDirectChildren(pPr, 'keepNext').length === 0) {
        pPr.appendChild(doc.createElementNS(W_NS, 'w:keepNext'));
      }
    }
  }
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
