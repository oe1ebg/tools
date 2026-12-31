# Bestätigungsverkehr: Anleitung

[Bestätigungsverkehr öffnen <span aria-hidden="true">→</span>](confirm/index.html){ .tool-launch }
[Alle Tools](index.md) ·
[Offline-Datei](confirm/confirm-offline.html){ download="bestaetigungsverkehr-offline.html" } ·
[Datenquellen](data-sources.md#bestatigungsverkehr-confirmation-log) ·
[Quellcode](https://github.com/oe1ebg/tools/tree/main/tools/confirm)
{ .tool-actions }

Der [Bestätigungsverkehr](confirm/index.html) ist ein Logbuch für Runden, in
denen sich Stationen nur melden. Beispiele sind der Bestätigungsverkehr nach
einem Rundspruch, RST-Runden oder Umfragen wie der Zivilschutz-Probealarm.
Das Werkzeug läuft vollständig im Browser und ohne Internet. Alle Daten
bleiben auf dem Gerät.

Die Kurzfassung steht im Werkzeug selbst. Öffnen Sie sie mit **„? Hilfe“**
ganz rechts in der Kopfzeile oder mit der Taste <kbd>?</kbd> (außerhalb von
Textfeldern).

## Kurz: so geht's los

1. Öffnen Sie den [Bestätigungsverkehr](confirm/index.html) einmal mit
   Internet. Danach läuft er auch offline ([Vorbereitung](#vorbereitung)).
2. Klicken Sie auf „+ Neues Log“. Wählen Sie Titel und Vorlage
   ([Ein Log anlegen](#ein-log-anlegen)). Tragen Sie dann Operator, Station
   und Relais ein ([Betrieb](#betrieb)).
3. Tippen Sie das erste Rufzeichen ein. Speichern Sie es mit
   <kbd>⇧</kbd>+<kbd>Enter</kbd> ([Check-ins aufnehmen](#check-ins-aufnehmen)).
4. Wählen Sie am Ende „Exportieren ▾“ → „Sichern (JSON)“. Exportieren Sie
   dazu CSV oder ADIF ([Export und Sicherung](#export-und-sicherung)).

## Vorbereitung

**Offline verwenden.** Wenn Sie das Werkzeug zum ersten Mal mit Internet
öffnen, lädt es alles, was es braucht. Das sind die österreichische
Rufzeichenliste, die ÖVSV-Relaisliste, Wiener Adressen und Orte,
österreichische Postleitzahlen und Bezirke sowie die Karte. Danach
funktioniert das Werkzeug ohne Verbindung. „offline bereit ✓“ oben rechts
zeigt das an. Legen Sie es am Handy oder Tablet mit „Zum Startbildschirm
hinzufügen“ als App ab. Für Laptops ohne Internet gibt es die
**Offline-Datei** (eine HTML-Datei, etwa 7 MB, unten auf der Startseite),
zum Beispiel für einen USB-Stick.

**Speicher.** „Speicher dauerhaft ✓“ heißt: Der Browser löscht die Daten
nicht von selbst. Wenn dort „nicht dauerhaft“ steht, exportieren Sie
regelmäßig eine Sicherung (JSON).

**Offline-Status.** „offline bereit ✓“ oben rechts heißt: Alles ist im
Browser gespeichert. „offline: lädt…“ dauert beim ersten Öffnen kurz.
„offline nicht bereit“ heißt: Der Browser hat die Offline-Kopie gelöscht.
Wenn Sie das Werkzeug mit Internet öffnen, repariert sich die Offline-Kopie
selbst („Offline-Kopie wird repariert…“). Wenn es auf dem Server inzwischen
eine neue Version gibt, steht dort „Neue Version auf dem Server – bitte
aktualisieren“. Wechseln Sie dann mit „Neue Version verwenden“. Wenn
„Offline-Einrichtung fehlgeschlagen“ oder „Reparatur fehlgeschlagen“ steht,
laden Sie die Seite mit Internet neu.
„Entwicklungsmodus (nicht offline)“ gibt es nur auf
Entwicklungsservern.

**Neue Version.** Wenn oben der Balken „Neue Version bereit“ erscheint, ist
eine neue Version schon geladen. Sie wird erst mit „Jetzt verwenden“ aktiv,
nicht von selbst. „Später“ schließt den Balken. „Neue Version verwenden“ in
der Kopfzeile erinnert dann bis zum nächsten Öffnen daran. Der Klick lädt
aber **alle** offenen Tabs und Fenster des Werkzeugs neu. Sie können das
Neuladen nicht für jeden Tab einzeln aufschieben. Gespeicherte Zeilen und
Logs bleiben unverändert. Vor dem Neuladen sichert jeder Tab die halb
getippte Zeile und den Betrieb als Entwurf. Danach holt der Tab beides
zurück.

Wenn ein Tab nicht sichern kann (zum Beispiel bei vollem Speicher), lädt das
Werkzeug diesen Tab **nicht** neu. Die Eingabe bleibt stehen, und die
Schaltfläche heißt „Update wartet: Eingabe klären“. Ein roter Hinweis unter
der Kopfzeile sagt, was nicht gesichert ist. Dort können Sie den Text in die
Zwischenablage kopieren. Wenn das nicht geht, erscheint der Text zum
Markieren und Kopieren von Hand. Sie können auch „Erneut versuchen“ wählen.
Oder Sie wählen, mit Rückfrage, „Trotzdem aktualisieren“: Dann geht der
genannte Text verloren. Wenn ein anderer Tab das Update schon installiert
hat, steht derselbe Hinweis dort („Neuladen nicht ausgeführt“). Die Seite
läuft dann bis zum Neuladen mit der alten Version.

Wenn das Laden der neuen Version fehlschlägt, steht „Update fehlgeschlagen“
daneben. Wenn die Suche nach einer neuen Version fehlschlägt, steht
„Update-Prüfung fehlgeschlagen“ daneben. Die installierte Version läuft
weiter. **Trotzdem vor jedem Update:** Speichern Sie fertige Zeilen
(<kbd>⇧</kbd>+<kbd>Enter</kbd>). Kopieren Sie wichtige unfertige Eingaben an
einen Ort außerhalb des Werkzeugs. Ein Entwurf ist keine gespeicherte Zeile.
Die Sicherung (JSON) enthält keine unfertigen Eingaben (siehe
[Gespeichert, Entwurf und Sicherung](#gespeichert-entwurf-und-sicherung)).

![Update wartet: Eingabe klären](img/confirm-update-wartet.png)

**Mehrere Tabs.** Öffnen Sie ein Log nur in einem Tab. Sonst warnt das
Werkzeug („nur ein Tab pro Log!“).

## Gespeichert, Entwurf und Sicherung

**Gespeichert** heißt: Die Zeile ist im Speicher des Browsers abgeschlossen.
„gespeichert“ erscheint erst danach. Wenn das Speichern fehlschlägt,
erscheint ein rotes Banner, und die Eingabe bleibt im Formular.

**Entwurf** ist die halb getippte Zeile. Das Werkzeug sichert sie laufend
zwischen und holt sie nach einem Neuladen oder Absturz zurück. Der Entwurf
kann aber verloren gehen, zum Beispiel wenn der Browser die Website-Daten
löscht oder der Speicher voll ist. Nur die gespeicherte Zeile zählt.

**Sicherung (JSON).** „Download gestartet“ heißt nicht „Sicherung
aufbewahrt“. Der Browser meldet dem Werkzeug nur, dass er die Datei bekommen
hat. Er meldet nicht, ob und wo sie liegt. Eine Sicherung zählt erst, wenn
die Datei an einem Ort unter Ihrer Kontrolle liegt (anderer Datenträger,
USB-Stick, anderer Rechner). Probieren Sie das Wiederherstellen gelegentlich
aus. Die Sicherung ist eine Momentaufnahme dieses Logs mit allen Zeilen, auch
den gelöschten. Sie enthält die Daten **unverschlüsselt**.

**Wiederherstellen.** „Wiederherstellen…“ auf der Startseite liest eine Sicherung ein:

- Das Werkzeug prüft die Datei zuerst. Wenn sie keine gültige Sicherung des
  Bestätigungsverkehrs ist, stellt es nichts wieder her und verändert nichts.
- Das Werkzeug übernimmt alle Logs der Datei **ganz oder gar nicht**.
- Das Werkzeug teilt sehr große Sicherungen (über 50 MB oder 200000 Zeilen
  und Versionen) beim Sichern in mehrere Dateien. Die Dateien heißen
  „…_teil-1-von-3.json“, „…_teil-2-von-3.json“ und so weiter. Dabei geht
  nichts verloren. Wählen Sie beim Wiederherstellen **alle Teile gemeinsam
  aus**. Markieren Sie dazu in der Dateiauswahl mehrere Dateien. Das Werkzeug
  übernimmt die Teile wie eine einzige Sicherung, ganz oder gar nicht. Wenn
  ein Teil fehlt, stellt das Werkzeug nichts wieder her. Der Hinweis nennt
  dann den fehlenden Teil.
  Beim Sichern in Teilen fragt der Browser vielleicht, ob mehrere Downloads
  erlaubt sind. Der Hinweis sagt nur, dass N Downloads gestartet sind.
  **Prüfen Sie, dass alle N Dateien angekommen sind.** Das Werkzeug vermerkt
  eine Sicherung in Teilen nicht von selbst als gemacht. Nur der
  Bestätigungsverkehr kann die Teile wiederherstellen. Das geht
  nur mit einer aktuellen Version des Werkzeugs: eine ältere Version könnte
  einen einzelnen Teil als unvollständige Sicherung einspielen. Alle Teile
  zusammen dürfen höchstens 12 Dateien, 480 MB und 1000000 Zeilen und
  Versionen umfassen. Wenn ein Log dafür zu groß ist, meldet das Werkzeug „Zu
  groß für eine einzige Sicherung“. Dieser Hinweis kommt **vor** dem Download.
  Sichern Sie die Logs dann einzeln. Das Werkzeug verteilt auch einen
  einzelnen sehr langen Text (eine Notiz oder einen Kommentar über 50 MB) auf
  mehrere Teile. Beim Wiederherstellen setzt es den Text wieder zusammen. Wenn
  ein Stück fehlt, stellt es nichts wieder her.
  Eine einzelne Datei darf höchstens 50 MB und 200000
  Zeilen und Versionen enthalten.
- Das Werkzeug überschreibt nie etwas Vorhandenes. Wenn die ID des Logs,
  einer seiner Zeilen oder einer früheren Fassung schon existiert, kommt
  das Log als Kopie dazu. Die Kopie hat neue IDs und den Zusatz
  „(Import)“. Andere Logs behalten ID und Titel.
- Sie können auch ältere Sicherungen wiederherstellen. Wenn etwas fehlt oder
  abweicht, steht es als Hinweis unter „Hinweise zur Sicherung“. Das Werkzeug
  lässt nichts weg. Nötige Werte ergänzt es bei Bedarf, zum Beispiel den
  Zähler für die nächste Nummer. Eine Zeile ohne lesbare Zeit bekommt ihre
  Erstellungszeit oder Exportzeit, mit Hinweis.

**Ersatzspeicher.** Wenn in der Fußzeile „localStorage (Ersatzspeicher)“
steht, war IndexedDB nicht verfügbar. Der Ersatzspeicher ist klein (rund
5 MB). Bei einer Adresse mit `http://` (statt HTTPS oder `localhost`) hat er
keine Sperre zwischen Tabs. Dann können zwei Tabs gleichzeitig schreiben.
Verwenden Sie nur einen Tab pro Log, und sichern Sie häufig. Wenn das
Werkzeug später wieder mit IndexedDB läuft, bietet es an, die Datensätze aus
dem Ersatzspeicher zu übernehmen („In IndexedDB übernehmen“). Das Angebot
überschreibt nichts, was in IndexedDB steht. Manche Datensätze lassen sich
nicht übernehmen, zum Beispiel weil sie von den gespeicherten abweichen. Diese
Datensätze bleiben im Ersatzspeicher, und das Werkzeug listet sie mit Grund
auf. „Als JSON sichern“ lädt sie herunter.

**Daten schützen.** Die Daten liegen unverschlüsselt im Browser dieses Geräts
und, als Sicherung, in Dateien. Schützen Sie Gerät und Benutzerkonto
(Festplattenverschlüsselung, Sperrbildschirm). Verwenden Sie auf einem
gemeinsam genutzten Rechner ein eigenes Browserprofil. Der Browser trennt die
Daten nach Adresse (Rechnername und Port), nicht nach Verzeichnis. Andere
Seiten derselben Adresse können die Daten lesen. Wenn Ihre Organisation das
Werkzeug selbst betreibt, stellen Sie es auf einer eigenen Adresse bereit.
Die Offline-Datei und die Seite im Netz haben getrennte Speicher. Verwenden
Sie zum Umziehen die Sicherung. Der Verlauf der Änderungen (frühere
Fassungen) schützt vor Versehen, nicht vor Manipulation.

## Ein Log anlegen

![Neues Log](img/confirm-log-neu.png)

„+ Neues Log“ auf der Startseite:

- **Titel**, zum Beispiel „Rundspruch OE1 – Bestätigungsverkehr“.
- **Vorlage:** welche Felder eine Zeile hat.
  - *Bestätigungsverkehr:* Rufzeichen und QTH / Standort.
  - *Rufzeichen + RST:* Name, RST gegeben (wie wir die Station hören) und erhalten (wie sie uns hört), QTH. „/“ im ersten RST-Feld springt ins zweite.
  - *Zivilschutz-Probealarm:* Standort mit PLZ, Hörbarkeit der Sirene
    (Schulnote 1–5) innen bei geschlossenem und offenem Fenster und im
    Freien. Dazu AT-Alert erhalten, sonst Handy und Version.

  „So sieht eine Logzeile mit dieser Vorlage aus“ zeigt ein Beispiel.
- **Betrieb** (siehe unten). Ein neues Log übernimmt den Betrieb des
  zuletzt angelegten Logs.

<kbd>⇧</kbd>+<kbd>Enter</kbd> oder „Log anlegen“ legt das Log an.

## Betrieb

![Betrieb](img/confirm-kopfdaten.png)

Der Bereich „Betrieb“ steht aufklappbar über dem Eingabefeld. Seine Angaben
gelten für neue Zeilen. Gespeicherte Zeilen behalten Operator, Station,
Frequenz und Relais vom Zeitpunkt des Eintrags.

| Feld | Bedeutung | Beispiel |
| --- | --- | --- |
| Operator | wer funkt | OE1EBG |
| Station (für) | für welche Station (Klubstation, Sonderrufzeichen) | OE1XKS |
| Eigener QTH | der eigene Standort, mit Ortssuche | Wien 1220, Wagramer Straße |
| Eigener Locator | Maidenhead-Locator des eigenen Standorts | JN88ef |
| Betriebsart | FM, DMR, C4FM, D-STAR, M17, TETRA, SSB … | FM |
| Verbindung | direkt (Simplex) oder über Relais | über Relais |
| Frequenz MHz | bei direkt | 145,500 |
| Relais | Rufzeichen, Ort oder Frequenz (MHz) eines Relais aus der ÖVSV-Liste. Das Feld zeigt dann sein Rufzeichen und setzt Ausgabe, Shift und Signalisierung. | OE1XUU |

Wenn Sie **Operator oder Relais/Frequenz wechseln**, schreibt das Werkzeug
von selbst einen Marker ins Log („OE1XYZ übernimmt von OE1ABC“, „OE1XUU →
direkt“). Sie können seinen Text ergänzen.

Zugeklappt zeigt der Bereich in einer Zeile alle Einstellungen. Das sind
Operator, Station, QTH und Locator, Betriebsart sowie direkte Frequenz oder
Relais mit Shift und Signalisierung. In einem Feld setzt <kbd>Esc</kbd> den
Wert zurück, den es vor dem Bearbeiten hatte. „Rückgängig“ stellt den Betrieb
so wieder her, wie er beim Öffnen des Bereichs war. Automatische Marker
dieser Änderungen kommen in den Papierkorb, wenn ihr Text unverändert ist.

## Check-ins aufnehmen

![Eingabe mit Rufzeichenvorschlägen](img/confirm-eingabe.png)

- **Rufzeichen** (der Gegenstation): Tippen Sie das Rufzeichen ein. Die
  Vorschläge kommen aus diesem Log, aus früheren Logs und aus den
  Rufzeichenlisten. Name und Ort stehen darunter. Wenn ein Wert aus einer
  eigenen Liste stammt, steht ihr Name dabei: „aus „meine““.
  <kbd>↓</kbd> und <kbd>Enter</kbd> übernimmt einen Vorschlag. Ohne
  ausgewählten Vorschlag übernimmt <kbd>Enter</kbd> nur einen Vorschlag, der
  das Getippte vervollständigt. Ein vollständig getipptes, unbekanntes
  Rufzeichen bleibt, wie es ist.
- **Zeit:** leer = Zeitpunkt des Speicherns. Korrigieren Sie die Zeit als
  `19:42` oder `2026-10-08 19:42`, in der oben gewählten Zeitzone (UTC oder
  lokal).
- **QTH / Standort** (siehe [Standort](#standort)).
- **Relais:** Das Feld ist mit dem Relais aus dem Betrieb vorbelegt. Beim
  Bearbeiten einer Zeile ist es mit dem Relais dieser Zeile vorbelegt. Leer =
  die Station kam direkt (ohne Relais). Das leere Feld zeigt „direkt“. Für ein
  anderes Relais tragen Sie dessen Rufzeichen, Ort oder Frequenz ein. Ein
  anderes Relais als im Betrieb ist orange markiert. <kbd>Esc</kbd> stellt
  das Relais aus dem Betrieb wieder her, beim Bearbeiten das Relais der Zeile.
- **Notiz:** freier Text.
- <kbd>⇧</kbd>+<kbd>Enter</kbd> speichert, aus jedem Feld. <kbd>Esc</kbd> verwirft die Zeile, mit
  „Rückgängig“.

**Wiederholte Check-ins.** Wenn sich eine Station ein weiteres Mal meldet,
zeigt das Formular die früheren Check-ins. Es bietet „Werte vom letzten
Check-in übernehmen“ an. Im Log steht die Anzahl neben dem Rufzeichen (2×).

**Operator-Kommentare.** Der Schalter mit „Check-in“ und „Kommentar“ über dem
Formular stellt auf einen Kommentar statt eines Check-ins um. Ein Kommentar
ist zum Beispiel ein Operatorwechsel, „Netz pausiert“ oder „Wechsel auf
145,500“. Mit der Tastatur geht es schneller: Beginnen Sie die Eingabe im
Rufzeichenfeld mit **`!`** („!Netz pausiert“). Eine halb getippte Zeile der
anderen Art geht dabei nie verloren. Speichern oder verwerfen Sie diese Zeile
zuerst. Wählen Sie eine Kategorie mit den Ziffern <kbd>1</kbd>–<kbd>5</kbd>:
Frequenzwechsel, Schichtwechsel / Übergabe, Unterbrechung, Technik,
Sonstiges. Kommentare zählen nicht als Station und kommen nie ins ADIF.


### Eigene Rufzeichenlisten

Neben der österreichischen Rufzeichenliste können Sie eigene Listen
verwenden. Ein Beispiel sind die Mitglieder des Ortsverbands (Textdatei im
Ham2K-PoLo-Format oder CSV mit Rufzeichen, Name, QTH). Öffnen Sie unten auf
der Seite bei **Rufzeichenlisten** den Link „verwalten…“. Das Fenster sagt
zuerst, dass die Listen **gemeinsam für alle Tools** auf diesem Gerät gelten
(Bestätigungsverkehr, Notfunk-Meldebuch, Netlog). Dort können Sie Listen
hinzufügen, ansehen, ein- und ausschalten, in der Rangfolge verschieben,
ersetzen und löschen. Im Feld „Rufzeichen suchen“ probieren Sie aus, was die
Tools für ein Rufzeichen sehen. Die oberste Liste mit einem Namen oder Ort
gewinnt, die anderen ergänzen. Die Warnung „nicht in Rufzeichenliste (Stand
…) – Tippfehler?“ gilt weiterhin nur für die österreichische Liste. Die
Warnung entfällt, wenn die österreichische Liste ausgeschaltet ist. Den Ort
aus einer eigenen Liste bietet das Ortsfeld als „laut Liste „…““ an. Die
Listen sind in keiner Sicherung enthalten. Bewahren Sie die Originaldateien
auf. Das Werkzeug übernimmt eine Änderung aus einem anderen Tab oder Tool,
wenn Sie ins Fenster zurückkehren.

## Das Log

![Log mit Check-ins und einem Kommentar](img/confirm-log.png)

Die neueste Zeile steht oben. Darüber stehen die Zahlen: Stationen und
Check-ins. „Bearbeiten“ ändert eine Zeile, und die vorige Fassung bleibt
gespeichert. ✕ löscht eine Zeile. Sie können die Zeile unter „Gelöschte
Zeilen und automatische Sicherungen“ wiederherstellen.

Zusammengehörige Angaben stehen in einer Zelle, damit eine Zeile kurz bleibt.
Der Name steht unter dem Rufzeichen, der Rapport als „erhalten / gegeben“.
Unter dem Standort stehen klein PLZ, Locator und die Herkunft des Standorts.
*Suche* heißt Ortssuche. *früher* heißt: aus einem früheren Check-in. *Call*
heißt: Lizenzadresse aus der Rufzeichenliste. Grau „nicht zugeordnet“ heißt:
Das Werkzeug hat den Text keinem Ort zugeordnet. Beim Zivilschutz-Probealarm
zeigt **Sirene** die drei Schulnoten (zu · offen · außen, grün bis rot).
**AT-Alert** zeigt „✓ ok“ oder „✕ fehlt“ mit Handy und Version. **Relais**
zeigt in jeder Zeile das Relais, über das die Station kam, oder „direkt“.
Wenn die Zeile vom Betrieb abweicht, ist das Relais gestrichelt umrandet. Das
gilt für ein anderes Relais, für direkt statt über das Relais und umgekehrt.
Der **Operator** steht nur in einer abweichenden Zeile, am Anfang der Notiz
(„Op OE1ABC“). Die Spaltennamen sind kurz. Wenn Sie mit der Maus darauf
zeigen, erscheint die Erklärung.

Am Handy ist jede Zeile eine Karte. Oben stehen Zeit, Nummer, Rufzeichen und
die Schaltflächen. Darunter stehen die übrigen Spalten mit ihrem Namen. Leere
Spalten fehlen.

## Standort

Das Feld QTH / Standort und die Standortsuche („📍 Standort“ oben rechts)
finden offline:

- Wiener Adressen, Straßenecken („Praterstern / Lassallestraße“), Plätze,
  Haltestellen, Spitäler, Schulen und andere bekannte Orte, auch unter
  umgangssprachlichen oder früheren Namen
- Orte um Wien und für ganz Österreich Postleitzahlen, Gemeinden und
  Bezirke
- Koordinaten, Maidenhead-Locator und UTMREF (MGRS)

![Standortsuche](img/confirm-standortsuche.png)

Einen sicheren Treffer (✓ mit „exakt“ oder „hoch“) übernimmt das Werkzeug
von selbst. Sonst wählen Sie aus den Vorschlägen. Was das Werkzeug nicht
zuordnen kann, speichert es als Text. In der Standortsuche stellen Sie die
Genauigkeit von Locator und UTMREF ein. Dort stellen Sie auch die Schwelle
für die automatische Übernahme ein.

## Karte

![Karte](img/confirm-karte.png)

„Karte“ zeigt alle Stationen mit Standort auf einer Wien-Karte, ohne
Internet. Die Karte zeigt Bezirke, Gewässer, Hauptstraßen und auf Wunsch das
Locator-Gitter. Ein Stern ist der eigene Standort. Eine Zahl am Punkt zeigt
wiederholte Check-ins. Ein unsicherer Treffer ist ein hohler, gestrichelter
Kreis. Stationen ohne Standort stehen unter der Karte.

## Export und Sicherung

![Exportieren](img/confirm-export.png)

„Exportieren ▾“:

| Export | Inhalt |
| --- | --- |
| CSV | eine Zeile pro Check-in, für Excel. Trennzeichen `;` (deutsches Excel) oder `,`, optional mit Operator-Kommentaren. Vor Werten, die mit `=`, `+`, `-` oder `@` beginnen (zum Beispiel eine Notiz „- Akku leer“), setzt das Werkzeug ein `'`. Damit führt Excel sie nicht als Formel aus. Zahlen wie `-10` bleiben unverändert. |
| ADIF (.adi) | für Logbuchprogramme, ADIF 3.1.7. Eine Verbindung über Relais bekommt `PROP_MODE=RPT`. |
| KML (Karte) | Stationen mit Standort für Google Earth / Google My Maps |
| Zusammenfassung | Text: Rufzeichen, Statistik (beim Probealarm Sirenen-Noten und AT-Alert), Standorte, Kommentare und Operators |
| Sichern (JSON) | das ganze Log, auch gelöschte Zeilen. Auf der Startseite stellt „Wiederherstellen…“ es wieder her. |
| Drucken | das ganze Log als PDF, A4 quer, in den Spalten des Logs am Bildschirm. Die Zeilen stehen in zeitlicher Reihenfolge (älteste zuerst), anders als am Bildschirm (neueste zuerst). Gelöschte Zeilen fehlen. Jede Seite zeigt den Titel und alle Angaben zum Betrieb (Operator, Station, QTH, Locator, Betriebsart, Relais, Frequenz, Signalisierung). Dazu kommen der Zeitraum von der ersten bis zur letzten Zeile, die Zeitzone (UTC oder Ortszeit, wie am Bildschirm eingestellt), die Vorlage und der Druckzeitpunkt. Unten steht „Seite x von y“. Der volle Text jeder Notiz steht da, umbrochen. Eine lange Zeile läuft auf der nächsten Seite weiter. Kommentare und Marker sind eigene, getönte Zeilen über die ganze Breite. Ein Relais, das vom Betrieb abweicht, ist gestrichelt umrandet und mit „abweichend“ beschriftet. Sirenennoten stehen als Zahl in einem Kästchen. So ist alles auch auf einem Schwarzweißdrucker lesbar. Namen stehen so da, wie sie gespeichert sind, auch mit Buchstaben wie č, Š, Ł oder ő. Manche Zeichen kann das PDF nicht drucken, zum Beispiel kyrillische oder chinesische Schrift. An ihrer Stelle steht ein Code wie `[U+65E5]`. Die gespeicherten Daten bleiben unverändert. Für einen lesbaren Ausdruck tragen Sie den Namen in lateinischen Buchstaben ein. Das PDF öffnet sich in einem neuen Tab, sonst lädt der Browser es herunter. Es druckt in jedem Browser gleich. Wählen Sie beim Drucken „Tatsächliche Größe“ oder 100 %. |
| Leerformular (PDF) | ein leeres Blatt mit 15 Zeilen in den Spalten dieses Logs, alles von Hand auszufüllen. Drucken Sie es im Voraus, für ein Netz ohne Gerät oder wenn eines ausfällt. Es ist ein PDF (A4 quer, eine Seite). Das PDF öffnet sich in einem neuen Tab, sonst lädt der Browser es herunter. Es druckt in jedem Browser gleich. Wählen Sie beim Drucken „Tatsächliche Größe“ oder 100 %. Die Startseite bietet es auch an („Leerformular ▾“, für jede Vorlage). |

Ein Hinweis neben dem Titel erinnert an eine Sicherung, wenn seit dem letzten
Export viele Zeilen dazugekommen sind. Auf der Startseite sichert „Alles
sichern (JSON)“ alle Logs auf einmal.

## Zeit: UTC oder lokal

Der Schalter mit „UTC“ und „Lokal“ oben rechts bestimmt, wie Sie Zeiten sehen
und eingeben. Die Wahl „Lokal“ nennt die Zeitzone des Geräts mit ihrem
Abstand zu UTC, zum Beispiel „Europe/Vienna (UTC+2)“. Das Werkzeug speichert
immer die genaue Zeit. CSV (`zeitstempel_utc`) und ADIF bleiben in UTC.

## Tastatur

![Hilfe](img/confirm-hilfe.png)

| Taste | Wirkung |
| --- | --- |
| <kbd>Tab</kbd> / <kbd>Enter</kbd> | nächstes Feld |
| <kbd>↓</kbd>, dann <kbd>Enter</kbd> | Vorschlag übernehmen (Rufzeichen, Standort, Relais) |
| <kbd>1</kbd> – <kbd>5</kbd>, <kbd>⌫</kbd> | Auswahlfelder (zum Beispiel Sirene, Kategorie) setzen (Ziffer) oder leeren (⌫) |
| <kbd>⇧</kbd>+<kbd>Enter</kbd> | Zeile speichern, aus jedem Feld |
| <kbd>Esc</kbd> | Zeile verwerfen (mit „Rückgängig“) |
| `!` am Anfang des Rufzeichens | Operator-Kommentar statt Check-in |
| <kbd>?</kbd> | Hilfe öffnen (außerhalb von Textfeldern). <kbd>Esc</kbd> schließt sie. |

---

[Bestätigungsverkehr öffnen <span aria-hidden="true">→</span>](confirm/index.html){ .tool-launch }
{ .tool-actions }
