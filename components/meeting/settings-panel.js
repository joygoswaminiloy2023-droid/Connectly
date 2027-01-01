'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRoomContext } from '@livekit/components-react';
import { Room, RoomEvent, Track } from 'livekit-client';
import { Circle, Mic, Pause, Play, Square, Volume2 } from 'lucide-react';
import MicMeter, { METER_STYLES } from './mic-meter';
import { BACKGROUNDS, sceneCss } from './backgrounds';
import { CAMERA, audioOptions, beep } from './settings';
import CoverPicker from '../cover-picker';

const QUALITY = [['auto', 'Auto'], ['1080', '1080p'], ['720', '720p'], ['480', '480p']];

function Section({ title, children }) {
  return <section className="glass space-y-3 rounded-2xl p-4"><h3 className="text-sm font-semibold">{title}</h3>{children}</section>;
}
function Select({ label, value, onChange, options }) {
  return <label className="block text-xs text-slate-400">{label}<select value={value} onChange={e => onChange(e.target.value)} className="field mt-1 text-ink">{options.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>;
}
function Toggle({ label, hint, checked, onChange }) {
  return <label className="flex cursor-pointer items-start justify-between gap-3 text-sm"><span>{label}{hint && <span className="block text-xs text-slate-500">{hint}</span>}</span><input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} className="mt-1 h-4 w-4 accent-violet-500"/></label>;
}

// Records five seconds from your mic and plays it back. Others do not hear the test.
function VoiceTest({ deviceId, settings, speakerId }) {
  const room = useRoomContext();
  const [state, setState] = useState('idle');
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const stream = useRef(null);
  const recorder = useRef(null);
  const player = useRef(null);
  const restore = useRef(false);
  const timer = useRef(null);

  const release = useCallback(() => {
    clearTimeout(timer.current);
    stream.current?.getTracks().forEach(t => t.stop()); stream.current = null;
    if (restore.current) { restore.current = false; room.localParticipant.setMicrophoneEnabled(true).catch(() => {}); }
  }, [room]);
  useEffect(() => () => { if (recorder.current?.state === 'recording') recorder.current.stop(); release(); }, [release]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  useEffect(() => { if (url && speakerId) player.current?.setSinkId?.(speakerId).catch(() => {}); }, [url, speakerId]);

  async function start() {
    setError(''); setState('starting');
    try {
      if (room.localParticipant.isMicrophoneEnabled) { restore.current = true; await room.localParticipant.setMicrophoneEnabled(false); }
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: { ...audioOptions(settings), ...(deviceId && { deviceId: { exact: deviceId } }) } });
      const parts = [];
      recorder.current = new MediaRecorder(stream.current);
      recorder.current.ondataavailable = e => parts.push(e.data);
      recorder.current.onstop = () => { setUrl(URL.createObjectURL(new Blob(parts, { type: recorder.current.mimeType }))); release(); setState('idle'); };
      recorder.current.start(); setState('recording');
      timer.current = setTimeout(() => recorder.current.state === 'recording' && recorder.current.stop(), 5000);
    } catch { release(); setState('idle'); setError('Could not use the microphone. Allow access and try again.'); }
  }
  return <div className="space-y-2">
    <button type="button" onClick={state === 'recording' ? () => recorder.current.stop() : start} disabled={state === 'starting'} className="inline-flex items-center gap-2 rounded-xl bg-violet-500 px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"><Mic size={14}/>{state === 'recording' ? 'Stop (recording up to 5s)' : 'Record a voice test'}</button>
    {state === 'recording' && <MicMeter getTrack={() => stream.current?.getAudioTracks()[0]} style="wave" width={280} height={48} label="Voice test"/>}
    {url && state === 'idle' && <div><p className="mb-1 text-xs text-slate-500">Play it back to hear how you sound:</p><audio ref={player} src={url} controls className="w-full"/></div>}
    {error && <p role="alert" className="text-xs text-rose-300">{error}</p>}
  </div>;
}

