'use client';
import MinutesPanel from '../minutes-panel';
import { LANGUAGES } from '@/lib/languages';

export default function AiPanel({ visible, available, enabled, onToggle, spoken, onSpoken, capture, others, roomId, title, language }) {
  return <div className="h-full space-y-4 overflow-y-auto p-4">
    <div className="glass rounded-2xl p-4">
      <div className="flex items-center justify-between gap-3"><div className="text-sm font-semibold">AI assistant</div><button role="switch" aria-checked={enabled} aria-label="AI assistant" disabled={!available} onClick={() => onToggle(!enabled)} className={`relative h-6 w-11 rounded-full disabled:opacity-40 ${enabled ? 'bg-violet-500' : 'bg-ink/20'}`}><span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${enabled ? 'left-[22px]' : 'left-0.5'}`}/></button></div>
      <p className="mt-2 text-xs text-slate-500">When on, what you say into your microphone is sent to an AI service, transcribed, and shown to people in this meeting. Each person controls their own.</p>
      {enabled && <p className="mt-2 text-xs text-emerald-300">{capture.muted ? 'Paused while your microphone is muted.' : 'Listening. Text appears about every 20 seconds.'}</p>}
      {capture.error && <p role="alert" className="mt-2 text-xs text-rose-300">{capture.error}</p>}
      <label className="mt-3 block text-xs text-slate-400">Language you speak<select value={spoken} onChange={e => onSpoken(e.target.value)} className="field mt-1 text-ink"><option value="">Detect automatically</option>{LANGUAGES.map(l => <option key={l}>{l}</option>)}</select></label>
      {others.length > 0 && <p className="mt-2 text-xs text-slate-500">Also transcribing: {others.join(', ')}</p>}
    </div>
    {/* Only mounted while open, so a closed panel does not poll the server */}
    {visible && <MinutesPanel roomId={roomId} title={title} defaultLanguage={language} refreshMs={15000}/>}
  </div>;
}
