export interface CompressedImageResult {
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  base64Data: string;
  previewDataUrl: string;
  originalSizeBytes: number;
  compressedSizeBytes: number;
  width: number;
  height: number;
}

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_RAW_SIZE_BYTES = 15 * 1024 * 1024; // 15 МБ
const MAX_OUTPUT_SIZE_BYTES = 5 * 1024 * 1024; // 5 МБ
const MAX_DIMENSION = 1280;

/**
 * Сжимает фото продуктов/холодильника на клиенте через Canvas до макс. стороны 1280 px,
 * JPEG quality 0.8 (перерисовка в Canvas автоматически удаляет все EXIF и GPS метаданные).
 */
export async function compressImageForGemini(file: File): Promise<CompressedImageResult> {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    throw new Error('Поддерживаются только изображения форматов JPEG, PNG или WebP.');
  }

  if (file.size > MAX_RAW_SIZE_BYTES) {
    throw new Error('Исходный файл слишком большой (максимум 15 МБ).');
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Не удалось прочитать изображение.'));
      el.src = bitmapUrl;
    });

    const scale = Math.min(1, MAX_DIMENSION / Math.max(img.naturalWidth, img.naturalHeight));
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D недоступен в этом браузере.');
    }

    ctx.drawImage(img, 0, 0, width, height);

    // Перекодирование в JPEG (quality 0.8) гарантированно удаляет EXIF/GPS
    const outputMime = 'image/jpeg' as const;
    let quality = 0.8;
    let dataUrl = canvas.toDataURL(outputMime, quality);
    let base64Data = dataUrl.split(',')[1] ?? '';
    let approxBytes = Math.floor((base64Data.length * 3) / 4);

    while (approxBytes > MAX_OUTPUT_SIZE_BYTES && quality > 0.35) {
      quality -= 0.15;
      dataUrl = canvas.toDataURL(outputMime, quality);
      base64Data = dataUrl.split(',')[1] ?? '';
      approxBytes = Math.floor((base64Data.length * 3) / 4);
    }

    if (approxBytes > MAX_OUTPUT_SIZE_BYTES) {
      throw new Error('Изображение превышает лимит 5 МБ даже после сжатия. Выберите другое фото.');
    }

    return {
      mimeType: outputMime,
      base64Data,
      previewDataUrl: dataUrl,
      originalSizeBytes: file.size,
      compressedSizeBytes: approxBytes,
      width,
      height,
    };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}
