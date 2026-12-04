export interface CompressedPhotoResult {
  previewDataUrl: string;
  thumbnailDataUrl: string;
  base64Data: string;
  mimeType: 'image/jpeg';
  width: number;
  height: number;
}

function renderScaledJpeg(
  img: HTMLImageElement,
  maxDimension: number,
  quality: number
): { dataUrl: string; width: number; height: number } {
  const naturalW = img.naturalWidth || img.width || 800;
  const naturalH = img.naturalHeight || img.height || 600;
  const scale = Math.min(1, maxDimension / Math.max(naturalW, naturalH));
  const width = Math.max(1, Math.round(naturalW * scale));
  const height = Math.max(1, Math.round(naturalH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Seu navegador não suportou o processamento de imagem.');
  }

  // White background in case source is transparent PNG/WebP
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  return {
    dataUrl: canvas.toDataURL('image/jpeg', quality),
    width,
    height,
  };
}

/**
 * Compresses mobile camera/gallery photos (often 8-15 MB, empty MIME type, or high-MP)
 * into a crisp ~100 KB JPEG for Gemini AI + a tiny ~8 KB thumbnail safe for localStorage.
 */
export async function compressMealPhoto(file: File): Promise<CompressedPhotoResult> {
  // Accept files even when mobile browsers omit file.type ("") as long as extension or image decoding works
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const looksNonImage =
    file.type &&
    !file.type.startsWith('image/') &&
    !['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif', 'bmp'].includes(ext);

  if (looksNonImage) {
    throw new Error('Selecione uma imagem válida (JPG, PNG ou foto da câmera).');
  }

  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () =>
        reject(
          new Error(
            'Não foi possível abrir este formato de imagem (ex: HEIC no PC). Use o botão "Tirar Foto" ou escolha JPG/PNG.'
          )
        );
      el.src = objectUrl;
    });

    // 1024px JPEG (~90-140 KB) for fast 4G upload & accurate Gemini Vision detection
    const main = renderScaledJpeg(img, 1024, 0.82);
    // 160px micro-thumbnail (~6-10 KB) so hundreds of meals fit inside localStorage without QuotaExceededError
    const thumb = renderScaledJpeg(img, 160, 0.7);

    const commaIndex = main.dataUrl.indexOf(',');
    const base64Data = commaIndex >= 0 ? main.dataUrl.slice(commaIndex + 1).trim() : '';

    if (!main.dataUrl.startsWith('data:image/') || base64Data.length < 32) {
      throw new Error(
        'Não foi possível processar a imagem selecionada no navegador. Tente outra foto da galeria ou use o botão "Tirar Foto".'
      );
    }

    return {
      previewDataUrl: main.dataUrl,
      thumbnailDataUrl: thumb.dataUrl,
      base64Data,
      mimeType: 'image/jpeg',
      width: main.width,
      height: main.height,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
