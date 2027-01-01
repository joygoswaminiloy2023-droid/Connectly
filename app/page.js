import InstallButtons from '@/components/install-buttons';
import Link from 'next/link';
import Avatar from '@/components/avatar';
import { getCurrentUser } from '@/lib/session';
import ThemeToggle from '@/components/theme-toggle';
import { ArrowRight, AudioLines, MonitorUp, ShieldCheck, Users, Video, Zap } from 'lucide-react';

const features = [
  { icon: Video, title: 'HD video meetings', desc: 'Clear, real-time conversations with adaptive quality.' },
  { icon: MonitorUp, title: 'Share your screen', desc: 'Present a tab, window, or your entire screen.' },
  { icon: AudioLines, title: 'Crystal-clear audio', desc: 'Choose your devices and stay in control.' },
  { icon: Users, title: 'Meet as a team', desc: 'Invite people with a simple, shareable room link.' },
  { icon: ShieldCheck, title: 'Private by design', desc: 'Room access is checked before a participant receives a media token.' },
  { icon: Zap, title: 'Quick to start', desc: 'Create a room and get everyone together in seconds.' },
];

const people = ['Nil', 'Jubu', 'Tutul', 'Maria', 'Araf', 'Ornob'];

export default async function Home() {
  // The landing page must still load if the database is unreachable
  const user = await getCurrentUser().catch(() => null);
  return <main className="min-h-screen overflow-hidden">
    <div className="absolute inset-0 -z-10 grid-glow opacity-40" />
    <div className="absolute inset-x-0 top-0 -z-10 h-[600px] bg-[radial-gradient(ellipse_at_top,rgb(124_58_237/.22),transparent_70%)]" />
    <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
      <Link href="/" className="flex items-center gap-3 text-xl font-bold tracking-tight"><span className="grid h-10 w-10 place-items-center rounded-2xl bg-violet-500 shadow-lg shadow-violet-500/30 text-white"><Video size={21}/></span>connectly<span className="text-violet-300">.</span></Link>
      <nav className="hidden items-center gap-8 text-sm text-slate-400 md:flex"><a href="#features" className="hover:text-ink">Features</a><a href="#how" className="hover:text-ink">How it works</a><span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-emerald-300">Free to get started</span></nav>
      <div className="flex items-center gap-2"><ThemeToggle/>{user ? <><Link href="/dashboard" className="rounded-xl border border-ink/10 px-4 py-2.5 text-sm font-semibold hover:bg-ink/5">Dashboard</Link><Link href="/profile" title="Your profile"><Avatar user={user}/></Link></> : <Link href="/sign-in" className="rounded-xl border border-ink/10 px-4 py-2.5 text-sm font-semibold hover:bg-ink/5">Sign in</Link>}</div>
    </header>

    <section className="mx-auto grid max-w-7xl items-center gap-14 px-6 pb-24 pt-16 lg:grid-cols-[1.05fr_.95fr] lg:px-10 lg:pt-24">
      <div className="rise">
        <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-400/10 px-4 py-2 text-xs font-semibold text-violet-200"><span className="h-2 w-2 rounded-full bg-emerald-400"/> YOUR SPACE TO CONNECT</div>
        <h1 className="max-w-3xl text-5xl font-semibold leading-[1.08] tracking-tight sm:text-6xl lg:text-7xl">Great conversations <span className="gradient-text">start here.</span></h1>
        <p className="mt-7 max-w-xl text-lg leading-8 text-slate-400">Video meetings that feel effortless. Bring your team, class, or community together with one simple link.</p>
        <div className="mt-10 flex flex-wrap gap-3"><Link href="/dashboard" className="inline-flex items-center gap-2 rounded-xl bg-violet-500 px-6 py-3.5 font-semibold shadow-xl shadow-violet-500/20 transition hover:-translate-y-0.5 hover:bg-violet-400 text-white">Start a meeting <ArrowRight size={18}/></Link><Link href="/dashboard?join=1" className="rounded-xl border border-ink/10 bg-ink/[.04] px-6 py-3.5 font-semibold hover:bg-ink/[.08]">Join a meeting</Link></div>
        <InstallButtons className="mt-4 [&>div]:justify-start"/>
        <div className="mt-9 flex items-center gap-4 text-xs text-slate-500"><div className="flex -space-x-2"><span className="grid h-8 w-8 place-items-center rounded-full border-2 border-base bg-violet-500 text-white">J</span><span className="grid h-8 w-8 place-items-center rounded-full border-2 border-base bg-cyan-600 text-white">A</span><span className="grid h-8 w-8 place-items-center rounded-full border-2 border-base bg-pink-600 text-white">M</span></div><span>Made for teams, friends, and classrooms</span></div>
      </div>
      <div className="relative mx-auto w-full max-w-xl">
        <div className="absolute -inset-8 bg-[radial-gradient(closest-side,rgb(139_92_246/.22),transparent)]"/>
        <div className="glass relative rounded-[28px] p-3 shadow-2xl shadow-black/40">
          <div className="flex items-center justify-between px-3 py-3"><div className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-emerald-400"/><span className="text-xs text-slate-400">Product sync · 24:18</span></div><span className="text-xs text-slate-500">● ● ●</span></div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {people.map((name, i) => (
              <div key={name} className="relative aspect-square overflow-hidden rounded-2xl bg-slate-900 text-white">
                <img src={`/tiles/${i + 1}.webp`} alt={`Cartoon avatar of ${name}`} className="tile-breathe h-full w-full object-cover" style={{ animationDelay: `${i * -1.3}s` }} />
                <span className="tile-speaking pointer-events-none absolute inset-0 rounded-2xl ring-[3px] ring-inset ring-emerald-400" style={{ animationDelay: `${i * 2}s` }} />
                <span className="absolute bottom-2 left-2 rounded-lg bg-black/45 px-2 py-1 text-xs">{name}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-center gap-3 rounded-2xl bg-panel p-3"><span className="rounded-xl bg-ink/10 p-3"><AudioLines size={17}/></span><span className="rounded-xl bg-ink/10 p-3"><Video size={17}/></span><span className="rounded-xl bg-violet-500 p-3 text-white"><MonitorUp size={17}/></span><span className="rounded-xl bg-rose-500 px-5 py-3 text-xs font-semibold text-white">Leave</span></div>
        </div>
        <div className="glass absolute -right-5 -top-6 hidden rounded-2xl px-4 py-3 shadow-xl sm:block"><div className="text-xs text-slate-400">Connection</div><div className="mt-1 flex items-center gap-2 text-sm font-semibold"><span className="h-2 w-2 rounded-full bg-emerald-400"/> Excellent</div></div>
      </div>
    </section>

    <section id="features" className="border-y border-ink/[.06] bg-white/[.015] px-6 py-24"><div className="mx-auto max-w-7xl"><div className="max-w-2xl"><p className="text-sm font-semibold uppercase tracking-[.2em] text-violet-300">Everything you need</p><h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">Less setup. More <span className="gradient-text">connection.</span></h2><p className="mt-4 text-slate-400">A focused meeting experience with the essentials built in.</p></div><div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{features.map(({icon:Icon,title,desc})=> <Link href="/dashboard" key={title} className="block cursor-pointer transition hover:-translate-y-1 hover:border-violet-400/50 glass rounded-2xl p-6 transition hover:-translate-y-1 hover:border-violet-400/30"><div className="mb-5 grid h-11 w-11 place-items-center rounded-xl bg-violet-500/15 text-violet-300"><Icon size={21}/></div><h3 className="font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-400">{desc}</p></Link>)}</div></div></section>
    <section id="how" className="mx-auto max-w-7xl px-6 py-24 lg:px-10"><div className="grid gap-10 md:grid-cols-3">{[['01','Create','Start an instant room from your dashboard.'],['02','Invite','Copy your meeting link and share it with anyone.'],['03','Connect','Join the conversation with video, audio, and screen sharing.']].map(([n,t,d])=><Link href="/dashboard" key={n} className="block cursor-pointer border-t border-ink/10 pt-5 transition hover:border-violet-400"><div className="text-sm text-violet-300">{n}</div><h3 className="mt-4 text-2xl font-semibold">{t}</h3><p className="mt-2 leading-7 text-slate-400">{d}</p></Link>)}</div></section>
    <footer className="border-t border-ink/[.06] px-6 py-8 text-center text-xs text-slate-500">© {new Date().getFullYear()} Connectly. Made for better conversations.<p className="mt-2">Developed by <span className="font-semibold text-violet-400">Joy Goswami Niloy</span></p></footer>
  </main>;
}