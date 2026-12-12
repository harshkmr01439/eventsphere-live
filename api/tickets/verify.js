import { getSessionFromRequest, recordAudit, verifyTicketSignature } from '../../server/authCore.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, message: 'Method not allowed' });
  }

  const session = getSessionFromRequest(req);
  if (!session || session.role !== 'Organiser' || !session.organiserVerified) {
    return res.status(403).json({
      ok: false,
      message: 'Verified Organiser session required for check-in.',
    });
  }

  const { ticketId, eventId, email, sig } = req.body || {};
  if (sig) {
    const valid = verifyTicketSignature({ ticketId, eventId, email, sig });
    if (!valid) {
      recordAudit(
        'Forged QR Ticket Blocked',
        `Invalid QR signature detected for ticket ${ticketId || 'unknown'}.`,
        'danger'
      );
      return res.status(400).json({
        ok: false,
        message: 'Security Alert: QR ticket signature is invalid or tampered!',
      });
    }
  }

  recordAudit(
    'Ticket Check-In Verified',
    `Organiser ${session.email} verified check-in for ticket ${ticketId}.`,
    'success'
  );
  return res.status(200).json({ ok: true });
}
