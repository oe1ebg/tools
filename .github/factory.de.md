# Fabrik (Archon Software Factory)

[English](factory.en.md)

Die Fabrik macht aus GitHub-Issues Pull Requests (PRs). Sie ist die Archon Software Factory mit dem Profil `site` von radio-cps-factory. Sie läuft auf dem Rechner des Eigentümers. Der Descriptor [`.archon/factory.json`](../.archon/factory.json) ist neben `AGENTS.md` die einzige Fabrik-Datei im Repository.

## Ablauf

1. Der Eigentümer legt ein Issue in den Auftrag der Fabrik (Label-Bindung des Rechners).
2. Die Fabrik plant die Arbeit, baut sie in einem eigenen Worktree ausgehend von `main`, führt die Prüfungen aus `AGENTS.md` aus und öffnet einen PR über ihre GitHub-App. Sie hält den PR am Issue fest. Eine Änderung des Verhaltens geht durch den OpenSpec-Ablauf aus `AGENTS.md`, „Specifications (OpenSpec)“: Der PR enthält die archivierte Änderung in `openspec/changes/archive/` und die aktualisierten Specs in `openspec/specs/`. Den Spec-Diff zusammen mit dem Code prüfen.
3. Die Fabrik wartet auf die verpflichtende Prüfung `ci-result` (alle fünf Browser-Projekte). Die Browser-Tests sind zugleich der Rauchtest der Pages-Vorschau (`https://oe1ebg.github.io/tools/pr/<N>/`); `pages.yml` schreibt den Vorschau-Link.
4. Die Fabrik berichtet im PR, mit einer Liste manueller Tests.
5. Der Eigentümer testet die Vorschau und sieht den PR durch. `land_gate` ist `shadow`: Die Fabrik beurteilt und fragt, der Eigentümer führt über die Merge-Queue zusammen (Rebase). Die Fabrik setzt nie Tags und schreibt nie direkt auf `main`.

**Ziel (später, noch nicht in Kraft):** Fabrik-PRs landen als Merge-Commits über die Merge-Queue. Die Queue-Methode wechselt von Rebase auf Merge-Commits. Die Fabrik reiht den PR selbst ein, sobald radio-cps-factory #368 funktioniert. Dann wechselt `land_gate` auf `policy`: Die zustimmende Durchsicht des Eigentümers ist die Entscheidung, und die Fabrik führt zusammen. Bis dahin bleibt das Regelwerk (Ruleset) unverändert.

## Fortschritt

Das Label `factory: in work` steht am Issue, solange die Fabrik daran arbeitet. Fragen erscheinen in `archon workflow attention`.

## Regeln

- Das Ruleset von `main` verlangt einen PR und die Prüfung `ci-result`. Nicht mehr als drei Fabrik-PRs gleichzeitig offen halten; die Pages-Seite hat Platz für etwa 13 Vorschauen.
- Eine Änderung an `.archon/`, `.github/`, `AGENTS.md`, `deploy/` oder an Docker-Dateien braucht die Zustimmung des Eigentümers (Profil). Die erzeugten Daten (`tools/shared/data/`, `tools/sota-alerts/data/`, `data-src/`) haben diesen Schutz nicht; die Durchsicht des Eigentümers ist die Prüfung.
- Die Regeln jeder Runde stehen in `AGENTS.md`. Eine Änderung an Benutzertext ändert den deutschen und den englischen Text. Englischer Text folgt ASD-STE100 Simplified Technical English.

## Betrieb

| Aufgabe | Befehl |
| --- | --- |
| Läufe ansehen | `archon workflow status`, `archon workflow items` |
| Eine Frage beantworten | `archon workflow attention`, dann `archon workflow answer <run-id> --occurrence <id>` |
| Lauf eines Issues stoppen | `archon workflow cancel --item issue-<N>` |
| Alle neuen Läufe stoppen | `archon hold set` (wieder starten: `archon hold lift`) |
| Bindungen anzeigen | `tools/factory_bindings.py --owner oe1ebg` in radio-cps-factory (Plan; `--apply` schreibt) |

## Einrichtung auf dem Rechner (einmalig, nachdem der Descriptor auf `main` liegt)

1. Die alten SDLC-Bindungen von tools entfernen: `~/.archon/triggers/sdlc-oe1ebg-tools-*`, `tools-handoff-*`, `tools-status-*`; die Label-Bindung `archon-triage` in `~/.archon/sources/github.json`; den Timer der Bau-Auswahl; den Symlink `~/.archon/workflows/oe1ebg-tools`; die Concurrency-Einträge `sdlc:…tools…` und `tools:*` in `~/.archon/config.yaml`.
2. Identität: In die `.git/config` des Checkouts ein `includeIf "onbranch:archon/**"` eintragen, das auf die Maschinen-gitconfig zeigt (Name, E-Mail, Signierschlüssel der Automatisierungs-Identität), wie in radio-cps-factory.
3. Die Labels `factory` und `factory: in work` im Repository anlegen.
4. Optionale Branch-Regel: signierte Commits verlangen (das Ruleset hat sie heute nicht). Vorher prüfen, dass die Merge-Queue weiter funktioniert.
5. Den Bindungsplan ausführen; er muss `oe1ebg/tools` mit Profil `site` und ohne Ablehnung zeigen. Dann `--apply` und ein erstes Issue beauftragen.
