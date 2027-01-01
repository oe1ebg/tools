# Eine Meldung aufnehmen

[← Notfunk-Anleitung](../index.de.md) · [Notfunk-Meldebuch öffnen](../../notfunk/index.html)
{ .doc-nav }

Das Formular steht im Meldebuch ganz oben. Das Meldebuch zeigt die nächste
Nummer an („→ W1-008“). Es vergibt sie aber erst beim Speichern.

## Der Ablauf einer Meldung

1. **Wortlaut aufnehmen:** den Inhalt wörtlich, wie übermittelt.
2. **Rücklesen** (empfohlen, nicht zwingend): Lesen Sie die Meldung dem
   Absender vor. Oder lassen Sie die Funkstelle zurücklesen. Wenn der Absender
   oder die Funkstelle bestätigt, setzen Sie das Häkchen „Rücklesen“. Sonst
   lassen Sie es leer.
3. **Meldung speichern:** Beim Speichern vergibt das Meldebuch die
   Notfunk-Nummer.
4. **Übergabe oder Übertragung eintragen:** Tragen Sie bei einem Eingang
   „übergeben“ ein, bei einem Ausgang „übertragen“. Tragen Sie danach die
   Bestätigung ein.
5. **Referenz ergänzen:** die Nummer, die die Meldesammelstelle zurückmeldet.

„Übergeben“ oder „übertragen“ heißt nie, dass ein Auftrag im Inhalt erledigt
ist.

[![Das Formular „Neue Meldung“ mit beschrifteten und nach Zusammengehörigkeit farbig gruppierten Feldern. Kopf: Nummer, Richtung. Wann und wie: Zeit, Übermittlung, Funkstelle, Frequenz und Relais, Dringlichkeit. Wer und was: Von, An, Betreff, Ort, Inhalt. Abschluss: Rücklesen, Weitere Felder, Speichern](../../img/notfunk-formular-beschriftet.png){ .wide }](../../img/notfunk-formular-beschriftet.png)

Im Bild hat jedes Feld eine Beschriftung. Die Farben zeigen, was zusammengehört.
Wenn Sie die Meldung **empfangen** haben, wählen Sie „Eingang“. Wenn Sie sie
**weiterfunken**, wählen Sie „Ausgang“. Geben Sie Zeiten und Daten so ein, wie
das Meldebuch sie anzeigt (`2026-10-08`, `14:05`). Auch `20261008` und `1405`
gehen. Alle Zeiten sind **Ortszeit**, in 24-Stunden-Schreibweise.

Das Formular markiert die **Pflichtfelder** mit \*: Empfangen/Gesendet am, Von,
An, Betreff und Inhalt. Wenn eines fehlt, steht der Hinweis direkt am Feld.
Der Cursor springt dann dorthin.

## Meldungen aus der Bevölkerung: die 5 W

Meldungen von Bürgern sind oft unvollständig. Unter dem Inhalt steht deshalb
als Gedächtnisstütze **„Vollständig? Wer · Wann · Was · Wo · Wie“**. Die
Gedächtnisstütze ist nur ein Hinweis, nichts davon ist Pflicht. Nehmen Sie den
Inhalt weiterhin wörtlich auf.

- **Wer:** wer meldet (Name, Rückruf) und wer betroffen ist.
- **Wann:** wann es passiert ist oder seit wann.
- **Was:** was genau passiert ist.
- **Wo:** Adresse oder Ort. Dafür gibt es das Feld Ort.
- **Wie:** wie schlimm: wie viele Personen, welche Gefahr, was wird gebraucht.

Beispiel aus einer Stromausfall-Übung: „Frau Huber, Tel. 0660 1234567, meldet:
Seit etwa 14:30 ist in der Lichtinsel 12 der Strom aus. Im 3. Stock wohnt ein
Herr mit Beatmungsgerät. Der Akku hält noch zwei Stunden. Er braucht ein
Notstromaggregat.“ Wer: Frau Huber · Wann: seit 14:30 · Was: Stromausfall ·
Wo: Lichtinsel 12 · Wie: Beatmungsgerät, zwei Stunden Akku.

Unter **„Weitere Felder“** stehen:

| Feld | Bedeutung | Beispiel |
| --- | --- | --- |
| Bezug | Antwort, Korrektur, Ergänzung oder Weiterleitung zu einer anderen Meldung, mit deren Nummer. Die Liste unter dem Feld hilft beim Finden (siehe unten). | Antwort auf W1-003 |
| Verteiler | wer die Meldung noch bekommt | S3, S4 |
| Ursprungsstation | Station, bei der jemand die Meldung ursprünglich aufgegeben hat (bei Weitergaben) | OE3XYZ |
| Ursprungsort | Ort der ursprünglichen Aufgabe | Wolkersdorf |
| Aufgabezeit | wann jemand die Meldung dort aufgegeben hat (Uhrzeit) | 13:50 |
| Stichzeit | nur bei Lagemeldungen: auf welche Uhrzeit sich die Lage bezieht | 14:00 |
| Anmerkungen | eigene Notizen | |

**Bezug aus der Liste wählen:** Sie müssen die Nummer der anderen Meldung
nicht erst im Meldebuch nachschlagen. Tippen Sie im Feld „Bezug“, oder drücken
Sie <kbd>↓</kbd>. Unter dem Feld stehen dann die Meldungen dieses Einsatzes,
die neuesten zuerst. Jede zeigt Nummer, Zeit, Gegenstelle und Betreff. Was Sie
tippen, sucht darin wie die Suche im Meldebuch: in Nummer, Betreff, Inhalt und
Gegenstelle. Tippen Sie zum Beispiel `Strom`, oder `3` für W1-003. Mit
<kbd>↓</kbd> <kbd>↑</kbd> und <kbd>Enter</kbd> oder einem Tipp übernehmen Sie
eine Meldung. Darunter steht dann ihr Betreff. <kbd>Esc</kbd> schließt die
Liste. <kbd>Tab</kbd> lässt den getippten Text stehen. Die Nummer einer anderen
Station tippen Sie einfach ein. Das Meldebuch speichert sie als Text („nicht in
diesem Einsatz“).

