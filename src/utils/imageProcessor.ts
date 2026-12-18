import type { PhotoItem } from '../types/rapor';

const TARGET_WIDTH = 800;
const TARGET_HEIGHT = 600; // 4:3 landscape ratio for uniform clean grid
const JPEG_QUALITY = 0.82;

export async function processStudentPhoto(file: File): Promise<PhotoItem> {
  const bitmap = await loadImageSource(file);

  const srcW = bitmap.width;
  const srcH = bitmap.height;
  const targetRatio = TARGET_WIDTH / TARGET_HEIGHT;
  const srcRatio = srcW / srcH;

  let cropW = srcW;
  let cropH = srcH;
  let cropX = 0;
  let cropY = 0;

  if (srcRatio > targetRatio) {
    cropW = srcH * targetRatio;
    cropX = (srcW - cropW) / 2;
  } else {
    cropH = srcW / targetRatio;
    // Slight upward bias (35%) so children's faces/heads are rarely clipped on portrait photos
    cropY = (srcH - cropH) * 0.35;
  }

  const canvas = document.createElement('canvas');
  canvas.width = TARGET_WIDTH;
  canvas.height = TARGET_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context tidak tersedia.');

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, TARGET_WIDTH, TARGET_HEIGHT);
  ctx.drawImage(bitmap.source, cropX, cropY, cropW, cropH, 0, 0, TARGET_WIDTH, TARGET_HEIGHT);

  if (bitmap.cleanup) bitmap.cleanup();

  const dataUrl = canvas.toDataURL('image/jpeg', JPEG_QUALITY);
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    dataUrl,
    width: TARGET_WIDTH,
    height: TARGET_HEIGHT,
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
