// Pictures shown when the camera is off. The avatars are drawn as SVG, so no image files are needed.
const svg = body => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="400" height="400"><defs><clipPath id="c"><circle cx="50" cy="50" r="50"/></clipPath></defs><g clip-path="url(#c)">${body}</g></svg>`)}`;
const bg = c => `<rect width="100" height="100" fill="${c}"/>`;
const c = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const e = (x, y, rx, ry, fill) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
const p = (d, fill, stroke = 'none') => `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`;
const eyes = (y, dx = 12, r = 4) => c(50 - dx, y, r, '#1f2937') + c(50 + dx, y, r, '#1f2937') + c(51.5 - dx, y - 1.5, 1.3, '#fff') + c(51.5 + dx, y - 1.5, 1.3, '#fff');

const FUNNY = {
  cat: ['Cool cat', svg(bg('#fde68a') + p('M22 48 L24 16 L44 34Z M78 48 L76 16 L56 34Z', '#f59e0b') + c(50, 58, 31, '#f59e0b') + `<rect x="25" y="47" width="21" height="14" rx="5" fill="#111827"/><rect x="54" y="47" width="21" height="14" rx="5" fill="#111827"/>` + p('M46 51H54', 'none', '#111827') + p('M46 68l4 4 4-4Z', '#be185d') + p('M42 77q8 6 16 0M28 68L10 65M28 73L12 78M72 68L90 65M72 73L88 78', 'none', '#78350f'))],
  frog: ['Happy frog', svg(bg('#bae6fd') + c(31, 34, 15, '#4ade80') + c(69, 34, 15, '#4ade80') + e(50, 63, 37, 29, '#4ade80') + c(31, 33, 9, '#fff') + c(69, 33, 9, '#fff') + c(33, 34, 4.5, '#14532d') + c(67, 34, 4.5, '#14532d') + p('M27 63q23 24 46 0', 'none', '#14532d') + c(24, 66, 4, '#fb7185') + c(76, 66, 4, '#fb7185'))],
  robot: ['Robot', svg(bg('#c7d2fe') + p('M50 26V14', 'none', '#475569') + c(50, 12, 5, '#f43f5e') + `<rect x="20" y="26" width="60" height="52" rx="12" fill="#94a3b8"/><rect x="29" y="38" width="42" height="17" rx="8" fill="#0f172a"/><rect x="36" y="63" width="28" height="7" rx="3" fill="#0f172a"/><rect x="34" y="82" width="32" height="24" rx="6" fill="#64748b"/>` + c(40, 46.5, 4, '#22d3ee') + c(60, 46.5, 4, '#22d3ee'))],
  alien: ['Alien', svg(bg('#312e81') + c(16, 20, 1.5, '#fff') + c(84, 28, 2, '#fff') + c(76, 80, 1.5, '#fff') + p('M50 14C20 14 15 48 30 68C38 80 44 90 50 90S62 80 70 68C85 48 80 14 50 14Z', '#86efac') + e(36, 52, 9, 14, '#052e16') + e(64, 52, 9, 14, '#052e16') + c(39, 47, 3, '#fff') + c(67, 47, 3, '#fff') + p('M43 76q7 5 14 0', 'none', '#052e16'))],
  panda: ['Panda', svg(bg('#fecdd3') + c(26, 28, 13, '#111827') + c(74, 28, 13, '#111827') + c(50, 56, 34, '#fff') + e(36, 52, 10, 12, '#111827') + e(64, 52, 10, 12, '#111827') + c(38, 51, 4, '#fff') + c(62, 51, 4, '#fff') + e(50, 67, 6, 4, '#111827') + p('M42 75q8 9 16 0', '#fb7185', '#111827'))],
  ghost: ['Friendly ghost', svg(bg('#1e293b') + p('M22 90V46a28 28 0 0 1 56 0V90l-9-8-10 8-9-8-9 8-10-8Z', '#f8fafc') + eyes(46, 11, 6) + e(50, 62, 6, 8, '#1f2937'))],
};

