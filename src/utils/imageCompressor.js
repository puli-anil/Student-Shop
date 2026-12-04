/**
 * Client-Side Image Compressor & Validator
 * Accepts desktop/mobile image files and compresses to compact JPEG under ~140 KB
 * so ads store reliably in both cloud DB and localStorage.
 */
export const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB max input guard
const TARGET_DATA_URL_CHARS = 180 * 1024; // ~135 KB binary equivalent

const IMAGE_EXT_REGEX = /\.(png|jpe?g|webp|gif|bmp|avif)$/i;

export function isSupportedImageFile(file) {
  if (!file) return false;
  if (file.type && file.type.startsWith('image/')) return true;
  if (!file.type && file.name && IMAGE_EXT_REGEX.test(file.name)) return true;
  return false;
}

export function compressImage(file, maxWidth = 800, maxQuality = 0.72) {
  return new Promise((resolve, reject) => {
    if (!isSupportedImageFile(file)) {
      return reject(new Error('Please select a JPG, PNG, or WEBP image file.'));
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      return reject(new Error('Photo is larger than 10 MB. Please choose a smaller image.'));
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

        // Fill dark backdrop first so transparent PNGs never turn corrupted
        ctx.fillStyle = '#060911';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        let quality = maxQuality;
        let compressed = canvas.toDataURL('image/jpeg', quality);

        while (compressed.length > TARGET_DATA_URL_CHARS && quality > 0.35) {
          quality = Number((quality - 0.12).toFixed(2));
          compressed = canvas.toDataURL('image/jpeg', quality);
        }

        resolve(compressed);
      };

      img.onerror = () => {
        reject(new Error('Could not decode this photo format. Try taking a screenshot or choosing a JPG/PNG image.'));
      };
    };

    reader.onerror = () => reject(new Error('Failed to read selected photo file.'));
  });
}
