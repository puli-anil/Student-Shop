const { sendJson, applyCors, readJsonBody, getQueryParams } = require('./_lib/http');
const {
  getDbConfig,
  dbSelect,
  dbInsert,
  dbUpdate,
  dbDelete,
  storageDelete,
  authenticateRequest,
  requireAuth
} = require('./_lib/supabaseAdmin');
const { sendSmtpHtmlEmail } = require('./_lib/mailer');

const PUBLIC_LISTING_COLS = 'id,user_id,title,description,price,category,condition,campus,hostel,status,image_url,image_path,image_size,image_mime,created_at,updated_at';
const LIST_CARD_COLS = 'id,user_id,title,price,category,condition,campus,hostel,status,image_url,created_at';

function sanitizeSearchFilter(q) {
  return String(q || '').replace(/[%(),"']/g, '').trim();
}

function isValidStorageImageUrl(imageUrl) {
  if (!imageUrl || typeof imageUrl !== 'string') return false;
  if (imageUrl.startsWith('data:')) return false; // Never store raw image blobs in DB
  const { url } = getDbConfig();
  return imageUrl.startsWith(`${url}/storage/v1/object/public/product-images/`);
}

module.exports = async function handler(req, res) {
  applyCors(req, res);
  if (req.method === 'OPTIONS') {
    res.statusCode = 200;
    return res.end();
  }

  try {
    const query = getQueryParams(req);

    // 1. GET PAGINATED LISTINGS OR SINGLE LISTING
    if (req.method === 'GET') {
      if (query.id) {
        const { data } = await dbSelect('listings', `select=${PUBLIC_LISTING_COLS}&id=eq.${encodeURIComponent(query.id)}&limit=1`);
        const item = data && data[0];
        if (!item) return sendJson(res, 404, { success: false, error: 'Advertisement not found.' });

        if (item.status !== 'active') {
          const authUser = await authenticateRequest(req);
          if (!authUser || (authUser.id !== item.user_id && authUser.role !== 'SUPER_ADMIN')) {
            return sendJson(res, 404, { success: false, error: 'Advertisement not available.' });
          }
        }

        const { data: sellerRows } = await dbSelect('users', `select=id,name,college_name,status&id=eq.${encodeURIComponent(item.user_id)}&limit=1`);
        const seller = sellerRows && sellerRows[0];
        return sendJson(res, 200, {
          success: true,
          item: {
            ...item,
            seller_name: seller?.name || 'Verified Student',
            seller_college: seller?.college_name || item.campus
          }
        });
      }

      const page = Math.max(1, Number(query.page) || 1);
      const limit = Math.min(24, Math.max(1, Number(query.limit) || 12));
      const offset = (page - 1) * limit;

      const mine = query.mine === 'true';
      const filters = [`select=${mine ? PUBLIC_LISTING_COLS : LIST_CARD_COLS}`];

      if (mine) {
        const user = await requireAuth(req);
        filters.push(`user_id=eq.${encodeURIComponent(user.id)}`);
        if (query.status && ['active', 'sold', 'hidden'].includes(query.status)) {
          filters.push(`status=eq.${query.status}`);
        }
      } else {
        filters.push('status=eq.active');
      }

      const orGroups = [];
      if (query.campus && query.campus !== 'all') {
        orGroups.push(`or(campus.eq.${encodeURIComponent(query.campus)},campus.eq.all-campuses)`);
      }
      if (query.category && query.category !== 'all') {
        filters.push(`category=eq.${encodeURIComponent(query.category)}`);
      }
      if (query.hostel && query.hostel !== 'all') {
        filters.push(`hostel=ilike.*${encodeURIComponent(sanitizeSearchFilter(query.hostel))}*`);
      }
      if (query.condition && query.condition !== 'all') {
        filters.push(`condition=ilike.*${encodeURIComponent(sanitizeSearchFilter(query.condition))}*`);
      }
      if (query.minPrice !== undefined && query.minPrice !== '' && !Number.isNaN(Number(query.minPrice))) {
        filters.push(`price=gte.${Math.max(0, Number(query.minPrice))}`);
      }
      if (query.maxPrice !== undefined && query.maxPrice !== '' && !Number.isNaN(Number(query.maxPrice))) {
        filters.push(`price=lte.${Math.max(0, Number(query.maxPrice))}`);
      }
      const cleanSearch = sanitizeSearchFilter(query.search);
      if (cleanSearch) {
        orGroups.push(`or(title.ilike.*${encodeURIComponent(cleanSearch)}*,description.ilike.*${encodeURIComponent(cleanSearch)}*,hostel.ilike.*${encodeURIComponent(cleanSearch)}*)`);
      }
      if (orGroups.length === 1) {
        filters.push(orGroups[0].replace(/^or\(/, 'or=('));
      } else if (orGroups.length > 1) {
        filters.push(`and=(${orGroups.join(',')})`);
      }

      const orderParam = query.sort === 'price-low'
        ? 'price.asc,created_at.desc'
        : query.sort === 'price-high'
          ? 'price.desc,created_at.desc'
          : 'created_at.desc';

      filters.push(`order=${orderParam}`);
      filters.push(`limit=${limit}`);
      filters.push(`offset=${offset}`);

      const { data: items, total } = await dbSelect('listings', filters.join('&'));
      const list = Array.isArray(items) ? items : [];

      // Attach safe public seller display fields (NEVER email, phone, or password hash)
      const sellerMap = new Map();
      const uniqueSellerIds = [...new Set(list.map(i => i.user_id).filter(Boolean))];
      if (uniqueSellerIds.length > 0) {
        const inClause = uniqueSellerIds.map(id => encodeURIComponent(id)).join(',');
        const { data: sellers } = await dbSelect('users', `select=id,name,college_name&id=in.(${inClause})`);
        (sellers || []).forEach(s => sellerMap.set(s.id, s));
      }

      const enriched = list.map(item => {
        const seller = sellerMap.get(item.user_id);
        return {
          ...item,
          seller_name: seller?.name || 'Verified Student',
          seller_college: seller?.college_name || item.campus
        };
      });

      const totalCount = typeof total === 'number' ? total : enriched.length;
      return sendJson(res, 200, {
        success: true,
        items: enriched,
        page,
        limit,
        total: totalCount,
        totalPages: Math.max(1, Math.ceil(totalCount / limit))
      });
    }

    // 2. CREATE AD OR SEND BUYER INQUIRY (Requires active authenticated user)
    if (req.method === 'POST') {
      const user = await requireAuth(req);
      const body = await readJsonBody(req);

      if (body.action === 'inquire') {
        const listingId = String(body.listingId || '').trim();
        const message = String(body.message || '').trim();
        if (!listingId || message.length < 5) {
          return sendJson(res, 400, { success: false, error: 'Please write a message (at least 5 characters).' });
        }

        const { data: adRows } = await dbSelect('listings', `select=id,title,user_id,status&id=eq.${encodeURIComponent(listingId)}&limit=1`);
        const ad = adRows && adRows[0];
        if (!ad || ad.status !== 'active') {
          return sendJson(res, 404, { success: false, error: 'Advertisement is not active.' });
        }
        if (ad.user_id === user.id) {
          return sendJson(res, 400, { success: false, error: 'You cannot send an inquiry to your own advertisement.' });
        }

        const { data: sellerRows } = await dbSelect('users', `select=name,email&id=eq.${encodeURIComponent(ad.user_id)}&limit=1`);
        const seller = sellerRows && sellerRows[0];
        if (!seller || !seller.email) {
          return sendJson(res, 404, { success: false, error: 'Seller contact unavailable.' });
        }

        const msgRow = {
          id: 'msg_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8),
          listing_id: listingId,
          buyer_id: user.id,
          seller_id: ad.user_id,
          sender_id: user.id,
          body: message,
          is_read: false,
          created_at: new Date().toISOString()
        };
        await dbInsert('messages', [msgRow]);
        try {
          const cutoffIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
          await dbDelete('messages', `created_at=lt.${encodeURIComponent(cutoffIso)}`);
        } catch {
          // Ignore best-effort retention cleanup errors
        }

        try {
          await sendSmtpHtmlEmail({
            to: seller.email,
            replyTo: user.email,
            subject: `Student Shop Inquiry for "${ad.title}"`,
            html: [
              '<div style="font-family: Arial, sans-serif; padding: 20px; background: #060911; color: #F1F5F9; border-radius: 12px; border: 1px solid #1A2640;">',
              `  <h3 style="color: #CCFF00; margin-top: 0;">New Buyer Inquiry: ${ad.title.replace(/</g, '&lt;')}</h3>`,
              `  <p><strong>From:</strong> ${user.name.replace(/</g, '&lt;')} (${(user.college_name || 'Student').replace(/</g, '&lt;')})</p>`,
              `  <div style="background: #0C1220; border: 1px solid #0052FF; padding: 12px; border-radius: 8px; margin-top: 10px;">${message.replace(/</g, '&lt;')}</div>`,
              '</div>'
            ].join('')
          });
        } catch (emailErr) {
          console.warn('Listing inquiry email notice:', emailErr.message);
        }

        return sendJson(res, 200, { success: true, message: 'Message saved & seller notified via email!', item: msgRow });
      }

      // Create new advertisement
      const title = String(body.title || '').trim();
      const description = String(body.description || '').trim();
      const price = Number(body.price);
      const category = String(body.category || '').trim();
      const condition = String(body.condition || 'Good').trim();
      const campus = String(body.campus || '').trim();
      const hostel = String(body.hostel || '').trim();
      const imageUrl = String(body.image_url || '').trim();
      const imagePath = String(body.image_path || '').trim();

      if (!title || title.length < 3) {
        return sendJson(res, 400, { success: false, error: 'Product title must be at least 3 characters.' });
      }
      if (!description || description.length < 5) {
        return sendJson(res, 400, { success: false, error: 'Please include a short description.' });
      }
      if (Number.isNaN(price) || price < 0) {
        return sendJson(res, 400, { success: false, error: 'Price must be 0 or greater.' });
      }
      if (!category || !campus) {
        return sendJson(res, 400, { success: false, error: 'Category and college are required.' });
      }
      if (!isValidStorageImageUrl(imageUrl) || !imagePath.startsWith(`ads/${user.id}/`)) {
        return sendJson(res, 400, { success: false, error: 'Please upload a valid product image first.' });
      }

      const newAd = {
        id: 'ad_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8),
        user_id: user.id,
        title,
        description,
        price,
        category,
        condition,
        campus,
        hostel,
        status: 'active',
        image_url: imageUrl,
        image_path: imagePath,
        image_size: Number(body.image_size || 0),
        image_mime: String(body.image_mime || ''),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      let inserted;
      try {
        inserted = await dbInsert('listings', [newAd]);
      } catch (err) {
        if (imagePath) await storageDelete(imagePath);
        throw err;
      }
      return sendJson(res, 201, { success: true, item: inserted[0] || newAd });
    }

    // 3. EDIT OWN AD / MARK AS SOLD OR ACTIVE
    if (req.method === 'PATCH') {
      const user = await requireAuth(req);
      const body = await readJsonBody(req);
      const id = String(body.id || query.id || '').trim();
      if (!id) return sendJson(res, 400, { success: false, error: 'Advertisement ID is required.' });

      const { data } = await dbSelect('listings', `select=${PUBLIC_LISTING_COLS}&id=eq.${encodeURIComponent(id)}&limit=1`);
      const existing = data && data[0];
      if (!existing) return sendJson(res, 404, { success: false, error: 'Advertisement not found.' });

      if (existing.user_id !== user.id && user.role !== 'SUPER_ADMIN') {
        return sendJson(res, 403, { success: false, error: 'You can only edit your own advertisements.' });
      }

      const patch = { updated_at: new Date().toISOString() };
      if (body.title !== undefined) patch.title = String(body.title).trim();
      if (body.description !== undefined) patch.description = String(body.description).trim();
      if (body.price !== undefined) {
        const p = Number(body.price);
        if (Number.isNaN(p) || p < 0) return sendJson(res, 400, { success: false, error: 'Invalid price.' });
        patch.price = p;
      }
      if (body.category !== undefined) patch.category = String(body.category).trim();
      if (body.condition !== undefined) patch.condition = String(body.condition).trim();
      if (body.campus !== undefined) patch.campus = String(body.campus).trim();
      if (body.hostel !== undefined) patch.hostel = String(body.hostel).trim();
      if (body.status !== undefined) {
        const allowedStatuses = user.role === 'SUPER_ADMIN' ? ['active', 'sold', 'hidden'] : ['active', 'sold'];
        if (!allowedStatuses.includes(body.status)) {
          return sendJson(res, 400, { success: false, error: 'Invalid advertisement status.' });
        }
        patch.status = body.status;
      }

      if (body.image_url && body.image_path && body.image_path !== existing.image_path) {
        const allowedPath = String(body.image_path).startsWith(`ads/${existing.user_id}/`) ||
          (user.role === 'SUPER_ADMIN' && String(body.image_path).startsWith(`ads/${user.id}/`));
        if (!isValidStorageImageUrl(body.image_url) || !allowedPath) {
          return sendJson(res, 400, { success: false, error: 'Invalid uploaded image URL.' });
        }
        if (existing.image_path) {
          await storageDelete(existing.image_path);
        }
        patch.image_url = body.image_url;
        patch.image_path = body.image_path;
        patch.image_size = Number(body.image_size || 0);
        patch.image_mime = String(body.image_mime || '');
      }

      const updated = await dbUpdate('listings', `id=eq.${encodeURIComponent(id)}`, patch);
      return sendJson(res, 200, { success: true, item: updated[0] || { ...existing, ...patch } });
    }

    // 4. DELETE AD + CLEAN UP UNUSED CLOUD STORAGE IMAGE
    if (req.method === 'DELETE') {
      const user = await requireAuth(req);
      const body = await readJsonBody(req);
      const id = String(query.id || body.id || '').trim();
      const confirmed = query.confirm === 'true' || body.confirm === true;

      if (!id) return sendJson(res, 400, { success: false, error: 'Advertisement ID is required.' });
      if (!confirmed) return sendJson(res, 400, { success: false, error: 'Confirmation is required before deleting an advertisement.' });

      const { data } = await dbSelect('listings', `select=id,user_id,image_path&id=eq.${encodeURIComponent(id)}&limit=1`);
      const existing = data && data[0];
      if (!existing) return sendJson(res, 404, { success: false, error: 'Advertisement not found.' });

      if (existing.user_id !== user.id && user.role !== 'SUPER_ADMIN') {
        return sendJson(res, 403, { success: false, error: 'You can only delete your own advertisements.' });
      }

      if (existing.image_path) {
        await storageDelete(existing.image_path);
      }
      await dbDelete('listings', `id=eq.${encodeURIComponent(id)}`);

      return sendJson(res, 200, { success: true, deletedId: id });
    }

    return sendJson(res, 405, { success: false, error: 'Method Not Allowed' });
  } catch (err) {
    return sendJson(res, err.statusCode || 500, { success: false, error: err.message || 'Server error.' });
  }
};
