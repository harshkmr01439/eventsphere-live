import { getSessionFromRequest, signTicketPayload } from '../../server/authCore.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, message: 'Method not allowed' });
  }

  const session = getSessionFromRequest(req);
  if (!session) {
    return res.status(401).json({ ok: false, message: 'Authentication required.' });
  }

  const { ticketId, eventId, email } = req.body || {};
  if (!ticketId || !eventId || !email) {
    return res.status(400).json({ ok: false, message: 'Missing ticket payload fields.' });
  }

  const sig = signTicketPayload({ ticketId, eventId, email });
  return res.status(200).json({ ok: true, sig });
}
