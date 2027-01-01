'use client';
import { useState } from 'react';
import { ScreenSharePresets, VideoPresets } from 'livekit-client';

// Saved in this browser only
export const DEFAULTS = {
  screen: 'auto', screenFor: 'detail', camera: 'auto',
  noiseSuppression: true, echoCancellation: true, autoGainControl: true,
  joinMuted: false, joinCameraOff: false, pushToTalk: true,
  mirror: true, joinSound: true, reactionSound: false,
  meter: 'bars', background: 'none',
  recordQuality: '1080', recordFps: '30', recordFormat: 'mp4', recordMic: true, recordVoices: true, recordSystem: true, recordMuteFollows: true,
};

export const CAMERA = { auto: VideoPresets.h720, 1080: VideoPresets.h1080, 720: VideoPresets.h720, 480: new (VideoPresets.h720.constructor)(854, 480, 800_000, 30) };
export const SCREEN = { auto: null, 1080: ScreenSharePresets.h1080fps30, 720: ScreenSharePresets.h720fps30, 480: new (VideoPresets.h720.constructor)(854, 480, 900_000, 30) };

export function loadSettings() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem('meeting-settings')) }; } catch { return DEFAULTS; }
}

export function useSettings() {
  const [settings, setSettings] = useState(loadSettings);
  function update(change) {
    setSettings(old => {
      const next = { ...old, ...change };
      try { localStorage.setItem('meeting-settings', JSON.stringify(next)); } catch {}
      return next;
    });
  }
  return [settings, update];
}

export const audioOptions = s => ({ noiseSuppression: s.noiseSuppression, echoCancellation: s.echoCancellation, autoGainControl: s.autoGainControl });

export function beep(frequency = 660, seconds = 0.15, sinkId) {
  try {
    const context = new AudioContext();
    if (sinkId && context.setSinkId) context.setSinkId(sinkId).catch(() => {});
    const tone = context.createOscillator(), gain = context.createGain();
    tone.frequency.value = frequency;
    gain.gain.setValueAtTime(0.12, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + seconds);
    tone.connect(gain).connect(context.destination);
    tone.onended = () => context.close();
    tone.start(); tone.stop(context.currentTime + seconds);
  } catch {}
}
