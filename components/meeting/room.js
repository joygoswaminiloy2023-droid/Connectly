'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ControlBar, VideoConference, useLocalParticipant, useRoomContext } from '@livekit/components-react';
import { RoomEvent, Track } from 'livekit-client';
import { Hand, MessageSquare, MonitorUp, NotebookPen, Square, PenTool, PhoneOff, Plus, Settings, Sparkles, X } from 'lucide-react';
import ChatPanel from './chat-panel';
import AiPanel from './ai-panel';
import Whiteboard from './whiteboard';
import { useBoard } from './use-board';
import { useReactions, EMOJIS, MORE_EMOJIS } from './use-reactions';
import SettingsPanel from './settings-panel';
import MicMeter from './mic-meter';
import { useBackground } from './backgrounds';
import { useSettings, SCREEN, beep } from './settings';
import { useTopic } from './use-topic';
import { useRecorder } from './use-recorder';
import Notepad from '../notepad';
import CameraOffCovers from './camera-off-covers';
import { useAiCapture } from './use-ai-capture';
import { api } from '@/lib/api';

// Everything inside the LiveKit room
export default function Room({ roomId, info, user, onNotice }) {
  const room = useRoomContext();
  const [panel, setPanel] = useState('');
  const [boardOpen, setBoardOpen] = useState(false);
  const [boardNew, setBoardNew] = useState(false);
  const [unread, setUnread] = useState(0);
  const [aiOn, setAiOn] = useState(Boolean(info.ai) && user.prefs.aiDefault);
  const [aiOthers, setAiOthers] = useState({});
  const [spoken, setSpoken] = useState('');

  const [settings, update] = useSettings();
  const [customImage, setCustomImage] = useState('');
  const [moreEmoji, setMoreEmoji] = useState(false);
  const { localParticipant, isScreenShareEnabled } = useLocalParticipant();
  const background = useBackground(settings.background, customImage);
  const popSound = useCallback(() => { if (settings.reactionSound) beep(880, 0.12); }, [settings.reactionSound]);
  const getMic = useCallback(() => room.localParticipant.getTrackPublication(Track.Source.Microphone)?.track?.mediaStreamTrack, [room]);
  const reactions = useReactions(user.name || 'You', popSound);
  const board = useBoard(roomId, info.room.hostId, () => setBoardNew(true));
  const capture = useAiCapture(aiOn, roomId, spoken, () => {});
  const recorder = useRecorder(settings, onNotice);
  const [recOthers, setRecOthers] = useState({});
  const [padUsed, setPadUsed] = useState(false);
  const [cover, setCover] = useState(user.prefs.cover);

  // Everyone is told when someone records
  const sendRec = useTopic('rec', (msg, p) => setRecOthers(o => {
    const next = { ...o };
    if (msg.on) next[p.identity] = p.name || 'Guest'; else delete next[p.identity];
    return next;
  }), () => { if (recorder.on) sendRec({ on: true }); });
  useEffect(() => { if (room.state === 'connected') sendRec({ on: recorder.on }); }, [recorder.on, room, sendRec]);

  const sendAi = useTopic('ai', (msg, p) => setAiOthers(o => {
    const next = { ...o };
    if (msg.on) next[p.identity] = p.name || 'Guest'; else delete next[p.identity];
    return next;
  }), () => { if (aiOn) sendAi({ on: true }); });

  // Tell everyone when transcription starts or stops, including on first connect
  useEffect(() => {
    const announce = () => sendAi({ on: aiOn });
    if (room.state === 'connected') announce();
    room.on(RoomEvent.Connected, announce);
    return () => { room.off(RoomEvent.Connected, announce); };
  }, [aiOn, room, sendAi]);

  useEffect(() => {
    if (!settings.joinSound) return;
    const joined = () => beep(740, 0.25);
    room.on(RoomEvent.ParticipantConnected, joined);
    return () => { room.off(RoomEvent.ParticipantConnected, joined); };
  }, [room, settings.joinSound]);

  // Keyboard: 1-6 react, H raises your hand, hold Space to talk while muted
  const keys = useRef({});
  keys.current = { reactions, settings };
  useEffect(() => {
    let talking = false;
    const typing = e => e.target.closest?.('input, textarea, select, button, a, [contenteditable="true"]');
    const release = () => { if (talking) { talking = false; room.localParticipant.setMicrophoneEnabled(false).catch(() => {}); } };
    function down(e) {
      if (e.ctrlKey || e.metaKey || e.altKey || typing(e)) return;
      if (e.code === 'Space' && keys.current.settings.pushToTalk) {
        e.preventDefault();
        if (!e.repeat && !room.localParticipant.isMicrophoneEnabled) { talking = true; room.localParticipant.setMicrophoneEnabled(true).catch(() => {}); }
      } else if (!e.repeat && EMOJIS[Number(e.key) - 1]) keys.current.reactions.react(EMOJIS[Number(e.key) - 1]);
      else if (!e.repeat && e.key.toLowerCase() === 'h') keys.current.reactions.toggleHand();
    }
    const up = e => { if (e.code === 'Space') release(); };
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', release);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', release); release(); };
  }, [room]);

  async function shareScreen() {
    const preset = SCREEN[settings.screen];
    try {
      await localParticipant.setScreenShareEnabled(!isScreenShareEnabled,
        { audio: true, selfBrowserSurface: 'include', contentHint: settings.screenFor, ...(preset && { resolution: preset.resolution }) },
        preset ? { screenShareEncoding: preset.encoding } : undefined);
    } catch (e) { if (e.name !== 'NotAllowedError') onNotice('Screen sharing is not available in this browser.'); }
  }

  const { dropHand } = reactions;
  useEffect(() => {
    const left = p => { setRecOthers(o => { const next = { ...o }; delete next[p.identity]; return next; }); dropHand(p.identity); setAiOthers(o => { const next = { ...o }; delete next[p.identity]; return next; }); };
    room.on(RoomEvent.ParticipantDisconnected, left);
    return () => { room.off(RoomEvent.ParticipantDisconnected, left); };
  }, [room, dropHand]);

  const toggle = name => { if (name === 'notes') setPadUsed(true); setPanel(p => p === name ? '' : name); };
  const recording = [...(recorder.on ? ['you'] : []), ...Object.values(recOthers)];
  const onUnread = useCallback(n => setUnread(n), []);
  async function endForAll() {
    if (!confirm('End the meeting for everyone?')) return;
    try { await api(`/api/meetings/${roomId}`, 'PATCH'); room.disconnect(); }
    catch (e) { onNotice(e.message); }
  }
  const tool = on => `relative inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold ${on ? 'bg-violet-500 text-white' : 'bg-ink/[.07] hover:bg-ink/[.14]'}`;
  const hands = Object.values(reactions.hands);
  const transcribing = [...(aiOn ? ['you'] : []), ...Object.values(aiOthers)];

  return <div className={`flex h-full min-h-0 flex-col ${settings.mirror ? '' : 'no-mirror'}`}>
    <CameraOffCovers cover={cover} photo={user.image}/>
    <div className="relative flex min-h-0 flex-1">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        {boardOpen && <><Whiteboard board={board} isHost={info.room.isHost} name={roomId}/><ControlBar controls={{ chat: false }}/></>}
        {/* Stays mounted while hidden so other people can still be heard */}
        <div className={boardOpen ? 'hidden' : 'min-h-0 flex-1'}><VideoConference/></div>
      </div>
      {['chat', 'ai', 'notes', 'settings'].map(name => <aside key={name} className={`${panel === name ? 'flex' : 'hidden'} absolute inset-y-0 right-0 z-30 w-full flex-col border-l border-ink/10 bg-panel sm:static sm:w-80 lg:w-96`}>
        <div className="flex items-center justify-between border-b border-ink/10 px-4 py-2 text-sm font-semibold">{{ chat: 'Chat', ai: 'Meeting assistant', notes: 'My notepad', settings: 'Settings' }[name]}<button onClick={() => setPanel('')} aria-label="Close panel" className="rounded-lg p-1.5 hover:bg-ink/10"><X size={16}/></button></div>
        <div className="min-h-0 flex-1">{name === 'chat'
          ? <ChatPanel visible={panel === 'chat'} onUnread={onUnread} user={user}/>
          : name === 'notes' ? padUsed && <Notepad roomId={roomId} title={info.room.title}/>
          : name === 'settings' ? panel === 'settings' && <SettingsPanel settings={settings} update={update} background={background} customImage={customImage} onCustomImage={setCustomImage} onNotice={onNotice} recorder={recorder} cover={cover} onCover={setCover}/>
          : <AiPanel visible={panel === 'ai'} available={Boolean(info.ai)} enabled={aiOn} onToggle={setAiOn} spoken={spoken} onSpoken={setSpoken} capture={capture} others={Object.values(aiOthers)} roomId={roomId} title={info.room.title} language={user.prefs.language}/>}</div>
      </aside>)}
      <div aria-live="polite" className="pointer-events-none absolute bottom-20 left-3 z-20 flex flex-col items-start gap-1">
        {recording.length > 0 && <span className="rounded-full bg-rose-600 px-3 py-1 text-xs text-white">● Recording: {recording.join(', ')}</span>}
        {hands.map((n, i) => <span key={i} className="rounded-full bg-amber-300 px-3 py-1 text-xs font-semibold text-slate-900">✋ {n}</span>)}
        {transcribing.length > 0 && <span className="rounded-full bg-violet-600 px-3 py-1 text-xs text-white">AI notes on: {transcribing.join(', ')}</span>}
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-20 z-40">{reactions.flying.map(f => <div key={f.id} className="fly absolute bottom-0 text-center" style={{ left: `${f.left}%` }}><div className="text-4xl">{f.emoji}</div><div className="rounded-full bg-black/60 px-2 text-[10px] text-white">{f.name}</div></div>)}</div>
    </div>
    {moreEmoji && <div className="relative h-0"><div className="absolute bottom-1 left-2 z-50 grid w-72 grid-cols-8 gap-1 rounded-2xl border border-ink/10 bg-panel p-2 shadow-xl">{MORE_EMOJIS.map(e => <button key={e} onClick={() => { reactions.react(e); setMoreEmoji(false); }} aria-label={`React ${e}`} className="rounded-lg py-1 text-lg hover:bg-ink/10">{e}</button>)}</div></div>}
    <div className="flex flex-wrap items-center gap-2 border-t border-ink/10 bg-panel px-3 py-2">
      <div className="flex shrink-0 gap-1">{EMOJIS.map(e => <button key={e} onClick={() => reactions.react(e)} aria-label={`React ${e}`} className="rounded-lg px-1.5 py-1 text-xl transition hover:scale-125 hover:bg-ink/10">{e}</button>)}</div>
      <button onClick={() => setMoreEmoji(!moreEmoji)} aria-label="More reactions" title="More reactions" aria-expanded={moreEmoji} className={tool(moreEmoji)}><Plus size={15}/></button>
      <button onClick={reactions.toggleHand} aria-pressed={reactions.mine} className={tool(reactions.mine)}><Hand size={15}/><span className="hidden md:inline">{reactions.mine ? 'Lower hand' : 'Raise hand'}</span></button>
      <span className="ml-auto"/>
      <button onClick={() => toggle('settings')} title="Microphone level: open settings" aria-label="Microphone level, open settings" className="shrink-0 rounded-lg bg-ink/[.07] px-2 py-1"><MicMeter getTrack={getMic} style={settings.meter} width={64} height={24}/></button>
      {typeof navigator !== 'undefined' && navigator.mediaDevices?.getDisplayMedia && <button onClick={shareScreen} aria-pressed={isScreenShareEnabled} className={tool(isScreenShareEnabled)}><MonitorUp size={15}/><span className="hidden md:inline">{isScreenShareEnabled ? 'Stop sharing' : 'Share screen'}</span></button>}
      <button onClick={() => { setBoardOpen(!boardOpen); setBoardNew(false); }} aria-pressed={boardOpen} className={tool(boardOpen)}><PenTool size={15}/><span className="hidden md:inline">Whiteboard</span>{boardNew && !boardOpen && <span className="h-2 w-2 rounded-full bg-emerald-400"/>}</button>
      <button onClick={() => toggle('chat')} aria-pressed={panel === 'chat'} className={tool(panel === 'chat')}><MessageSquare size={15}/><span className="hidden md:inline">Chat</span>{unread > 0 && panel !== 'chat' && <span className="rounded-full bg-rose-500 px-1.5 text-[10px] text-white">{unread}</span>}</button>
      <button onClick={() => toggle('notes')} aria-pressed={panel === 'notes'} className={tool(panel === 'notes')}><NotebookPen size={15}/><span className="hidden md:inline">Notepad</span></button>
      {recorder.on && <button onClick={recorder.stop} title="Stop recording and save" className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-rose-500 px-3 py-2 text-xs font-semibold text-rose-300"><Square size={13}/> Stop rec {recorder.time}</button>}
      <button onClick={() => toggle('ai')} aria-pressed={panel === 'ai'} className={tool(panel === 'ai')}><Sparkles size={15}/><span className="hidden md:inline">AI assistant</span></button>
      <button onClick={() => toggle('settings')} aria-pressed={panel === 'settings'} className={tool(panel === 'settings')}><Settings size={15}/><span className="hidden md:inline">Settings</span></button>
      {info.room.isHost && <button onClick={endForAll} className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-rose-500 px-3 py-2 text-xs font-semibold text-white"><PhoneOff size={15}/><span className="hidden md:inline">End for all</span></button>}
    </div>
  </div>;
}
