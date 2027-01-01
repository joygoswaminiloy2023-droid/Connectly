'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CalendarPlus, Copy, Download, FileText, Mail, Pencil, Trash2, Video } from 'lucide-react';
import { api } from '@/lib/api';
import ScheduleForm from './schedule-form';

// Dates render in the viewer's own time zone, so server and browser text may differ
export function When({ iso }) {
  return <span suppressHydrationWarning>{new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}</span>;
}

const stamp = d => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
const ics = t => String(t).replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');

function calendar(m, origin) {
  const start = new Date(m.scheduledAt), end = new Date(start.getTime() + m.durationMin * 60000), link = `${origin}/meeting/${m.roomId}`;
  return { start, end, link };
}

export default function MeetingList({ meetings, empty, onError }) {
  const router = useRouter();
  const [copied, setCopied] = useState('');
  const [removed, setRemoved] = useState([]);
  const [editing, setEditing] = useState('');
  async function copy(id) { await navigator.clipboard.writeText(`${location.origin}/meeting/${id}`); setCopied(id); setTimeout(() => setCopied(''), 1800); }
  async function cancel(m) {
    if (!confirm(`Cancel "${m.title}"?`)) return;
    try { await api(`/api/meetings/${m.roomId}`, 'DELETE'); setRemoved(r => [...r, m.roomId]); router.refresh(); }
    catch (e) { onError ? onError(e.message) : alert(e.message); }
  }
  function download(m) {
    const { start, end, link } = calendar(m, location.origin);
    const text = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Connectly//EN', 'BEGIN:VEVENT', `UID:${m.roomId}@connectly`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`, `SUMMARY:${ics(m.title)}`, `DESCRIPTION:${ics(`${m.description}\nJoin: ${link}`)}`, `URL:${link}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type: 'text/calendar' })), download: `meeting-${m.roomId}.ics` });
    a.click(); URL.revokeObjectURL(a.href);
  }
  function google(m) {
    const { start, end, link } = calendar(m, location.origin);
    const q = new URLSearchParams({ action: 'TEMPLATE', text: m.title, dates: `${stamp(start)}/${stamp(end)}`, details: `${m.description}\nJoin: ${link}`, add: m.invitees.join(',') });
    window.open(`https://calendar.google.com/calendar/render?${q}`, '_blank', 'noopener');
  }
  // Opens a ready-written message in the user's own Gmail: no password or server setup
  function email(m) {
    const { link } = calendar(m, location.origin);
    const when = new Date(m.scheduledAt).toLocaleString('en-GB', { dateStyle: 'full', timeStyle: 'short' });
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const body = `You are invited to a meeting.\n\n${m.title}\nWhen: ${when} (${zone}), ${m.durationMin} minutes\n${m.description ? `Agenda: ${m.description}\n` : ''}\nJoin: ${link}\n\nSign in with Google to join.`;
    const q = new URLSearchParams({ view: 'cm', fs: '1', to: m.invitees.join(','), su: `Invitation: ${m.title}`, body });
    window.open(`https://mail.google.com/mail/?${q}`, '_blank', 'noopener');
  }
  const shown = meetings.filter(m => !removed.includes(m.roomId));
  const icon = 'rounded-lg border border-ink/10 p-2.5 text-slate-400 hover:bg-ink/5';
  if (!shown.length) return <div className="rounded-2xl border border-dashed border-ink/10 px-6 py-12 text-center text-sm text-slate-500"><Video size={21} className="mx-auto mb-3"/>{empty}</div>;
  return <div className="grid gap-3">{shown.map(m => editing === m.roomId ? <ScheduleForm key={m.roomId} meeting={m} onDone={() => setEditing('')}/> : <article key={m.roomId} className="glass flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
    <div className="min-w-0">
      <div className="truncate font-semibold">{m.title}{m.status === 'ended' && <span className="ml-2 rounded-full bg-ink/10 px-2 py-0.5 text-[10px] font-normal">Ended</span>}</div>
      <div className="mt-1 text-xs text-slate-500"><When iso={m.scheduledAt || m.createdAt}/>{m.scheduledAt && ` · ${m.durationMin} min`} · {m.isHost ? 'You host' : `Host: ${m.hostName}`} · {m.roomId}</div>
      {m.description && <p className="mt-1 text-xs text-slate-400">{m.description}</p>}
    </div>
    <div className="flex flex-wrap gap-2">
      {m.scheduledAt && m.status !== 'ended' && <>{m.isHost && <button onClick={() => setEditing(m.roomId)} title="Edit meeting" aria-label="Edit meeting" className={icon}><Pencil size={15}/></button>}{m.isHost && <button onClick={() => email(m)} title="Email invitation with Gmail" aria-label="Email invitation with Gmail" className={icon}><Mail size={15}/></button>}<button onClick={() => google(m)} title="Add to Google Calendar" aria-label="Add to Google Calendar" className={icon}><CalendarPlus size={15}/></button><button onClick={() => download(m)} title="Download calendar file" aria-label="Download calendar file" className={icon}><Download size={15}/></button></>}
      <button onClick={() => copy(m.roomId)} title="Copy invite link" aria-label="Copy invite link" className={icon}>{copied === m.roomId ? '✓' : <Copy size={15}/>}</button>
      {m.isHost && !m.participants.length && <button onClick={() => cancel(m)} title="Cancel meeting" aria-label="Cancel meeting" className={icon}><Trash2 size={15}/></button>}
      {m.participants.length > 0 && <Link href={`/meetings/${m.roomId}`} title="Minutes and details" aria-label="Minutes and details" className={icon}><FileText size={15}/></Link>}
      {m.status !== 'ended' && <Link href={`/meeting/${m.roomId}`} className="rounded-lg bg-violet-500 px-4 py-2.5 text-xs font-semibold text-white hover:bg-violet-400">Join</Link>}
    </div>
  </article>)}</div>;
}
