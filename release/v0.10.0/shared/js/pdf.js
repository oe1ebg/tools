// A minimal PDF writer for the tools' paper forms and printouts (Confirm,
// Notfunk, Netlog), without a library: lines, rectangles and text, drawn in
// mm from the top left of a page of any size (A4 landscape or portrait).
// Pure, except pdfOpen() (UI).
//
// Text: every WinAnsi character (Latin-1 and „“‚‘’–—…€ŠšŽžŒœŸ•™ …) prints
// in the PDF's built-in Helvetica / Helvetica-Bold, as before; the letters
// outside WinAnsi (Latin Extended-A/B/Additional, such as č ć Ł ő ș) print
// in an embedded subset of Arimo (tools/shared/vendor/arimo/, the metrics of
// Helvetica), which a document contains only when it uses it. A character
// with no glyph in either (日, Greek, Cyrillic, emoji, control characters)
// prints as its code, e.g. "[U+65E5]": never a silent "?". pdfRuns() decides
// this for each character and gives its width; pdfTextWidth(), pdfWrap() and
// the text operator all read it.
//
// A PDF and not the page printed by the browser: every browser's print
// engine scales, breaks and pads differently; a PDF prints the same at its
// own size everywhere.
//
//   const cv = pdfCanvas(PDF_A4_PORTRAIT);   // cv.line / fill / text
//   const bytes = pdfDocument(PDF_A4_PORTRAIT, cv.ops.join('\n'), 'Title');
//   pdfOpen(bytes, 'form.pdf');
//   (several pages: pdfDocument(page, [content1, content2], 'Title'))

import { PDF_ARIMO } from '../vendor/arimo/arimo-pdf.js';

export const PDF_MM = 72 / 25.4;
export const PDF_A4_LANDSCAPE = { width: 297, height: 210 }; // mm
export const PDF_A4_PORTRAIT = { width: 210, height: 297 };

