'use client';
import { useEffect, useRef, useState } from 'react';

export default function Avatar({ user, size = 40 }) {
  const [failed, setFailed] = useState(false);
  const ref = useRef(null);
  // The image can fail before React attaches onError
  useEffect(() => { setFailed(false); const img = ref.current; if (img?.complete && !img.naturalWidth) setFailed(true); }, [user.image]);
  const style = { width: size, height: size, fontSize: size * 0.36 };
  // Google photo URLs often reject requests that send a referrer
  if (user.image && !failed) return <img ref={ref} src={user.image} alt={user.name || 'Profile'} referrerPolicy="no-referrer" onError={() => setFailed(true)} style={style} className="shrink-0 rounded-full object-cover"/>;
  const initials = (user.name || user.email || 'U').split(' ').map(x => x[0]).join('').slice(0, 2).toUpperCase();
  return <span style={style} className="grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-400 to-indigo-700 font-bold text-white">{initials}</span>;
}
