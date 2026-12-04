const { sendJson, applyCors, readJsonBody } = require('./_lib/http');
const { sanitizeUser } = require('./_lib/security');
const { dbUpdate, requireAuth } = require('./_lib/supabaseAdmin');

module.exports = async function handler(req, res) {
  applyCors(req, res);
  if (req.method === 'OPTIONS') {
    res.statusCode = 200;
    return res.end();
  }

  try {
    const user = await requireAuth(req);

    if (req.method === 'GET') {
      return sendJson(res, 200, { success: true, user: sanitizeUser(user) });
    }

    if (req.method === 'PATCH') {
      const body = await readJsonBody(req);
      const patch = {};

      if (body.name !== undefined) {
        const cleanName = String(body.name).trim();
        if (cleanName.length < 2) {
          return sendJson(res, 400, { success: false, error: 'Full name must be at least 2 characters.' });
        }
        patch.name = cleanName;
      }
      if (body.phone !== undefined) {
        patch.phone = String(body.phone).trim();
      }
      if (body.college_name !== undefined) {
        patch.college_name = String(body.college_name).trim();
      }

      if (Object.keys(patch).length === 0) {
        return sendJson(res, 400, { success: false, error: 'No valid profile fields provided.' });
      }

      // Strictly prevent role or status modification via profile route
      const updated = await dbUpdate('users', `id=eq.${encodeURIComponent(user.id)}`, patch);
      return sendJson(res, 200, { success: true, user: sanitizeUser(updated[0] || { ...user, ...patch }) });
    }

    return sendJson(res, 405, { success: false, error: 'Method Not Allowed' });
  } catch (err) {
    return sendJson(res, err.statusCode || 500, { success: false, error: err.message || 'Server error.' });
  }
};
