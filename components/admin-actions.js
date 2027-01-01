'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';

export default function AdminAction({ url, body, label, confirmText }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function run() {
    if (!confirm(confirmText)) return;
    setBusy(true);
    try { await api(url, 'PATCH', body); router.refresh(); } catch (e) { alert(e.message); }
    setBusy(false);
  }
  return <button onClick={run} disabled={busy} className="rounded-lg border border-ink/10 px-3 py-1.5 text-xs hover:bg-ink/5 disabled:opacity-50">{label}</button>;
}
