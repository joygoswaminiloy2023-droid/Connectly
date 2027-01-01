import { requireUser } from '@/lib/session';
import { db } from '@/lib/mongodb';
import AppShell from '@/components/app-shell';
import Notes from '@/components/notes';
export const dynamic = 'force-dynamic';

export default async function NotesPage() {
  const user = await requireUser();
  const rows = await db.collection('notes').find({ userId: user.id }).sort({ createdAt: -1 }).limit(500).toArray();
  const notes = rows.map(n => ({ id: String(n._id), title: n.title || '', text: n.text, source: n.source, createdAt: n.createdAt.toISOString() }));
  return <AppShell user={user}><h1 className="mb-6 text-2xl font-semibold">Important notes</h1><Notes notes={notes}/></AppShell>;
}
