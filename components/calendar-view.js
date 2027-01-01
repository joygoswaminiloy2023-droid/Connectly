'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import InstallButtons from '@/components/install-buttons';

export default function CalendarView({ meetings }) {
  const [month, setMonth] = useState(null);
  const [day, setDay] = useState('');

  // Set after mount so dates use this computer's time zone, not the server's
  useEffect(() => {
    const now = new Date();
    setMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setDay(now.toDateString());
  }, []);
  if (!month) return null;

  const y = month.getFullYear(), m = month.getMonth();
  const days = Array.from({ length: 42 }, (_, i) => new Date(y, m, i + 1 - month.getDay()));
  const on = d => meetings.filter(x => x.scheduledAt && new Date(x.scheduledAt).toDateString() === d)
    .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
  const button = 'rounded-xl border border-ink/10 px-4 py-2 text-sm hover:bg-ink/5';

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <button className={button} onClick={() => setMonth(new Date(y, m - 1, 1))} aria-label="Previous month">‹</button>
        <h1 className="text-2xl font-bold">{month.toLocaleDateString('en', { month: 'long', year: 'numeric' })}</h1>
        <button className={button} onClick={() => setMonth(new Date(y, m + 1, 1))} aria-label="Next month">›</button>
        <Link href="/schedule" className="ml-auto rounded-xl bg-violet-500 px-4 py-2 text-sm font-semibold text-white">Schedule meeting</Link>
      </div>
      <div className="mt-5 grid grid-cols-7 gap-1 text-center text-xs text-slate-500">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => <div key={d}>{d}</div>)}
        {days.map(d => {
          const key = d.toDateString(), count = on(key).length;
          return (
            <button key={key} onClick={() => setDay(key)} className={`min-h-16 rounded-xl border p-2 text-left ${day === key ? 'border-violet-400 bg-violet-500/10' : 'border-ink/10'} ${d.getMonth() === m ? 'text-ink' : 'opacity-40'}`}>
              {d.getDate()}
              {count > 0 && <span className="mt-1 block rounded bg-violet-500 px-1 text-[10px] text-white">{count}</span>}
            </button>
          );
        })}
      </div>
      <h2 className="mt-6 font-semibold">{day}</h2>
      {on(day).length === 0 && <p className="mt-2 text-sm text-slate-500">Nothing planned.</p>}
      {on(day).map(x => (
        <Link key={x.roomId} href={`/meeting/${x.roomId}`} className="mt-2 block rounded-xl border border-ink/10 p-4 hover:border-violet-400">
          <span className="font-semibold">{x.title}</span>
          <span className="ml-2 text-sm text-slate-500">{new Date(x.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
        </Link>
      ))}
      <InstallButtons className="mt-8"/>
    </div>
  );
}
