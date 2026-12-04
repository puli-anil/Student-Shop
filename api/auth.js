const { sendJson, applyCors, readJsonBody, getQueryParams } = require('./_lib/http');
const {
  SUPER_ADMIN_EMAIL,
  hashPassword,
  verifyPassword,
  signSessionToken,
  setSessionCookie,
  clearSessionCookie,
  sanitizeUser,
  createOtpToken,
  verifyOtpToken
} = require('./_lib/security');
const {
  dbSelect,
  dbInsert,
  dbUpdate,
  ensureSuperAdminUser,
  authenticateRequest,
  requireAuth,
  logAdminAction
} = require('./_lib/supabaseAdmin');
const { sendSmtpHtmlEmail } = require('./_lib/mailer');

module.exports = async function handler(req, res) {
  applyCors(req, res);
  if (req.method === 'OPTIONS') {
    res.statusCode = 200;
    return res.end();
  }

  try {
    const query = getQueryParams(req);
    const body = req.method === 'POST' ? await readJsonBody(req) : {};
    const action = query.action || body.action || '';

    // 1. GET CURRENT SESSION USER
    if (req.method === 'GET' && action === 'me') {
      try {
        const user = await authenticateRequest(req);
        return sendJson(res, 200, { success: true, user: sanitizeUser(user) });
      } catch (err) {
        if (err.statusCode === 403) {
          clearSessionCookie(res);
          return sendJson(res, 403, { success: false, error: err.message });
        }
        return sendJson(res, 200, { success: true, user: null });
      }
    }

    if (req.method !== 'POST') {
      return sendJson(res, 405, { success: false, error: 'Method Not Allowed' });
    }

    // 2. LOGOUT
    if (action === 'logout') {
      clearSessionCookie(res);
      return sendJson(res, 200, { success: true });
    }

    // 3. SEND EMAIL OTP (for normal student registration or student password reset)
    if (action === 'send-otp') {
      const email = String(body.email || '').toLowerCase().trim();
      const purpose = body.purpose === 'reset' ? 'reset' : 'register';

      if (!email || !email.includes('@') || !email.includes('.')) {
        return sendJson(res, 400, { success: false, error: 'Valid email address is required.' });
      }

      if (email === SUPER_ADMIN_EMAIL) {
        return sendJson(res, 403, {
          success: false,
          error: purpose === 'register'
            ? 'Public registration is disabled for the primary Super Admin account.'
            : 'Super Admin password must be changed securely inside Admin Settings.'
        });
      }

      const { data: existing } = await dbSelect('users', `email=eq.${encodeURIComponent(email)}&limit=1`);
      if (purpose === 'register' && existing && existing.length > 0) {
        return sendJson(res, 409, { success: false, error: 'An account with this email already exists. Please log in.' });
      }
      if (purpose === 'reset' && (!existing || existing.length === 0)) {
        return sendJson(res, 404, { success: false, error: 'No student account found for this email.' });
      }

      const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
      const { token, expiresAt } = createOtpToken(email, otpCode);

      await sendSmtpHtmlEmail({
        to: email,
        subject: `Student Shop Verification Code: ${otpCode}`,
        html: [
          '<div style="font-family: Arial, sans-serif; padding: 24px; background: #060911; color: #F1F5F9; border-radius: 16px; max-width: 480px; margin: 0 auto; border: 1px solid #1A2640;">',
          '  <h2 style="color: #CCFF00; margin: 0 0 8px;">Student Shop Verification</h2>',
          '  <p style="color: #CBD5E1; font-size: 14px;">Your 6-digit verification code is:</p>',
          `  <div style="background: #0C1220; border: 1px solid #0052FF; color: #CCFF00; font-size: 32px; font-weight: bold; letter-spacing: 6px; padding: 14px 20px; text-align: center; border-radius: 12px; margin: 18px 0;">${otpCode}</div>`,
          '  <p style="color: #94A3B8; font-size: 12px;">Valid for 5 minutes. Never share this code with anyone.</p>',
          '</div>'
        ].join('')
      });

      return sendJson(res, 200, { success: true, token, expiresAt, message: `OTP sent to ${email}` });
    }

    // 4. STUDENT REGISTRATION (strictly role = 'STUDENT')
    if (action === 'register') {
      const name = String(body.name || '').trim();
      const email = String(body.email || '').toLowerCase().trim();
      const phone = String(body.phone || '').trim();
      const collegeName = String(body.college_name || '').trim();
      const password = String(body.password || '');

      if (!name || name.length < 2) {
        return sendJson(res, 400, { success: false, error: 'Full name is required.' });
      }
      if (!email || !email.includes('@') || !email.includes('.')) {
        return sendJson(res, 400, { success: false, error: 'Valid email address is required.' });
      }
      if (email === SUPER_ADMIN_EMAIL) {
        return sendJson(res, 403, { success: false, error: 'Cannot register the reserved Super Admin email.' });
      }
      if (!phone || phone.length < 7) {
        return sendJson(res, 400, { success: false, error: 'Valid phone number is required.' });
      }
      if (!collegeName) {
        return sendJson(res, 400, { success: false, error: 'College name is required.' });
      }
      if (password.length < 6) {
        return sendJson(res, 400, { success: false, error: 'Password must be at least 6 characters.' });
      }

      const otpCheck = verifyOtpToken(email, body.otp, body.token, body.expiresAt);
      if (!otpCheck.ok) {
        return sendJson(res, 400, { success: false, error: otpCheck.error });
      }

      const { data: existing } = await dbSelect('users', `email=eq.${encodeURIComponent(email)}&limit=1`);
      if (existing && existing.length > 0) {
        return sendJson(res, 409, { success: false, error: 'An account with this email already exists.' });
      }

      const newUser = {
        id: 'usr_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
        name,
        email,
        phone,
        college_name: collegeName,
        role: 'STUDENT',
        status: 'active',
        verified: true,
        password_hash: hashPassword(password),
        token_version: 1,
        created_at: new Date().toISOString()
      };

      const inserted = await dbInsert('users', [newUser]);
      const created = inserted[0] || newUser;
      const sessionToken = signSessionToken(created);
      setSessionCookie(res, sessionToken);

      return sendJson(res, 201, {
        success: true,
        user: sanitizeUser(created),
        token: sessionToken,
        redirectTo: 'home'
      });
    }

    // 5. SHARED LOGIN (Normal Students -> Home, Primary Super Admin -> Admin Dashboard)
    if (action === 'login') {
      const email = String(body.email || '').toLowerCase().trim();
      const password = String(body.password || '');

      if (!email || !password) {
        return sendJson(res, 400, { success: false, error: 'Email and password are required.' });
      }

      let user = null;
      if (email === SUPER_ADMIN_EMAIL) {
        user = await ensureSuperAdminUser();
      } else {
        const { data } = await dbSelect('users', `email=eq.${encodeURIComponent(email)}&limit=1`);
        user = data && data[0];
      }

      if (!user || !verifyPassword(password, user.password_hash)) {
        return sendJson(res, 401, { success: false, error: 'Invalid email or password.' });
      }

      if (user.status === 'suspended' && user.email.toLowerCase() !== SUPER_ADMIN_EMAIL) {
        return sendJson(res, 403, { success: false, error: 'Your account has been suspended by the administrator.' });
      }

      const isAdmin = user.email.toLowerCase() === SUPER_ADMIN_EMAIL;
      user.role = isAdmin ? 'SUPER_ADMIN' : 'STUDENT';
      const sessionToken = signSessionToken(user);
      setSessionCookie(res, sessionToken);

      return sendJson(res, 200, {
        success: true,
        user: sanitizeUser(user),
        token: sessionToken,
        redirectTo: isAdmin ? 'admin' : 'home'
      });
    }

    // 6. FORGOT PASSWORD RESET (Students only, requires verified email OTP)
    if (action === 'reset-password') {
      const email = String(body.email || '').toLowerCase().trim();
      const newPassword = String(body.newPassword || '');

      if (email === SUPER_ADMIN_EMAIL) {
        return sendJson(res, 403, { success: false, error: 'Super Admin password cannot be reset via public OTP.' });
      }
      if (newPassword.length < 6) {
        return sendJson(res, 400, { success: false, error: 'New password must be at least 6 characters.' });
      }

      const otpCheck = verifyOtpToken(email, body.otp, body.token, body.expiresAt);
      if (!otpCheck.ok) {
        return sendJson(res, 400, { success: false, error: otpCheck.error });
      }

      const { data } = await dbSelect('users', `email=eq.${encodeURIComponent(email)}&limit=1`);
      if (!data || data.length === 0) {
        return sendJson(res, 404, { success: false, error: 'Account not found.' });
      }

      const existing = data[0];
      const nextVersion = Number(existing.token_version || 1) + 1;
      await dbUpdate('users', `id=eq.${encodeURIComponent(existing.id)}`, {
        password_hash: hashPassword(newPassword),
        token_version: nextVersion
      });

      return sendJson(res, 200, { success: true, message: 'Password updated! Please log in with your new password.' });
    }

    // 7. AUTHENTICATED CHANGE PASSWORD (Students & Super Admin)
    if (action === 'change-password') {
      const user = await requireAuth(req);
      const currentPassword = String(body.currentPassword || '');
      const newPassword = String(body.newPassword || '');

      if (!currentPassword || newPassword.length < 6) {
        return sendJson(res, 400, { success: false, error: 'Current password and new password (min 6 chars) are required.' });
      }
      if (!verifyPassword(currentPassword, user.password_hash)) {
        return sendJson(res, 401, { success: false, error: 'Current password is incorrect.' });
      }

      const nextVersion = Number(user.token_version || 1) + 1;
      const updated = await dbUpdate('users', `id=eq.${encodeURIComponent(user.id)}`, {
        password_hash: hashPassword(newPassword),
        token_version: nextVersion
      });

      const refreshedUser = updated[0] || { ...user, token_version: nextVersion };
      const freshToken = signSessionToken(refreshedUser);
      setSessionCookie(res, freshToken);

      if (user.role === 'SUPER_ADMIN') {
        await logAdminAction(user.email, 'CHANGE_ADMIN_PASSWORD', 'user', user.id, 'Super Admin password updated securely');
      }

      return sendJson(res, 200, {
        success: true,
        token: freshToken,
        message: 'Password updated securely.'
      });
    }

    return sendJson(res, 400, { success: false, error: 'Invalid auth action.' });
  } catch (err) {
    return sendJson(res, err.statusCode || 500, { success: false, error: err.message || 'Server error.' });
  }
};
