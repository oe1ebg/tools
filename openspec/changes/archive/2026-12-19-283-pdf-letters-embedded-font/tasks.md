## 1. Shared: the font

- [x] 1.1 `scripts/build_pdf_font.py`: download Arimo at the pinned commit, check the sha256, subset, write `tools/shared/vendor/arimo/arimo-pdf.js` and `LICENSE`
- [x] 1.2 `pyproject.toml` group `pdf-font` (fontTools), `uv.lock`, Justfile recipe `build-pdf-font`; run it once (owner decision of 2026-12-19)
- [x] 1.3 `tests/pdf.test.mjs` ("the font module: …"): the cmap has č ć Ł ő ș ț ə, both weights are TrueType files

## 2. Shared: the writer (`tools/shared/js/pdf.js`)

- [x] 2.1 `PDF_WIN_ANSI` with all 27 codes of 0x80–0x9F; Helvetica widths from the AFM files for all WinAnsi codes
- [x] 2.2 `pdfRuns()`: Helvetica code, Arimo glyph id or `[U+XXXX]`; `pdfTextWidth()` and the text operator read it; `pdfCode()`, `pdfHex()` and `PDF_BASE_LETTER` removed
- [x] 2.3 `pdfDocument()`: the Arimo objects for the weights in use, ToUnicode, UTF-16 title
- [x] 2.4 "Name with other letters" (writer part): `tests/pdf.test.mjs` ("pdfRuns: Š š Ž ž …", "pdfRuns: letters outside WinAnsi …", "pdfRuns: a mixed word …", "pdfDocument: the Arimo weights …"), failing before the change
- [x] 2.5 "Character without a glyph" (writer part): `tests/pdf.test.mjs` ("pdfRuns: a character with no glyph …")
- [x] 2.6 "Long text with such names": `tests/pdf.test.mjs` ("pdfWrap: names with letters outside WinAnsi …")
- [x] 2.7 Text that printed correctly before: `tests/pdf.test.mjs` ("pdfCanvas: text in WinAnsi gives the same operator as before …")
- [x] 2.8 `tests/pdf-text.mjs`: one decoder for the PDF tests; `tests/notfunk-paperpdf.test.mjs`, `netlog-statspdf.test.mjs`, `confirm-logpdf.test.mjs`, `confirm-paperpdf.test.mjs` and `pdf.test.mjs` use it

## 3. Bundles

- [x] 3.1 `scripts/single_file.py`, `scripts/offline_tool.py`: the licence beside an imported vendored module goes into the single-file bundle
- [x] 3.2 `tests/confirm-offline.test.mjs`, `notfunk-offline.test.mjs`, `netlog-offline.test.mjs`: the bundle has `PDF_ARIMO` and the Arimo licence
- [x] 3.3 Manual check: `notfunk-offline.html` from `file://` prints a form with the names (Chromium, no console error)

## 4. Notfunk

- [x] 4.1 "Name with other letters": `tests/notfunk-paperpdf.test.mjs` ("formPdf and bookPdf: names with letters outside Latin-1 …")
- [x] 4.2 "Character without a glyph": `tests/notfunk-paperpdf.test.mjs` ("formPdf: a character with no glyph …")
- [x] 4.3 Manual check: the form and the book rendered with PDFium and macOS PDFKit

## 5. Confirm

- [x] 5.1 `tests/confirm-logpdf.test.mjs` ("names with letters outside Latin-1 …")
- [x] 5.2 Manual check: the log PDF rendered with PDFium and macOS PDFKit

## 6. Netlog

- [x] 6.1 "Polish name in the roster PDF": `tests/netlog-netpdf.test.mjs` ("rosterPdf: a Polish name …")
- [x] 6.2 "Estimated time present" keeps its tests; the letters in the statistics PDF: `tests/netlog-statspdf.test.mjs` ("PDF: names with letters outside Latin-1 …")
- [x] 6.3 Manual check: the roster PDF rendered with PDFium and macOS PDFKit

## 7. Documents

- [x] 7.1 `tools/shared/README.md` (file table, "PDF writer"), `tools/notfunk/README.md`, `tools/confirm/README.md`, root `README.md` (licences), `docs/data-sources.md`
- [x] 7.2 Capability designs: `notfunk-print` ("Consequences"), `netlog-export`, `netlog-statistics`, `confirm-print`; the Scope lines of `netlog-export` and `netlog-statistics`

## 8. Checks

- [x] 8.1 `just test`
- [x] 8.2 `just build`; `just vnu`
- [x] 8.3 Browser specs `notfunk`, `confirm`, `netlog-statistics` and `offline` in Chromium; the print and PDF tests in WebKit
- [x] 8.4 `just spec-validate`, then archive the change
