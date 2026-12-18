import type { PhotoItem } from '../types/rapor';

const MAX_DIMENSION = 1000;
const JPEG_QUALITY = 0.84;

/**
 * Resize and compress a student photo while preserving its natural orientation
 * (portrait stays portrait, landscape stays landscape) so faces/bodies are never cropped.
 */
export async function processStudentPhoto(file: File): Promise<PhotoItem> {
  const bitmap = await loadImageSource(file);

  const srcW = bitmap.width;
  const srcH = bitmap.height;
  const scale = Math.min(1, MAX_DIMENSION / Math.max(srcW, srcH));
  const targetW = Math.max(1, Math.round(srcW * scale));
  const targetH = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context tidak tersedia.');

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(bitmap.source, 0, 0, srcW, srcH, 0, 0, targetW, targetH);

  if (bitmap.cleanup) bitmap.cleanup();

  const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    dataUrl,
    width: targetW,
    height: targetH,
  };
}

async function loadImageSource(
  file: File
): Promise<{ source: CanvasImageSource; width: number; height: number; cleanup?: () => void }> {
  if (typeof createImageBitmap === 'function') {
    const bmp = await createImageBitmap(file);
    return {
      source: bmp,
      width: bmp.width,
      height: bmp.height,
      cleanup: () => bmp.close(),
    };
  }

  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      el.src = url;
    });
    return {
      source: img,
      width: img.naturalWidth,
      height: img.naturalHeight,
      cleanup: () => URL.revokeObjectURL(url),
    };
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
}
