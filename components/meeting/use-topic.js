'use client';
import { useCallback, useEffect, useRef } from 'react';
import { useRoomContext } from '@livekit/components-react';
import { RoomEvent } from 'livekit-client';

// Small JSON messages between participants over LiveKit's data channel
export function useTopic(topic, onMessage, onJoin) {
  const room = useRoomContext();
  const handler = useRef(onMessage);
  const joined = useRef(onJoin);
  handler.current = onMessage;
  joined.current = onJoin;
  const send = useCallback(data => {
    room.localParticipant.publishData(new TextEncoder().encode(JSON.stringify(data)), { reliable: true, topic }).catch(() => {});
  }, [room, topic]);
  useEffect(() => {
    const receive = (payload, participant, _kind, t) => {
      if (t !== topic || !participant) return;
      try { handler.current(JSON.parse(new TextDecoder().decode(payload)), participant); } catch {}
    };
    // Lets newcomers learn the current state
    const connected = () => joined.current?.();
    room.on(RoomEvent.DataReceived, receive).on(RoomEvent.ParticipantConnected, connected);
    return () => { room.off(RoomEvent.DataReceived, receive).off(RoomEvent.ParticipantConnected, connected); };
  }, [room, topic]);
  return send;
}
