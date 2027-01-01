import { notFound } from 'next/navigation';
import Link from 'next/link';
import { requireUser } from '@/lib/session';
import { db } from '@/lib/mongodb';
import { isMember, normalizeRoomId } from '@/lib/meeting-utils';
import { meetings, publicMeeting } from '@/lib/meetings';
import AppShell from '@/components/app-shell';
import MinutesPanel from '@/components/minutes-panel';
import Notepad from '@/components/notepad';
import { BoardSvg } from '@/components/board-shapes';
import { When } from '@/components/meeting-list';
export const dynamic = 'force-dynamic';

export default async function MeetingSummary({ params }) {
  const user = await requireUser();
  const meeting = await meetings().findOne({ roomId: normalizeRoomId((await params).roomId) });
  if (!meeting || !isMember(user, meeting)) notFound();
  const m = publicMeeting(meeting, user);
  const board = await db.collection('boards').findOne({ roomId: m.roomId });
  const items = Object.values(board?.items || {}).sort((a, b) => a.at - b.at);
  return <AppShell user={user}>
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-semibold">{m.title}</h1><p className="mt-1 text-sm text-slate-500"><When iso={m.scheduledAt || m.createdAt}/> · Host: {m.hostName}{m.status === 'ended' && ' · Ended'}</p></div>{m.status !== 'ended' && <Link href={`/meeting/${m.roomId}`} className="rounded-xl bg-violet-500 px-5 py-2.5 text-sm font-semibold text-white">Join</Link>}</div>
    {m.description && <p className="mt-3 whitespace-pre-wrap text-sm text-slate-400">{m.description}</p>}
    <p className="mt-3 text-sm"><span className="text-slate-500">Attended: </span>{m.participants.join(', ') || 'Nobody yet'}</p>
    <div className="mt-6 grid gap-6 lg:grid-cols-2">
      <section><MinutesPanel roomId={m.roomId} title={m.title} defaultLanguage={user.prefs.language}/></section>
      <section><h2 className="font-semibold">My notepad</h2><Notepad roomId={m.roomId} title={m.title} className="h-72 !px-0"/><h2 className="mb-2 mt-4 font-semibold">Whiteboard</h2>{items.length ? <BoardSvg items={items} className="w-full rounded-2xl border border-ink/10"/> : <p className="text-sm text-slate-500">Nothing was drawn.</p>}</section>
    </div>
  </AppShell>;
}
