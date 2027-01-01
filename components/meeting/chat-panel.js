'use client';
import { useEffect, useRef, useState } from 'react';
import { useChat } from '@livekit/components-react';
import { Send, Smile } from 'lucide-react';
import Avatar from '../avatar';

// Each person's photo link travels in the metadata our server puts in their token
function photoOf(participant) {
  try { return JSON.parse(participant?.metadata || '{}').image || ''; } catch { return ''; }
}

const PICKER = '😀 😁 😂 🤣 😊 😍 😘 😎 🤔 😅 😢 😭 😡 😮 😴 🙄 👍 👎 👏 🙌 🙏 🤝 👋 ✌️ 👌 💪 ❤️ 💔 🔥 ✨ 🎉 ✅ ❌ ❓ 💡 📌 📅 ⏰ 🚀 ☕'.split(' ');

export default function ChatPanel({ visible, onUnread, user }) {
  const { chatMessages, send, isSending } = useChat();
  const [text, setText] = useState('');
  const [picker, setPicker] = useState(false);
  const [error, setError] = useState('');
  const seen = useRef(0);
  const end = useRef(null);
  const input = useRef(null);
  useEffect(() => {
    if (visible) { seen.current = chatMessages.length; end.current?.scrollIntoView({ block: 'nearest' }); }
    onUnread(chatMessages.length - seen.current);
  }, [chatMessages.length, visible, onUnread]);
  async function submit(e) {
    e.preventDefault();
    if (!text.trim()) return;
    setError('');
    try { await send(text.trim()); setText(''); setPicker(false); } catch { setError('Message not sent. Check your connection.'); }
  }
  function insert(emoji) {
    const at = input.current.selectionStart ?? text.length;
    setText(text.slice(0, at) + emoji + text.slice(at));
    input.current.focus();
  }
  return <div className="flex h-full flex-col">
    <div className="flex-1 space-y-3 overflow-y-auto p-4">
      {!chatMessages.length && <p className="text-sm text-slate-500">No messages yet. Messages are visible to people in the meeting now.</p>}
      {chatMessages.map(m => {
        const own = m.from?.isLocal;
        const name = own ? user.name || 'You' : m.from?.name || 'Guest';
        return <div key={m.id || m.timestamp} className="flex items-start gap-2.5">
          <Avatar user={{ name, image: own ? user.image : photoOf(m.from) }} size={32}/>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2 text-xs text-slate-500"><span className="truncate font-semibold">{own ? 'You' : name}</span><time>{new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time></div>
            <div dir="auto" className="whitespace-pre-wrap break-words text-sm">{m.message}</div>
          </div>
        </div>;
      })}
      <div ref={end}/>
    </div>
    {error && <p role="alert" className="px-4 text-xs text-rose-300">{error}</p>}
    {picker && <div className="grid grid-cols-8 gap-1 border-t border-ink/10 p-2">{PICKER.map(e => <button type="button" key={e} onClick={() => insert(e)} className="rounded-lg py-1 text-lg hover:bg-ink/10">{e}</button>)}</div>}
    <form onSubmit={submit} className="flex gap-2 border-t border-ink/10 p-3">
      <button type="button" onClick={() => setPicker(!picker)} aria-label="Emoji" title="Emoji" aria-expanded={picker} className="rounded-xl border border-ink/10 px-2.5"><Smile size={17}/></button>
      <input ref={input} value={text} onChange={e => setText(e.target.value)} placeholder="Message" maxLength={2000} className="field min-w-0 flex-1"/>
      <button disabled={isSending || !text.trim()} aria-label="Send" className="rounded-xl bg-violet-500 px-3 text-white disabled:opacity-50"><Send size={16}/></button>
    </form>
  </div>;
}
