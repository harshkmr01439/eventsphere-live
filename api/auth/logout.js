import { clearSessionCookie, getSessionFromRequest, recordAudit } from '../../server/authCore.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, message: 'Method not allowed' });
  }

  const session = getSessionFromRequest(req);
  if (session?.email) {
    recordAudit('Logout', `${session.email} signed out.`, 'info');
  }
  clearSessionCookie(res);
  return res.status(200).json({ ok: true });
}
