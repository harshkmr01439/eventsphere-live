import {
  getClientKey,
  recordAudit,
  setSessionCookie,
  verifyPinWithRateLimit,
} from '../../server/authCore.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, message: 'Method not allowed' });
  }

  const { name, email, role, pin } = req.body || {};
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanRole = role === 'Organiser' ? 'Organiser' : 'Participant';

  if (!cleanName || !cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({
      ok: false,
      message: 'Valid name and email are required.',
    });
  }

  if (cleanRole === 'Organiser') {
    const clientKey = getClientKey(req, cleanEmail);
    const pinCheck = verifyPinWithRateLimit(pin, clientKey, cleanEmail);
    if (!pinCheck.ok) {
      return res.status(pinCheck.status).json({
        ok: false,
        message: pinCheck.message,
        retryAfter: pinCheck.retryAfter,
      });
    }
    recordAudit(
      'Organiser Login',
      `${cleanName} (${cleanEmail}) authenticated into Organiser portal.`,
      'success'
    );
  } else {
    recordAudit(
      'Participant Login',
      `${cleanName} (${cleanEmail}) signed in as Participant.`,
      'info'
    );
  }

  const user = {
    name: cleanName,
    email: cleanEmail,
    role: cleanRole,
    organiserVerified: cleanRole === 'Organiser',
  };

  setSessionCookie(res, user);
  return res.status(200).json({ ok: true, user });
}
