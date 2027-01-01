'use client';
import { useCallback, useEffect, useState } from 'react';
import { Copy, Download, FileDown, LoaderCircle, Sparkles } from 'lucide-react';
import { api } from '@/lib/api';
import { LANGUAGES } from '@/lib/languages';
import { downloadPdf } from '@/lib/pdf';

function asText(title, { language, content: c }) {
  const list = (h, a) => a.length ? `\n${h}\n${a.map(x => `- ${x}`).join('\n')}\n` : '';
  return `${title} — minutes (${language})\n\n${c.summary}\n`
    + list('Key points', c.keyPoints) + list('Decisions', c.decisions)
    + list('Action items', c.actionItems.map(a => [a.task, a.owner, a.due].filter(Boolean).join(' — ')))
    + list('Important information', c.importantInfo);
}

const heading = text => ({ text, size: 34, bold: true, gap: 24 });

function transcriptPdf(roomId, title, lines) {
  return downloadPdf(`transcript-${roomId}`, [heading(`${title} — transcript`), ...lines.flatMap(t => [
    { text: `${t.name} · ${new Date(t.createdAt).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}`, size: 19, color: '#6b7280', gap: 0 },
    { text: t.text, gap: 18 },
  ])]);
}

// Minutes and transcript. Used in the meeting and on the summary page.
export default function MinutesPanel({ roomId, title, defaultLanguage, refreshMs = 0 }) {
  const [data, setData] = useState({ transcript: [], minutes: null });
  const [language, setLanguage] = useState(defaultLanguage);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);
  const url = `/api/meetings/${roomId}/minutes`;
  const load = useCallback(() => api(url).then(setData).catch(e => setMessage({ text: e.message })), [url]);
  useEffect(() => {
    load();
    if (!refreshMs) return;
    const t = setInterval(load, refreshMs);
    return () => clearInterval(t);
  }, [load, refreshMs]);

  async function generate() {
    setBusy(true); setMessage(null);
    try { const d = await api(url, 'POST', { language }); setData(old => ({ ...old, minutes: d.minutes })); }
    catch (e) { setMessage({ text: e.message }); }
    setBusy(false);
  }
  function download() {
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([asText(title, data.minutes)], { type: 'text/plain;charset=utf-8' })), download: `minutes-${roomId}.txt` });
    a.click(); URL.revokeObjectURL(a.href);
  }
  const m = data.minutes?.content;
  const list = (heading, rows) => rows.length > 0 && <div><h4 className="mt-3 font-semibold">{heading}</h4><ul className="ml-4 list-disc">{rows.map((x, i) => <li key={i}>{x}</li>)}</ul></div>;
  return <div className="space-y-4 text-sm">
    <div className="flex gap-2"><select value={language} onChange={e => setLanguage(e.target.value)} aria-label="Minutes language" className="field min-w-0 flex-1">{LANGUAGES.map(l => <option key={l}>{l}</option>)}</select><button onClick={generate} disabled={busy || data.ai === null} className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-violet-500 px-4 text-white disabled:opacity-50">{busy ? <LoaderCircle size={15} className="animate-spin"/> : <Sparkles size={15}/>} Write minutes</button></div>
    {data.ai === null && <p className="text-xs text-slate-500">AI is off on this server. Add GROQ_API_KEY or GEMINI_API_KEY to .env.local.</p>}
    {message && <p role="status" className={`text-xs ${message.ok ? 'text-emerald-300' : 'text-rose-300'}`}>{message.text}</p>}
    {m && <article className="glass rounded-2xl p-4">
      <div className="flex items-center justify-between"><h3 className="font-semibold">Minutes · {data.minutes.language}</h3><span className="flex gap-1"><button onClick={() => navigator.clipboard.writeText(asText(title, data.minutes)).then(() => setMessage({ ok: true, text: 'Copied.' }))} aria-label="Copy minutes" title="Copy" className="rounded-lg p-2 hover:bg-ink/10"><Copy size={15}/></button><button onClick={download} aria-label="Download minutes" title="Download" className="rounded-lg p-2 hover:bg-ink/10"><Download size={15}/></button><button onClick={() => downloadPdf(`minutes-${roomId}`, asText(title, data.minutes).split('\n').map((text, i) => i ? { text, gap: 2 } : heading(text)))} aria-label="Download minutes as PDF" title="Download PDF" className="rounded-lg p-2 hover:bg-ink/10"><FileDown size={15}/></button></span></div>
      <div dir="auto"><p className="mt-2 whitespace-pre-wrap">{m.summary}</p>
        {list('Key points', m.keyPoints)}{list('Decisions', m.decisions)}{list('Action items', m.actionItems.map(a => [a.task, a.owner, a.due].filter(Boolean).join(' — ')))}
        {list('Important information', m.importantInfo)}
      </div>
    </article>}
    <button type="button" disabled={!data.transcript.length} onClick={() => transcriptPdf(roomId, title, data.transcript)} className="inline-flex items-center gap-2 rounded-xl border border-ink/10 px-4 py-2 text-xs font-semibold hover:bg-ink/5 disabled:opacity-40"><FileDown size={14}/> Download transcript (PDF)</button>
    <details open={!m}><summary className="font-semibold">Transcript ({data.transcript.length})</summary><div dir="auto" className="mt-2 space-y-2">{data.transcript.length ? data.transcript.map((t, i) => <p key={i}><span className="text-xs text-slate-500">{t.name}: </span>{t.text}</p>) : <p className="text-xs text-slate-500">Nothing transcribed yet.</p>}</div></details>
  </div>;
}
