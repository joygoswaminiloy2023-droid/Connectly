'use client';
import { useCallback, useState } from 'react';
import { useTopic } from './use-topic';

export const EMOJIS = ['👍', '❤️', '😂', '😮', '👏', '🎉'];
export const MORE_EMOJIS = ['🔥', '💯', '🙌', '🙏', '👎', '👌', '✅', '❌', '❓', '💡', '🚀', '⭐', '😀', '😍', '🤔', '😢', '😎', '🤯', '😴', '👋', '🤝', '💪', '☕', '🐢'];
const ALL = [...EMOJIS, ...MORE_EMOJIS];

export function useReactions(myName, onReaction) {
  const [flying, setFlying] = useState([]);
  const [hands, setHands] = useState({});
  const [mine, setMine] = useState(false);

  const show = useCallback((emoji, name) => {
    const id = Math.random().toString(36).slice(2);
    setFlying(f => [...f.slice(-20), { id, emoji, name, left: 5 + Math.random() * 60 }]);
    setTimeout(() => setFlying(f => f.filter(x => x.id !== id)), 3000);
    onReaction?.();
  }, [onReaction]);
  const setHand = useCallback((id, name) => setHands(h => {
    const next = { ...h };
    if (name) next[id] = name; else delete next[id];
    return next;
  }), []);

  const send = useTopic('react', (msg, p) => {
    if (ALL.includes(msg.emoji)) show(msg.emoji, p.name);
    if (typeof msg.hand === 'boolean') setHand(p.identity, msg.hand && (p.name || 'Guest'));
  }, () => { if (mine) send({ hand: true }); });

  return {
    flying,
    // A participant who leaves lowers their hand automatically (see Room)
    hands, mine, dropHand: setHand,
    react(emoji) { show(emoji, 'You'); send({ emoji }); },
    toggleHand() { setMine(!mine); setHand('me', !mine && myName); send({ hand: !mine }); },
  };
}