const suit = (jacket, shirt, tie) => p('M12 104C14 76 30 70 50 70S86 76 88 104Z', jacket) + p('M39 71L50 92L61 71Z', shirt) + (tie ? p('M47 76h6l2 17-5 7-5-7Z', tie) : '');
const person = ({ back, skin, hair, style, jacket, shirt = '#fff', tie, glasses, beard }) => svg(bg(back)
  + (style === 'long' ? p('M24 70C16 30 34 14 50 14S84 30 76 70Z', hair) : '')
  + (style === 'bun' ? c(50, 17, 10, hair) : '')
  + suit(jacket, shirt, tie) + `<rect x="43" y="57" width="14" height="17" rx="6" fill="${skin}"/>` + e(50, 45, 19, 22, skin)
  + (style === 'hijab' ? p('M50 17C26 17 24 40 27 58C30 76 38 80 50 80S70 76 73 58C76 40 74 17 50 17ZM50 27C63 27 68 37 68 47S60 68 50 68S32 57 32 47S37 27 50 27Z', hair).replace('<path', '<path fill-rule="evenodd"') : '')
  + (style === 'short' ? p('M30 44C27 22 42 19 52 21S74 26 70 44C66 33 60 33 52 34S36 33 30 44Z', hair) : '')
  + (style === 'long' || style === 'bun' ? p('M31 43C31 22 69 22 69 43C58 40 50 33 48 30C45 37 38 42 31 43Z', hair) : '')
  + (beard ? p('M32 50C34 70 42 70 50 70S66 70 68 50C62 60 58 58 50 58S38 60 32 50Z', hair) : '')
  + eyes(45, 8, 2.6) + p('M43 56q7 5 14 0', 'none', '#7f1d1d')
  + (glasses ? `<g fill="none" stroke="#111827" stroke-width="1.8"><rect x="35" y="39" width="12" height="11" rx="4"/><rect x="53" y="39" width="12" height="11" rx="4"/><path d="M47 43h6"/></g>` : ''));

const PRO = {
  navy: ['Navy suit', person({ back: '#dbeafe', skin: '#f1c6a0', hair: '#3f2a1d', style: 'short', jacket: '#1e3a8a', tie: '#dc2626' })],
  beard: ['Beard and glasses', person({ back: '#e2e8f0', skin: '#c68a62', hair: '#1c1917', style: 'short', jacket: '#334155', tie: '#2563eb', glasses: true, beard: true })],
  long: ['Blazer, long hair', person({ back: '#fce7f3', skin: '#e8b48f', hair: '#2b1b12', style: 'long', jacket: '#0f766e' })],
  bun: ['Glasses and bun', person({ back: '#ede9fe', skin: '#8d5a3b', hair: '#111827', style: 'bun', jacket: '#4c1d95', glasses: true })],
  hijab: ['Hijab and blazer', person({ back: '#dcfce7', skin: '#d9a37c', hair: '#155e75', style: 'hijab', jacket: '#1f2937' })],
  grey: ['Senior', person({ back: '#fef3c7', skin: '#f3cfae', hair: '#9ca3af', style: 'short', jacket: '#111827', tie: '#7c3aed', glasses: true })],
};

export const AVATAR_GROUPS = [['Funny', Object.entries(FUNNY)], ['Professional', Object.entries(PRO)]];
const ALL = { ...FUNNY, ...PRO };
export const isAvatar = value => typeof value === 'string' && value.startsWith('a:') && Object.hasOwn(ALL, value.slice(2));
const UPLOADED = /^\/api\/avatar\?id=[A-Za-z0-9_-]+&kind=cover&v=\d+$/;
const PHOTO = /^(https:\/\/[^"'\\\s]+|\/api\/avatar\?id=[A-Za-z0-9_-]+&v=\d+)$/;

// Turns a saved choice into a picture. Values from other people are checked before use.
export function coverImage(cover, photo) {
  if (isAvatar(cover)) return { url: ALL[cover.slice(2)][1], fill: false };
  if (typeof cover === 'string' && UPLOADED.test(cover)) return { url: cover, fill: true };
  if (typeof photo === 'string' && PHOTO.test(photo)) return { url: photo, fill: false };
  return null;
}