// Helvetica / Helvetica-Bold advance widths (1/1000 em) of the WinAnsi codes
// 32..255 (Adobe's Core14 AFM files; 0 = no character at that code; € has
// no width there and gets 556, as in the fonts that viewers use for it).
const PDF_HELV = '278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,0,556,0,222,556,333,1000,556,556,333,1000,667,333,1000,0,611,0,0,222,222,333,333,350,556,1000,333,1000,500,333,944,0,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500'.split(',').map(Number);
const PDF_HELV_BOLD = '278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,0,556,0,278,556,500,1000,556,556,333,1000,667,333,1000,0,611,0,0,278,278,500,500,350,556,1000,333,1000,556,333,944,0,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556'.split(',').map(Number);
// The WinAnsi codes 0x80..0x9F (the other codes 32..255 are Latin-1)
const PDF_WIN_ANSI = { '€': 0x80, '‚': 0x82, 'ƒ': 0x83, '„': 0x84, '…': 0x85, '†': 0x86, '‡': 0x87, 'ˆ': 0x88, '‰': 0x89, 'Š': 0x8a, '‹': 0x8b, 'Œ': 0x8c, 'Ž': 0x8e,
  '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97, '˜': 0x98, '™': 0x99, 'š': 0x9a, '›': 0x9b, 'œ': 0x9c, 'ž': 0x9e, 'Ÿ': 0x9f };

// The Arimo subset of a weight, decoded once: { font, cmap: Map(code point → glyph id) }
const pdfArimoCache = {};
function pdfArimo(bold) {
  const key = bold ? 'bold' : 'regular';
  if (!pdfArimoCache[key]) {
    const font = PDF_ARIMO[key];
    const cmap = new Map(font.cmap.split(' ').map(pair => pair.split(':').map(h => parseInt(h, 16))));
    pdfArimoCache[key] = { font, cmap };
  }
  return pdfArimoCache[key];
}

const pdfHex2 = n => n.toString(16).padStart(2, '0');
const pdfHex4 = n => n.toString(16).padStart(4, '0');

// How a text prints: the text (NFC) as runs of one font each,
// [{ font: 'helv' | 'arimo', hex, units }]: hex the string of the text
// operator (1 byte WinAnsi codes for Helvetica, 2 byte glyph ids for Arimo),
// units its width in 1/1000 em. A character in neither font is its code
// "[U+XXXX]" in Helvetica.
export function pdfRuns(text, bold = false) {
  const helv = bold ? PDF_HELV_BOLD : PDF_HELV;
  const arimo = pdfArimo(bold);
  const runs = [];
  const put = (font, hex, units) => {
    const last = runs[runs.length - 1];
    if (last && last.font === font) { last.hex += hex; last.units += units; } else runs.push({ font, hex, units });
  };
  for (const ch of String(text).normalize('NFC')) {
    const cp = ch.codePointAt(0);
    const code = (cp >= 32 && cp < 127) || (cp >= 160 && cp < 256) ? cp : PDF_WIN_ANSI[ch];
    const gid = arimo.cmap.get(cp);
    if (code) put('helv', pdfHex2(code), helv[code - 32]);
    else if (gid !== undefined) put('arimo', pdfHex4(gid), arimo.font.widths[gid]);
    else for (const m of `[U+${cp.toString(16).toUpperCase().padStart(4, '0')}]`) put('helv', pdfHex2(m.charCodeAt(0)), helv[m.charCodeAt(0) - 32]);
  }
  return runs;
}

// Width of a text in mm at `size` pt.
export function pdfTextWidth(text, size, bold = false) {
  const units = pdfRuns(text, bold).reduce((sum, r) => sum + r.units, 0);
  return units / 1000 * size / PDF_MM;
}

// A text wrapped to `widthMm` at `size` pt: an array of lines. Breaks at
// spaces, keeps the line breaks ('\n', also '\r\n') of the text (an empty
// line stays one), and breaks a word wider than the line hard, by
// characters. Runs of spaces and tabs count as one space.
export function pdfWrap(text, widthMm, sizePt, bold = false) {
  const wide = s => pdfTextWidth(s, sizePt, bold);
  const lines = [];
  for (const para of String(text ?? '').replace(/\r\n?/g, '\n').split('\n')) {
    let line = '';
    for (const word of para.split(/[ \t]+/).filter(Boolean)) {
      if (line && wide(`${line} ${word}`) <= widthMm) { line = `${line} ${word}`; continue; }
      if (line) { lines.push(line); line = ''; }
      let rest = word;
      while (rest.length > 1 && wide(rest) > widthMm) {
        let n = 1;
        while (n < rest.length && wide(rest.slice(0, n + 1)) <= widthMm) n++;
        // never split a surrogate pair
        if (n < rest.length && /[\ud800-\udbff]/.test(rest[n - 1])) n--;
        lines.push(rest.slice(0, n));
        rest = rest.slice(n);
      }
      line = rest;
    }
    lines.push(line);
  }
  return lines;
}

export const pdfNum = v => (Math.round(v * 100) / 100).toString();

// The fill colour operator: a gray level, or [r, g, b].
function pdfFillColor(c) {
  return Array.isArray(c) ? `${c.map(pdfNum).join(' ')} rg` : `${pdfNum(c)} g`;
}

// The stroke colour operator: a gray level, or [r, g, b].
function pdfStrokeColor(c) {
  return Array.isArray(c) ? `${c.map(pdfNum).join(' ')} RG` : `${pdfNum(c)} G`;
}

// The address of the tool that made a PDF (its folder, without query and hash), for the page
// footer; '' off the web (a file:// bundle has no address worth printing).
export function pdfToolUrl() {
  try {
    if (typeof location === 'undefined' || !/^https?:$/.test(location.protocol)) return '';
    return new URL('.', location.href).href;
  } catch { return ''; }
}

// The tool's address in a footer: one small line at (x, baseline y).
export function pdfFooterUrl(cv, x, y) {
  const url = pdfToolUrl();
  if (url) cv.text(url, x, y, { size: 7, gray: 0.35 });
}

// A content stream drawn in mm from the top left of a page { width, height }.
export function pdfCanvas({ height }) {
  const ops = [];
  const X = x => pdfNum(x * PDF_MM), Y = y => pdfNum((height - y) * PDF_MM);
  return {
    ops,
    line(x1, y1, x2, y2, { width = 0.6, gray = 0, color = null, dash = null } = {}) {
      ops.push(`${pdfNum(width)} w ${pdfStrokeColor(color || gray)} ${dash ? `[${dash.join(' ')}] 0 d` : '[] 0 d'} ${X(x1)} ${Y(y1)} m ${X(x2)} ${Y(y2)} l S`);
    },
    // an outlined rectangle (top left x, y; size w, h)
    rect(x, y, w, h, { width = 0.6, gray = 0, color = null, dash = null } = {}) {
      ops.push(`${pdfNum(width)} w ${pdfStrokeColor(color || gray)} ${dash ? `[${dash.join(' ')}] 0 d` : '[] 0 d'} ${X(x)} ${Y(y + h)} ${pdfNum(w * PDF_MM)} ${pdfNum(h * PDF_MM)} re S`);
    },
    // a circle (centre cx, cy; radius r) as four Bezier curves; `solid`
    // fills it (a chosen option)
    circle(cx, cy, r, { width = 0.6, gray = 0, solid = false } = {}) {
      const k = r * 0.5523, p = (x, y) => `${X(x)} ${Y(y)}`;
      ops.push(`${pdfNum(width)} w ${pdfNum(gray)} G ${pdfNum(gray)} g [] 0 d ${p(cx + r, cy)} m `
        + `${p(cx + r, cy + k)} ${p(cx + k, cy + r)} ${p(cx, cy + r)} c `
        + `${p(cx - k, cy + r)} ${p(cx - r, cy + k)} ${p(cx - r, cy)} c `
        + `${p(cx - r, cy - k)} ${p(cx - k, cy - r)} ${p(cx, cy - r)} c `
        + `${p(cx + k, cy - r)} ${p(cx + r, cy - k)} ${p(cx + r, cy)} c ${solid ? 'B' : 'S'}`);
    },
    // Drawing between clip(x, y, w, h) and unclip() is cut at that rectangle (hatching in a bar).
    clip(x, y, w, h) {
      ops.push(`q ${X(x)} ${Y(y + h)} ${pdfNum(w * PDF_MM)} ${pdfNum(h * PDF_MM)} re W n`);
    },
    unclip() { ops.push('Q'); },
    // `gray` (0 black .. 1 white) or a colour [r, g, b] (0..1 each)
    fill(x, y, w, h, gray) {
      ops.push(`${pdfFillColor(gray)} ${X(x)} ${Y(y + h)} ${pdfNum(w * PDF_MM)} ${pdfNum(h * PDF_MM)} re f`);
    },
    // baseline at y; align: left | center | right of x; `color` [r, g, b]
    // instead of `gray`
    text(str, x, y, { size = 9, bold = false, gray = 0, color = null, align = 'left' } = {}) {
      const w = pdfTextWidth(str, size, bold);
      const left = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
      // Helvetica is /F1 (bold /F2), Arimo /F3 (bold /F4): a switch of font
      // before each run that is in the other one
      const fonts = { helv: bold ? 'F2' : 'F1', arimo: bold ? 'F4' : 'F3' };
      let font = 'helv';
      const shows = pdfRuns(str, bold).map(r => {
        const tf = r.font === font ? '' : `/${fonts[r.font]} ${pdfNum(size)} Tf `;
        font = r.font;
        return `${tf}<${r.hex}> Tj`;
      });
      ops.push(`BT /${fonts.helv} ${pdfNum(size)} Tf ${pdfFillColor(color || gray)} ${X(left)} ${Y(y)} Td ${shows.join(' ') || '<> Tj'} ET`);
    },
  };
}

// The objects of an embedded Arimo weight, numbered from `first`: Type0
// font (Identity-H: 2 byte glyph ids), its CIDFontType2 with the widths,
// the font descriptor, the TrueType file (ASCIIHex, so the PDF stays ASCII)
// and the ToUnicode map (copying text out of the PDF gives the letters).
function pdfArimoObjects(bold, first) {
  const { font, cmap } = pdfArimo(bold);
  const name = `${bold ? 'OEBGAB' : 'OEBGAA'}+${font.base}`;
  const ttf = atob(font.ttf);
  const hex = `${Array.from(ttf, c => pdfHex2(c.charCodeAt(0))).join('')}>`;
  const toUni = new Map();
  for (const [cp, gid] of cmap) if (!toUni.has(gid)) toUni.set(gid, cp);
  const pairs = [...toUni].map(([gid, cp]) => `<${pdfHex4(gid)}> <${pdfHex4(cp)}>`);
  const chunks = [];
  for (let i = 0; i < pairs.length; i += 100) {
    const part = pairs.slice(i, i + 100);
    chunks.push(`${part.length} beginbfchar\n${part.join('\n')}\nendbfchar`);
  }
  const cmapText = '/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n'
    + '/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n'
    + '/CMapName /Adobe-Identity-UCS def\n/CMapType 2 def\n'
    + `1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n${chunks.join('\n')}\n`
    + 'endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend';
  return [
    `<< /Type /Font /Subtype /Type0 /BaseFont /${name} /Encoding /Identity-H /DescendantFonts [${first + 1} 0 R] /ToUnicode ${first + 4} 0 R >>`,
    `<< /Type /Font /Subtype /CIDFontType2 /BaseFont /${name} /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> `
      + `/FontDescriptor ${first + 2} 0 R /CIDToGIDMap /Identity /DW 1000 /W [0 [${font.widths.join(' ')}]] >>`,
    `<< /Type /FontDescriptor /FontName /${name} /Flags ${font.flags} /FontBBox [${font.bbox.join(' ')}] /ItalicAngle ${font.italicAngle} `
      + `/Ascent ${font.ascent} /Descent ${font.descent} /CapHeight ${font.capHeight} /StemV ${font.stemV} /FontFile2 ${first + 3} 0 R >>`,
    `<< /Length ${hex.length} /Length1 ${ttf.length} /Filter /ASCIIHexDecode >>\nstream\n${hex}\nendstream`,
    `<< /Length ${cmapText.length} >>\nstream\n${cmapText}\nendstream`,
  ];
}

// -> the PDF file as bytes (Uint8Array): the pages of `page` ({ width,
// height } in mm) and `title` in the document info. `content` is one
// page's content stream (from pdfCanvas().ops.join('\n')) or an array of
// them, one per page. The Arimo weights are embedded only when a page uses them.
export function pdfDocument(page, content, title) {
  const streams = Array.isArray(content) ? content : [content];
  const n = streams.length;
  const used = ['F3', 'F4'].filter(f => streams.some(c => c.includes(`/${f} `)));
  const fontRefs = { F1: 3 + 2 * n, F2: 4 + 2 * n };
  used.forEach((f, i) => { fontRefs[f] = 5 + 2 * n + 5 * i; });
  const fonts = `/Font << ${Object.entries(fontRefs).map(([f, o]) => `/${f} ${o} 0 R`).join(' ')} >>`;
  const box = `[0 0 ${pdfNum(page.width * PDF_MM)} ${pdfNum(page.height * PDF_MM)}]`;
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${streams.map((_, i) => `${3 + 2 * i} 0 R`).join(' ')}] /Count ${n} >>`,
  ];
  streams.forEach((c, i) => {
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox ${box} /Resources << ${fonts} >> /Contents ${4 + 2 * i} 0 R >>`,
      `<< /Length ${c.length} >>\nstream\n${c}\nendstream`);
  });
  objects.push(
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
  );
  for (const f of used) objects.push(...pdfArimoObjects(f === 'F4', fontRefs[f]));
  // the title in UTF-16BE: any letter shows in the viewer
  const utf16 = Array.from({ length: String(title).length }, (_, i) => pdfHex4(String(title).charCodeAt(i))).join('');
  objects.push(`<< /Title <feff${utf16}> /Producer (oe1ebg tools) >>`);
  // All ASCII (text as hex strings, the font as ASCIIHex): string length = byte length.
  let out = '%PDF-1.4\n';
  const offsets = objects.map((body, i) => {
    const at = out.length;
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return at;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map(o => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info ${objects.length} 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  const bytes = new Uint8Array(out.length);
  for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i);
  return bytes;
}

// UI: opens the PDF in a new tab (to print at its own size); downloads it as
// `filename` where the tab is blocked.
export function pdfOpen(bytes, filename) {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
  if (!window.open(url, '_blank')) {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
  }
  // the tab keeps it while open (a reload there needs the URL a while longer)
  setTimeout(() => URL.revokeObjectURL(url), 10 * 60000);
}
