/**
 * Strips EXIF metadata (including GPS coordinates, camera make/model, timestamps)
 * from uploaded image files by re-encoding pixel data onto an offscreen canvas.
 * If an ID card category is selected, optionally blurs the center region for privacy.
 */
export async function stripExifAndPrepareImage(
  file: File,
  options?: { blurForIdPrivacy?: boolean }
): Promise<{ dataUrl: string; exifStripped: boolean }> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 800;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }

      if (options?.blurForIdPrivacy) {
        ctx.filter = 'blur(12px)';
      }
      ctx.drawImage(img, 0, 0, width, height);

      // Re-encoding via canvas.toDataURL strips all EXIF/IPTC/XMP/GPS headers
      const cleanDataUrl = canvas.toDataURL('image/jpeg', 0.8);
      resolve({ dataUrl: cleanDataUrl, exifStripped: true });
    };
    img.onerror = () => reject(new Error('Unsupported or corrupted image file'));
    img.src = rawUrl;
  });
}
