const crypto = require('crypto');
const appConfig = require('../config/appConfig');

const ADMIN_COOKIE_NAME = 'hola_admin_auth';
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

function sha256Buffer(value) {
    return crypto.createHash('sha256').update(String(value ?? ''), 'utf8').digest();
}

function getSigningKey() {
    return crypto
        .createHmac('sha256', 'hola-radio-admin-cookie-key')
        .update(String(appConfig.adminSecret || '9876'), 'utf8')
        .digest();
}

/**
 * Constant-time admin password check.
 */
function verifyAdminPassword(candidate) {
    if (typeof candidate !== 'string' || !candidate.length) {
        return false;
    }
    const expectedHash = sha256Buffer(appConfig.adminSecret);
    const actualHash = sha256Buffer(candidate);
    return crypto.timingSafeEqual(expectedHash, actualHash);
}

/**
 * Issue an HMAC-SHA256 signed token suitable for stateless serverless cookies.
 */
function createAdminToken(now = Date.now()) {
    const nonce = crypto.randomBytes(12).toString('hex');
    const payload = `admin.${now}.${nonce}`;
    const signature = crypto.createHmac('sha256', getSigningKey()).update(payload).digest('hex');
    return `${payload}.${signature}`;
}

/**
 * Validate token format, HMAC signature, and expiration timestamp.
 */
function verifyAdminToken(token, now = Date.now()) {
    if (typeof token !== 'string' || !token) {
        return false;
    }
    const parts = token.split('.');
    if (parts.length !== 4 || parts[0] !== 'admin') {
        return false;
    }
    const issuedAt = Number(parts[1]);
    if (!Number.isFinite(issuedAt) || issuedAt > now + 60_000 || now - issuedAt > TOKEN_TTL_MS) {
        return false;
    }
    const payload = `${parts[0]}.${parts[1]}.${parts[2]}`;
    const expectedSig = crypto.createHmac('sha256', getSigningKey()).update(payload).digest('hex');
    const actualBuf = Buffer.from(parts[3], 'utf8');
    const expectedBuf = Buffer.from(expectedSig, 'utf8');
    if (actualBuf.length !== expectedBuf.length) {
        return false;
    }
    return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function parseCookies(cookieHeader) {
    const cookies = {};
    if (!cookieHeader || typeof cookieHeader !== 'string') {
        return cookies;
    }
    for (const pair of cookieHeader.split(';')) {
        const idx = pair.indexOf('=');
        if (idx === -1) continue;
        const name = pair.slice(0, idx).trim();
        const rawVal = pair.slice(idx + 1).trim();
        if (!name) continue;
        try {
            cookies[name] = decodeURIComponent(rawVal);
        } catch {
            cookies[name] = rawVal;
        }
    }
    return cookies;
}

function isAdminAuthenticated(req) {
    const cookies = parseCookies(req?.headers?.cookie);
    return verifyAdminToken(cookies[ADMIN_COOKIE_NAME]);
}

function shouldUseSecureCookie(req) {
    if (!req) return false;
    if (req.secure) return true;
    const forwardedProto = req.headers?.['x-forwarded-proto'];
    return typeof forwardedProto === 'string' && forwardedProto.split(',')[0].trim() === 'https';
}

function setAdminCookie(req, res) {
    const token = createAdminToken();
    const maxAgeSec = Math.floor(TOKEN_TTL_MS / 1000);
    const parts = [
        `${ADMIN_COOKIE_NAME}=${encodeURIComponent(token)}`,
        'Path=/admin',
        `Max-Age=${maxAgeSec}`,
        'HttpOnly',
        'SameSite=Lax'
    ];
    if (shouldUseSecureCookie(req)) {
        parts.push('Secure');
    }
    res.setHeader('Set-Cookie', parts.join('; '));
}

function clearAdminCookie(req, res) {
    const parts = [
        `${ADMIN_COOKIE_NAME}=`,
        'Path=/admin',
        'Max-Age=0',
        'HttpOnly',
        'SameSite=Lax'
    ];
    if (shouldUseSecureCookie(req)) {
        parts.push('Secure');
    }
    res.setHeader('Set-Cookie', parts.join('; '));
}

function sanitizeAdminRedirect(target) {
    if (typeof target !== 'string') return '/admin';
    const trimmed = target.trim();
    if (!trimmed.startsWith('/admin') || trimmed.startsWith('//') || trimmed.startsWith('/admin/login')) {
        return '/admin';
    }
    return trimmed;
}

function requireAdminAuth(req, res, next) {
    if (isAdminAuthenticated(req)) {
        return next();
    }

    const acceptsJson = req.xhr || (typeof req.headers?.accept === 'string' && req.headers.accept.includes('application/json'));
    if (acceptsJson) {
        return res.status(401).json({
            success: false,
            message: 'Phiên đăng nhập quản trị đã hết hạn. Vui lòng đăng nhập lại.'
        });
    }

    const nextTarget = req.method === 'GET' ? sanitizeAdminRedirect(req.originalUrl) : '/admin';
    const loginUrl = nextTarget !== '/admin'
        ? `/admin/login?redirect=${encodeURIComponent(nextTarget)}`
        : '/admin/login';
    return res.redirect(loginUrl);
}

module.exports = {
    ADMIN_COOKIE_NAME,
    verifyAdminPassword,
    createAdminToken,
    verifyAdminToken,
    parseCookies,
    isAdminAuthenticated,
    setAdminCookie,
    clearAdminCookie,
    sanitizeAdminRedirect,
    requireAdminAuth
};
