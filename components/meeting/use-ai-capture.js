'use client';
import { useEffect, useRef, useState } from 'react';
import { useLocalParticipant } from '@livekit/components-react';
import { api } from '@/lib/api';

const CHUNK_MS = 20000;

// 16 kHz mono WAV: accepted by both Groq and Gemini
async function toWav(blob, context) {
  const audio = await context.decodeAudioData(await blob.arrayBuffer());
  const rate = 16000;
  const offline = new OfflineAudioContext(1, Math.ceil(audio.duration * rate), rate);
  const source = offline.createBufferSource();
  source.buffer = audio; source.connect(offline.destination); source.start();
  const samples = (await offline.startRendering()).getChannelData(0);
  const view = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const text = (at, s) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, 'RIFF'); view.setUint32(4, 36 + samples.length * 2, true); text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
  text(36, 'data'); view.setUint32(40, samples.length * 2, true);
  samples.forEach((s, i) => view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 0x7fff, true));
  return new Blob([view], { type: 'audio/wav' });
}

// Records this user's own microphone in short pieces while the assistant is on and unmuted
export function useAiCapture(enabled, roomId, language, onText) {
  const { microphoneTrack, isMicrophoneEnabled } = useLocalParticipant();
  const [error, setError] = useState('');
  const track = microphoneTrack?.track?.mediaStreamTrack;
  const latest = useRef({});
  latest.current = { language, onText };

  useEffect(() => {
    if (!enabled || !track || !isMicrophoneEnabled) return;
    if (typeof MediaRecorder === 'undefined') { setError('This browser cannot record audio.'); return; }
    let stopped = false, recorder, timer, loud = false;
    const context = new AudioContext();
    context.resume().catch(() => {});
    const stream = new MediaStream([track]);
    const analyser = context.createAnalyser();
    context.createMediaStreamSource(stream).connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    // Skip silent pieces so nothing is sent while you are quiet
    const meter = setInterval(() => {
      analyser.getFloatTimeDomainData(samples);
      if (Math.sqrt(samples.reduce((n, s) => n + s * s, 0) / samples.length) > 0.012) loud = true;
    }, 200);

    async function upload(blob) {
      try {
        const form = new FormData();
        form.append('audio', await toWav(blob, context), 'speech.wav');
        form.append('language', latest.current.language);
        const { text } = await api(`/api/meetings/${roomId}/transcribe`, 'POST', form);
        setError('');
        if (text) latest.current.onText(text);
      } catch (e) { setError(e.message); }
    }
    let pending = Promise.resolve();
    function record() {
      const parts = [];
      loud = false;
      recorder = new MediaRecorder(stream);
      recorder.ondataavailable = e => parts.push(e.data);
      recorder.onstop = () => {
        const blob = new Blob(parts, { type: recorder.mimeType });
        if (loud && blob.size > 2000) pending = pending.then(() => upload(blob));
        if (!stopped) record();
        else pending.finally(() => context.close());
      };
      recorder.start();
      timer = setTimeout(() => recorder.stop(), CHUNK_MS);
    }
    record();
    return () => {
      stopped = true;
      clearTimeout(timer); clearInterval(meter);
      if (recorder.state !== 'inactive') recorder.stop(); else context.close();
    };
  }, [enabled, track, isMicrophoneEnabled, roomId]);

  return { error, muted: enabled && !isMicrophoneEnabled };
}
