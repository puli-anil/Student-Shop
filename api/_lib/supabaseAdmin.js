const { SUPER_ADMIN_EMAIL, hashPassword, extractToken, decodeSessionToken } = require('./security');

const PRODUCT_IMAGES_BUCKET = 'product-images';

function getDbConfig() {
  const url = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!url || !serviceKey) {
    throw Object.assign(
      new Error('Server database not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in environment variables.'),
      { statusCode: 503 }
    );
  }
  return { url, serviceKey };
}

function buildServiceHeaders(serviceKey, extraHeaders = {}) {
  const headers = {
    apikey: serviceKey,
    ...extraHeaders
  };
  // Legacy service_role JWT keys require Authorization Bearer; new sb_secret_ keys must NOT send it as a Bearer JWT.
  if (!String(serviceKey).startsWith('sb_secret_')) {
    headers.Authorization = `Bearer ${serviceKey}`;
  }
  return headers;
}

async function supabaseRest(pathAndQuery, options = {}) {
  const { url, serviceKey } = getDbConfig();
  const headers = buildServiceHeaders(serviceKey, {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  });

  let res;
  try {
    res = await fetch(`${url}/rest/v1/${pathAndQuery}`, {
      method: options.method || 'GET',
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined
    });
  } catch (err) {
    const code = err?.cause?.code || err?.code || '';
    throw Object.assign(
      new Error(`Database unreachable (${code || err.message}). Restore or verify your Supabase project URL.`),
      { statusCode: 503 }
    );
  }

  const contentRange = res.headers.get('content-range') || '';
  let total = null;
  if (contentRange.includes('/')) {
    const countPart = contentRange.split('/')[1];
    if (countPart && countPart !== '*') total = Number(countPart);
  }

  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }

  if (!res.ok) {
    const msg = (data && data.message) || (typeof data === 'string' ? data : 'Database operation failed.');
    throw Object.assign(new Error(msg), { statusCode: res.status >= 400 ? res.status : 500, pgCode: data?.code });
  }

  return { data, total };
}

async function dbSelect(table, query = '') {
  return supabaseRest(`${table}${query ? `?${query}` : ''}`, {
    method: 'GET',
    headers: { Prefer: 'count=exact' }
  });
}

async function dbCount(table, filterQuery = '') {
  const { total } = await supabaseRest(
    `${table}?select=id${filterQuery ? `&${filterQuery}` : ''}`,
    {
      method: 'GET',
      headers: { Prefer: 'count=exact', Range: '0-0' }
    }
  );
  return total || 0;
}

async function dbInsert(table, rows) {
  const { data } = await supabaseRest(table, {
    method: 'POST',
    headers: { Prefer: 'return=representation' },
    body: rows
  });
  return Array.isArray(data) ? data : [];
}

async function dbUpdate(table, matchQuery, patch) {
  const { data } = await supabaseRest(`${table}?${matchQuery}`, {
    method: 'PATCH',
    headers: { Prefer: 'return=representation' },
    body: patch
  });
  return Array.isArray(data) ? data : [];
}

async function dbDelete(table, matchQuery) {
  const { data } = await supabaseRest(`${table}?${matchQuery}`, {
    method: 'DELETE',
    headers: { Prefer: 'return=representation' }
  });
  return Array.isArray(data) ? data : [];
}

async function storageUpload(objectPath, buffer, mimeType) {
  const { url, serviceKey } = getDbConfig();
  let res;
  try {
    res = await fetch(`${url}/storage/v1/object/${PRODUCT_IMAGES_BUCKET}/${objectPath}`, {
      method: 'POST',
      headers: buildServiceHeaders(serviceKey, {
        'Content-Type': mimeType,
        'x-upsert': 'true'
      }),
      body: buffer
    });
  } catch (err) {
    throw Object.assign(new Error('Cloud object storage is unreachable.'), { statusCode: 503 });
  }

  if (!res.ok) {
    const errText = await res.text();
    throw Object.assign(new Error(`Storage upload failed: ${errText}`), { statusCode: res.status });
  }

  return `${url}/storage/v1/object/public/${PRODUCT_IMAGES_BUCKET}/${objectPath}`;
}

