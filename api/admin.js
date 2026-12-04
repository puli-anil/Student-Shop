const { sendJson, applyCors, readJsonBody, getQueryParams } = require('./_lib/http');
const { SUPER_ADMIN_EMAIL } = require('./_lib/security');
const {
  dbSelect,
  dbCount,
  dbUpdate,
  dbDelete,
  storageDelete,
  requireSuperAdmin,
  logAdminAction
} = require('./_lib/supabaseAdmin');

const SAFE_USER_COLS = 'id,name,email,phone,college_name,role,status,verified,created_at';
const AD_COLS = 'id,user_id,title,description,price,category,condition,campus,hostel,status,image_url,image_path,image_size,image_mime,created_at,updated_at';

function cleanSearch(val) {
  return String(val || '').replace(/[%(),"']/g, '').trim();
}

module.exports = async function handler(req, res) {
  applyCors(req, res);
  if (req.method === 'OPTIONS') {
    res.statusCode = 200;
    return res.end();
  }

  try {
    // Enforce Super Admin authentication & role check on EVERY admin endpoint
    const admin = await requireSuperAdmin(req);
    const query = getQueryParams(req);

    // 1. GET DASHBOARD STATS / PAGINATED USERS / PAGINATED ADS / LOGS
    if (req.method === 'GET') {
      const view = query.view || 'summary';

      if (view === 'summary') {
        const [totalUsers, suspendedUsers, totalAds, activeAds, soldAds] = await Promise.all([
          dbCount('users'),
          dbCount('users', 'status=eq.suspended'),
          dbCount('listings'),
          dbCount('listings', 'status=eq.active'),
          dbCount('listings', 'status=eq.sold')
        ]);

        return sendJson(res, 200, {
          success: true,
          summary: {
            totalUsers,
            suspendedUsers,
            totalAds,
            activeAds,
            soldAds
          }
        });
      }

      if (view === 'users') {
        const page = Math.max(1, Number(query.page) || 1);
        const limit = Math.min(25, Math.max(1, Number(query.limit) || 10));
        const offset = (page - 1) * limit;

        const filters = [`select=${SAFE_USER_COLS}`];
        const search = cleanSearch(query.search);
        if (search) {
          filters.push(`or=(name.ilike.*${encodeURIComponent(search)}*,email.ilike.*${encodeURIComponent(search)}*,phone.ilike.*${encodeURIComponent(search)}*,college_name.ilike.*${encodeURIComponent(search)}*)`);
        }
        if (query.status && ['active', 'suspended'].includes(query.status)) {
          filters.push(`status=eq.${query.status}`);
        }
        filters.push('order=created_at.desc');
        filters.push(`limit=${limit}`);
        filters.push(`offset=${offset}`);

        const { data: users, total } = await dbSelect('users', filters.join('&'));
        const list = Array.isArray(users) ? users : [];

        // Fetch ad counts cleanly for visible page of users
        const adCounts = {};
        if (list.length > 0) {
          const inClause = list.map(u => encodeURIComponent(u.id)).join(',');
          const { data: adRefs } = await dbSelect('listings', `select=id,user_id&user_id=in.(${inClause})`);
          (adRefs || []).forEach(r => {
            adCounts[r.user_id] = (adCounts[r.user_id] || 0) + 1;
          });
        }

        const totalCount = typeof total === 'number' ? total : list.length;
        return sendJson(res, 200, {
          success: true,
          users: list.map(u => ({ ...u, adsCount: adCounts[u.id] || 0 })),
          page,
          limit,
          total: totalCount,
          totalPages: Math.max(1, Math.ceil(totalCount / limit))
        });
      }

      if (view === 'ads') {
        const page = Math.max(1, Number(query.page) || 1);
        const limit = Math.min(25, Math.max(1, Number(query.limit) || 10));
        const offset = (page - 1) * limit;

        const filters = [`select=${AD_COLS}`];
        if (query.userId) {
          filters.push(`user_id=eq.${encodeURIComponent(query.userId)}`);
        }
        if (query.status && ['active', 'sold', 'hidden'].includes(query.status)) {
          filters.push(`status=eq.${query.status}`);
        }
        const search = cleanSearch(query.search);
        if (search) {
          filters.push(`or=(title.ilike.*${encodeURIComponent(search)}*,description.ilike.*${encodeURIComponent(search)}*,category.ilike.*${encodeURIComponent(search)}*,hostel.ilike.*${encodeURIComponent(search)}*)`);
        }
        filters.push('order=created_at.desc');
        filters.push(`limit=${limit}`);
        filters.push(`offset=${offset}`);

        const { data: ads, total } = await dbSelect('listings', filters.join('&'));
        const list = Array.isArray(ads) ? ads : [];

        // Attach seller info (safe fields ONLY, never password_hash)
        const sellerMap = new Map();
        const sellerIds = [...new Set(list.map(a => a.user_id).filter(Boolean))];
        if (sellerIds.length > 0) {
          const inClause = sellerIds.map(id => encodeURIComponent(id)).join(',');
          const { data: sellers } = await dbSelect('users', `select=${SAFE_USER_COLS}&id=in.(${inClause})`);
          (sellers || []).forEach(s => sellerMap.set(s.id, s));
        }

        const totalCount = typeof total === 'number' ? total : list.length;
        return sendJson(res, 200, {
          success: true,
          ads: list.map(a => ({ ...a, seller: sellerMap.get(a.user_id) || null })),
          page,
          limit,
          total: totalCount,
          totalPages: Math.max(1, Math.ceil(totalCount / limit))
        });
      }

      if (view === 'logs') {
        const page = Math.max(1, Number(query.page) || 1);
        const limit = Math.min(50, Math.max(1, Number(query.limit) || 20));
        const offset = (page - 1) * limit;
        const { data: logs, total } = await dbSelect('admin_logs', `select=*&order=created_at.desc&limit=${limit}&offset=${offset}`);
        const totalCount = typeof total === 'number' ? total : (logs || []).length;
        return sendJson(res, 200, {
          success: true,
          logs: logs || [],
          page,
          limit,
          total: totalCount,
          totalPages: Math.max(1, Math.ceil(totalCount / limit))
        });
      }

      return sendJson(res, 400, { success: false, error: 'Unknown admin view.' });
    }

    // 2. ADMIN UPDATE USER OR ADVERTISEMENT
    if (req.method === 'PATCH') {
      const body = await readJsonBody(req);
      const action = body.action || '';

      if (action === 'edit-user') {
        const userId = String(body.userId || '').trim();
        if (!userId) return sendJson(res, 400, { success: false, error: 'userId is required.' });

        const { data } = await dbSelect('users', `select=${SAFE_USER_COLS}&id=eq.${encodeURIComponent(userId)}&limit=1`);
        const target = data && data[0];
        if (!target) return sendJson(res, 404, { success: false, error: 'User not found.' });

        const isPrimaryAdmin = target.email.toLowerCase() === SUPER_ADMIN_EMAIL;
        if (isPrimaryAdmin && body.status === 'suspended') {
          return sendJson(res, 403, { success: false, error: 'Primary Super Admin account cannot be suspended.' });
        }

        const patch = {};
        if (body.name !== undefined) patch.name = String(body.name).trim();
        if (body.phone !== undefined) patch.phone = String(body.phone).trim();
        if (body.college_name !== undefined) patch.college_name = String(body.college_name).trim();
        if (!isPrimaryAdmin && body.status && ['active', 'suspended'].includes(body.status)) {
          patch.status = body.status;
        }
        // Explicitly prevent creating additional administrators or changing roles
        if (body.role !== undefined && !isPrimaryAdmin && body.role !== 'STUDENT') {
          return sendJson(res, 403, { success: false, error: 'Multiple administrator accounts are not allowed.' });
        }

        if (Object.keys(patch).length === 0) {
          return sendJson(res, 400, { success: false, error: 'No valid fields to update.' });
        }

        const updated = await dbUpdate('users', `id=eq.${encodeURIComponent(userId)}`, patch);
        const logType = patch.status === 'suspended' ? 'SUSPEND_USER' : patch.status === 'active' && target.status === 'suspended' ? 'ACTIVATE_USER' : 'EDIT_USER';
        await logAdminAction(admin.email, logType, 'user', userId, `Updated user ${target.email}`);

        return sendJson(res, 200, { success: true, user: updated[0] || { ...target, ...patch } });
      }

      if (action === 'edit-ad') {
        const adId = String(body.adId || '').trim();
        if (!adId) return sendJson(res, 400, { success: false, error: 'adId is required.' });

        const { data } = await dbSelect('listings', `select=${AD_COLS}&id=eq.${encodeURIComponent(adId)}&limit=1`);
        const existing = data && data[0];
        if (!existing) return sendJson(res, 404, { success: false, error: 'Advertisement not found.' });

        const patch = { updated_at: new Date().toISOString() };
        if (body.title !== undefined) patch.title = String(body.title).trim();
        if (body.description !== undefined) patch.description = String(body.description).trim();
        if (body.price !== undefined) patch.price = Math.max(0, Number(body.price) || 0);
        if (body.category !== undefined) patch.category = String(body.category).trim();
        if (body.condition !== undefined) patch.condition = String(body.condition).trim();
        if (body.campus !== undefined) patch.campus = String(body.campus).trim();
        if (body.hostel !== undefined) patch.hostel = String(body.hostel).trim();
        if (body.status && ['active', 'sold', 'hidden'].includes(body.status)) {
          patch.status = body.status;
        }

        const updated = await dbUpdate('listings', `id=eq.${encodeURIComponent(adId)}`, patch);
        const logType = patch.status === 'hidden'
          ? 'HIDE_AD'
          : patch.status === 'active' && existing.status === 'hidden'
            ? 'RESTORE_AD'
            : patch.status === 'sold'
              ? 'MARK_AD_SOLD'
              : 'EDIT_AD';
        await logAdminAction(admin.email, logType, 'listing', adId, `Updated ad "${existing.title}"`);

        return sendJson(res, 200, { success: true, ad: updated[0] || { ...existing, ...patch } });
      }

      return sendJson(res, 400, { success: false, error: 'Invalid admin update action.' });
    }

    // 3. PERMANENT DELETE (Requires explicit confirmation; deletes unused Cloud images!)
    if (req.method === 'DELETE') {
      const body = await readJsonBody(req);
      const target = query.target || body.target || '';
      const id = String(query.id || body.id || '').trim();
      const confirmed = query.confirm === 'true' || body.confirm === true;

      if (!id) return sendJson(res, 400, { success: false, error: 'Target ID is required.' });
      if (!confirmed) return sendJson(res, 400, { success: false, error: 'Explicit confirmation is required before permanent deletion.' });

      if (target === 'user') {
        const { data } = await dbSelect('users', `select=${SAFE_USER_COLS}&id=eq.${encodeURIComponent(id)}&limit=1`);
        const userToDelete = data && data[0];
        if (!userToDelete) return sendJson(res, 404, { success: false, error: 'User not found.' });

        if (userToDelete.email.toLowerCase() === SUPER_ADMIN_EMAIL || userToDelete.role === 'SUPER_ADMIN') {
          return sendJson(res, 403, { success: false, error: 'Cannot delete the primary Super Admin account.' });
        }

        // Delete all user's uploaded images from cloud object storage first
        const { data: userAds } = await dbSelect('listings', `select=id,image_path&user_id=eq.${encodeURIComponent(id)}`);
        for (const ad of userAds || []) {
          if (ad.image_path) await storageDelete(ad.image_path);
        }

        await dbDelete('users', `id=eq.${encodeURIComponent(id)}`);
        await logAdminAction(admin.email, 'DELETE_USER', 'user', id, `Permanently deleted ${userToDelete.email} and ${(userAds || []).length} ads`);

        return sendJson(res, 200, { success: true, deletedUserId: id });
      }

      if (target === 'ad') {
        const { data } = await dbSelect('listings', `select=id,title,image_path&id=eq.${encodeURIComponent(id)}&limit=1`);
        const adToDelete = data && data[0];
        if (!adToDelete) return sendJson(res, 404, { success: false, error: 'Advertisement not found.' });

        if (adToDelete.image_path) {
          await storageDelete(adToDelete.image_path);
        }

        await dbDelete('listings', `id=eq.${encodeURIComponent(id)}`);
        await logAdminAction(admin.email, 'DELETE_AD', 'listing', id, `Permanently deleted ad "${adToDelete.title}"`);

        return sendJson(res, 200, { success: true, deletedAdId: id });
      }

      return sendJson(res, 400, { success: false, error: 'Specify target=user or target=ad.' });
    }

    return sendJson(res, 405, { success: false, error: 'Method Not Allowed' });
  } catch (err) {
    return sendJson(res, err.statusCode || 500, { success: false, error: err.message || 'Server error.' });
  }
};
