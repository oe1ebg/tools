// The shared PDF writer (tools/shared/js/pdf.js): which font prints each
// character (Helvetica for WinAnsi, the embedded Arimo subset for the
// letters outside it, a [U+XXXX] code for the rest), widths, page sizes,
// a structurally valid file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PDF_A4_LANDSCAPE, PDF_A4_PORTRAIT, PDF_MM, pdfCanvas, pdfDocument, pdfNum, pdfRuns, pdfTextWidth, pdfWrap } from '../tools/shared/js/pdf.js';
import { PDF_ARIMO } from '../tools/shared/vendor/arimo/arimo-pdf.js';
import { latin1, pdfTextCalls, pdfTexts } from './pdf-text.mjs';

const helvHex = text => { const r = pdfRuns(text); assert.equal(r.length, 1); assert.equal(r[0].font, 'helv'); return r[0].hex; };

test('pdfRuns: German text in WinAnsi (Helvetica)', () => {
  assert.equal(helvHex('äöüßÄÖÜ'), 'e4f6fcdfc4d6dc');
  assert.equal(helvHex('–'), '96');
  assert.equal(helvHex('„“'), '8493');
  assert.equal(helvHex('…€'), '8580');
  assert.equal(helvHex('A b'), '412062');
});

test('pdfRuns: Š š Ž ž Œ œ Ÿ • ™ are WinAnsi codes, as wide as their letters', () => {
  assert.equal(helvHex('ŠšŽžŒœŸ•™'), '8a9a8e9e8c9c9f9599');
  assert.equal(pdfTextWidth('Š', 9), pdfTextWidth('S', 9));
  assert.equal(pdfTextWidth('ž', 9, true), pdfTextWidth('z', 9, true));
  assert.equal(pdfTextWidth('Ÿ', 9), pdfTextWidth('Y', 9));
});

test('pdfRuns: letters outside WinAnsi print in the embedded Arimo, with its widths', () => {
  const runs = pdfRuns('čćŁő');
  assert.equal(runs.length, 1);
  assert.equal(runs[0].font, 'arimo');
  assert.match(runs[0].hex, /^[0-9a-f]{16}$/); // 2 bytes (glyph id) per letter
  // Arimo has the metrics of Helvetica: č as wide as c, Ł as L
  assert.equal(pdfTextWidth('č', 9), pdfTextWidth('c', 9));
  assert.equal(pdfTextWidth('Ł', 9), pdfTextWidth('L', 9));
  assert.equal(pdfTextWidth('ő', 9, true), pdfTextWidth('o', 9, true));
  // the bold weight has its own glyphs
  assert.equal(pdfRuns('č', true)[0].font, 'arimo');
  const gids = runs[0].hex.match(/.{4}/g).map(h => parseInt(h, 16));
  assert.equal(runs[0].units, gids.reduce((sum, g) => sum + PDF_ARIMO.regular.widths[g], 0));
});

test('pdfRuns: a mixed word switches fonts in order, nothing lost', () => {
  const runs = pdfRuns('Kovačić');
  assert.deepEqual(runs.map(r => r.font), ['helv', 'arimo', 'helv', 'arimo']);
  assert.equal(runs[0].hex, '4b6f7661');
  const cv = pdfCanvas(PDF_A4_PORTRAIT);
  cv.text('Kovačić', 10, 10);
  cv.text('Łukasz', 10, 20, { bold: true });
  assert.match(cv.ops[0], /^BT \/F1 9 Tf .* Td <4b6f7661> Tj \/F3 9 Tf <[0-9a-f]{4}> Tj \/F1 9 Tf <69> Tj \/F3 9 Tf <[0-9a-f]{4}> Tj ET$/);
  assert.match(cv.ops[1], /^BT \/F2 9 Tf .* Td \/F4 9 Tf <[0-9a-f]{4}> Tj \/F2 9 Tf <756b61737a> Tj ET$/);
  assert.deepEqual(pdfTextCalls(cv.ops.join('\n')).map(c => c.text), ['Kovačić', 'Łukasz']);
});

