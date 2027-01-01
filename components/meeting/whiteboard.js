'use client';
import { useRef, useState } from 'react';
import { Circle, Download, Eraser, Minus, Pencil, Square, StickyNote, Trash2, Type, Undo2 } from 'lucide-react';
import { BoardSvg, Shape, downloadBoard } from '../board-shapes';

const TOOLS = [['pen', 'Pen', Pencil], ['line', 'Line', Minus], ['rect', 'Rectangle', Square], ['ellipse', 'Ellipse', Circle], ['text', 'Text', Type], ['note', 'Sticky note', StickyNote], ['erase', 'Eraser', Eraser]];
const COLORS = ['#111633', '#7c3aed', '#dc2626', '#16a34a', '#2563eb', '#ea580c'];

export default function Whiteboard({ board, isHost, name }) {
  const { items, add, remove, clear, error } = board;
  const [tool, setTool] = useState('pen');
  const [color, setColor] = useState(COLORS[0]);
  const [width, setWidth] = useState(4);
  const [draft, setDraft] = useState(null);
  const [typing, setTyping] = useState(null);
  const svg = useRef(null);
  const current = useRef(null);
  const mine = useRef([]);
  const erasing = useRef(false);

  function point(e) {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current.getScreenCTM().inverse());
    return [Math.round(p.x), Math.round(p.y)];
  }
  const newItem = (t, pts, text = '') => ({ id: Math.random().toString(36).slice(2, 12).padEnd(8, '0'), t, c: color, w: width, pts, text, at: Date.now() });
  function commit(item) { mine.current.push(item.id); add(item); }
  function erase(e) {
    const id = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-id]')?.dataset.id;
    if (id) remove(id);
  }
  function down(e) {
    if (e.button) return;
    if (tool === 'erase') { erasing.current = true; erase(e); return; }
    if (tool === 'text' || tool === 'note') { e.preventDefault(); setTyping({ t: tool, at: point(e), value: '' }); return; }
    e.currentTarget.setPointerCapture(e.pointerId);
    current.current = newItem(tool, [point(e)]);
    setDraft(current.current);
  }
  function move(e) {
    if (erasing.current) return erase(e);
    const d = current.current;
    if (!d) return;
    const p = point(e), last = d.pts[d.pts.length - 1];
    if (d.t !== 'pen') current.current = { ...d, pts: [d.pts[0], p] };
    else if (Math.hypot(p[0] - last[0], p[1] - last[1]) >= 4) {
      current.current = { ...d, pts: [...d.pts, p] };
      // Long strokes are split so each message stays small
      if (current.current.pts.length >= 500) { commit(current.current); current.current = newItem('pen', [p]); }
    } else return;
    setDraft(current.current);
  }
  function up() {
    erasing.current = false;
    if (current.current) commit(current.current);
    current.current = null; setDraft(null);
  }
  function finishText(e) {
    e?.preventDefault();
    if (typing?.value.trim()) commit(newItem(typing.t, [typing.at], typing.value.trim()));
    setTyping(null);
  }
  const btn = on => `rounded-lg p-2 ${on ? 'bg-violet-500 text-white' : 'hover:bg-ink/10'}`;
  return <div className="flex min-h-0 flex-1 flex-col">
    <div className="flex flex-wrap items-center gap-1 border-b border-ink/10 bg-panel px-3 py-2">
      {TOOLS.map(([id, label, Icon]) => <button key={id} onClick={() => setTool(id)} aria-label={label} title={label} aria-pressed={tool === id} className={btn(tool === id)}><Icon size={17}/></button>)}
      <span className="mx-2 flex gap-1.5">{COLORS.map(c => <button key={c} onClick={() => setColor(c)} aria-label={`Colour ${c}`} aria-pressed={color === c} style={{ background: c }} className={`h-6 w-6 rounded-full border ${color === c ? 'ring-2 ring-violet-400' : 'border-ink/30'}`}/>)}</span>
      <input type="range" min="2" max="20" value={width} onChange={e => setWidth(Number(e.target.value))} aria-label="Thickness" className="w-24"/>
      <span className="ml-auto flex gap-1">
        <button onClick={() => { const id = mine.current.pop(); if (id) remove(id); }} aria-label="Undo my last" title="Undo my last" className={btn()}><Undo2 size={17}/></button>
        <button onClick={() => downloadBoard(svg.current.cloneNode(true), `whiteboard-${name}`)} aria-label="Download PNG" title="Download PNG" className={btn()}><Download size={17}/></button>
        {isHost && <button onClick={() => confirm('Clear the board for everyone?') && clear()} aria-label="Clear board" title="Clear board" className={btn()}><Trash2 size={17}/></button>}
      </span>
    </div>
    {typing && <form onSubmit={finishText} className="flex gap-2 bg-panel px-3 py-2"><input autoFocus value={typing.value} onChange={e => setTyping({ ...typing, value: e.target.value })} onKeyDown={e => e.key === 'Escape' && setTyping(null)} maxLength={120} placeholder={typing.t === 'note' ? 'Sticky note text' : 'Text'} className="field"/><button className="rounded-xl bg-violet-500 px-4 text-sm text-white">Add</button></form>}
    {error && <p role="alert" className="bg-panel px-3 py-1 text-xs text-rose-300">{error}</p>}
    <div className="min-h-0 flex-1 p-2">
      <BoardSvg svgRef={svg} items={items} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} className="h-full w-full cursor-crosshair touch-none select-none rounded-xl bg-white">{draft && <Shape item={draft}/>}</BoardSvg>
    </div>
  </div>;
}
