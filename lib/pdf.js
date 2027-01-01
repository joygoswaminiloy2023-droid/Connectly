// A small PDF writer. Text is drawn by the browser, so Bangla, Arabic, Chinese and other scripts come out correctly.
const W = 1240, H = 1754, MARGIN = 96; // A4 at 150 dpi

// Splits into lines that fit, also for languages without spaces
function wrap(g, text, width) {
  const lines = [];
  for (const paragraph of String(text).split('\n')) {
    let line = '';
    for (const word of paragraph.split(/(\s+)/)) {
      if (g.measureText(line + word).width <= width) { line += word; continue; }
      if (line.trim()) lines.push(line.trimEnd());
      line = word.trimStart();
      while (g.measureText(line).width > width) {
        const chars = Array.from(new Intl.Segmenter().segment(line), s => s.segment);
        let n = 1;
        while (n < chars.length && g.measureText(chars.slice(0, n + 1).join('')).width <= width) n++;
        lines.push(chars.slice(0, n).join('')); line = chars.slice(n).join('');
      }
    }
    lines.push(line);
  }
  return lines;
}

function draw(blocks) {
  const pages = [];
  let g, y;
  function newPage() {
    const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
    g = canvas.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
    pages.push(canvas); y = MARGIN;
  }
  newPage();
  for (const { text, size = 24, bold = false, color = '#111827', gap = 10 } of blocks) {
    const font = `${bold ? 700 : 400} ${size}px "Segoe UI", "Nirmala UI", "Noto Sans", "Noto Sans Bengali", Arial, sans-serif`;
    const rtl = /^[^A-Za-z\u0980-\u09FF]*[\u0590-\u08FF]/.test(text);
    g.font = font;
    for (const line of wrap(g, text, W - MARGIN * 2)) {
      if (y + size * 1.5 > H - MARGIN) newPage();
      g.font = font; g.fillStyle = color; g.textBaseline = 'top';
      g.direction = rtl ? 'rtl' : 'ltr'; g.textAlign = rtl ? 'right' : 'left';
      g.fillText(line, rtl ? W - MARGIN : MARGIN, y);
      y += size * 1.5;
    }
    y += gap;
  }
  return pages;
}

function build(pages) {
  const encoder = new TextEncoder();
  const parts = [], offsets = [];
  let length = 0;
  const push = data => { const bytes = typeof data === 'string' ? encoder.encode(data) : data; parts.push(bytes); length += bytes.length; };
  const object = (id, body, stream) => {
    offsets[id] = length;
    push(`${id} 0 obj\n${body}\n`);
    if (stream) { push('stream\n'); push(stream); push('\nendstream\n'); }
    push('endobj\n');
  };
  push('%PDF-1.4\n');
  object(1, '<< /Type /Catalog /Pages 2 0 R >>');
  object(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`);
  pages.forEach((canvas, i) => {
    const page = 3 + i * 3, content = page + 1, image = page + 2;
    const jpeg = Uint8Array.from(atob(canvas.toDataURL('image/jpeg', 0.92).split(',')[1]), c => c.charCodeAt(0));
    const commands = encoder.encode('q 595 0 0 842 0 0 cm /P Do Q');
    object(page, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /P ${image} 0 R >> >> /Contents ${content} 0 R >>`);
    object(content, `<< /Length ${commands.length} >>`, commands);
    object(image, `<< /Type /XObject /Subtype /Image /Width ${W} /Height ${H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>`, jpeg);
  });
  const count = 3 + pages.length * 3, start = length;
  push(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (let id = 1; id < count; id++) push(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
  push(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}

export function downloadBlob(blob, name) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export async function downloadPdf(name, blocks) {
  await document.fonts.ready;
  downloadBlob(build(draw(blocks)), `${name}.pdf`);
}
