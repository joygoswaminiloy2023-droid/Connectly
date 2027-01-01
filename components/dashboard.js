'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { DoorOpen, Plus } from 'lucide-react';
import MeetingList from './meeting-list';
import { api } from '@/lib/api';

export default function Dashboard({ user, stats, upcoming, recent }) {
  const router = useRouter();
  const [title, setTitle] = useState('Quick team sync');
  const [roomCode, setRoomCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  async function go(method, body) {
    setLoading(true); setError('');
    try { const d = await api('/api/meetings', method, body); router.push(`/meeting/${d.meeting.roomId}`); }
    catch (e) { setError(e.message); setLoading(false); }
  }
  const section = (heading, href, link, list, empty) => <div className="mt-10"><div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-semibold">{heading}</h2><Link href={href} className="text-sm text-violet-300">{link}</Link></div><MeetingList meetings={list} empty={empty} onError={setError}/></div>;
  return <div className="rise">
    <div><h1 className="text-3xl font-semibold tracking-tight">Good to see you, {(user.name || 'there').split(' ')[0]}.</h1><p className="mt-2 text-sm text-slate-400">What would you like to do today?</p></div>
    <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">{stats.map(([label, value]) => <div key={label} className="glass rounded-2xl p-4"><div className="text-2xl font-semibold">{value}</div><div className="text-xs text-slate-500">{label}</div></div>)}</div>
    <div className="mt-5 grid gap-5 xl:grid-cols-[1.15fr_.85fr]">
      <article className="rounded-3xl bg-gradient-to-br from-violet-600 to-indigo-800 p-7 text-white"><h2 className="text-2xl font-semibold">Start a meeting now</h2><p className="mt-2 text-sm text-violet-100/80">Create a secure room and invite your people.</p><form onSubmit={e => { e.preventDefault(); go('POST', { title }); }} className="mt-5 flex flex-col gap-2 sm:flex-row"><input value={title} onChange={e => setTitle(e.target.value)} maxLength={100} aria-label="Meeting name" className="min-w-0 flex-1 rounded-xl border border-white/20 bg-black/15 px-4 py-3 text-sm text-white outline-none focus:border-white/60"/><button disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-violet-700 hover:bg-violet-50 disabled:opacity-60"><Plus size={17}/> {loading ? 'Starting…' : 'New meeting'}</button></form></article>
      <article className="glass rounded-3xl p-7"><h2 className="flex items-center gap-2 font-semibold"><DoorOpen size={18}/> Join a meeting</h2><form onSubmit={e => { e.preventDefault(); go('PATCH', { roomId: roomCode }); }} className="mt-5"><label className="mb-2 block text-xs text-slate-400" htmlFor="join-room">Meeting ID</label><div className="flex gap-2"><input id="join-room" value={roomCode} onChange={e => setRoomCode(e.target.value.toUpperCase())} placeholder="e.g. 8F2A9B1C" className="field min-w-0 flex-1 uppercase tracking-widest"/><button disabled={loading || !roomCode.trim()} className="rounded-xl bg-ink/10 px-4 text-sm font-semibold hover:bg-ink/15 disabled:opacity-40">Join</button></div></form></article>
    </div>
    {error && <div role="alert" className="mt-5 rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-300">{error}</div>}
    {section('Upcoming', '/schedule', 'Schedule a meeting', upcoming, 'Nothing scheduled.')}
    {section('Recent meetings', '/history', 'See all', recent, 'No meetings yet. Create your first one above.')}
  </div>;
}