### Wer ist wer

- **Von / An** sind Absender und Adressat der Meldung selbst, etwa „Pflegeheim
  Brünner Straße 68, Frau Huber“ an „Stab“.
- Die **Funkstelle** ist die Station, über die die Meldung kam oder an die
  sie geht. Bei Weitergaben ist das oft nicht die **Ursprungsstation**.
- Der **Operator** sind Sie: wer hier am Gerät aufnimmt.

Wenn Sie ein Rufzeichen tippen, schlägt das Meldebuch Rufzeichen aus der
österreichischen Rufzeichenliste vor. Darunter zeigt es Name und Ort. Eigene
Listen verwalten Sie unten auf der Seite bei **Rufzeichenlisten** mit
**„verwalten…“**. Diese Listen gelten für alle Tools auf diesem Gerät. Die
Sicherung enthält sie **nicht**.

### Orte

- **Ort:** wo das Ereignis ist.
- **Ursprungsort:** wo die Meldung aufgegeben wurde.
- **Standort der Station:** wo Ihr Funkgerät steht. Er steht im Einsatz, nicht
  in der Meldung.

Die Ortssuche schlägt Wiener Adressen, Orte, Plätze und Haltestellen vor,
für ganz Österreich Postleitzahlen, Gemeinden und Bezirke. Ein Vorschlag
ergänzt Postleitzahl und Locator. Wenn nichts passt, bleibt Ihr Text, wie er
ist. Die Ortssuche **verändert nie den Inhalt der Meldung**.

Wenn Sie eine [Ortsliste](preparation.de.md#ortslisten-lichtinseln-und-andere-eigene-orte)
geladen haben (Lichtinseln, K-Vorsorgestandorte …), stehen deren Orte mit ihrer
Adresse an erster Stelle der Vorschläge. Das gilt auch beim Standort der
Station. Einen genau getippten Namen oder Alias ordnet das Meldebuch
automatisch zu. Die Meldung erscheint dann an diesem Ort auf der Karte.

**„📍 Standort“** oben in der Kopfzeile öffnet die Standortsuche. Dort tippen
Sie Adresse, Ort, Koordinaten, Locator oder UTMREF ein und lassen sie
umrechnen. Sie verlassen dabei das Formular nicht.

### Zeiten

- **Empfangen am / Gesendet am:** Zeitpunkt der Übermittlung.
- **Erfasst am:** wann das Meldebuch sie gespeichert hat (automatisch).
- **Aufgabezeit:** wann jemand sie bei der Ursprungsstation aufgegeben hat.
- **Stichzeit:** worauf sich eine Lagemeldung bezieht.

**Nachtrag vom Papier:** Tragen Sie das tatsächliche Datum und die Uhrzeit
ein. Wenn die Zeit mehr als eine Stunde zurückliegt, fragt das Formular beim
Speichern nach.

## Speichern, Hinweise, Verwerfen

![Hinweis vor dem Speichern](../../img/notfunk-hinweis.png)

- <kbd>⇧</kbd>+<kbd>Enter</kbd> oder <kbd>Strg</kbd>+<kbd>Enter</kbd> (am Mac
  auch <kbd>⌘</kbd>+<kbd>Enter</kbd>) speichert, aus jedem Feld.
- Wenn nur etwas fehlt, das nicht zwingend ist (die Funkstelle), erscheint
  **„Vor dem Speichern prüfen“**. Das gilt auch, wenn die Zeit weit zurück oder
  in der Zukunft liegt. Das Formular markiert das Feld dann orange. Noch einmal
  <kbd>⇧</kbd>+<kbd>Enter</kbd> oder „Trotzdem speichern“ speichert.
- <kbd>Esc</kbd> schließt zuerst offene Vorschläge. Wenn das Formular
  ausgefüllt ist, fragt es dann **„Eingabe verwerfen?“**. Ein zweites
  <kbd>Esc</kbd> heißt „weiter erfassen“. Nach dem Verwerfen holt „Rückgängig“
  alles zurück.
- **Entwurf:** Das Meldebuch merkt sich laufend, was Sie gerade tippen
  („✓ Entwurf gesichert“). Der Entwurf ist auch nach einem Neuladen noch da.
  Ein Entwurf ist aber **keine gespeicherte Meldung**: Eine Nummer gibt es erst
  beim Speichern.
- **Gespeichert** heißt: Das Meldebuch hat Meldung und Nummer fertig abgelegt,
  und die Meldung erscheint im Meldebuch. Wenn das Speichern fehlschlägt
  („SPEICHERN FEHLGESCHLAGEN“), hat das Meldebuch nichts vergeben. Ihre Eingabe
  steht dann noch im Formular. Laden Sie sofort eine Sicherung herunter.

Arbeiten Sie an einem Einsatz nur in **einem** Fenster. Wenn es doch zwei
sind, lesen Sie [Wenn etwas nicht klappt](../reference/notices.de.md).

## Dringlichkeit

| Stufe | Bedeutung (vorläufig) |
| --- | --- |
| Routine | alles, was Sie in der normalen Reihenfolge bearbeiten |
| Dringend | vor Routine-Meldungen übermitteln und bearbeiten |
| Notfall | Gefahr für Leib und Leben oder unmittelbar drohender großer Schaden: sofort |

Weiter: [Das Meldebuch](logbook.de.md)
