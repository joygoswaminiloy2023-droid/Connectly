'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';

// datetime-local needs the viewer's local time without a zone
const localInput = iso => { const d = new Date(iso); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };

// Creates a meeting, or edits one when `meeting` is given
export default function ScheduleForm({ meeting, onDone }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget, data = Object.fromEntries(new FormData(form));
    setBusy(true); setMessage(null);
    try {
      if (meeting) {
        await api(`/api/meetings/${meeting.roomId}`, 'PUT', { ...data, scheduledAt: data.scheduledAt === localInput(meeting.scheduledAt) ? meeting.scheduledAt : new Date(data.scheduledAt).toISOString() });
        router.refresh(); onDone();
        return;
      }
      // The input gives local time; send it as an absolute instant
      const { email } = await api('/api/meetings', 'POST', { ...data, scheduledAt: new Date(data.scheduledAt).toISOString(), timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone });
      form.reset(); router.refresh();
      if (email?.off) setMessage({ ok: true, text: 'Meeting scheduled. Press the envelope button below to email your invitees.' });
      else if (email?.failed) setMessage({ text: `Meeting scheduled. ${email.sent} invitation(s) sent, ${email.failed} failed. Check the server terminal.` });
      else setMessage({ ok: true, text: email ? `Meeting scheduled. ${email.sent} invitation(s) sent.` : 'Meeting scheduled.' });
    } catch (err) { setMessage({ text: err.message }); }
    setBusy(false);
  }
  return <form onSubmit={submit} className="glass grid gap-4 rounded-3xl p-6 sm:grid-cols-2">
    <label className="text-xs text-slate-400 sm:col-span-2">Title<input name="title" defaultValue={meeting?.title} required maxLength={100} className="field mt-1 text-ink"/></label>
    <label className="text-xs text-slate-400">Date and time (your time zone)<input name="scheduledAt" type="datetime-local" defaultValue={meeting ? localInput(meeting.scheduledAt) : undefined} required className="field mt-1 text-ink"/></label>
    <label className="text-xs text-slate-400">Duration<select name="durationMin" defaultValue={meeting?.durationMin || 30} className="field mt-1 text-ink">{[15, 30, 45, 60, 90, 120].map(n => <option key={n} value={n}>{n} minutes</option>)}</select></label>
    <label className="text-xs text-slate-400 sm:col-span-2">Agenda<textarea name="description" defaultValue={meeting?.description} rows={3} maxLength={1000} className="field mt-1 text-ink"/></label>
    <label className="text-xs text-slate-400 sm:col-span-2">Invite by email (comma separated)<input name="invitees" defaultValue={meeting?.invitees.join(', ')} placeholder="sam@example.com, alex@example.com" className="field mt-1 text-ink"/></label>
    <p className="text-xs text-slate-500 sm:col-span-2">Invited people see the meeting on their dashboard. Use the envelope button on the meeting to email them the link.</p>
    <div className="flex items-center gap-3 sm:col-span-2"><button disabled={busy} className="rounded-xl bg-violet-500 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-400 disabled:opacity-60">{busy ? 'Saving…' : meeting ? 'Save changes' : 'Schedule meeting'}</button>{meeting && <button type="button" onClick={onDone} className="rounded-xl border border-ink/10 px-5 py-3 text-sm hover:bg-ink/5">Close</button>}{message && <span role="status" className={`text-sm ${message.ok ? 'text-emerald-300' : 'text-rose-300'}`}>{message.text}</span>}</div>
  </form>;
}
