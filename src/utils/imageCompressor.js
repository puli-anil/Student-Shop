/**
 * Client-Side Image Validator & WebP Compressor
 * Enforces JPG, PNG, and WEBP image types and compresses uploads to ~120 KB WebP
 * (with JPEG fallback) to save Supabase Cloud Object Storage space.
 */
export const MAX_INPUT_IMAGE_BYTES = 8 * 1024 * 1024;
export const MAX_UPLOAD_BYTES = 1.5 * 1024 * 1024;
const TARGET_DATA_URL_CHARS = 160 * 1024; // ~120 KB binary equivalent

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_EXT_REGEX = /\.(jpe?g|png|webp)$/i;

export function isSupportedImageFile(file) {
  if (!file) return false;
  if (file.type && ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) return true;
  if (!file.type && file.name && ALLOWED_EXT_REGEX.test(file.name)) return true;
  return false;
}

export function compressImage(file, maxWidth = 800, maxQuality = 0.76) {
  return new Promise((resolve, reject) => {
    if (!isSupportedImageFile(file)) {
      return reject(new Error('Only JPG, PNG, and WEBP image files are allowed.'));
    }

    if (file.size > MAX_INPUT_IMAGE_BYTES) {
      return reject(new Error('Selected image is over 8 MB. Please pick a smaller photo.'));
    }

    const reader = new FileReader();
    reader.readAsDataURL(file);

    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result;

      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width || 800;
        let height = img.height || 600;

        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          return reject(new Error('Unable to process photo in this browser.'));
        }

        ctx.fillStyle = '#060911';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        // Prefer compact WebP; fall back cleanly to JPEG if browser cannot encode WebP
        let quality = maxQuality;
        let targetMime = 'image/webp';
        let compressed = canvas.toDataURL(targetMime, quality);
        if (!compressed.startsWith('data:image/webp')) {
          targetMime = 'image/jpeg';
          compressed = canvas.toDataURL(targetMime, quality);
        }

        while (compressed.length > TARGET_DATA_URL_CHARS && quality > 0.36) {
          quality = Number((quality - 0.12).toFixed(2));
          compressed = canvas.toDataURL(targetMime, quality);
        }

        const approxBytes = Math.ceil((compressed.length * 3) / 4);
        if (approxBytes > MAX_UPLOAD_BYTES) {
          return reject(new Error('Compressed image still exceeds 1.5 MB limit. Choose a smaller photo.'));
        }

        resolve({ dataUrl: compressed, mimeType: targetMime });
      };

      img.onerror = () => {
        reject(new Error('Could not read image file. Please select a valid JPG, PNG, or WEBP photo.'));
      };
    };

    reader.onerror = () => reject(new Error('Failed to read selected photo file.'));
  });
}
