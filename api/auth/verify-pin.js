import {
  getClientKey,
  getSessionFromRequest,
  recordAudit,
  setSessionCookie,
  verifyPinWithRateLimit,
} from '../../server/authCore.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, message: 'Method not allowed' });
  }

  const session = getSessionFromRequest(req);
  if (!session || session.role !== 'Organiser') {
    return res.status(401).json({
      ok: false,
      message: 'Organiser session required. Please log in again.',
    });
  }

  const { pin } = req.body || {};
  const clientKey = getClientKey(req, session.email);
  const pinCheck = verifyPinWithRateLimit(pin, clientKey, session.email);

  if (!pinCheck.ok) {
    return res.status(pinCheck.status).json({
      ok: false,
      message: pinCheck.message,
      retryAfter: pinCheck.retryAfter,
    });
  }

  const updatedUser = {
    name: session.name,
    email: session.email,
    role: session.role,
    organiserVerified: true,
  };

  setSessionCookie(res, updatedUser);
  recordAudit(
    'Organiser Portal Unlocked',
    `${session.email} unlocked the Organiser portal.`,
    'success'
  );

  return res.status(200).json({ ok: true, user: updatedUser });
}
