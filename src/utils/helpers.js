export function generateId(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function generateTicketId() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `EVT-${code}`;
}

export function formatDate(dateStr) {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatTime(timeStr) {
  if (!timeStr) return '';
  const [h, m] = timeStr.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 || 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function formatDateTime(isoStr) {
  if (!isoStr) return '';
  const d = new Date(isoStr);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function isEventPast(event) {
  if (!event?.date) return false;
  const endTime = event.endTime || '23:59';
  const eventEnd = new Date(`${event.date}T${endTime}:00`);
  return eventEnd.getTime() < Date.now();
}

function toMinutes(timeStr) {
  const [h, m] = (timeStr || '00:00').split(':').map(Number);
  return h * 60 + m;
}

export function eventsOverlap(eventA, eventB) {
  if (!eventA || !eventB) return false;
  if (eventA.id === eventB.id) return false;
  if (eventA.date !== eventB.date) return false;
  const startA = toMinutes(eventA.startTime);
  const endA = toMinutes(eventA.endTime);
  const startB = toMinutes(eventB.startTime);
  const endB = toMinutes(eventB.endTime);
  return startA < endB && startB < endA;
}

export function getEventStats(event, registrations) {
  const eventRegs = registrations.filter((r) => r.eventId === event.id);
  const confirmedCount = eventRegs.filter(
    (r) => r.status === 'Confirmed' || r.status === 'Checked-in'
  ).length;
  const checkedInCount = eventRegs.filter((r) => r.status === 'Checked-in').length;
  const waitlistedCount = eventRegs.filter((r) => r.status === 'Waitlisted').length;
  const seatsLeft = Math.max(0, Number(event.capacity) - confirmedCount);

  return {
    confirmedCount,
    checkedInCount,
    waitlistedCount,
    seatsLeft,
    isFull: seatsLeft === 0,
  };
}

export function getWaitlistPosition(registrationId, eventId, registrations) {
  const waitlisted = registrations
    .filter((r) => r.eventId === eventId && r.status === 'Waitlisted')
    .sort((a, b) => new Date(a.registeredAt) - new Date(b.registeredAt));
  const idx = waitlisted.findIndex((r) => r.id === registrationId);
  return idx === -1 ? null : idx + 1;
}

export function exportToCsv(filename, headers, rows) {
  const escapeCell = (val) => {
    let str = String(val ?? '');
    // Prevent CSV formula injection in spreadsheet apps (Excel / Google Sheets)
    if (/^[=+\-@\t\r]/.test(str)) {
      str = `'${str}`;
    }
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const csvLines = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ];

  const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadIcsFile(event) {
  if (!event) return;
  const cleanDate = event.date.replace(/-/g, '');
  const cleanStart = (event.startTime || '09:00').replace(/:/g, '') + '00';
  const cleanEnd = (event.endTime || '17:00').replace(/:/g, '') + '00';
  const escapeIcs = (str) =>
    String(str || '')
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\n/g, '\\n');

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//EventSphere//Event Management//EN',
    'BEGIN:VEVENT',
    `UID:${event.id}@eventsphere.io`,
    `DTSTAMP:${cleanDate}T${cleanStart}`,
    `DTSTART:${cleanDate}T${cleanStart}`,
    `DTEND:${cleanDate}T${cleanEnd}`,
    `SUMMARY:${escapeIcs(event.title)}`,
    `DESCRIPTION:${escapeIcs(event.description)}`,
    `LOCATION:${escapeIcs(event.venue)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  const slug = event.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  link.setAttribute('download', `${slug}.ics`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
