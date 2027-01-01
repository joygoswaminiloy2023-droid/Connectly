import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/session';
import { db } from '@/lib/mongodb';
import { aiProvider } from '@/lib/ai';
import AppShell from '@/components/app-shell';
import Avatar from '@/components/avatar';
import AdminAction from '@/components/admin-actions';
import { When } from '@/components/meeting-list';
export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const user = await requireUser();
  if (!user.isAdmin) notFound();
  const count = (name, q = {}) => db.collection(name).countDocuments(q);
  const since = new Date(Date.now() - 13 * 86400000); since.setUTCHours(0, 0, 0, 0);
  const [users, totalUsers, meetings, totalMeetings, openMeetings, minutes, lines, blocked, perDay] = await Promise.all([
    db.collection('user').find().sort({ createdAt: -1 }).limit(100).toArray(),
    count('user'),
    db.collection('meetings').find().sort({ createdAt: -1 }).limit(50).toArray(),
    count('meetings'), count('meetings', { status: { $ne: 'ended' } }), count('minutes'), count('transcripts'),
    db.collection('profiles').find({ blocked: true }).toArray(),
    db.collection('meetings').aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, n: { $sum: 1 } } }]).toArray(),
  ]);
  const blockedIds = new Set(blocked.map(p => p.userId));
  const days = Array.from({ length: 14 }, (_, i) => new Date(since.getTime() + i * 86400000).toISOString().slice(0, 10));
  const counts = days.map(d => perDay.find(p => p._id === d)?.n || 0), max = Math.max(1, ...counts);
  const stats = [['Users', totalUsers], ['Meetings', totalMeetings], ['Not ended', openMeetings], ['Blocked users', blocked.length], ['Transcript lines', lines], ['Minutes written', minutes], ['AI service', aiProvider() || 'Off']];
  return <AppShell user={user}>
    <h1 className="text-2xl font-semibold">Admin dashboard</h1>
    <p className="mt-1 text-sm text-slate-500">Accounts and rooms only. Transcripts, minutes and notes stay private to participants.</p>
    <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">{stats.map(([l, v]) => <div key={l} className="glass rounded-2xl p-4"><div className="text-2xl font-semibold capitalize">{v}</div><div className="text-xs text-slate-500">{l}</div></div>)}</div>
    <div className="glass mt-5 rounded-2xl p-5"><h2 className="text-sm font-semibold">Meetings created, last 14 days (UTC)</h2><div className="mt-4 flex h-36 items-end gap-1.5">{days.map((d, i) => <div key={d} title={`${d}: ${counts[i]}`} className="flex h-full flex-1 flex-col items-center justify-end gap-1"><span className="text-[10px] text-slate-500">{counts[i] || ''}</span><span className="w-full rounded-t bg-violet-500" style={{ height: `${(counts[i] / max) * 75}%`, minHeight: 2 }}/><span className="text-[10px] text-slate-500">{d.slice(8)}</span></div>)}</div></div>
    <h2 className="mb-3 mt-8 text-xl font-semibold">Users</h2>
    <div className="glass overflow-x-auto rounded-2xl"><table className="w-full text-left text-sm"><thead className="text-xs text-slate-500"><tr><th className="p-3">User</th><th>Joined</th><th>Status</th><th/></tr></thead><tbody>{users.map(u => { const id = String(u._id), off = blockedIds.has(id); return <tr key={id} className="border-t border-ink/10"><td className="p-3"><div className="flex items-center gap-3"><Avatar user={{ name: u.name, email: u.email, image: u.image }} size={32}/><div><div>{u.name}</div><div className="text-xs text-slate-500">{u.email}</div></div></div></td><td className="whitespace-nowrap pr-3 text-xs">{u.createdAt && <When iso={u.createdAt.toISOString()}/>}</td><td className={off ? 'text-rose-300' : 'text-emerald-300'}>{off ? 'Blocked' : 'Active'}</td><td className="p-3 text-right">{id !== user.id && <AdminAction url="/api/admin" body={{ userId: id, blocked: !off }} label={off ? 'Unblock' : 'Block'} confirmText={`${off ? 'Unblock' : 'Block'} ${u.email}?`}/>}</td></tr>; })}</tbody></table></div>
    <h2 className="mb-3 mt-8 text-xl font-semibold">Meetings</h2>
    <div className="glass overflow-x-auto rounded-2xl"><table className="w-full text-left text-sm"><thead className="text-xs text-slate-500"><tr><th className="p-3">Title</th><th>Host</th><th>People</th><th>Created</th><th/></tr></thead><tbody>{meetings.map(m => <tr key={m.roomId} className="border-t border-ink/10"><td className="p-3"><div>{m.title}</div><div className="text-xs text-slate-500">{m.roomId}</div></td><td className="pr-3">{m.hostName}</td><td>{m.participants?.length || 0}</td><td className="whitespace-nowrap pr-3 text-xs"><When iso={m.createdAt.toISOString()}/></td><td className="p-3 text-right">{m.status === 'ended' ? <span className="text-xs text-slate-500">Ended</span> : <AdminAction url={`/api/meetings/${m.roomId}`} label="End" confirmText={`End "${m.title}" for everyone?`}/>}</td></tr>)}</tbody></table></div>
  </AppShell>;
}
