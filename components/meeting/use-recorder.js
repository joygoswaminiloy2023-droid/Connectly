'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRoomContext } from '@livekit/components-react';
import { RoomEvent, Track } from 'livekit-client';
import { downloadBlob } from '@/lib/pdf';

const SIZES = { 1080: [1920, 1080, 5_000_000], 720: [1280, 720, 2_500_000], 480: [854, 480, 1_200_000] };

function mimeType(format) {
  // MP4 is used only with AAC sound: MP4 with other audio is silent in many players
  const mp4 = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1.64003E,mp4a.40.2'];
  const webm = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  return (format === 'mp4' ? [...mp4, ...webm] : webm).find(t => MediaRecorder.isTypeSupported(t));
}

// Records your screen on your own computer. The file is downloaded, never uploaded.
export function useRecorder(settings, onNotice) {
  const room = useRoomContext();
  const [state, setState] = useState('idle'); // idle | starting | recording | paused
  const [seconds, setSeconds] = useState(0);
  const active = useRef(null);
  const sound = useRef(null);
  const [micSilenced, setMicSilenced] = useState(false);
  const muteFollows = useRef(true);
  muteFollows.current = settings.recordMuteFollows;
  const audioTrack = useCallback(() => sound.current, []);

  const stop = useCallback(() => { const a = active.current; if (a && a.recorder.state !== 'inactive') a.recorder.stop(); }, []);

  async function start() {
    if (active.current || state !== 'idle') return;
    if (!navigator.mediaDevices?.getDisplayMedia || typeof MediaRecorder === 'undefined') return onNotice('Screen recording needs a desktop browser such as Chrome or Edge.');
    setState('starting');
    const [width, height, bits] = SIZES[settings.recordQuality] || SIZES[1080];
    let display, microphone, context;
    const cleanup = [];
    const release = () => {
      cleanup.forEach(fn => fn());
      display?.getTracks().forEach(t => t.stop()); microphone?.getTracks().forEach(t => t.stop());
      context?.close(); active.current = null; sound.current = null; setMicSilenced(false); setState('idle');
    };
    try {
      // Started right after your click, so the browser allows sound processing
      context = new AudioContext();
      context.resume().catch(() => {});
      // Lets the recorder recognise when this tab is the one being shared
      const handle = `connectly-${Math.random().toString(36).slice(2)}`;
      navigator.mediaDevices.setCaptureHandleConfig?.({ handle, permittedOrigins: [location.origin] });
      display = await navigator.mediaDevices.getDisplayMedia({
        video: { width: { ideal: width }, height: { ideal: height }, frameRate: { ideal: Number(settings.recordFps) } },
        audio: settings.recordSystem, preferCurrentTab: true, selfBrowserSurface: 'include',
      });
      await context.resume().catch(() => {});
      const mix = context.createMediaStreamDestination();
      const connect = (track, gain) => context.createMediaStreamSource(new MediaStream([track])).connect(gain || mix);
      const shared = display.getAudioTracks()[0];
      const video = display.getVideoTracks()[0];
      if (shared) connect(shared);
      // This tab's sound, or the whole computer's, already contains the other voices
      const voicesIncluded = shared && (video.getCaptureHandle?.()?.handle === handle || video.getSettings().displaySurface === 'monitor');
      if (settings.recordVoices && !voicesIncluded) {
        const add = track => track?.kind === Track.Kind.Audio && track.mediaStreamTrack && connect(track.mediaStreamTrack);
        room.remoteParticipants.forEach(p => p.trackPublications.forEach(pub => add(pub.track)));
        room.on(RoomEvent.TrackSubscribed, add);
        cleanup.push(() => room.off(RoomEvent.TrackSubscribed, add));
      }
      if (settings.recordMic) {
        // The same microphone you chose for the meeting
        const deviceId = room.getActiveDevice('audioinput');
        microphone = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, ...(deviceId && { deviceId: { ideal: deviceId } }) } }).catch(() => null);
        if (!microphone) onNotice('Recording without your microphone: access was not allowed.');
        else {
          const gain = context.createGain();
          gain.connect(mix); connect(microphone.getAudioTracks()[0], gain);
          const follow = setInterval(() => {
            const silenced = muteFollows.current && room.state === 'connected' && !room.localParticipant.isMicrophoneEnabled;
            gain.gain.value = silenced ? 0 : 1;
            setMicSilenced(silenced);
          }, 200);
          cleanup.push(() => clearInterval(follow));
        }
      }
      const type = mimeType(settings.recordFormat);
      const stream = new MediaStream([...display.getVideoTracks(), ...mix.stream.getAudioTracks()]);
      const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: bits });
      const parts = [];
      recorder.ondataavailable = e => e.data.size && parts.push(e.data);
      recorder.onstop = () => {
        const extension = type.startsWith('video/mp4') ? 'mp4' : 'webm';
        const stamp = new Date().toLocaleString('sv-SE').replace(/[: ]/g, '-');
        if (parts.length) downloadBlob(new Blob(parts, { type }), `connectly-recording-${stamp}.${extension}`);
        release();
      };
      // "Stop sharing" in the browser ends the recording too
      display.getVideoTracks()[0].onended = stop;
      active.current = { recorder };
      sound.current = mix.stream.getAudioTracks()[0];
      recorder.start(1000);
      setSeconds(0); setState('recording');
    } catch (e) {
      release();
      if (e.name !== 'NotAllowedError') onNotice('Could not start recording in this browser.');
    }
  }
  function pause() {
    const r = active.current?.recorder;
    if (!r) return;
    if (r.state === 'recording') { r.pause(); setState('paused'); } else { r.resume(); setState('recording'); }
  }

  useEffect(() => {
    if (state !== 'recording') return;
    const t = setInterval(() => setSeconds(s => s + 1), 1000);
    return () => clearInterval(t);
  }, [state]);
  useEffect(() => {
    if (state === 'idle') return;
    const warn = e => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [state]);
  // Leaving the meeting saves what was recorded
  useEffect(() => stop, [stop]);

  const time = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  return { state, time, start, stop, pause, audioTrack, micSilenced, on: state === 'recording' || state === 'paused' };
}
