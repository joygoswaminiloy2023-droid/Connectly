'use client';
import { FeedbackInbox } from '@/components/feedback-button';
import InstallButtons from '@/components/install-buttons';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { CalendarCheck, CalendarDays, Clock3, LayoutDashboard, LogOut, NotebookPen, Shield, User, Video } from 'lucide-react';
import ThemeToggle from './theme-toggle';
import Avatar from './avatar';
import { authClient } from '@/lib/auth-client';

const links = [['/dashboard', 'Overview', LayoutDashboard], ['/schedule', 'Schedule', CalendarDays], ['/history', 'History', Clock3], ['/notes', 'Notes', NotebookPen], ['/profile', 'Profile', User]];

export default function AppShell({ user, children }) {
  const router = useRouter();
  const path = usePathname();
  links.some(l => l[0] === '/calendar') || links.splice(1, 0, ['/calendar', 'Calendar', CalendarCheck]);
  const nav = user.isAdmin ? [...links, ['/admin', 'Admin', Shield]] : links;
  const current = nav.find(([href]) => path.startsWith(href));
  async function logout() { await authClient.signOut(); router.push('/'); router.refresh(); }
  const item = ([href, label, Icon]) => <Link key={href} href={href} aria-current={path.startsWith(href) ? 'page' : undefined} className={`flex shrink-0 items-center gap-3 rounded-xl px-4 py-2.5 text-sm ${path.startsWith(href) ? 'bg-violet-500/10 font-semibold text-violet-300' : 'text-slate-400 hover:bg-ink/5'}`}><Icon size={17}/>{label}</Link>;
  const logo = <Link href="/" className="flex items-center gap-3 text-xl font-bold"><span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-500 text-white"><Video size={20}/></span>connectly<span className="-ml-3 text-violet-300">.</span></Link>;
  return <main className="min-h-screen bg-base">
    <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-ink/[.06] bg-panel p-6 lg:block">{logo}<nav className="mt-10 grid gap-1">{nav.map(item)}</nav></aside>
    <section className="lg:pl-64">
      <header className="flex items-center justify-between gap-3 border-b border-ink/[.06] px-5 py-4 sm:px-8">
        <div className="lg:hidden">{logo}</div>
        <div className="hidden text-sm text-slate-500 lg:block">Workspace <span className="mx-2">/</span><span className="text-ink">{current?.[1] || 'Meeting'}</span></div>
        <div className="flex items-center gap-3">
          <Link href="/profile" title="Your profile" className="flex items-center gap-3"><span className="hidden text-right sm:block"><span className="block text-sm font-semibold">{user.name || 'Welcome'}</span><span className="block text-xs text-slate-500">{user.email}</span></span><Avatar user={user}/></Link>
          <ThemeToggle/>
          <button onClick={logout} title="Sign out" aria-label="Sign out" className="rounded-xl border border-ink/10 p-2.5 text-slate-400 hover:bg-ink/5"><LogOut size={17}/></button>
        </div>
      </header>
      <nav className="flex gap-1 overflow-x-auto border-b border-ink/[.06] px-3 py-2 lg:hidden">{nav.map(item)}</nav>
      <div className="mx-auto max-w-6xl p-5 sm:p-8">
        {path === '/dashboard' && <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-violet-400/40 bg-violet-500/10 p-5">
          <div>
            <span className="rounded-full bg-violet-500 px-2.5 py-1 text-xs font-bold text-white">NEW</span>
            <p className="mt-2 font-semibold">Never miss a meeting</p>
            <p className="text-sm text-slate-400">Get the calendar extension for reminders, and a PC shortcut to open Connectly in one click.</p>
          </div>
          <InstallButtons/>
        </div>}
        {children}{path === '/admin' && <FeedbackInbox/>}</div>
      <footer className="border-t border-ink/[.06] px-5 py-6 text-center text-xs text-slate-500">
        <InstallButtons className="mb-4"/>
        Developed by <span className="font-semibold text-violet-400">Joy Goswami Niloy</span>
      </footer>
    </section>
  </main>;
}