import crypto from 'node:crypto';

const COOKIE_NAME = 'eventsphere_session';
const SESSION_TTL_SECONDS = 60 * 60 * 2; // 2 hours
const MAX_PIN_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 60;

const DEV_FALLBACK_SECRET = 'eventsphere-dev-hmac-secret-change-in-prod';

function getAuthSecret() {
  return process.env.AUTH_SECRET || DEV_FALLBACK_SECRET;
}

function getExpectedOrganiserPin() {
  return process.env.ORGANISER_PIN || '2050';
}

// In-memory brute-force tracker & audit log per server instance
const globalStore = globalThis.__eventsphereSecurity || {
  pinFailures: new Map(),
  auditLogs: [],
};
globalThis.__eventsphereSecurity = globalStore;

export function recordAudit(event, detail, severity = 'info') {
  globalStore.auditLogs.unshift({
    id: `sec_${Date.now().toString(36)}_${crypto.randomBytes(3).toString('hex')}`,
    event,
    detail,
    severity,
    timestamp: new Date().toISOString(),
  });
  if (globalStore.auditLogs.length > 100) {
    globalStore.auditLogs.length = 100;
  }
}

export function getAuditLogs() {
  return globalStore.auditLogs;
}

export function getClientKey(req, email = '') {
  const fwd = req.headers['x-forwarded-for'];
  const ip = Array.isArray(fwd)
    ? fwd[0]
    : (fwd || req.socket?.remoteAddress || 'local').split(',')[0].trim();
  return `${ip}:${String(email).toLowerCase()}`;
}

export function checkPinRateLimit(clientKey) {
  const entry = globalStore.pinFailures.get(clientKey);
  if (!entry) return { blocked: false, remainingAttempts: MAX_PIN_ATTEMPTS };

  const now = Date.now();
  if (entry.lockedUntil && entry.lockedUntil > now) {
    const retryAfter = Math.ceil((entry.lockedUntil - now) / 1000);
    return {
      blocked: true,
      retryAfter,
      remainingAttempts: 0,
    };
  }

  if (entry.lockedUntil && entry.lockedUntil <= now) {
    globalStore.pinFailures.delete(clientKey);
    return { blocked: false, remainingAttempts: MAX_PIN_ATTEMPTS };
  }

  return {
    blocked: false,
    remainingAttempts: Math.max(0, MAX_PIN_ATTEMPTS - entry.count),
  };
}

export function verifyPinWithRateLimit(pin, clientKey, actorEmail = 'unknown') {
  const rate = checkPinRateLimit(clientKey);
  if (rate.blocked) {
    return {
      ok: false,
      status: 429,
      retryAfter: rate.retryAfter,
      message: `Too many failed PIN attempts. Try again in ${rate.retryAfter}s.`,
    };
  }

  const expected = Buffer.from(getExpectedOrganiserPin(), 'utf8');
  const provided = Buffer.from(String(pin ?? '').trim(), 'utf8');
  const matches =
    expected.length === provided.length &&
    crypto.timingSafeEqual(expected, provided);

  if (!matches) {
    const existing = globalStore.pinFailures.get(clientKey) || { count: 0 };
    const nextCount = existing.count + 1;
    if (nextCount >= MAX_PIN_ATTEMPTS) {
      const lockedUntil = Date.now() + LOCKOUT_SECONDS * 1000;
      globalStore.pinFailures.set(clientKey, { count: nextCount, lockedUntil });
      recordAudit(
        'PIN Lockout Triggered',
        `Locked out ${actorEmail} after ${MAX_PIN_ATTEMPTS} failed Organiser PIN attempts.`,
        'danger'
      );
      return {
        ok: false,
        status: 429,
        retryAfter: LOCKOUT_SECONDS,
        message: `Too many incorrect PIN attempts. Locked out for ${LOCKOUT_SECONDS}s.`,
      };
    }

    globalStore.pinFailures.set(clientKey, { count: nextCount });
    const left = MAX_PIN_ATTEMPTS - nextCount;
    recordAudit(
      'Failed Organiser PIN',
      `Incorrect PIN entered for ${actorEmail} (${left} attempts remaining).`,
      'warning'
    );
    return {
      ok: false,
      status: 401,
      remainingAttempts: left,
      message: `Invalid Organiser Security PIN. ${left} attempt${left === 1 ? '' : 's'} left before lockout.`,
    };
  }

  globalStore.pinFailures.delete(clientKey);
  return { ok: true };
}

function base64UrlEncode(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function base64UrlDecode(str) {
  const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4));
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/') + pad;
  return Buffer.from(b64, 'base64').toString('utf8');
}

export function signSessionToken(payload) {
  const nowSec = Math.floor(Date.now() / 1000);
  const fullPayload = {
    ...payload,
    iat: nowSec,
    exp: nowSec + SESSION_TTL_SECONDS,
  };
  const body = base64UrlEncode(JSON.stringify(fullPayload));
  const sig = base64UrlEncode(
    crypto.createHmac('sha256', getAuthSecret()).update(body).digest()
  );
  return `${body}.${sig}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;

  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', getAuthSecret()).update(body).digest()
  );
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(base64UrlDecode(body));
    const nowSec = Math.floor(Date.now() / 1000);
    if (!parsed.exp || parsed.exp < nowSec) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function parseCookies(req) {
  const header = req.headers.cookie || '';
  const cookies = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx > -1) {
      const k = part.slice(0, idx).trim();
      const v = decodeURIComponent(part.slice(idx + 1).trim());
      cookies[k] = v;
    }
  }
  return cookies;
}

export function getSessionFromRequest(req) {
  const cookies = parseCookies(req);
  return verifySessionToken(cookies[COOKIE_NAME]);
}

export function setSessionCookie(res, payload) {
  const token = signSessionToken(payload);
  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'SameSite=Lax',
    'Path=/',
    `Max-Age=${SESSION_TTL_SECONDS}`,
  ];
  if (isProd) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(res) {
  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
  const parts = [
    `${COOKIE_NAME}=`,
    'HttpOnly',
    'SameSite=Lax',
    'Path=/',
    'Max-Age=0',
  ];
  if (isProd) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function signTicketPayload({ ticketId, eventId, email }) {
  const canonical = `${ticketId}|${eventId}|${String(email).toLowerCase()}`;
  return crypto
    .createHmac('sha256', getAuthSecret())
    .update(canonical)
    .digest('hex')
    .slice(0, 16)
    .toUpperCase();
}

export function verifyTicketSignature({ ticketId, eventId, email, sig }) {
  if (!sig) return false;
  const expected = signTicketPayload({ ticketId, eventId, email });
  const a = Buffer.from(String(sig).toUpperCase());
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
