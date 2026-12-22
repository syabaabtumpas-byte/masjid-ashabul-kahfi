const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gambar tidak dapat diproses. Coba berkas lain.'));
    img.src = src;
  });
}

export async function processImage(
  file: File,
  options: { maxLength: number; maxDim: number; preserveAlpha: boolean; quality?: number },
): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    throw new Error('Format gambar harus PNG, JPG, atau WEBP.');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('Ukuran berkas maksimal 12 MB.');
  }
  const original = await readFileAsDataUrl(file);
  if (original.length <= options.maxLength) return original;

  const img = await loadImage(original);
  const scale = Math.min(1, options.maxDim / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Browser tidak mendukung pemrosesan gambar.');

  if (!options.preserveAlpha) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(img, 0, 0, width, height);

  const quality = options.quality ?? 0.86;
  let result = options.preserveAlpha
    ? canvas.toDataURL('image/png')
    : canvas.toDataURL('image/jpeg', quality);

  if (result.length > options.maxLength && options.preserveAlpha) {
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    result = canvas.toDataURL('image/jpeg', 0.9);
  }
  if (result.length > options.maxLength) result = canvas.toDataURL('image/jpeg', 0.8);
  if (result.length > options.maxLength) result = canvas.toDataURL('image/jpeg', 0.7);
  if (result.length > options.maxLength) result = canvas.toDataURL('image/jpeg', 0.6);
  if (result.length > options.maxLength) {
    throw new Error('Gambar terlalu besar setelah dikompresi. Gunakan gambar lain yang lebih sederhana.');
  }
  return result;
}
