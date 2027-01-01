// Whiteboard item rules, shared by the server and the browser
const TYPES = ['pen', 'line', 'rect', 'ellipse', 'text', 'note'];
const num = v => Number.isFinite(v) ? Math.round(Math.min(Math.max(v, -100), 1700)) : 0;

export function cleanItem(i) {
  if (!i || !TYPES.includes(i.t) || !/^[a-z0-9]{6,24}$/.test(i.id) || !Array.isArray(i.pts) || !i.pts.length) return null;
  return {
    id: i.id, t: i.t,
    c: /^#[0-9a-f]{6}$/i.test(i.c) ? i.c : '#111633',
    w: Math.min(Math.max(Number(i.w) || 4, 1), 40),
    pts: i.pts.slice(0, 600).map(p => [num(p?.[0]), num(p?.[1])]),
    text: String(i.text || '').slice(0, 300),
    at: Number(i.at) || 0,
  };
}