export default function SettingsPanel({ settings, update, background, customImage, onCustomImage, onNotice, recorder, cover, onCover }) {
  const room = useRoomContext();
  const [devices, setDevices] = useState({ audioinput: [], videoinput: [], audiooutput: [] });
  const [active, setActive] = useState({});
  const getTrack = useCallback(() => room.localParticipant.getTrackPublication(Track.Source.Microphone)?.track?.mediaStreamTrack, [room]);

  const refresh = useCallback(async () => {
    const kinds = ['audioinput', 'videoinput', 'audiooutput'];
    const lists = await Promise.all(kinds.map(k => Room.getLocalDevices(k, false).catch(() => [])));
    setDevices(Object.fromEntries(kinds.map((k, i) => [k, lists[i].filter(d => d.deviceId)])));
    setActive(Object.fromEntries(kinds.map(k => [k, room.getActiveDevice(k) || ''])));
  }, [room]);
  useEffect(() => {
    refresh();
    navigator.mediaDevices?.addEventListener('devicechange', refresh);
    room.on(RoomEvent.LocalTrackPublished, refresh);
    return () => { navigator.mediaDevices?.removeEventListener('devicechange', refresh); room.off(RoomEvent.LocalTrackPublished, refresh); };
  }, [room, refresh]);

  async function device(kind, id) {
    try { await room.switchActiveDevice(kind, id); setActive(a => ({ ...a, [kind]: id })); }
    catch { onNotice('Could not switch to that device.'); }
  }
  const deviceSelect = (kind, label) => devices[kind].length > 0 && <Select label={label} value={active[kind] || devices[kind][0].deviceId} onChange={id => device(kind, id)} options={devices[kind].map((d, i) => [d.deviceId, d.label || `${label} ${i + 1}`])}/>;

  // Apply to the live track now, and to tracks started later
  async function microphone(change) {
    const next = { ...settings, ...change };
    update(change);
    room.options.audioCaptureDefaults = { ...room.options.audioCaptureDefaults, ...audioOptions(next) };
    const track = room.localParticipant.getTrackPublication(Track.Source.Microphone)?.track;
    if (track) await track.restartTrack({ ...audioOptions(next), ...(active.audioinput && { deviceId: active.audioinput }) }).catch(() => onNotice('Could not change microphone settings.'));
  }
  async function camera(value) {
    update({ camera: value });
    const resolution = CAMERA[value].resolution;
    room.options.videoCaptureDefaults = { ...room.options.videoCaptureDefaults, resolution };
    const track = room.localParticipant.getTrackPublication(Track.Source.Camera)?.track;
    if (track && room.localParticipant.isCameraEnabled) await track.restartTrack({ resolution, ...(active.videoinput && { deviceId: active.videoinput }) }).catch(() => onNotice('Your camera cannot use that quality.'));
  }
  function chooseImage(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { onCustomImage(reader.result); update({ background: 'custom' }); };
    reader.readAsDataURL(file);
  }

  return <div className="h-full space-y-4 overflow-y-auto p-4">
    <Section title="Microphone">
      <div className="flex justify-center rounded-xl bg-ink/[.04] p-2"><MicMeter getTrack={getTrack} style={settings.meter} width={280} height={56}/></div>
      <p className="text-xs text-slate-500">Speak: the meter turns green when your mic is working. Grey means no sound or muted.</p>
      <div className="flex flex-wrap gap-1">{METER_STYLES.map(([v, t]) => <button key={v} type="button" onClick={() => update({ meter: v })} aria-pressed={settings.meter === v} className={`rounded-lg px-3 py-1.5 text-xs ${settings.meter === v ? 'bg-violet-500 text-white' : 'bg-ink/[.07]'}`}>{t}</button>)}</div>
      {deviceSelect('audioinput', 'Microphone')}
      <VoiceTest deviceId={active.audioinput} settings={settings} speakerId={active.audiooutput}/>
      <Toggle label="Noise suppression" hint="Reduces fan and background noise" checked={settings.noiseSuppression} onChange={v => microphone({ noiseSuppression: v })}/>
      <Toggle label="Echo cancellation" checked={settings.echoCancellation} onChange={v => microphone({ echoCancellation: v })}/>
      <Toggle label="Automatic volume" checked={settings.autoGainControl} onChange={v => microphone({ autoGainControl: v })}/>
      <Toggle label="Push to talk" hint="While muted, hold Space to speak" checked={settings.pushToTalk} onChange={v => update({ pushToTalk: v })}/>
    </Section>
    <Section title="Speaker">
      {deviceSelect('audiooutput', 'Speaker')}
      <button type="button" onClick={() => [523, 659, 784].forEach((f, i) => setTimeout(() => beep(f, 0.4, active.audiooutput), i * 220))} className="inline-flex items-center gap-2 rounded-xl border border-ink/10 px-4 py-2 text-xs font-semibold hover:bg-ink/5"><Volume2 size={14}/> Play test sound</button>
    </Section>
    <Section title="Camera">
      {deviceSelect('videoinput', 'Camera')}
      <Select label="Camera quality" value={settings.camera} onChange={camera} options={QUALITY}/>
      <Toggle label="Mirror my video" hint="Only changes what you see" checked={settings.mirror} onChange={v => update({ mirror: v })}/>
      <div className="text-xs text-slate-400">Background</div>
      <div className="grid grid-cols-3 gap-2">{BACKGROUNDS.filter(([v]) => v !== 'custom' || customImage).map(([v, t]) => <button key={v} type="button" onClick={() => update({ background: v })} aria-pressed={settings.background === v} style={{ backgroundImage: v === 'custom' ? `url(${customImage})` : sceneCss(v), backgroundSize: 'cover' }} className={`h-14 rounded-xl border-2 text-[11px] font-semibold ${settings.background === v ? 'border-violet-500' : 'border-ink/10'} ${sceneCss(v) || v === 'custom' ? 'text-white [text-shadow:0_1px_3px_#000]' : 'bg-ink/[.07]'}`}>{t}</button>)}</div>
      <label className="inline-block cursor-pointer rounded-xl border border-ink/10 px-4 py-2 text-xs font-semibold hover:bg-ink/5">Use my own image<input type="file" accept="image/*" className="sr-only" onChange={e => { chooseImage(e.target.files[0]); e.target.value = ''; }}/></label>
      {!background.hasCamera && <p className="text-xs text-slate-500">Turn on your camera to see the background.</p>}
      {background.busy && <p className="text-xs text-slate-500">Loading background effect…</p>}
      {background.error && <p role="alert" className="text-xs text-rose-300">{background.error}</p>}
    </Section>
    <Section title="Picture when camera is off"><CoverPicker value={cover} onChange={onCover}/></Section>
    <Section title="Screen sharing">
      <Select label="Quality" value={settings.screen} onChange={v => update({ screen: v })} options={QUALITY}/>
      <Select label="Optimise for" value={settings.screenFor} onChange={v => update({ screenFor: v })} options={[['detail', 'Sharp text (documents, code)'], ['motion', 'Smooth motion (video, games)']]}/>
      <p className="text-xs text-slate-500">Applies the next time you start sharing. Actual quality depends on your internet speed.</p>
    </Section>
    <Section title="Screen recorder">
      <div className="flex flex-wrap items-center gap-2">
        {recorder.on ? <>
          <button type="button" onClick={recorder.stop} className="inline-flex items-center gap-2 rounded-xl bg-rose-500 px-4 py-2 text-xs font-semibold text-white"><Square size={13}/> Stop and save</button>
          <button type="button" onClick={recorder.pause} className="inline-flex items-center gap-2 rounded-xl border border-ink/10 px-4 py-2 text-xs font-semibold">{recorder.state === 'paused' ? <><Play size={13}/> Resume</> : <><Pause size={13}/> Pause</>}</button>
          <span className="text-xs tabular-nums">{recorder.time}</span>
        </> : <button type="button" onClick={recorder.start} disabled={recorder.state === 'starting'} className="inline-flex items-center gap-2 rounded-xl bg-violet-500 px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"><Circle size={13}/> Start recording</button>}
      </div>
      {recorder.on && <div className="rounded-xl bg-ink/[.04] p-2 text-center"><MicMeter getTrack={recorder.audioTrack} style={settings.meter} width={280} height={36} label="Recorded sound"/><p className="text-xs text-slate-500">Sound going into the recording. Green means it is being captured.</p></div>}
      {recorder.on && recorder.micSilenced && <p role="alert" className="text-xs font-semibold text-amber-500">Your mic is muted, so your voice is not being recorded.</p>}
      <Select label="Quality" value={settings.recordQuality} onChange={v => update({ recordQuality: v })} options={QUALITY.slice(1)}/>
      <Select label="Frames per second" value={settings.recordFps} onChange={v => update({ recordFps: v })} options={[['15', '15 (smaller file)'], ['30', '30'], ['60', '60 (smoothest)']]}/>
      <Select label="File type" value={settings.recordFormat} onChange={v => update({ recordFormat: v })} options={[['mp4', 'MP4 (saved as WebM if your browser cannot)'], ['webm', 'WebM']]}/>
      <Toggle label="Record my microphone" checked={settings.recordMic} onChange={v => update({ recordMic: v })}/>
      <Toggle label="Leave my voice out while I am muted" checked={settings.recordMuteFollows} onChange={v => update({ recordMuteFollows: v })}/>
      <Toggle label="Record other people" checked={settings.recordVoices} onChange={v => update({ recordVoices: v })}/>
      <Toggle label="Record tab or computer sound" hint="Also tick Share audio in the browser window" checked={settings.recordSystem} onChange={v => update({ recordSystem: v })}/>
      <p className="text-xs text-slate-500">The file downloads to your computer when you stop. Everyone in the meeting sees that you are recording. Get their permission first. Changes apply to the next recording.</p>
    </Section>
    <Section title="Joining and sounds">
      <Toggle label="Join with microphone off" checked={settings.joinMuted} onChange={v => update({ joinMuted: v })}/>
      <Toggle label="Join with camera off" checked={settings.joinCameraOff} onChange={v => update({ joinCameraOff: v })}/>
      <Toggle label="Sound when someone joins" checked={settings.joinSound} onChange={v => update({ joinSound: v })}/>
      <Toggle label="Sound for reactions" checked={settings.reactionSound} onChange={v => update({ reactionSound: v })}/>
    </Section>
    <Section title="Keyboard shortcuts"><p className="text-xs leading-6 text-slate-400"><Play size={11} className="inline"/> 1 – 6: quick reactions<br/><Play size={11} className="inline"/> H: raise or lower hand<br/><Play size={11} className="inline"/> Hold Space: push to talk</p></Section>
  </div>;
}
