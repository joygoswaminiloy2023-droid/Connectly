'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { authClient } from '@/lib/auth-client';
import { LANGUAGES } from '@/lib/languages';
import Avatar from './avatar';
import CoverPicker from './cover-picker';

// Crops to a square and shrinks in the browser, so large camera photos work
async function toSquare(file) {
  const bitmap = await createImageBitmap(file).catch(() => { throw new Error('That file is not an image this browser can read. Use JPG or PNG.'); });
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = Object.assign(document.createElement('canvas'), { width: 320, height: 320 });
  const context = canvas.getContext('2d');
  context.fillStyle = '#ffffff'; context.fillRect(0, 0, 320, 320);
  context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, 320, 320);
  return canvas.toDataURL('image/jpeg', 0.85);
}

export default function ProfileForm({ user }) {
  const router = useRouter();
  const [name, setName] = useState(user.name);
  const [image, setImage] = useState(user.image);
  const [language, setLanguage] = useState(user.prefs.language);
  const [aiDefault, setAiDefault] = useState(user.prefs.aiDefault);
  const [message, setMessage] = useState(null);
  const [busy, setBusy] = useState(false);
  const [cover, setCover] = useState(user.prefs.cover);
  // A new photo is saved as soon as it is chosen
  async function changePhoto(file) {
    setBusy(true); setMessage(null);
    try {
      const url = file ? (await api('/api/avatar', 'POST', { photo: await toSquare(file) })).url : '';
      const { error } = await authClient.updateUser({ image: url });
      if (error) throw new Error(error.message);
      setImage(url); setMessage({ ok: true, text: file ? 'Photo updated.' : 'Photo removed.' }); router.refresh();
    } catch (err) { setMessage({ text: err.message }); }
    setBusy(false);
  }
  async function save(e) {
    e.preventDefault(); setBusy(true); setMessage(null);
    try {
      const { error } = await authClient.updateUser({ name: name.trim() });
      if (error) throw new Error(error.message);
      await api('/api/profile', 'PATCH', { language, aiDefault });
      setMessage({ ok: true, text: 'Saved.' }); router.refresh();
    } catch (err) { setMessage({ text: err.message }); }
    setBusy(false);
  }
  return <form onSubmit={save} className="glass grid max-w-2xl gap-4 rounded-3xl p-6">
    <div className="flex items-center gap-4"><Avatar user={{ ...user, name, image }} size={80}/><div><div className="font-semibold">{name}</div><div className="text-sm text-slate-500">{user.email}</div><span className="mt-2 flex flex-wrap gap-2"><label className="cursor-pointer rounded-lg border border-ink/10 px-3 py-1.5 text-xs font-semibold hover:bg-ink/5 focus-within:border-violet-400">{image ? 'Change photo' : 'Upload photo'}<input type="file" accept="image/*" disabled={busy} className="sr-only" onChange={e => { const file = e.target.files[0]; e.target.value = ''; if (file) changePhoto(file); }}/></label>{image && <button type="button" disabled={busy} onClick={() => changePhoto(null)} className="rounded-lg border border-ink/10 px-3 py-1.5 text-xs hover:bg-ink/5">Remove</button>}</span>{user.isAdmin && <span className="mt-1 inline-block rounded-full bg-violet-500/15 px-2 py-0.5 text-xs text-violet-300">Admin</span>}</div></div>
    <div><div className="mb-2 text-sm font-semibold">Picture shown when your camera is off</div><CoverPicker value={cover} onChange={v => { setCover(v); router.refresh(); }}/></div>
    <label className="text-xs text-slate-400">Display name<input value={name} onChange={e => setName(e.target.value)} required maxLength={60} className="field mt-1 text-ink"/></label>
    <label className="text-xs text-slate-400">Language for meeting minutes<select value={language} onChange={e => setLanguage(e.target.value)} className="field mt-1 text-ink">{LANGUAGES.map(l => <option key={l}>{l}</option>)}</select></label>
    <label className="flex cursor-pointer items-start gap-3 text-sm"><input type="checkbox" checked={aiDefault} onChange={e => setAiDefault(e.target.checked)} className="mt-1"/><span>Turn on the AI assistant when I join a meeting<span className="block text-xs text-slate-500">While it is on, your microphone audio is sent to the AI service to be transcribed. You can turn it off at any time.</span></span></label>
    <div className="flex items-center gap-3"><button disabled={busy} className="rounded-xl bg-violet-500 px-5 py-3 text-sm font-semibold text-white disabled:opacity-60">{busy ? 'Saving…' : 'Save profile'}</button>{message && <span role="status" className={`text-sm ${message.ok ? 'text-emerald-300' : 'text-rose-300'}`}>{message.text}</span>}</div>
  </form>;
}
