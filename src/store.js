const TOKEN_KEY = 'ss_auth_token';

export function getAuthToken() {
  try {
    return window.sessionStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token) {
  try {
    if (token) window.sessionStorage.setItem(TOKEN_KEY, token);
    else window.sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore storage unavailability
  }
}

async function apiRequest(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  const token = getAuthToken();
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(path, {
    credentials: 'same-origin',
    ...options,
    headers
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = { success: false, error: `Unexpected server response (${res.status}).` };
  }

  if (!res.ok || data?.success === false) {
    const err = new Error(data?.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }

  return data;
}

function buildQuery(params = {}) {
  const searchParams = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      searchParams.set(k, String(v));
    }
  });
  const qs = searchParams.toString();
  return qs ? `?${qs}` : '';
}

// --- AUTH ---
export async function fetchCurrentUser() {
  try {
    const data = await apiRequest('/api/auth?action=me', { method: 'GET' });
    return data.user || null;
  } catch (err) {
    if (err.status === 401 || err.status === 403) {
      setAuthToken('');
    }
    return null;
  }
}

export async function sendAuthOtp({ email, purpose }) {
  return apiRequest('/api/auth', {
    method: 'POST',
    body: JSON.stringify({ action: 'send-otp', email, purpose })
  });
}

export async function registerUser({ name, email, phone, college_name, password, otp, token, expiresAt }) {
  const data = await apiRequest('/api/auth', {
    method: 'POST',
    body: JSON.stringify({
      action: 'register',
      name,
      email,
      phone,
      college_name,
      password,
      otp,
      token,
      expiresAt
    })
  });
  if (data.token) setAuthToken(data.token);
  return { user: data.user, redirectTo: data.redirectTo || 'home' };
}

export async function loginUser({ email, password }) {
  const data = await apiRequest('/api/auth', {
    method: 'POST',
    body: JSON.stringify({ action: 'login', email, password })
  });
  if (data.token) setAuthToken(data.token);
  return { user: data.user, redirectTo: data.redirectTo || 'home' };
}

export async function resetUserPassword({ email, newPassword, otp, token, expiresAt }) {
  return apiRequest('/api/auth', {
    method: 'POST',
    body: JSON.stringify({
      action: 'reset-password',
      email,
      newPassword,
      otp,
      token,
      expiresAt
    })
  });
}

export async function changeUserPassword({ currentPassword, newPassword }) {
  const data = await apiRequest('/api/auth', {
    method: 'POST',
    body: JSON.stringify({
      action: 'change-password',
      currentPassword,
      newPassword
    })
  });
  if (data.token) setAuthToken(data.token);
  return data;
}

export async function logoutUser() {
  try {
    await apiRequest('/api/auth', {
      method: 'POST',
      body: JSON.stringify({ action: 'logout' })
    });
  } finally {
    setAuthToken('');
  }
}

// --- LISTINGS & UPLOAD ---
export async function fetchListings(params = {}) {
  return apiRequest(`/api/listings${buildQuery(params)}`, { method: 'GET' });
}

export async function fetchListingById(id) {
  const data = await apiRequest(`/api/listings${buildQuery({ id })}`, { method: 'GET' });
  return data.item;
}

export async function uploadProductImage({ dataUrl, mimeType }) {
  return apiRequest('/api/upload', {
    method: 'POST',
    body: JSON.stringify({ dataUrl, mimeType })
  });
}

export async function createListing(payload) {
  const data = await apiRequest('/api/listings', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  return data.item;
}

export async function inquireListing({ listingId, message }) {
  return apiRequest('/api/listings', {
    method: 'POST',
    body: JSON.stringify({ action: 'inquire', listingId, message })
  });
}

// --- PRIVATE PER-AD CHAT & INBOX ---
export async function fetchInbox(params = {}) {
  return apiRequest(`/api/messages${buildQuery({ view: 'inbox', ...params })}`, { method: 'GET' });
}

export async function fetchUnreadCount() {
  return apiRequest('/api/messages?view=unread-count', { method: 'GET' });
}

export async function fetchAdChat({ listingId, buyerId }) {
  return apiRequest(`/api/messages${buildQuery({ listingId, buyerId })}`, { method: 'GET' });
}

export async function sendPrivateMessage({ listingId, buyerId, body }) {
  return apiRequest('/api/messages', {
    method: 'POST',
    body: JSON.stringify({ listingId, buyerId, body })
  });
}

export async function updateListing(payload) {
  const data = await apiRequest('/api/listings', {
    method: 'PATCH',
    body: JSON.stringify(payload)
  });
  return data.item;
}

export async function deleteListing(id) {
  return apiRequest(`/api/listings${buildQuery({ id, confirm: 'true' })}`, {
    method: 'DELETE'
  });
}

// --- USER PROFILE ---
export async function updateMyProfile({ name, phone, college_name }) {
  const data = await apiRequest('/api/profile', {
    method: 'PATCH',
    body: JSON.stringify({ name, phone, college_name })
  });
  return data.user;
}

// --- SUPER ADMIN ---
export async function adminGetSummary() {
  return apiRequest('/api/admin?view=summary', { method: 'GET' });
}

export async function adminGetUsers(params = {}) {
  return apiRequest(`/api/admin${buildQuery({ view: 'users', ...params })}`, { method: 'GET' });
}

export async function adminGetAds(params = {}) {
  return apiRequest(`/api/admin${buildQuery({ view: 'ads', ...params })}`, { method: 'GET' });
}

export async function adminGetLogs(params = {}) {
  return apiRequest(`/api/admin${buildQuery({ view: 'logs', ...params })}`, { method: 'GET' });
}

export async function adminEditUser(payload) {
  const data = await apiRequest('/api/admin', {
    method: 'PATCH',
    body: JSON.stringify({ action: 'edit-user', ...payload })
  });
  return data.user;
}

export async function adminEditAd(payload) {
  const data = await apiRequest('/api/admin', {
    method: 'PATCH',
    body: JSON.stringify({ action: 'edit-ad', ...payload })
  });
  return data.ad;
}

export async function adminDeleteTarget({ target, id }) {
  return apiRequest(`/api/admin${buildQuery({ target, id, confirm: 'true' })}`, {
    method: 'DELETE'
  });
}
