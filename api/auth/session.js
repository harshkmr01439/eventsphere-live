import { getSessionFromRequest } from '../../server/authCore.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, message: 'Method not allowed' });
  }

  const session = getSessionFromRequest(req);
  if (!session) {
    return res.status(200).json({ ok: true, user: null });
  }

  return res.status(200).json({
    ok: true,
    user: {
      name: session.name,
      email: session.email,
      role: session.role,
      organiserVerified: Boolean(session.organiserVerified),
    },
  });
}
