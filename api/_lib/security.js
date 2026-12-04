const crypto = require('crypto');

const SUPER_ADMIN_EMAIL = 'pulianil72@gmail.com';
const SESSION_COOKIE_NAME = 'ss_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function getSessionSecret() {
  return process.env.SESSION_SECRET || process.env.OTP_SECRET || 'dev-only-change-in-production-secret';
}

function getOtpSecret() {
  return process.env.OTP_SECRET || process.env.SESSION_SECRET || 'dev-only-otp-secret';
}

/**
 * Salted scrypt password hash (stored format: scrypt:<hexSalt>:<hexDerivedKey>)
 */
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hexKey] = parts;
  try {
    const keyBuf = Buffer.from(hexKey, 'hex');
    const candidateBuf = crypto.scryptSync(String(password), salt, 64);
    if (keyBuf.length !== candidateBuf.length) return false;
    return crypto.timingSafeEqual(keyBuf, candidateBuf);
  } catch (e) {
    return false;
  }
}

function signSessionToken(user) {
  const payload = {
    uid: user.id,
    email: user.email,
    role: user.role,
    ver: Number(user.token_version || 1),
    exp: Date.now() + SESSION_TTL_MS
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function decodeSessionToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload || !payload.uid || !payload.exp || Date.now() > payload.exp) {
      return null;
    }
    return payload;
  } catch (e) {
    return null;
  }
}

function extractToken(req) {
  const authHeader = req.headers?.authorization || req.headers?.Authorization;
  if (authHeader && typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookieHeader = req.headers?.cookie;
  if (cookieHeader && typeof cookieHeader === 'string') {
    const parts = cookieHeader.split(';');
    for (const part of parts) {
      const [k, ...v] = part.trim().split('=');
      if (k === SESSION_COOKIE_NAME) {
        return decodeURIComponent(v.join('='));
      }
    }
  }
  return null;
}

function setSessionCookie(res, token) {
  const isProd = process.env.VERCEL === '1' || process.env.NODE_ENV === 'production';
  const flags = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`
  ];
  if (isProd) flags.push('Secure');
  res.setHeader('Set-Cookie', flags.join('; '));
}

function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', `${SESSION_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

function sanitizeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone || '',
    college_name: user.college_name || '',
    role: user.email?.toLowerCase() === SUPER_ADMIN_EMAIL ? 'SUPER_ADMIN' : 'STUDENT',
    status: user.status || 'active',
    verified: Boolean(user.verified),
    created_at: user.created_at
  };
}

function createOtpToken(email, otpCode) {
  const normalized = String(email).toLowerCase().trim();
  const expiresAt = Date.now() + 5 * 60 * 1000;
  const token = crypto
    .createHmac('sha256', getOtpSecret())
    .update(`${normalized}:${otpCode}:${expiresAt}`)
    .digest('hex');
  return { token, expiresAt };
}

function verifyOtpToken(email, otpCode, token, expiresAt) {
  const normalized = String(email || '').toLowerCase().trim();
  const cleanOtp = String(otpCode || '').trim();
  if (!normalized || !cleanOtp) return { ok: false, error: 'Email and 6-digit OTP are required.' };

  if (token && expiresAt) {
    if (Date.now() > Number(expiresAt)) {
      return { ok: false, error: 'OTP expired (valid for 5 minutes). Please request a new code.' };
    }
    const expected = crypto
      .createHmac('sha256', getOtpSecret())
      .update(`${normalized}:${cleanOtp}:${Number(expiresAt)}`)
      .digest('hex');
    const a = Buffer.from(String(token));
    const b = Buffer.from(expected);
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return { ok: true };
    }
  }

  return { ok: false, error: 'Invalid 6-digit OTP code. Please check your email inbox.' };
}

module.exports = {
  SUPER_ADMIN_EMAIL,
  hashPassword,
  verifyPassword,
  signSessionToken,
  decodeSessionToken,
  extractToken,
  setSessionCookie,
  clearSessionCookie,
  sanitizeUser,
  createOtpToken,
  verifyOtpToken
};