test('pdfRuns: a character with no glyph prints as its code, never as "?"', () => {
  assert.equal(helvHex('日'), [...'[U+65E5]'].map(c => c.charCodeAt(0).toString(16)).join(''));
  assert.equal(pdfTextWidth('日', 9), pdfTextWidth('[U+65E5]', 9));
  assert.equal(pdfTextWidth('a😀b', 9), pdfTextWidth('a[U+1F600]b', 9));
  assert.equal(pdfTextWidth('Ж\u0007', 9), pdfTextWidth('[U+0416][U+0007]', 9));
  const cv = pdfCanvas(PDF_A4_PORTRAIT);
  cv.text('x日😀', 10, 10);
  assert.deepEqual(pdfTextCalls(cv.ops[0]).map(c => c.text), ['x[U+65E5][U+1F600]']);
  assert.ok(!cv.ops[0].includes('3f'));
});

test('pdfRuns: a decomposed letter prints as the composed one', () => {
  assert.deepEqual(pdfRuns('c\u030c'), pdfRuns('č'));
  assert.deepEqual(pdfRuns('a\u0308'), pdfRuns('ä'));
});

test('pdfCanvas: text in WinAnsi gives the same operator as before, the document no font file', () => {
  const cv = pdfCanvas(PDF_A4_PORTRAIT);
  cv.text('Größe – „Test“', 10, 40, { bold: true, size: 10 });
  assert.equal(cv.ops[0], 'BT /F2 10 Tf 0 g 28.35 728.5 Td <4772f6df65209620845465737493> Tj ET');
  cv.text('', 10, 50);
  assert.equal(cv.ops[1], 'BT /F1 9 Tf 0 g 28.35 700.16 Td <> Tj ET');
  const pdf = latin1(pdfDocument(PDF_A4_PORTRAIT, cv.ops.join('\n'), 'x'));
  assert.ok(!pdf.includes('/FontFile2'));
  assert.ok(!pdf.includes('/F3') && !pdf.includes('/F4'));
});

test('pdfDocument: the Arimo weights a page uses are embedded once, xref intact', () => {
  const p1 = pdfCanvas(PDF_A4_PORTRAIT), p2 = pdfCanvas(PDF_A4_PORTRAIT);
  p1.text('Frau Kovačić', 10, 10);
  p2.text('Łukasz', 10, 10);
  p2.text('Őry', 10, 20, { bold: true });
  const pdf = latin1(pdfDocument(PDF_A4_PORTRAIT, [p1.ops.join('\n'), p2.ops.join('\n')], 'Kovačić'));
  assert.ok(/^[\x0a\x20-\x7e]*$/.test(pdf), 'all ASCII');
  assert.equal((pdf.match(/\/Subtype \/Type0 /g) || []).length, 2);
  assert.equal((pdf.match(/\/Encoding \/Identity-H/g) || []).length, 2);
  assert.equal((pdf.match(/\/FontFile2 /g) || []).length, 2);
  assert.equal((pdf.match(/\/ToUnicode /g) || []).length, 2);
  assert.match(pdf, /\/BaseFont \/OEBGAA\+Arimo /);
  assert.match(pdf, /\/BaseFont \/OEBGAB\+Arimo-Bold /);
  // every page names all four fonts, and each points at its font object
  const fonts = pdf.match(/\/Font << \/F1 (\d+) 0 R \/F2 (\d+) 0 R \/F3 (\d+) 0 R \/F4 (\d+) 0 R >>/);
  assert.ok(fonts);
  const start = Number(pdf.match(/startxref\n(\d+)\n/)[1]);
  const entries = [...pdf.slice(start).matchAll(/(\d{10}) 00000 n /g)].map(m => Number(m[1]));
  entries.forEach((at, i) => assert.ok(pdf.slice(at).startsWith(`${i + 1} 0 obj\n`), `object ${i + 1}`));
  assert.ok(pdf.slice(entries[fonts[3] - 1]).includes('/Subtype /Type0 /BaseFont /OEBGAA+Arimo '));
  assert.ok(pdf.slice(entries[fonts[4] - 1]).includes('/Subtype /Type0 /BaseFont /OEBGAB+Arimo-Bold '));
  // the font file: /Length is the hex text, /Length1 the TrueType bytes
  const file = pdf.match(/<< \/Length (\d+) \/Length1 (\d+) \/Filter \/ASCIIHexDecode >>\nstream\n([0-9a-f]*>)\nendstream/);
  assert.equal(file[3].length, Number(file[1]));
  assert.equal((file[3].length - 1) / 2, Number(file[2]));
  assert.ok(file[3].startsWith('00010000')); // a TrueType file
  // every stream /Length is right
  for (const m of pdf.matchAll(/\/Length (\d+)[^>]*>>\nstream\n/g)) {
    assert.equal(pdf.slice(m.index + m[0].length + Number(m[1]), m.index + m[0].length + Number(m[1]) + 10), '\nendstream');
  }
  assert.deepEqual(pdfTexts(pdf), ['Frau Kovačić', 'Łukasz', 'Őry']);
  // the ToUnicode map gives the letters back
  assert.match(pdf, /beginbfchar\n[\s\S]*<[0-9a-f]{4}> <0142>/); // Ł
});

