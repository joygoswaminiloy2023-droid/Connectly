'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, FileDown } from 'lucide-react';
import { api } from '@/lib/api';
import { downloadBlob, downloadPdf } from '@/lib/pdf';

export default function Notepad({ roomId, title, className = 'h-full' }) {
  const [text, setText] = useState('');
  const [loaded, setLoaded] = useState(false);
  const [status, setStatus] = useState('Loading…');
  const pending = useRef(null);
  const timer = useRef(null);
  const queue = useRef(Promise.resolve());

  const save = useCallback(() => {
    clearTimeout(timer.current);
    const value = pending.current;
    if (value === null) return;
    pending.current = null;
    // Saves run in order, so an older one never overwrites a newer one
    queue.current = queue.current.then(async () => {
      try { await api('/api/notepad', 'PUT', { roomId, text: value }); setStatus('Saved'); }
      catch (e) { if (pending.current === null) pending.current = value; setStatus(`Not saved: ${e.message}`); }
    });
  }, [roomId]);

  useEffect(() => {
    // Typing stays disabled until the saved text arrives, so it cannot be overwritten
    api(`/api/notepad?roomId=${roomId}`).then(d => { setText(d.text); setLoaded(true); setStatus('Saved'); }).catch(e => setStatus(e.message));
    const leave = e => { if (pending.current !== null) { save(); e.preventDefault(); } };
    window.addEventListener('beforeunload', leave);
    return () => { window.removeEventListener('beforeunload', leave); save(); };
  }, [roomId, save]);

  function change(value) {
    setText(value); setStatus('Saving…');
    pending.current = value;
    clearTimeout(timer.current);
    timer.current = setTimeout(save, 800);
  }
  const button = 'inline-flex items-center gap-1.5 rounded-lg border border-ink/10 px-3 py-1.5 text-xs hover:bg-ink/5 disabled:opacity-40';
  return <div className={`flex flex-col gap-3 p-4 ${className}`}>
    <p className="text-xs text-slate-500">Private to you. Saved automatically.</p>
    <textarea value={text} onChange={e => change(e.target.value)} onBlur={save} disabled={!loaded} maxLength={20000} dir="auto" aria-label="Personal notepad" placeholder="Write your notes here…" className="field min-h-48 flex-1 resize-none leading-6"/>
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" disabled={!text} onClick={() => downloadPdf(`notes-${roomId}`, [{ text: `${title} — my notes`, size: 34, bold: true, gap: 24 }, { text }])} className={button}><FileDown size={13}/> PDF</button>
      <button type="button" disabled={!text} onClick={() => downloadBlob(new Blob([text], { type: 'text/plain;charset=utf-8' }), `notes-${roomId}.txt`)} className={button}><Download size={13}/> Text</button>
      <span role="status" className="ml-auto text-xs text-slate-500">{status}</span>
    </div>
  </div>;
}
