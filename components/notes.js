'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { When } from './meeting-list';

export default function Notes({ notes }) {
  const router = useRouter();
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  async function run(fn) { setError(''); try { await fn(); router.refresh(); } catch (e) { setError(e.message); } }
  const q = query.toLowerCase();
  const shown = notes.filter(n => `${n.title} ${n.text}`.toLowerCase().includes(q));
  return <>
    <form onSubmit={e => { e.preventDefault(); run(async () => { await api('/api/notes', 'POST', { text }); setText(''); }); }} className="flex gap-2"><input value={text} onChange={e => setText(e.target.value)} maxLength={2000} placeholder="Save something important…" className="field"/><button disabled={!text.trim()} className="rounded-xl bg-violet-500 px-5 text-sm font-semibold text-white disabled:opacity-50">Save</button></form>
    <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search notes" className="field mt-3"/>
    {error && <p role="alert" className="mt-3 text-sm text-rose-300">{error}</p>}
    <div className="mt-6 grid gap-3">{shown.length ? shown.map(n => <article key={n.id} className="glass flex justify-between gap-3 rounded-2xl p-4">
      <div className="min-w-0"><p className="whitespace-pre-wrap break-words text-sm">{n.text}</p><div className="mt-2 text-xs text-slate-500">{n.source === 'ai' ? 'Saved by AI · ' : ''}{n.title && `${n.title} · `}<When iso={n.createdAt}/></div></div>
      <button onClick={() => run(() => api(`/api/notes?id=${n.id}`, 'DELETE'))} aria-label="Delete note" title="Delete note" className="h-fit rounded-lg border border-ink/10 p-2 text-slate-400 hover:bg-ink/5"><Trash2 size={15}/></button>
    </article>) : <p className="text-sm text-slate-500">No notes found.</p>}</div>
  </>;
}