async function storageDelete(objectPath) {
  if (!objectPath || typeof objectPath !== 'string') return false;
  try {
    const { url, serviceKey } = getDbConfig();
    const res = await fetch(`${url}/storage/v1/object/${PRODUCT_IMAGES_BUCKET}/${objectPath}`, {
      method: 'DELETE',
      headers: buildServiceHeaders(serviceKey)
    });
    return res.ok;
  } catch (e) {
    console.warn('Storage image delete notice:', e.message);
    return false;
  }
}

/**
 * Ensures the fixed primary Super Admin record exists using private env password.
 */
async function ensureSuperAdminUser() {
  const { data } = await dbSelect('users', `email=eq.${encodeURIComponent(SUPER_ADMIN_EMAIL)}&limit=1`);
  if (data && data.length > 0) {
    const admin = data[0];
    // Guarantee Super Admin cannot be demoted or suspended
    if (admin.role !== 'SUPER_ADMIN' || admin.status !== 'active') {
      const updated = await dbUpdate('users', `id=eq.${encodeURIComponent(admin.id)}`, {
        role: 'SUPER_ADMIN',
        status: 'active'
      });
      return updated[0] || admin;
    }
    return admin;
  }

  const initialPassword = process.env.SUPER_ADMIN_INITIAL_PASSWORD || process.env.ADMIN_INITIAL_PASSWORD;
  if (!initialPassword || initialPassword.length < 6) {
    throw Object.assign(
      new Error('Primary Super Admin password is not configured. Set SUPER_ADMIN_INITIAL_PASSWORD in private environment variables.'),
      { statusCode: 503 }
    );
  }

  const created = await dbInsert('users', [{
    id: 'usr_super_admin',
    name: 'Puli Anil Babu',
    email: SUPER_ADMIN_EMAIL,
    phone: '',
    college_name: 'Student Shop Administration',
    role: 'SUPER_ADMIN',
    status: 'active',
    verified: true,
    password_hash: hashPassword(initialPassword),
    token_version: 1,
    created_at: new Date().toISOString()
  }]);

  return created[0];
}

async function authenticateRequest(req) {
  const token = extractToken(req);
  const decoded = decodeSessionToken(token);
  if (!decoded) return null;

  const { data } = await dbSelect('users', `id=eq.${encodeURIComponent(decoded.uid)}&limit=1`);
  if (!data || data.length === 0) return null;

  const user = data[0];
  if (Number(user.token_version || 1) !== Number(decoded.ver || 1)) return null;
  if (user.status === 'suspended' && user.email.toLowerCase() !== SUPER_ADMIN_EMAIL) {
    const err = new Error('Your account has been suspended by the administrator.');
    err.statusCode = 403;
    throw err;
  }

  user.role = user.email.toLowerCase() === SUPER_ADMIN_EMAIL ? 'SUPER_ADMIN' : 'STUDENT';
  return user;
}

async function requireAuth(req) {
  const user = await authenticateRequest(req);
  if (!user) {
    throw Object.assign(new Error('Authentication required. Please log in.'), { statusCode: 401 });
  }
  return user;
}

async function requireSuperAdmin(req) {
  const user = await requireAuth(req);
  if (user.role !== 'SUPER_ADMIN' || user.email.toLowerCase() !== SUPER_ADMIN_EMAIL) {
    throw Object.assign(new Error('Forbidden: Super Admin access required.'), { statusCode: 403 });
  }
  return user;
}

async function logAdminAction(adminEmail, action, targetType, targetId, details = '') {
  try {
    await dbInsert('admin_logs', [{
      admin_email: adminEmail,
      action,
      target_type: targetType,
      target_id: String(targetId || ''),
      details: String(details || ''),
      created_at: new Date().toISOString()
    }]);
  } catch (err) {
    console.warn('Admin audit log warning:', err.message);
  }
}

module.exports = {
  PRODUCT_IMAGES_BUCKET,
  getDbConfig,
  dbSelect,
  dbCount,
  dbInsert,
  dbUpdate,
  dbDelete,
  storageUpload,
  storageDelete,
  ensureSuperAdminUser,
  authenticateRequest,
  requireAuth,
  requireSuperAdmin,
  logAdminAction
};