test('pdfDocument: only the regular weight, when only it is used', () => {
  const cv = pdfCanvas(PDF_A4_PORTRAIT);
  cv.text('č', 10, 10);
  const pdf = latin1(pdfDocument(PDF_A4_PORTRAIT, cv.ops.join('\n'), 'x'));
  assert.match(pdf, /\/Font << \/F1 5 0 R \/F2 6 0 R \/F3 7 0 R >>/);
  assert.equal((pdf.match(/\/FontFile2 /g) || []).length, 1);
  assert.match(pdf, /\/Size 13 \/Root 1 0 R \/Info 12 0 R/);
});

test('pdfDocument: the title in UTF-16', () => {
  const pdf = latin1(pdfDocument(PDF_A4_PORTRAIT, '', 'Ä – Ł'));
  assert.match(pdf, /\/Title <feff00c40020201300200141> /);
});

test('the font module: the letters of the names, two TrueType files', () => {
  for (const weight of ['regular', 'bold']) {
    const font = PDF_ARIMO[weight];
    const cps = new Set(font.cmap.split(' ').map(p => parseInt(p.split(':')[0], 16)));
    for (const ch of 'čćŁőșțəŠ') assert.ok(cps.has(ch.codePointAt(0)), `${weight} ${ch}`);
    assert.equal(Buffer.from(font.ttf, 'base64').readUInt32BE(0), 0x00010000);
  }
});

test('pdfTextWidth: Helvetica widths, bold wider, scales with the size', () => {
  const w = pdfTextWidth('Hello', 10); // H722 e556 l222 l222 o556 = 2278
  assert.ok(Math.abs(w - 2.278 * 10 / PDF_MM) < 1e-9);
  assert.ok(pdfTextWidth('Hello', 10, true) > w);
  assert.ok(Math.abs(pdfTextWidth('Hello', 20) - 2 * w) < 1e-9);
  assert.equal(pdfTextWidth('', 10), 0);
  // the exact widths of the AFM files, also outside ASCII
  assert.equal(pdfTextWidth('ä', 9), pdfTextWidth('a', 9));
  assert.ok(Math.abs(pdfTextWidth('ß', 10) - 6.11 / PDF_MM) < 1e-9);
  assert.ok(Math.abs(pdfTextWidth('…', 10) - 10 / PDF_MM) < 1e-9);
});

test('pdfNum: at most two decimals', () => {
  assert.equal(pdfNum(1.23456), '1.23');
  assert.equal(pdfNum(2), '2');
});

function build(page) {
  const cv = pdfCanvas(page);
  cv.line(10, 10, 100, 10);
  cv.fill(10, 20, 30, 5, 0.9);
  cv.text('Größe – „Test“', 10, 40, { bold: true });
  return pdfDocument(page, cv.ops.join('\n'), 'Titel – Ä');
}

