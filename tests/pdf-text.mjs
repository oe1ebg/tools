// Reading back the text that the shared PDF writer (tools/shared/js/pdf.js)
// drew, for the tests: Helvetica /F1 and /F2 in WinAnsi, the embedded
// Arimo /F3 and /F4 as glyph ids (decoded through the font's cmap).
import { PDF_ARIMO } from '../tools/shared/vendor/arimo/arimo-pdf.js';

// The PDF bytes as a string of one character per byte (the file is ASCII).
export const latin1 = bytes => Buffer.from(bytes).toString('latin1');

const winAnsi = new TextDecoder('windows-1252');
const glyphs = font => {
  const byGid = new Map();
  for (const pair of font.cmap.split(' ')) {
    const [cp, gid] = pair.split(':').map(h => parseInt(h, 16));
    if (!byGid.has(gid)) byGid.set(gid, String.fromCodePoint(cp));
  }
  return byGid;
};
const ARIMO = { F3: glyphs(PDF_ARIMO.regular), F4: glyphs(PDF_ARIMO.bold) };

function decode(font, hex) {
  if (ARIMO[font]) return hex.match(/.{4}/g)?.map(h => ARIMO[font].get(parseInt(h, 16)) ?? '�').join('') ?? '';
  return winAnsi.decode(Uint8Array.from(hex.match(/../g) ?? [], h => parseInt(h, 16)));
}

// The content streams of the pages, in page order (not the font streams).
export function pdfPageStreams(pdf) {
  return [...pdf.matchAll(/\/Contents (\d+) 0 R/g)].map(([, n]) => {
    const m = pdf.match(new RegExp(`(?:^|\\n)${n} 0 obj\\n<< /Length (\\d+) >>\\nstream\\n`));
    const start = m.index + m[0].length;
    return pdf.slice(start, start + Number(m[1]));
  });
}

// The text calls of a content stream, in order: [{ text, font, bold, size, x, y }]
// (font the first one of the call, x and y of the baseline in pt).
export function pdfTextCalls(stream) {
  return [...stream.matchAll(/BT \/(F\d) ([\d.]+) Tf [\d. ]+ (?:rg|g) ([\d.-]+) ([\d.-]+) Td (.*?) ET/g)].map(m => {
    let font = m[1], text = '';
    for (const [, f, hex] of m[5].matchAll(/\/(F\d) [\d.]+ Tf|<([0-9a-f]*)> Tj/g)) {
      if (f) font = f; else text += decode(font, hex);
    }
    return { text, font: m[1], bold: m[1] === 'F2', size: Number(m[2]), x: Number(m[3]), y: Number(m[4]) };
  });
}

// Per page: its text calls.
export const pdfPages = pdf => pdfPageStreams(pdf).map(pdfTextCalls);

// All texts drawn, in order.
export const pdfTexts = pdf => pdfPages(pdf).flat().map(c => c.text);
