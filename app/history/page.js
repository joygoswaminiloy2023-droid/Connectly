import { requireUser } from '@/lib/session';
import { listMeetings } from '@/lib/meetings';
import AppShell from '@/components/app-shell';
import MeetingList from '@/components/meeting-list';
export const dynamic = 'force-dynamic';

export default async function HistoryPage() {
  const user = await requireUser();
  return <AppShell user={user}><h1 className="mb-6 text-2xl font-semibold">Meeting history</h1><MeetingList meetings={await listMeetings(user)} empty="No meetings yet."/></AppShell>;
}
