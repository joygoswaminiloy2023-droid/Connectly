'use client';
import { Moon, Sun } from 'lucide-react';

export default function ThemeToggle() {
  function toggle() {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch {}
  }
  return <button onClick={toggle} aria-label="Switch light or dark mode" className="rounded-xl border border-ink/10 p-2.5 text-slate-400 hover:bg-ink/5"><Sun size={17} className="only-dark"/><Moon size={17} className="only-light"/></button>;
}