for (const [name, page, w, h] of [['landscape', PDF_A4_LANDSCAPE, 297, 210], ['portrait', PDF_A4_PORTRAIT, 210, 297]]) {
  test(`pdfDocument: A4 ${name}, MediaBox and xref`, () => {
    const pdf = latin1(build(page));
    assert.ok(pdf.startsWith('%PDF-1.4\n'));
    assert.ok(pdf.endsWith('%%EOF\n'));
    const box = pdf.match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/);
    assert.equal(box[1], pdfNum(w * PDF_MM));
    assert.equal(box[2], pdfNum(h * PDF_MM));
    // the y axis is flipped against the page height
    assert.equal(pdf.match(/0 G \[\] 0 d [\d.]+ ([\d.]+) m/)[1], pdfNum((page.height - 10) * PDF_MM));
    const start = Number(pdf.match(/startxref\n(\d+)\n/)[1]);
    assert.ok(pdf.slice(start).startsWith('xref\n'));
    const entries = [...pdf.slice(start).matchAll(/(\d{10}) 00000 n /g)].map(m => Number(m[1]));
    assert.equal(entries.length, 7);
    entries.forEach((at, i) => assert.ok(pdf.slice(at).startsWith(`${i + 1} 0 obj\n`)));
    const len = Number(pdf.match(/\/Length (\d+)/)[1]);
    const body = pdf.match(/stream\n([\s\S]*)\nendstream/)[1];
    assert.equal(body.length, len);
    assert.deepEqual(pdfTexts(pdf), ['Größe – „Test“']);
    assert.ok(pdf.includes('/Title <feff0054006900740065006c00202013002000c4>'));
  });
}

test('pdfCanvas: text alignment and the fonts', () => {
  const cv = pdfCanvas(PDF_A4_PORTRAIT);
  cv.text('ab', 100, 50, { align: 'center', size: 10 });
  cv.text('ab', 100, 50, { align: 'right', bold: true });
  assert.match(cv.ops[0], /\/F1 10 Tf/);
  assert.match(cv.ops[1], /\/F2 9 Tf/);
  const left = Number(cv.ops[0].match(/g ([\d.]+) [\d.]+ Td/)[1]);
  assert.ok(Math.abs(left - (100 - pdfTextWidth('ab', 10) / 2) * PDF_MM) < 0.01);
});

test('pdfCanvas: rect outlines and circle (four curves, stroked or filled)', () => {
  const cv = pdfCanvas(PDF_A4_PORTRAIT);
  cv.rect(10, 20, 30, 5, { width: 1, dash: [2, 1] });
  // top left (10, 20), size 30 x 5 mm: the PDF rectangle starts at its lower left
  assert.equal(cv.ops[0], `1 w 0 G [2 1] 0 d ${pdfNum(10 * PDF_MM)} ${pdfNum((297 - 25) * PDF_MM)} ${pdfNum(30 * PDF_MM)} ${pdfNum(5 * PDF_MM)} re S`);
  cv.circle(50, 60, 2);
  cv.circle(50, 60, 2, { solid: true });
  assert.match(cv.ops[1], /^0\.6 w 0 G 0 g \[\] 0 d [\d. ]+ m( [\d. ]+){6} c( [\d. ]+){6} c( [\d. ]+){6} c( [\d. ]+){6} c S$/);
  assert.ok(cv.ops[2].endsWith(' c B'));
  // starts at the right-most point (cx + r, cy)
  assert.ok(cv.ops[1].includes(`${pdfNum(52 * PDF_MM)} ${pdfNum((297 - 60) * PDF_MM)} m`));
});

