'use client';
import { useCallback, useEffect, useState } from 'react';
import { useTopic } from './use-topic';
import { cleanItem } from '@/lib/board';
import { api } from '@/lib/api';

export function useBoard(roomId, hostId, onRemoteDraw) {
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const url = `/api/meetings/${roomId}/board`;
  const merge = useCallback(list => setItems(old => [...new Map([...old, ...list].map(i => [i.id, i])).values()].sort((a, b) => a.at - b.at)), []);
  useEffect(() => { api(url).then(d => merge(d.items)).catch(e => setError(e.message)); }, [url, merge]);
  const save = op => api(url, 'POST', op).then(() => setError('')).catch(e => setError(`Not saved: ${e.message}`));

  const send = useTopic('board', (msg, p) => {
    if (msg.type === 'add') { const item = cleanItem(msg.item); if (item) { merge([item]); onRemoteDraw(); } }
    else if (msg.type === 'remove') setItems(old => old.filter(i => i.id !== msg.id));
    // Participant identity is set by our server, so only the real host can clear
    else if (msg.type === 'clear' && p.identity === hostId) setItems([]);
  });

  return {
    items, error,
    add(item) { merge([item]); send({ type: 'add', item }); save({ type: 'add', item }); },
    remove(id) { setItems(old => old.filter(i => i.id !== id)); send({ type: 'remove', id }); save({ type: 'remove', id }); },
    clear() { setItems([]); send({ type: 'clear' }); save({ type: 'clear' }); },
  };
}
