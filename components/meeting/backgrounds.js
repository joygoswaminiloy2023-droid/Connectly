'use client';
import { useEffect, useRef, useState } from 'react';
import { useLocalParticipant } from '@livekit/components-react';

const SCENES = {
  sunset: ['#f97316', '#db2777', '#312e81'], ocean: ['#67e8f9', '#0284c7', '#0c4a6e'], forest: ['#a7f3d0', '#059669', '#064e3b'],
  studio: ['#64748b', '#334155', '#0f172a'], violet: ['#c4b5fd', '#7c3aed', '#1e1b4b'], sand: ['#fef3c7', '#e7c9a0', '#a8835a'],
};
export const BACKGROUNDS = [['none', 'None'], ['blur-light', 'Light blur'], ['blur-strong', 'Strong blur'], ...Object.keys(SCENES).map(k => [k, k[0].toUpperCase() + k.slice(1)]), ['custom', 'My image']];
export const sceneCss = k => SCENES[k] ? `linear-gradient(135deg, ${SCENES[k].join(', ')})` : undefined;

// Scenes are drawn here, so no image files are needed
function scene(name) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 1280, height: 720 });
  const g = canvas.getContext('2d');
  const gradient = g.createLinearGradient(0, 0, 1280, 720);
  SCENES[name].forEach((c, i) => gradient.addColorStop(i / 2, c));
  g.fillStyle = gradient; g.fillRect(0, 0, 1280, 720);
  g.fillStyle = 'rgba(255,255,255,.08)';
  for (const [x, y, r] of [[180, 140, 190], [1080, 190, 130], [960, 640, 260], [330, 600, 90]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  return canvas.toDataURL('image/jpeg', 0.9);
}

// Applies the chosen background to your own camera. Processing happens on your device.
export function useBackground(choice, customImage) {
  const { cameraTrack } = useLocalParticipant();
  const track = cameraTrack?.track;
  const processor = useRef(null);
  const queue = useRef(Promise.resolve());
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!track) return;
    const off = choice === 'none' || (choice === 'custom' && !customImage);
    // Changes are applied one at a time
    queue.current = queue.current.then(async () => {
      setError('');
      if (off) { if (track.getProcessor?.()) await track.stopProcessor(); processor.current = null; return; }
      setBusy(true);
      const lib = await import('@livekit/track-processors');
      if (!lib.supportsBackgroundProcessors()) throw new Error('This browser does not support camera backgrounds. Try Chrome or Edge.');
      const options = choice.startsWith('blur')
        ? { mode: 'background-blur', blurRadius: choice === 'blur-light' ? 8 : 20 }
        : { mode: 'virtual-background', imagePath: choice === 'custom' ? customImage : scene(choice) };
      if (processor.current && track.getProcessor?.() === processor.current) await processor.current.switchTo(options);
      else { processor.current = lib.BackgroundProcessor(options); await track.setProcessor(processor.current); }
    }).catch(e => { processor.current = null; setError(e.message || 'Could not apply the background. Check your internet connection.'); })
      .finally(() => setBusy(false));
  }, [track, choice, customImage]);

  return { error, busy, hasCamera: Boolean(track) };
}
