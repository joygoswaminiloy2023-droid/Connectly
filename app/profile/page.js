import { requireUser } from '@/lib/session';
import AppShell from '@/components/app-shell';
import ProfileForm from '@/components/profile-form';
export const dynamic = 'force-dynamic';

export default async function ProfilePage() {
  const user = await requireUser();
  return <AppShell user={user}><h1 className="mb-6 text-2xl font-semibold">Profile</h1><ProfileForm user={user}/></AppShell>;
}
