// SVG drawing of whiteboard items, used by the live board and the summary page
function wrap(text) {
  const lines = [];
  for (const raw of text.split('\n')) {
    let line = '';
    for (const word of raw.split(' ')) {
      if (line && (line + ' ' + word).length > 18) { lines.push(line); line = word; } else line = line ? `${line} ${word}` : word;
    }
    lines.push(line);
  }
  return lines.slice(0, 7);
}

export function Shape({ item }) {
  const { t, c, w, pts, text } = item;
  const [x, y] = pts[0], [x2, y2] = pts[pts.length - 1];
  const stroke = { stroke: c, strokeWidth: w, fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' };
  if (t === 'pen') return <polyline points={(pts.length > 1 ? pts : [pts[0], pts[0]]).join(' ')} {...stroke}/>;
  if (t === 'line') return <line x1={x} y1={y} x2={x2} y2={y2} {...stroke}/>;
  if (t === 'rect') return <rect x={Math.min(x, x2)} y={Math.min(y, y2)} width={Math.abs(x2 - x)} height={Math.abs(y2 - y)} rx="6" {...stroke}/>;
  if (t === 'ellipse') return <ellipse cx={(x + x2) / 2} cy={(y + y2) / 2} rx={Math.abs(x2 - x) / 2} ry={Math.abs(y2 - y) / 2} {...stroke}/>;
  if (t === 'note') return <g><rect x={x} y={y} width="240" height="220" rx="8" fill="#fde68a"/>{wrap(text).map((l, i) => <text key={i} x={x + 16} y={y + 38 + i * 29} fontSize="24" fill="#1f2937" fontFamily="Arial">{l}</text>)}</g>;
  return <text x={x} y={y} fontSize={18 + w * 3} fill={c} fontFamily="Arial">{text}</text>;
}

export function BoardSvg({ items, svgRef, children, ...props }) {
  return <svg ref={svgRef} viewBox="0 0 1600 900" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid meet" {...props}>
    <rect width="1600" height="900" fill="#ffffff"/>
    {items.map(i => <g key={i.id} data-id={i.id}><Shape item={i}/></g>)}
    {children}
  </svg>;
}

export function downloadBoard(svg, name) {
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }));
  const img = new Image();
  img.onload = () => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 1600, height: 900 });
    canvas.getContext('2d').drawImage(img, 0, 0, 1600, 900);
    URL.revokeObjectURL(url);
    Object.assign(document.createElement('a'), { href: canvas.toDataURL('image/png'), download: `${name}.png` }).click();
  };
  // Explicit size is required to rasterise an SVG in every browser
  svg.setAttribute('width', '1600'); svg.setAttribute('height', '900');
  img.src = url;
}
