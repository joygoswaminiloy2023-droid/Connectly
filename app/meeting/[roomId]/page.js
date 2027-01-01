import { requireUser } from '@/lib/session';
import MeetingRoom from '@/components/meeting-room';
export const dynamic = 'force-dynamic';
export default async function MeetingPage({ params }) {
  const user = await requireUser();
  const { roomId } = await params;
  return <MeetingRoom roomId={roomId} user={user}/>;
}
