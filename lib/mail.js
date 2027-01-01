import nodemailer from 'nodemailer';

export const mailConfigured = () => Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);

const stamp = d => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
const ics = t => String(t).replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');

// One message per invitee, so they do not see each other's addresses
export async function sendInvites(meeting, host, timeZone) {
  const port = Number(process.env.SMTP_PORT) || 465;
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com', port, secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000,
  });
  const link = `${(process.env.BETTER_AUTH_URL || 'http://localhost:3000').replace(/\/$/, '')}/meeting/${meeting.roomId}`;
  const format = zone => new Intl.DateTimeFormat('en-GB', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: zone, timeZoneName: 'short' }).format(meeting.scheduledAt);
  let when;
  try { when = format(timeZone || 'UTC'); } catch { when = format('UTC'); }
  const end = new Date(meeting.scheduledAt.getTime() + meeting.durationMin * 60000);
  const event = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Connectly//EN', 'BEGIN:VEVENT', `UID:${meeting.roomId}@connectly`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(meeting.scheduledAt)}`, `DTEND:${stamp(end)}`, `SUMMARY:${ics(meeting.title)}`, `DESCRIPTION:${ics(`Join: ${link}`)}`, `URL:${link}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const text = `${host.name || host.email} invited you to a meeting.

${meeting.title}
When: ${when} (${meeting.durationMin} minutes)
${meeting.description ? `Agenda: ${meeting.description}\n` : ''}
Join: ${link}

Sign in with Google to join.`;
  const results = await Promise.allSettled(meeting.invitees.map(to => transport.sendMail({
    from: { name: 'Connectly', address: process.env.SMTP_FROM || process.env.SMTP_USER },
    replyTo: host.email, to, subject: `Invitation: ${meeting.title}`, text,
    attachments: [{ filename: 'invite.ics', content: event, contentType: 'text/calendar' }],
  })));
  results.filter(r => r.status === 'rejected').forEach(r => console.error('Invite email failed:', r.reason.message));
  const sent = results.filter(r => r.status === 'fulfilled').length;
  return { sent, failed: results.length - sent };
}
