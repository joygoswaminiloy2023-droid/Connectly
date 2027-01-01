import { requireUser } from '@/lib/session';
import { listMeetings } from '@/lib/meetings';
import AppShell from '@/components/app-shell';
import CalendarView from '@/components/calendar-view';

export const dynamic = 'force-dynamic';

export default async function CalendarPage() {
  const user = await requireUser();
  const list = await listMeetings(user);
  return <AppShell user={user}><CalendarView meetings={list}/></AppShell>;
}