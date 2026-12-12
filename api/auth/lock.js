import { getSessionFromRequest, recordAudit, setSessionCookie } from '../../server/authCore.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, message: 'Method not allowed' });
  }

  const session = getSessionFromRequest(req);
  if (!session) {
    return res.status(401).json({ ok: false, message: 'No active session.' });
  }

  const lockedUser = {
    name: session.name,
    email: session.email,
    role: session.role,
    organiserVerified: false,
  };

  setSessionCookie(res, lockedUser);
  recordAudit(
    'Organiser Portal Locked',
    `${session.email} locked the Organiser portal.`,
    'info'
  );

  return res.status(200).json({ ok: true, user: lockedUser });
}
