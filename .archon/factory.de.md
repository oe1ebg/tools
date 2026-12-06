# Fabrik (Archon)

[English](factory.en.md)

Die Fabrik macht aus GitHub-Issues Pull Requests (PRs), die zur Durchsicht bereit sind. Sie verwendet [Archon](https://archon.diy/) und dessen mitgeliefertes SDLC-Paket. Archon läuft auf dem Rechner des Eigentümers. Der Eigentümer sieht jeden PR durch und führt ihn zusammen. Die Fabrik führt nie zusammen, setzt keine Tags und schreibt nie direkt auf `main`.

## Ablauf

1. Der Eigentümer setzt das Label `archon-triage` auf ein Issue.
2. Archon liest das Issue (Triage). Danach plant es die Arbeit, untersucht eine Ursache oder stellt eine Frage. Fragen stehen im Issue.
3. Die Bau-Runde schreibt die Änderung in einem eigenen Worktree, ausgehend von `main`. Sie führt die Prüfungen aus, die `AGENTS.md` für die Änderung nennt. Dann öffnet sie einen PR, sieht ihn durch und korrigiert ihn.
4. Endet die Runde mit „ready“, startet der Workflow `tools-handoff`. Er macht diese Schritte:
   - er wartet auf die CI (die verpflichtende Prüfung `ci-result`, alle fünf Browser-Projekte) und auf die GitHub-Pages-Vorschau unter `https://oe1ebg.github.io/tools/pr/<N>/`;
   - er öffnet die Vorschau jedes betroffenen Werkzeugs in Chromium und hält Fehler fest;
   - er prüft, dass jeder Commit von ebirn-machine stammt und GitHub die Signatur als „Verified“ zeigt;
   - er markiert den PR nur dann als „ready for review“, wenn alles bestanden ist;
   - er schreibt einen Bericht in den PR: Vorschau-Link, Prüfungen, Ergebnis des Rauchtests und eine Liste manueller Tests.
5. Der Eigentümer testet die Vorschau, sieht den PR durch und führt ihn zusammen (Rebase-Merge).

## Fortschritt im Issue

Das Issue zeigt den Fortschritt an zwei Stellen:

- die Labels des SDLC-Pakets zeigen das Ergebnis der Triage (zum Beispiel `archon-ready`, `archon-plan`, `archon-blocked`, `archon-type-bug`, `archon-size-s`);
- ein Status-Kommentar von ebirn-machine und ein Label `factory: …` zeigen den Stand der Arbeit. Der Kommentar hat einen Verlauf mit UTC-Zeiten.

| Label | Bedeutung | Gesetzt von |
| --- | --- | --- |
| `factory: queued` | Die Triage ist bestanden. Das Issue wartet auf die Bau-Spur, weil ein anderer Bau läuft. | `tools-status`, nach der Triage |
| `factory: building` | Eine Bau-Runde arbeitet am Issue (Plan, Änderung, lokale Prüfungen, PR, CI). | `tools-status`, nach der Triage, nach einer Bau-Auswahl und nach einer Runde, die weitergeht |
| `factory: question` | Der Bau hält mit einer Frage an den Eigentümer. Antwort mit `archon workflow attention`. | `tools-status`, nach einer Bau-Runde |
| `factory: parked` | Der Bau ist geparkt, bis sein Grund geklärt ist. | `tools-status`, nach einer Bau-Runde |
| `factory: checking` | Der PR ist offen. Die Fabrik wartet auf CI und Vorschau. | `tools-handoff` |
| `factory: ready for review` | Alle Prüfungen sind bestanden. Der Eigentümer sieht durch und führt zusammen. | `tools-handoff` |
| `factory: not ready` | Eine Prüfung ist fehlgeschlagen. Die Gründe stehen im Kommentar und im Bericht im PR. | `tools-handoff` |

Archon kennt kein Ereignis für den Start einer Bau-Runde. Darum sieht `tools-status` selbst auf die Bau-Spur (`archon workflow runs/items --json`):

- nach der Triage (Zustand `auto`) wartet es bis zu 2 Minuten auf den Bau des Issues. Startet der Bau, ist das Label `building`, sonst `queued`.
- nach einer Bau-Runde mit Ergebnis `ready` (Zustand `building`, ohne Nummer) wartet es bis zu 1 Minute auf den nächsten Bau, den der Pick startet, und setzt bei diesem Issue `building`.
- nach einer Bau-Runde mit Ergebnis `asked`, `parked` oder `continue` (Eingabe `lane: "true"`) setzt es den Zustand des Issues und prüft danach ebenso den nächsten Bau.

`tools-status` und `tools-handoff` beobachten das Issue nur (`observes: true`). Darum hinterlassen sie keinen Eintrag „stopped“ in `archon workflow attention`.

## Regeln

- Das Konto **ebirn-machine** schreibt und signiert die Commits, pusht die Branches und öffnet die PRs. Es hat die Rolle „write“. Das Regelwerk von `main` verhindert, dass es auf `main` pusht.
- Der Eigentümer (Admin) darf das Regelwerk umgehen. Fabrik-PRs kommen nur über einen PR nach `main`, mit grüner Prüfung `ci-result`.
- Es läuft immer nur eine Bau-Runde. Höchstens drei Fabrik-PRs sollen gleichzeitig offen sein. Die Pages-Seite hat Platz für etwa 13 Vorschauen.
- Die Einstellungen des Pakets stehen in `.archon/packs/sdlc.yaml`. Die Merge-Spur ist `manual`. Eine Änderung an `.archon/`, `.github/`, `deploy/` oder an den erzeugten Daten braucht die Freigabe des Eigentümers im PR.
- Die Regeln jeder Runde stehen in `AGENTS.md` und in `.archon/sdlc/policy/`. Eine Änderung an Texten für Benutzer ändert den deutschen und den englischen Text. Englischer Text folgt ASD-STE100 Simplified Technical English.

## Betrieb

| Aufgabe | Befehl |
| --- | --- |
| Einen Lauf für ein Issue starten | Label `archon-triage` setzen (als Eigentümer) |
| Die Läufe ansehen | `archon workflow status`, `archon workflow items` |
| Eine Frage beantworten | `archon workflow attention`, dann `archon workflow answer <run-id> --occurrence <id>` |
| Den Lauf eines Issues stoppen | `archon workflow cancel --item issue-<N>` |
| Alle Arbeit an einem Issue beenden | `archon workflow end --item issue-<N> -- <Grund>` |
| Alle neuen Läufe anhalten | `archon hold set` (wieder starten: `archon hold lift`) |
| Die Übergabe wiederholen | `archon workflow run tools-handoff --input number=<N>` |
| Den Status von Hand setzen | `archon workflow run tools-status --input number=<N> --input state=<Zustand>` |
| Den Workflow prüfen | `just workflow-test` (Trockenlauf, ohne KI, ohne Netz) |

## Einrichtung auf dem Rechner (einmalig)

Das Repository enthält nur die Projektdateien. Diese Schritte ändern Dateien außerhalb des Repositorys:

1. **Konto.** ebirn-machine nimmt die Einladung zu `oe1ebg/tools` an (Rolle „write“). Der SSH-Signaturschlüssel der Fabrik ist ein „Signing key“ von ebirn-machine auf GitHub.
2. **Signatur.** `FACTORY_SIGNING_CONFIG` in `~/.archon/.env` zeigt auf die Identitätsdatei der Fabrik (`name`, `email`, `private_key`, `allowed_signers`). Der Hook `.archon/scripts/worktree-identity.sh` verwendet sie in jedem Lauf-Worktree. Die Checkouts des Eigentümers ändert er nicht.
3. **Token.** Alle Fabriken auf dem Rechner handeln auf GitHub als ebirn-machine. Ein klassisches Personal Access Token von ebirn-machine mit den Scopes `repo` (eines der Repositorys ist privat) und `workflow` erstellen. Ohne `workflow` lehnt GitHub den Push eines Bau-Branches ab, wenn `main` während des Baus eine Datei in `.github/workflows/` geändert hat, weil der Push dann als Workflow-Änderung zählt. Es kommt als `FACTORY_GH_TOKEN=<Token>` in `~/.archon/.env` (Dateimodus 600). Dann das GitHub-Plugin von Archon darauf einstellen, in `~/.archon/config.yaml`:

   ```yaml
   forge:
     hosts:
       github.com:
         plugin: github
         token_env: FACTORY_GH_TOKEN
   ```

   Die Bash-Schritte der Workflows dieses Repositorys verwenden dasselbe Token. Die KI-Agenten eines Laufs pushen mit Git: Der Hook `.archon/scripts/worktree-identity.sh` setzt in jedem Lauf-Worktree den Credential-Helper `.archon/scripts/git-credential-factory.sh`, der das Token für `github.com` liefert. ebirn-machine braucht die Rolle „write“ in jedem Repository mit einer Fabrik. (Ohne `FACTORY_GH_TOKEN` gilt für dieses Repository ein `GH_TOKEN` in `.archon/.env` des Checkouts.)
4. **Projekt.** `archon project add <Checkout>`. Das Browser-Werkzeug installieren, das die Durchsicht des SDLC-Pakets sucht: `npm install -g @playwright/cli@0.1.25` (Befehl `playwright-cli`). Ohne es kann die Durchsicht die Oberfläche nicht testen und fragt den Eigentümer.
5. **Gleichzeitigkeit.** Die Ressourcen in `~/.archon/config.yaml` eintragen:

   ```yaml
   concurrency:
     resources:
       "sdlc:github.com/oe1ebg/tools:build": 1
       "sdlc:github.com/oe1ebg/tools:intake": 2
   ```

6. **Bindungen.** `archon pack bindings sdlc --repo github.com/oe1ebg/tools --labellers ebirn --only intake-labels,intake,build-after-intake,build-after-answer,build-queue,build-pick,build-pick-after-build`. Die Run-Ended-Bindungen mit `archon trigger add <Datei>` eintragen. Die Label-Bindung in der Quelle `github-observe` in `~/.archon/sources/github.json` eintragen. Den Timer von `build-pick` mit `archon trigger schedule install --config <Datei>` einrichten. Keine Merge-Bindung einrichten.
7. **Fabrik-Bindungen.** Run-Ended-Bindungen starten die Workflows dieses Repositorys. Für jede Zeile unten eine der Run-Ended-Dateien aus Schritt 6 kopieren, die Felder setzen und die Datei mit `archon trigger add` eintragen:

   | Beendeter Lauf | Ergebnis | Workflow | `launch.inputs` |
   | --- | --- | --- | --- |
   | `archon-build-queue` | `ready` | `tools-handoff` (Isolation `worktree`) | keine |
   | `archon-intake` | `deliver`, `plan`, `investigate`, `continue` (je eine Datei) | `tools-status` | `{"state": "auto"}` |
   | `archon-build-queue` | `ready` | `tools-status` (eine zweite Datei) | `{"state": "building"}`, ohne `number`-Zuordnung |
   | `archon-build-queue` | `continue` | `tools-status` | `{"state": "building", "lane": "true"}` |
   | `archon-build-queue` | `asked` | `tools-status` | `{"state": "question", "lane": "true"}` |
   | `archon-build-queue` | `parked` | `tools-status` | `{"state": "parked", "lane": "true"}` |

   `on.runEnded.inputs` übergibt `number`, `repo_host` und `repo_path` aus dem beendeten Lauf.
8. **Prüfen.** `archon trigger check` zeigt keine Probleme. `just workflow-test` besteht.

Die Projektdateien müssen vor Schritt 6 auf `main` sein, denn Archon liest Workflows und Paket-Einstellungen vom Standard-Branch.
