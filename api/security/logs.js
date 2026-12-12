import { getAuditLogs, getSessionFromRequest } from '../../server/authCore.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, message: 'Method not allowed' });
  }

  const session = getSessionFromRequest(req);
  if (!session || session.role !== 'Organiser' || !session.organiserVerified) {
    return res.status(403).json({
      ok: false,
      message: 'Verified Organiser session required.',
    });
  }

  return res.status(200).json({ ok: true, logs: getAuditLogs() });
}
