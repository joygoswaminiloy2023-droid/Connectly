import { requireUser } from '@/lib/session';
import { db } from '@/lib/mongodb';
import { listMeetings, upcoming } from '@/lib/meetings';
import AppShell from '@/components/app-shell';
import Dashboard from '@/components/dashboard';
export const dynamic = 'force-dynamic';

export default async function DashboardPage() {
  const user = await requireUser();
  const [list, notes] = await Promise.all([listMeetings(user), db.collection('notes').countDocuments({ userId: user.id })]);
  const soon = upcoming(list);
  const stats = [['Hosted', list.filter(m => m.isHost).length], ['Joined as guest', list.filter(m => !m.isHost && m.participants.length).length], ['Upcoming', soon.length], ['Saved notes', notes]];
  const waiting = new Set(soon.map(m => m.roomId));
  return <AppShell user={user}><Dashboard user={user} stats={stats} upcoming={soon.slice(0, 3)} recent={list.filter(m => !waiting.has(m.roomId)).slice(0, 5)}/></AppShell>;
}
