// "About ADIF compliance & validation" (<details id="compliance"> in
// index.html): what the in-browser check covers, how the editor itself is
// verified, and where this build comes from. The build facts come from
// build-info.js (scripts/build_adif.py): self.ADIF_BUILD = { commit,
// version, release, run, adifmt, adifChecker, commitFull }; without it (dev server) the panel
// says "development build". app.js fills it once the page's language is
// known, and again when it changes.

import { el, fill } from '../../shared/js/dom.js';
import { REPO_URL, commitUrl, extLink, releaseText } from '../../shared/js/sources.js';
import { ADIF_SPEC_VERSION } from '../../shared/js/adif-spec-data.js';
import { tx } from '../../shared/js/i18n.js';

// "3.1.7" -> the spec page on adif.org.uk
export function adifSpecUrl(version = ADIF_SPEC_VERSION) {
  const v = String(version).replace(/\D/g, '');
  return `https://adif.org.uk/${v}/ADIF_${v}.htm`;
}

// adif-checker is pinned by a Go pseudo-version
// (v0.0.0-20260914171904-aa2fd1bfbb3d): its last part is the commit.
export function goModuleRev(version) {
  const m = /-(\d{14})-([0-9a-f]{12})$/.exec(String(version || ''));
  return m ? { rev: m[2], date: `${m[1].slice(0, 4)}-${m[1].slice(4, 6)}-${m[1].slice(6, 8)}` } : null;
}

// The facts the panel shows, from build-info.js (or nothing in dev): links
// point at the files of the commit the build came from, else at main.
export function complianceFacts(build) {
  const b = build || {};
  const commit = commitUrl(b.commit) ? b.commit : null;
  const ref = commit || 'main';
  const run = /^https:\/\/\S+\/actions\/runs\/(\d+)/.exec(String(b.run || ''));
  return {
    commit,
    release: releaseText(b.release) ? b.release : null,
    commitUrl: commit ? commitUrl(commit) : null,
    // GitHub's checks page needs the full SHA (/commit/<short>/checks is a 404)
    checksUrl: /^[0-9a-f]{40}$/.test(b.commitFull || '') ? `${commitUrl(b.commitFull)}/checks` : null,
    runUrl: run ? b.run : null,
    runId: run ? run[1] : null,
    version: b.version || null,
    adifmt: b.adifmt || null,
    adifChecker: b.adifChecker || null,
    file: path => `${REPO_URL}/blob/${ref}/${path}`,
    workflowUrl: `${REPO_URL}/actions/workflows/ci.yml`,
  };
}

const extIcon = () => el('span', { 'aria-hidden': 'true' }, ' ↗');

function adifmtItem(version) {
  const repo = 'https://github.com/flwyd/adif-multitool';
  return [extLink(repo, 'adifmt'), ' (adif-multitool ',
    version ? extLink(`${repo}/releases/tag/${version}`, version) : tx('pinned in tests/tools/go.mod', 'festgelegt in tests/tools/go.mod'), ')'];
}

function adifCheckerItem(version) {
  const repo = 'https://github.com/k0swe/adif-checker';
  const r = goModuleRev(version);
  return [extLink(repo, 'adif-checker'), ' (',
    r ? ['rev ', extLink(`${repo}/commit/${r.rev}`, r.rev.slice(0, 7)), tx(` of ${r.date}`, ` vom ${r.date}`)]
      : version || tx('pinned in tests/tools/go.mod', 'festgelegt in tests/tools/go.mod'), ')'].flat(); // el() flattens one level only
}

function provenance(f) {
  if (!f.commit) {
    return el('p', { class: 'mb-2' }, tx('Development build: no build information (', 'Entwicklungsstand: keine Build-Angaben ('),
      el('code', null, 'just build-adif'), tx(' writes build-info.js). ', ' erzeugt build-info.js). '), extLink(f.workflowUrl, tx('CI runs', 'CI-Läufe')), extIcon(), '.');
  }
  return el('ul', { class: 'mb-2' },
    el('li', null, f.release ? `Version ${f.release} · ` : null, 'Commit ', extLink(f.commitUrl, f.commit), extIcon(),
      f.checksUrl ? [' · ', extLink(f.checksUrl, tx('checks for this commit', 'Prüfungen dieses Commits')), extIcon()] : null),
    el('li', null,
      f.runUrl ? [tx('Built by ', 'Gebaut von '), extLink(f.runUrl, tx(`GitHub Actions run ${f.runId}`, `GitHub-Actions-Lauf ${f.runId}`)), extIcon()] : tx('Local build (not built by CI)', 'Lokal gebaut (nicht von der CI)'),
      f.version ? tx(` · content ${f.version}`, ` · Inhalt ${f.version}`) : null),
    el('li', null, tx('All CI runs: ', 'Alle CI-Läufe: '), extLink(f.workflowUrl, tx('workflow “CI”', 'Workflow „CI“')), extIcon()));
}