test('pdfDocument: several pages, Kids / Count and xref', () => {
  const pages = ['A', 'B', 'C'].map(t => { const cv = pdfCanvas(PDF_A4_PORTRAIT); cv.text(t, 10, 20); return cv.ops.join('\n'); });
  const pdf = latin1(pdfDocument(PDF_A4_PORTRAIT, pages, 'Drei'));
  assert.match(pdf, /\/Type \/Pages \/Kids \[3 0 R 5 0 R 7 0 R\] \/Count 3/);
  assert.equal((pdf.match(/\/Type \/Page \/Parent/g) || []).length, 3);
  const start = Number(pdf.match(/startxref\n(\d+)\n/)[1]);
  const entries = [...pdf.slice(start).matchAll(/(\d{10}) 00000 n /g)].map(m => Number(m[1]));
  assert.equal(entries.length, 11); // catalog, pages, 3 x (page, stream), 2 fonts, info
  entries.forEach((at, i) => assert.ok(pdf.slice(at).startsWith(`${i + 1} 0 obj\n`), `object ${i + 1}`));
  assert.match(pdf, /\/Size 12 \/Root 1 0 R \/Info 11 0 R/);
  // every page names the two fonts, which sit after the pages
  assert.equal((pdf.match(/\/Font << \/F1 9 0 R \/F2 10 0 R >>/g) || []).length, 3);
  assert.equal((pdf.match(/\/F1 (\d+) 0 R \/F2 (\d+) 0 R/g) || []).length, 3);
  const f1 = Number(pdf.match(/\/F1 (\d+) 0 R/)[1]);
  assert.ok(pdf.slice(entries[f1 - 1]).startsWith(`${f1} 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica `));
  const streams = [...pdf.matchAll(/\/Length (\d+) >>\nstream\n([\s\S]*?)\nendstream/g)];
  assert.equal(streams.length, 3);
  streams.forEach(m => assert.equal(m[2].length, Number(m[1])));
  // an array of one page is the single-string document
  assert.equal(latin1(pdfDocument(PDF_A4_PORTRAIT, [pages[0]], 'x')), latin1(pdfDocument(PDF_A4_PORTRAIT, pages[0], 'x')));
});

test('pdfWrap: breaks at spaces, within the width, umlauts and line breaks kept', () => {
  const text = 'Für die Übung am Wochenende werden alle Stationen gebeten, größere Abstände einzuhalten und die Ölstände zu melden.';
  const lines = pdfWrap(text, 60, 10);
  assert.ok(lines.length > 2);
  for (const l of lines) assert.ok(pdfTextWidth(l, 10) <= 60, l);
  assert.equal(lines.join(' '), text);
  assert.deepEqual(pdfWrap('Zeile eins\nZeile zwei\r\n\nnach Leerzeile', 200, 10), ['Zeile eins', 'Zeile zwei', '', 'nach Leerzeile']);
  assert.deepEqual(pdfWrap('', 50, 10), ['']);
  assert.deepEqual(pdfWrap('kurz', 50, 10), ['kurz']);
  // bold is wider
  assert.ok(pdfWrap(text, 60, 10, true).length >= lines.length);
});

test('pdfWrap: names with letters outside WinAnsi wrap within the width, nothing lost', () => {
  const text = 'Frau Kovačić, Škodagasse 3, vermisst Herrn Łukasz Őry. Zuletzt gesehen mit Herrn Đorđević in der Čapekgasse.';
  for (const bold of [false, true]) {
    const lines = pdfWrap(text, 50, 10, bold);
    assert.ok(lines.length > 2);
    for (const l of lines) assert.ok(pdfTextWidth(l, 10, bold) <= 50, l);
    assert.equal(lines.join(' '), text);
  }
});

test('pdfWrap: a word wider than the line is broken hard, nothing lost', () => {
  const word = 'Donaudampfschifffahrtsgesellschaftskapitänsmützenabzeichen';
  const lines = pdfWrap(`vor ${word} nach`, 30, 10);
  for (const l of lines) assert.ok(pdfTextWidth(l, 10) <= 30, l);
  assert.equal(lines.join('').replace(/ /g, ''), `vor${word}nach`);
  assert.ok(lines.length >= 3);
  // a line narrower than one letter still advances (one character per line)
  assert.deepEqual(pdfWrap('abc', 0.1, 10), ['a', 'b', 'c']);
});

test('pdfCanvas: a colour [r, g, b] for text and fills, gray stays the default', () => {
  const cv = pdfCanvas(PDF_A4_PORTRAIT);
  cv.text('NOTFALL', 10, 10, { color: [1, 1, 1] });
  cv.fill(10, 10, 20, 5, [0.776, 0.157, 0.157]);
  cv.text('Text', 10, 20);
  cv.fill(10, 20, 5, 5, 0.5);
  const ops = cv.ops.join('\n');
  assert.match(ops, /\b1 1 1 rg\b/);
  assert.match(ops, /\b0\.78 0\.16 0\.16 rg\b/);
  assert.match(ops, /\b0 g\b/);
  assert.match(ops, /\b0\.5 g\b/);
});
