import { requireUser } from '@/lib/session';
import { listMeetings, upcoming } from '@/lib/meetings';
import AppShell from '@/components/app-shell';
import ScheduleForm from '@/components/schedule-form';
import MeetingList from '@/components/meeting-list';
export const dynamic = 'force-dynamic';

export default async function SchedulePage() {
  const user = await requireUser();
  const list = upcoming(await listMeetings(user));
  return <AppShell user={user}><h1 className="mb-6 text-2xl font-semibold">Schedule</h1><ScheduleForm/><h2 className="mb-4 mt-10 text-xl font-semibold">Upcoming</h2><MeetingList meetings={list} empty="Nothing scheduled."/></AppShell>;
}
