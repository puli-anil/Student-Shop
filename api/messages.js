const { sendJson, applyCors, readJsonBody, getQueryParams } = require('./_lib/http');
const { dbSelect, dbInsert, dbUpdate, dbDelete, requireAuth } = require('./_lib/supabaseAdmin');
const { sendSmtpHtmlEmail } = require('./_lib/mailer');

const MESSAGE_TTL_MS = 24 * 60 * 60 * 1000; // Auto-expire & delete private messages after 24 hours
let lastCleanupAt = 0;

function getCutoffIso() {
  return new Date(Date.now() - MESSAGE_TTL_MS).toISOString();
}

async function cleanupExpiredMessages(force = false) {
  const now = Date.now();
  if (!force && now - lastCleanupAt < 5 * 60 * 1000) return;
  lastCleanupAt = now;
  try {
    await dbDelete('messages', `created_at=lt.${encodeURIComponent(getCutoffIso())}`);
  } catch (err) {
    console.warn('Expired chat cleanup notice:', err.message);
  }
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function fetchSafeUsersMap(ids) {
  const map = new Map();
  const unique = [...new Set((ids || []).filter(Boolean))];
  if (unique.length === 0) return map;
  const inClause = unique.map(id => encodeURIComponent(id)).join(',');
  const { data } = await dbSelect('users', `select=id,name,college_name&id=in.(${inClause})`);
  (data || []).forEach(u => map.set(u.id, u));
  return map;
}

async function sendNotificationEmail({ toEmail, replyToEmail, subject, heading, fromLabel, adTitle, messageText }) {
  if (!toEmail) return false;
  try {
    await sendSmtpHtmlEmail({
      to: toEmail,
      replyTo: replyToEmail || undefined,
      subject,
      html: [
        '<div style="font-family: Arial, sans-serif; padding: 20px; background: #060911; color: #F1F5F9; border-radius: 12px; border: 1px solid #1A2640;">',
        `  <h3 style="color: #CCFF00; margin-top: 0;">${escapeHtml(heading)}</h3>`,
        `  <p style="margin: 6px 0;"><strong>Ad:</strong> ${escapeHtml(adTitle)}</p>`,
        `  <p style="margin: 6px 0;"><strong>From:</strong> ${escapeHtml(fromLabel)}</p>`,
        `  <div style="background: #0C1220; border: 1px solid #0052FF; padding: 12px; border-radius: 8px; margin-top: 10px; white-space: pre-wrap;">${escapeHtml(messageText)}</div>`,
        '  <p style="font-size: 12px; color: #94A3B8; margin-top: 14px;">Log in to Student Shop to view notifications and reply privately directly on the advertisement.</p>',
        '</div>'
      ].join('')
    });
    return true;
  } catch (err) {
    console.warn('Chat notification email notice:', err.message);
    return false;
  }
}

module.exports = async function handler(req, res) {
  applyCors(req, res);
  if (req.method === 'OPTIONS') {
    res.statusCode = 200;
    return res.end();
  }

  try {
    const user = await requireAuth(req);
    const query = getQueryParams(req);

    // 1. GET INBOX CONVERSATIONS, UNREAD COUNT, OR SPECIFIC PRIVATE AD THREAD (STRICTLY LAST 24 HOURS)
    if (req.method === 'GET') {
      const view = query.view || '';
      const cutoffIso = getCutoffIso();
      const cutoffFilter = `created_at=gte.${encodeURIComponent(cutoffIso)}`;

      if (view === 'unread-count') {
        const { data: unreadRows } = await dbSelect(
          'messages',
          `select=id&or=(seller_id.eq.${encodeURIComponent(user.id)},buyer_id.eq.${encodeURIComponent(user.id)})&sender_id=neq.${encodeURIComponent(user.id)}&is_read=eq.false&${cutoffFilter}&limit=200`
        );
        return sendJson(res, 200, {
          success: true,
          unreadCount: Array.isArray(unreadRows) ? unreadRows.length : 0
        });
      }

      if (view === 'inbox') {
        await cleanupExpiredMessages(false);
        const page = Math.max(1, Number(query.page) || 1);
        const limit = Math.min(20, Math.max(1, Number(query.limit) || 10));

        const { data: rows } = await dbSelect(
          'messages',
          `select=id,listing_id,buyer_id,seller_id,sender_id,body,is_read,created_at&or=(seller_id.eq.${encodeURIComponent(user.id)},buyer_id.eq.${encodeURIComponent(user.id)})&${cutoffFilter}&order=created_at.desc&limit=250`
        );
        const allMsgs = Array.isArray(rows) ? rows : [];

        // Group messages strictly into private (listing_id + buyer_id) threads
        const threadMap = new Map();
        let totalUnread = 0;

        for (const msg of allMsgs) {
          const isIncomingUnread = msg.sender_id !== user.id && !msg.is_read;
          if (isIncomingUnread) totalUnread += 1;

          const key = `${msg.listing_id}::${msg.buyer_id}`;
          if (!threadMap.has(key)) {
            threadMap.set(key, {
              listingId: msg.listing_id,
              buyerId: msg.buyer_id,
              sellerId: msg.seller_id,
              isSeller: msg.seller_id === user.id,
              otherUserId: msg.seller_id === user.id ? msg.buyer_id : msg.seller_id,
              lastMessage: msg.body,
              lastSenderId: msg.sender_id,
              lastAt: msg.created_at,
              unreadCount: isIncomingUnread ? 1 : 0
            });
          } else if (isIncomingUnread) {
            threadMap.get(key).unreadCount += 1;
          }
        }

        const allThreads = [...threadMap.values()];
        const total = allThreads.length;
        const totalPages = Math.max(1, Math.ceil(total / limit));
        const sliced = allThreads.slice((page - 1) * limit, page * limit);

        const listingIds = [...new Set(sliced.map(t => t.listingId))];
        const listingMap = new Map();
        if (listingIds.length > 0) {
          const inClause = listingIds.map(id => encodeURIComponent(id)).join(',');
          const { data: ads } = await dbSelect(
            'listings',
            `select=id,title,price,status,image_url,campus,hostel&id=in.(${inClause})`
          );
          (ads || []).forEach(a => listingMap.set(a.id, a));
        }

        const userMap = await fetchSafeUsersMap(sliced.map(t => t.otherUserId));

        const items = sliced.map(t => {
          const ad = listingMap.get(t.listingId);
          const other = userMap.get(t.otherUserId);
          return {
            ...t,
            listingTitle: ad?.title || 'Marketplace Listing',
            listingPrice: ad?.price ?? 0,
            listingStatus: ad?.status || 'active',
            listingImage: ad?.image_url || '',
            otherName: other?.name || 'Student',
            otherCollege: other?.college_name || ''
          };
        });

        return sendJson(res, 200, {
          success: true,
          unreadCount: totalUnread,
          items,
          page,
          limit,
          total,
          totalPages
        });
      }

      // Per-Ad Chat View
      const listingId = String(query.listingId || '').trim();
      if (!listingId) {
        return sendJson(res, 400, { success: false, error: 'listingId or view=inbox is required.' });
      }

      const { data: adRows } = await dbSelect('listings', `select=id,title,user_id,status&id=eq.${encodeURIComponent(listingId)}&limit=1`);
      const listing = adRows && adRows[0];
      if (!listing) {
        return sendJson(res, 404, { success: false, error: 'Advertisement not found.' });
      }

      const isSeller = listing.user_id === user.id;
      const requestedBuyerId = String(query.buyerId || '').trim();

      // Seller requesting list of all private buyer inquiries for their own ad
      if (isSeller && !requestedBuyerId) {
        const { data: adMsgs } = await dbSelect(
          'messages',
          `select=id,listing_id,buyer_id,seller_id,sender_id,body,is_read,created_at&listing_id=eq.${encodeURIComponent(listingId)}&${cutoffFilter}&order=created_at.desc&limit=200`
        );
        const byBuyer = new Map();
        for (const msg of adMsgs || []) {
          const isIncomingUnread = msg.sender_id !== user.id && !msg.is_read;
          if (!byBuyer.has(msg.buyer_id)) {
            byBuyer.set(msg.buyer_id, {
              buyerId: msg.buyer_id,
              lastMessage: msg.body,
              lastSenderId: msg.sender_id,
              lastAt: msg.created_at,
              unreadCount: isIncomingUnread ? 1 : 0,
              messageCount: 1
            });
          } else {
            const entry = byBuyer.get(msg.buyer_id);
            entry.messageCount += 1;
            if (isIncomingUnread) entry.unreadCount += 1;
          }
        }

        const threadsList = [...byBuyer.values()];
        const buyersMap = await fetchSafeUsersMap(threadsList.map(t => t.buyerId));
        return sendJson(res, 200, {
          success: true,
          role: 'seller',
          threads: threadsList.map(t => {
            const b = buyersMap.get(t.buyerId);
            return {
              ...t,
              buyerName: b?.name || 'Student Buyer',
              buyerCollege: b?.college_name || ''
            };
          })
        });
      }

      // 1-on-1 Thread View: enforce strict privacy between exact buyer and seller
      const targetBuyerId = isSeller ? requestedBuyerId : user.id;
      if (isSeller && !targetBuyerId) {
        return sendJson(res, 400, { success: false, error: 'buyerId is required.' });
      }
      if (!isSeller && requestedBuyerId && requestedBuyerId !== user.id) {
        return sendJson(res, 403, { success: false, error: 'Forbidden: private chats are restricted to participants only.' });
      }

      const { data: threadMsgs } = await dbSelect(
        'messages',
        `select=id,listing_id,buyer_id,seller_id,sender_id,body,is_read,created_at&listing_id=eq.${encodeURIComponent(listingId)}&buyer_id=eq.${encodeURIComponent(targetBuyerId)}&${cutoffFilter}&order=created_at.asc&limit=100`
      );
      const msgs = Array.isArray(threadMsgs) ? threadMsgs : [];

      // Mark unread incoming messages as read when opened by participant
      const hasUnread = msgs.some(m => m.sender_id !== user.id && !m.is_read);
      if (hasUnread) {
        await dbUpdate(
          'messages',
          `listing_id=eq.${encodeURIComponent(listingId)}&buyer_id=eq.${encodeURIComponent(targetBuyerId)}&sender_id=neq.${encodeURIComponent(user.id)}&is_read=eq.false`,
          { is_read: true }
        );
        msgs.forEach(m => {
          if (m.sender_id !== user.id) m.is_read = true;
        });
      }

      const counterpartyId = isSeller ? targetBuyerId : listing.user_id;
      const usersMap = await fetchSafeUsersMap([counterpartyId]);
      const other = usersMap.get(counterpartyId);

      return sendJson(res, 200, {
        success: true,
        role: isSeller ? 'seller' : 'buyer',
        buyerId: targetBuyerId,
        counterparty: {
          id: counterpartyId,
          name: other?.name || (isSeller ? 'Student Buyer' : 'Verified Seller'),
          college_name: other?.college_name || ''
        },
        messages: msgs
      });
    }

    // 2. SEND NEW QUERY OR REPLY IN PRIVATE AD CHAT (+ BEST-EFFORT EMAIL ALERT)
    if (req.method === 'POST') {
      const body = await readJsonBody(req);
      const listingId = String(body.listingId || '').trim();
      const messageText = String(body.body || body.message || '').trim();

      if (!listingId) {
        return sendJson(res, 400, { success: false, error: 'Advertisement ID is required.' });
      }
      if (messageText.length < 2 || messageText.length > 1000) {
        return sendJson(res, 400, { success: false, error: 'Message must be between 2 and 1000 characters.' });
      }

      const { data: adRows } = await dbSelect('listings', `select=id,title,user_id,status&id=eq.${encodeURIComponent(listingId)}&limit=1`);
      const listing = adRows && adRows[0];
      if (!listing) {
        return sendJson(res, 404, { success: false, error: 'Advertisement not found.' });
      }

      const isSeller = listing.user_id === user.id;
      const requestedBuyerId = String(body.buyerId || '').trim();

      if (!isSeller && listing.status !== 'active') {
        return sendJson(res, 404, { success: false, error: 'Advertisement is no longer active.' });
      }
      if (!isSeller && requestedBuyerId && requestedBuyerId !== user.id) {
        return sendJson(res, 403, { success: false, error: 'Forbidden: cannot post inside another buyer thread.' });
      }

      const effectiveBuyerId = isSeller ? requestedBuyerId : user.id;
      if (!effectiveBuyerId || effectiveBuyerId === listing.user_id) {
        return sendJson(res, 400, { success: false, error: 'Select an interested buyer conversation to reply.' });
      }

      // Seller cannot start unsolicited messages unless buyer already started an active (non-expired) thread on this ad
      if (isSeller) {
        const { data: existing } = await dbSelect(
          'messages',
          `select=id&listing_id=eq.${encodeURIComponent(listingId)}&buyer_id=eq.${encodeURIComponent(effectiveBuyerId)}&created_at=gte.${encodeURIComponent(getCutoffIso())}&limit=1`
        );
        if (!existing || existing.length === 0) {
          return sendJson(res, 403, { success: false, error: 'Sellers can only reply to active (24h) buyer inquiries on this advertisement.' });
        }
      }

      // Clean up expired (>24h) chat rows directly from DB to save storage
      await cleanupExpiredMessages(true);

      const newMsg = {
        id: 'msg_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8),
        listing_id: listingId,
        buyer_id: effectiveBuyerId,
        seller_id: listing.user_id,
        sender_id: user.id,
        body: messageText,
        is_read: false,
        created_at: new Date().toISOString()
      };

      const inserted = await dbInsert('messages', [newMsg]);
      const created = inserted[0] || newMsg;

      // Mark any previous unread incoming messages in this thread as read upon reply
      await dbUpdate(
        'messages',
        `listing_id=eq.${encodeURIComponent(listingId)}&buyer_id=eq.${encodeURIComponent(effectiveBuyerId)}&sender_id=neq.${encodeURIComponent(user.id)}&is_read=eq.false`,
        { is_read: true }
      );

      // Dispatch email alert to recipient without leaking email in API payload
      const recipientId = isSeller ? effectiveBuyerId : listing.user_id;
      const { data: recipientRows } = await dbSelect('users', `select=name,email&id=eq.${encodeURIComponent(recipientId)}&limit=1`);
      const recipient = recipientRows && recipientRows[0];

      const emailSent = await sendNotificationEmail({
        toEmail: recipient?.email,
        replyToEmail: user.email,
        subject: isSeller
          ? `Seller replied regarding "${listing.title}"`
          : `New Buyer Query on "${listing.title}"`,
        heading: isSeller ? 'Seller Replied on Student Shop' : 'New Buyer Inquiry on Student Shop',
        fromLabel: `${user.name} (${user.college_name || 'Student'})`,
        adTitle: listing.title,
        messageText
      });

      return sendJson(res, 201, {
        success: true,
        message: created,
        emailSent
      });
    }

    return sendJson(res, 405, { success: false, error: 'Method Not Allowed' });
  } catch (err) {
    return sendJson(res, err.statusCode || 500, { success: false, error: err.message || 'Chat service error.' });
  }
};
