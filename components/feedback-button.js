'use client';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

const ADMIN_MAIL = 'joygoswaminiloy2023@gmail.com';

export default function FeedbackButton() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [status, setStatus] = useState('');
  const [sending, setSending] = useState(false);
  if (path.startsWith('/meeting/')) return null; // keep call controls clear

  async function send() {
    setSending(true);
    try {
      const res = await fetch('/api/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ message: text }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setText('');
      setStatus('Thank you! Your feedback was sent.');
    } catch (e) { setStatus(e.message || 'Could not send. Please use the email link.'); }
    setSending(false);
  }

  return (
    <div className="fixed bottom-4 right-4 z-50">
      {open && <div className="mb-3 w-72 rounded-2xl border border-violet-400/40 bg-panel p-4 text-ink shadow-2xl">
        <p className="font-semibold">Your feedback</p>
        <textarea value={text} onChange={e => { setText(e.target.value); setStatus(''); }} maxLength={2000} rows={4} aria-label="Your feedback" placeholder="Tell us what you think…" className="mt-2 w-full rounded-xl border border-ink/10 bg-base p-3 text-sm"/>
        <button type="button" onClick={send} disabled={sending || !text.trim()} className="mt-2 w-full cursor-pointer rounded-xl bg-violet-500 py-2 text-sm font-semibold text-white disabled:opacity-50">{sending ? 'Sending…' : 'Send'}</button>
        <a href={`https://mail.google.com/mail/?view=cm&fs=1&to=${ADMIN_MAIL}&su=${encodeURIComponent('Connectly feedback')}&body=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" className="mt-2 block text-center text-xs text-violet-400 underline">Or send with Gmail</a>
        <p role="status" className="mt-2 text-xs">{status}</p>
      </div>}
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="ml-auto block cursor-pointer rounded-full bg-violet-500 px-5 py-3 text-sm font-semibold text-white shadow-xl">{open ? 'Close' : 'Feedback'}</button>
    </div>
  );
}

export function FeedbackInbox() {
  const [rows, setRows] = useState(null);
  useEffect(() => {
    fetch('/api/feedback').then(r => r.ok ? r.json() : Promise.reject()).then(setRows).catch(() => setRows(false));
  }, []);
  return (
    <div className="mt-8">
      <h2 className="text-xl font-bold">User feedback</h2>
      {rows === null && <p className="mt-2 text-sm text-slate-500">Loading…</p>}
      {rows === false && <p className="mt-2 text-sm text-slate-500">Could not load feedback.</p>}
      {rows?.length === 0 && <p className="mt-2 text-sm text-slate-500">No feedback yet.</p>}
      {rows && rows.map(f => <div key={f.id} className="mt-3 rounded-xl border border-ink/10 p-4">
        <p className="whitespace-pre-wrap break-words">{f.message}</p>
        <p className="mt-2 text-xs text-slate-500">{f.name} {f.email} · {new Date(f.createdAt).toLocaleString()}</p>
      </div>)}
    </div>
  );
}