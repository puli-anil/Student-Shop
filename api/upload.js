const { sendJson, applyCors, readJsonBody } = require('./_lib/http');
const { requireAuth, storageUpload } = require('./_lib/supabaseAdmin');

const MAX_UPLOAD_BYTES = 1.5 * 1024 * 1024; // 1.5 MB strict limit
const ALLOWED_MIME_MAP = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp'
};

function hasValidMagicBytes(buf, mimeType) {
  if (!buf || buf.length < 12) return false;
  if (mimeType === 'image/jpeg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mimeType === 'image/webp') {
    return buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP';
  }
  return false;
}

module.exports = async function handler(req, res) {
  applyCors(req, res);
  if (req.method === 'OPTIONS') {
    res.statusCode = 200;
    return res.end();
  }
  if (req.method !== 'POST') {
    return sendJson(res, 405, { success: false, error: 'Method Not Allowed' });
  }

  try {
    const user = await requireAuth(req);
    const body = await readJsonBody(req, 3 * 1024 * 1024);

    let mimeType = String(body.mimeType || '').toLowerCase().trim();
    let base64Str = String(body.dataUrl || body.base64Data || '').trim();

    if (base64Str.startsWith('data:')) {
      const match = base64Str.match(/^data:([^;]+);base64,(.+)$/);
      if (!match) {
        return sendJson(res, 400, { success: false, error: 'Malformed image upload payload.' });
      }
      mimeType = match[1].toLowerCase();
      base64Str = match[2];
    }

    const ext = ALLOWED_MIME_MAP[mimeType];
    if (!ext) {
      return sendJson(res, 400, { success: false, error: 'Only JPG, PNG, and WEBP images are allowed.' });
    }

    const buffer = Buffer.from(base64Str, 'base64');
    if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
      return sendJson(res, 413, { success: false, error: 'Image file size must be under 1.5 MB.' });
    }

    if (!hasValidMagicBytes(buffer, mimeType)) {
      return sendJson(res, 400, { success: false, error: 'File contents do not match a valid JPG, PNG, or WEBP image.' });
    }

    const uniqueName = `ad_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const objectPath = `ads/${user.id}/${uniqueName}`;

    const imageUrl = await storageUpload(objectPath, buffer, mimeType);

    return sendJson(res, 200, {
      success: true,
      image_url: imageUrl,
      image_path: objectPath,
      image_size: buffer.length,
      image_mime: mimeType
    });
  } catch (err) {
    return sendJson(res, err.statusCode || 500, { success: false, error: err.message || 'Upload failed.' });
  }
};
