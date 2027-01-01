'use client';
import { useState } from 'react';
import { api } from '@/lib/api';
import { AVATAR_GROUPS } from '@/lib/covers';

// Wide picture, cropped in the browser before upload
async function toWide(file) {
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error('Use a JPG or PNG image.'); });
  const canvas = Object.assign(document.createElement('canvas'), { width: 960, height: 540 });
  const scale = Math.max(960 / bitmap.width, 540 / bitmap.height);
  const g = canvas.getContext('2d');
  g.fillStyle = '#111827'; g.fillRect(0, 0, 960, 540);
  g.drawImage(bitmap, (960 - bitmap.width * scale) / 2, (540 - bitmap.height * scale) / 2, bitmap.width * scale, bitmap.height * scale);
  return canvas.toDataURL('image/jpeg', 0.8);
}

// Chooses what others see when your camera is off. Saved as soon as you click.
export default function CoverPicker({ value, onChange }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function run(job) {
    setBusy(true); setMessage('');
    try { onChange(await job()); setMessage('Saved.'); } catch (e) { setMessage(e.message); }
    setBusy(false);
  }
  const choose = cover => run(async () => { await api('/api/profile', 'PATCH', { cover }); return cover; });
  const upload = file => run(async () => (await api('/api/avatar', 'POST', { photo: await toWide(file), kind: 'cover' })).url);
  const tile = on => `overflow-hidden rounded-xl border-2 ${on ? 'border-violet-500' : 'border-transparent'}`;
  const button = 'rounded-lg border border-ink/10 px-3 py-1.5 text-xs font-semibold hover:bg-ink/5';
  return <div className="space-y-3">
    <div className="flex flex-wrap gap-2">
      <button type="button" disabled={busy} onClick={() => choose('')} aria-pressed={!value} className={`${button} ${!value ? '!border-violet-500' : ''}`}>Use my profile photo</button>
      <label className={`${button} cursor-pointer`}>Upload cover image<input type="file" accept="image/*" disabled={busy} className="sr-only" onChange={e => { const file = e.target.files[0]; e.target.value = ''; if (file) upload(file); }}/></label>
    </div>
    {value?.startsWith('/api/avatar') && <img src={value} alt="Your cover image" className="w-full max-w-xs rounded-xl border-2 border-violet-500"/>}
    {AVATAR_GROUPS.map(([group, list]) => <div key={group}><div className="mb-1 text-xs text-slate-400">{group}</div><div className="grid grid-cols-6 gap-1.5" style={{ maxWidth: 360 }}>{list.map(([id, [label, url]]) => <button key={id} type="button" disabled={busy} title={label} aria-label={label} aria-pressed={value === `a:${id}`} onClick={() => choose(`a:${id}`)} className={tile(value === `a:${id}`)}><img src={url} alt="" className="w-full"/></button>)}</div></div>)}
    {message && <p role="status" className="text-xs text-slate-500">{message}</p>}
  </div>;
}
