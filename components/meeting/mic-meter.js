'use client';
import { useEffect, useRef, useState } from 'react';

export const METER_STYLES = [['bars', 'Bars'], ['wave', 'Wave'], ['level', 'Level'], ['circle', 'Circle']];

// Draws live sound. getTrack is read every frame, so device changes are followed.
export default function MicMeter({ getTrack, style = 'bars', width = 240, height = 56, label = 'Microphone level' }) {
  const canvas = useRef(null);
  const get = useRef(getTrack);
  get.current = getTrack;
  const [status, setStatus] = useState('off');

  useEffect(() => {
    const context = new AudioContext();
    const analyser = context.createAnalyser();
    analyser.fftSize = 256;
    const wave = new Uint8Array(analyser.fftSize), freq = new Uint8Array(analyser.frequencyBinCount);
    let source, current, frame, quietSince = performance.now();
    const resume = () => context.resume().catch(() => {});
    resume();
    window.addEventListener('pointerdown', resume);

    function draw() {
      frame = requestAnimationFrame(draw);
      if (!canvas.current) return; // removed from the screen
      const track = get.current?.();
      const live = track && track.readyState === 'live' && track.enabled ? track : null;
      if (live !== current) {
        source?.disconnect(); source = null; current = live;
        if (live) { source = context.createMediaStreamSource(new MediaStream([live])); source.connect(analyser); }
      }
      const g = canvas.current.getContext('2d');
      g.clearRect(0, 0, width, height);
      analyser.getByteTimeDomainData(wave); analyser.getByteFrequencyData(freq);
      const level = live ? Math.min(1, Math.sqrt(wave.reduce((n, v) => n + ((v - 128) / 128) ** 2, 0) / wave.length) * 5) : 0;
      if (level > 0.05) quietSince = performance.now();
      setStatus(!live ? 'off' : performance.now() - quietSince < 1500 ? 'sound' : 'quiet');
      const color = level > 0.85 ? '#f43f5e' : level > 0.05 ? '#10b981' : '#94a3b8';
      g.fillStyle = color; g.strokeStyle = color; g.lineWidth = 2;
      if (style === 'wave') {
        g.beginPath();
        for (let i = 0; i < wave.length; i++) {
          const x = (i / (wave.length - 1)) * width, y = height / 2 + (live ? ((wave[i] - 128) / 128) * height : 0);
          i ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.stroke();
      } else if (style === 'level') {
        const count = 12, step = width / count;
        for (let i = 0; i < count; i++) { g.globalAlpha = level * count > i ? 1 : 0.18; g.fillRect(i * step + 1, height * 0.2, step - 3, height * 0.6); }
        g.globalAlpha = 1;
      } else if (style === 'circle') {
        const r = height / 2 - 1;
        g.globalAlpha = 0.25; g.beginPath(); g.arc(width / 2, height / 2, r * (0.45 + level * 0.55), 0, 7); g.fill();
        g.globalAlpha = 1; g.beginPath(); g.arc(width / 2, height / 2, r * (0.25 + level * 0.3), 0, 7); g.fill();
      } else {
        const count = Math.max(5, Math.floor(width / 9)), step = width / count;
        for (let i = 0; i < count; i++) {
          const value = live ? freq[Math.floor((i / count) * 48) + 1] / 255 : 0;
          const h = Math.max(3, value * height);
          g.fillRect(i * step + 1, (height - h) / 2, step - 3, h);
        }
      }
    }
    draw();
    return () => { cancelAnimationFrame(frame); window.removeEventListener('pointerdown', resume); source?.disconnect(); context.close(); };
  }, [style, width, height]);

  const title = { off: 'Microphone is off', quiet: 'No sound detected', sound: 'Your mic is working' }[status];
  return <canvas ref={canvas} width={width} height={height} data-status={status} role="img" aria-label={`${label}: ${title}`} title={title} className="max-w-full"/>;
}