export function renderCompliance(root, build) {
  const f = complianceFacts(build);
  const v = ADIF_SPEC_VERSION;
  return fill(root,
    el('h2', { class: 'fs-6 mb-1' }, tx('What the check covers', 'Was die Prüfung abdeckt')),
    el('p', { class: 'mb-2' }, tx('Your browser checks every loaded file against ', 'Dieser Browser prüft jede geladene Datei gegen '),
      extLink(adifSpecUrl(v), `ADIF ${v}`), extIcon(),
      tx(': format syntax (ADI tags/lengths or ADX XML structure), data types, enumerations and ranges '
        + '(generated from the specification’s own machine-readable exports), and cross-field checks '
        + '(band and frequency, mode and submode, locator extensions, …). After the first edit, the editor checks the log again. '
        + 'It uses ADI export semantics for an ADI-only log, and source-format record semantics when the log has ADX files. The editor checks each export again after the conversion decisions. ADX schema checks run in tests and CI, not in this browser.',
      ': Formatsyntax (ADI-Tags und -Längen oder ADX-XML-Struktur), Datentypen, Aufzählungen und Wertebereiche '
        + '(erzeugt aus den maschinenlesbaren Exporten der Spezifikation selbst) und feldübergreifende Prüfungen '
        + '(Band und Frequenz, Mode und Submode, Locator-Erweiterungen, …). Nach der ersten Änderung prüft der Editor das Log neu. '
        + 'Ein reines ADI-Log prüft er so, wie es als ADI exportiert würde, mit geladenem ADX nach der Bedeutung des Ausgangsformats. Der Editor prüft jeden Export nach den Umwandlungsentscheidungen eigens. ADX-Schemaprüfungen laufen in Tests und CI, nicht in diesem Browser.')),
    el('ul', { class: 'mb-2' },
      el('li', null, el('span', { class: 'sev-error' }, tx('error', 'Fehler')), tx(': syntax or specification violation. The file is not valid ADIF.', ': Verstoß gegen Syntax oder Spezifikation. Die Datei ist kein gültiges ADIF.')),
      el('li', null, el('span', { class: 'sev-warning' }, tx('warning', 'Warnung')), tx(': valid, but inconsistent or suspicious.', ': gültig, aber widersprüchlich oder verdächtig.')),
      el('li', null, el('span', { class: 'sev-info' }, tx('info', 'Hinweis')), tx(': interoperability hint.', ': Hinweis zur Austauschbarkeit.'))),
    el('p', { class: 'mb-2' }, tx('Valid means: no error. Warnings and infos never make a file invalid.', 'Gültig heißt: kein Fehler. Warnungen und Hinweise machen eine Datei nie ungültig.')),

    el('h2', { class: 'fs-6 mb-1' }, tx('How this editor is verified', 'Wie dieser Editor geprüft wird')),
    el('ul', { class: 'mb-2' },
      el('li', null, tx('The ', 'Die '), extLink(f.file('tests/adif-official.test.mjs'), tx('official ADIF test QSOs', 'offiziellen ADIF-Test-QSOs')), extIcon(),
        tx(' (every field and enumeration value) pass the validator without a single issue, and the editor’s export of them has no error.', ' (jedes Feld und jeder Aufzählungswert) bestehen die Prüfung ohne einen einzigen Befund, und ihr Export aus dem Editor hat keinen Fehler.')),
      el('li', null, tx('Tests check ADX imports and exports independently against the committed official generic/import and version-specific/export schemas, with a documented workaround for an upstream regex defect.', 'Tests prüfen ADX-Importe und -Exporte unabhängig gegen die eingecheckten offiziellen Schemas (allgemein/Import und versionsgenau/Export), mit einer dokumentierten Umgehung eines Regex-Fehlers im Original.')),
      el('li', null, tx('A test reads the .adi export with a ', 'Ein Test liest den .adi-Export mit einem '), extLink(f.file('tests/adif-spec.mjs'), tx('strict, independent reader', 'strengen, unabhängigen Leser')), extIcon(), '.'),
      el('li', null, tx('CI cross-checks the editor against ', 'CI prüft den Editor gegen '), adifmtItem(f.adifmt), tx(' and ', ' und '), adifCheckerItem(f.adifChecker),
        tx(' on every change to ADIF code, on every release and every week. CI does not publish a release whose cross-checks fail.', ' bei jeder Änderung am ADIF-Code, bei jedem Release und jede Woche. CI veröffentlicht kein Release mit fehlgeschlagener Gegenprüfung.')),
      el('li', null, tx('Where those tools disagree, the specification decides: ', 'Wo diese Werkzeuge abweichen, entscheidet die Spezifikation: '),
        extLink(`${f.file('tools/adif/README.md')}#cross-checks-with-other-tools`, tx('known differences', 'bekannte Abweichungen')), extIcon(), '.')),

    el('h2', { class: 'fs-6 mb-1' }, tx('This build', 'Dieser Build')),
    provenance(f));
}

