'use client';
import { useEffect, useState } from 'react';
import { useRemoteParticipants, useRoomContext } from '@livekit/components-react';
import { useTopic } from './use-topic';
import { coverImage } from '@/lib/covers';

const metadata = p => { try { return JSON.parse(p.metadata || '{}'); } catch { return {}; } };

// Puts each person's chosen picture on their video tile while the camera is off
export default function CameraOffCovers({ cover, photo }) {
  const room = useRoomContext();
  const others = useRemoteParticipants();
  const [changed, setChanged] = useState({});
  const send = useTopic('cover', (msg, p) => setChanged(c => ({ ...c, [p.identity]: String(msg.cover ?? '') })), () => send({ cover }));
  // Tells people already here if you change it during the meeting
  useEffect(() => { if (room.state === 'connected') send({ cover }); }, [cover, room, send]);

  const rule = (tile, image) => image ? `${tile} .lk-participant-placeholder{background:#111827 url(${JSON.stringify(image.url)}) center / ${image.fill ? 'cover' : 'auto 72%'} no-repeat}
${tile} .lk-participant-placeholder svg{visibility:hidden}
${image.fill ? '' : `${tile} .lk-participant-placeholder{border-radius:inherit}`}\n` : '';
  const camera = '.lk-room .lk-participant-tile[data-lk-source="camera"]';
  const css = rule(`${camera}[data-lk-local-participant="true"]`, coverImage(cover, photo))
    + others.map(p => {
      const data = metadata(p);
      return rule(`${camera}[data-lk-local-participant="false"]:has([data-lk-participant-name="${CSS.escape(p.name || '')}"])`, coverImage(changed[p.identity] ?? data.cover, data.image));
    }).join('');
  return <style>{css}</style>;
}
