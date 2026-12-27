# Das Meldebuch

[← Notfunk-Anleitung](../index.de.md) · [Notfunk-Meldebuch öffnen](../../notfunk/index.html)
{ .doc-nav }

![Meldebuch](../../img/notfunk-meldebuch.png)

Das Meldebuch zeigt alle Meldungen eines Einsatzes, die neuesten zuerst.
Oben steht die Zusammenfassung: offene Notfälle, noch nicht bestätigte
Meldungen, die Nummern und ob sie lückenlos sind. Mit den Filtern (alle,
offen, Eingang, Ausgang, Notfall + Dringend, noch weiterzugeben) und der Suche
(Nummer, Referenz, Betreff, Station, Text) finden Sie eine Meldung schnell.
„Noch weiterzugeben“ zeigt die Eingänge, die noch nicht übergeben oder
weitergeleitet sind.

## Eine Zeile lesen

- **Nr. · Zeit:** die Notfunk-Nummer, darunter die Zeit (Ortszeit Wien), die
  Referenz der Meldesammelstelle und bei einer Antwort „↪“ mit der Nummer der
  Meldung, auf die sie antwortet.
- **Gegenstelle:** die andere Seite, mit **↓** (Eingang: von ihr) oder **↑**
  (Ausgang: an sie).
- **Betreff · Inhalt:** Meldungsart, Dringlichkeit (rot Notfall, gelb
  Dringend), Betreff und der Anfang des Inhalts.
- **Status:** der Stand der Meldung, mit Zeit und Operator des letzten
  Schritts.
- Ganz rechts der **nächste Schritt**, bei einem Eingang, der noch nicht
  übergeben ist, **Weiterleiten** (siehe unten), und **PDF** (die Meldung als
  Formular).

Am Handy ist jede Meldung eine Karte mit denselben Angaben.

## Der Status

Der Status hängt von der Richtung ab:

| Richtung | 1 | 2 | 3 | danach |
| --- | --- | --- | --- | --- |
| ↓ Eingang | erfasst | übergeben | übernommen | beantwortet |
| ↑ Ausgang | zur Übertragung | übertragen | Empfang bestätigt | beantwortet |

Der Knopf in der Zeile („übergeben“, „Übernahme bestätigt“, „übertragen“,
„Empfang bestätigt“) öffnet ein kleines Fenster für diesen Schritt: **an wen**
bzw. **durch wen**, der **Zeitpunkt** (leer = jetzt) und bei „Übernahme
bestätigt“ die **Referenz der Meldesammelstelle**, wenn sie genannt wird.
<kbd>Enter</kbd> trägt ein, <kbd>Esc</kbd> schließt ohne Eintrag.

„Beantwortet“ entsteht von selbst, sobald eine Antwort mit Bezug auf die
Meldung gespeichert wird. „Übergeben“ entsteht von selbst, wenn ein Eingang
weitergeleitet wird (siehe unten).

## Operator-Kommentare

Für den Betrieb selbst („Pause“, „Betrieb aufgenommen“, „Notstrom läuft“)
gibt es den **Operator-Kommentar**. Er ist keine Meldung und bekommt **keine
Nummer**: Die nächste Nummer im Formular bleibt, und es entsteht keine Lücke.

- **Eingeben:** im leeren Formular ein **!** als erstes Zeichen in „Von“ oder
  „Funkstelle“ tippen, oder oben im Formular **„Kommentar“** wählen. Der Text
  nach dem „!“ bleibt stehen. Steht schon etwas anderes im Formular, wechselt
  es nicht und sagt neben dem Feld, warum: erst speichern oder verwerfen.
- **Kategorie** (optional): Frequenzwechsel, Schichtwechsel / Übergabe,
  Unterbrechung, Technik, Sonstiges; mit den Ziffern **1**–**5**, ⌫ leert.
  Ein Kommentar braucht einen Text, eine Kategorie oder beides.
- Mit ⇧+Enter speichern. ⌫ im leeren Kommentar oder Esc führt zurück zur
  Meldung.
- Im Meldebuch steht er als **Band „Kommentar“** über die ganze Zeile, an
  seiner Zeit, nur unter dem Filter „alle“; die Suche findet ihn. Ein Klick
  auf seine Zeit öffnet ihn: Bearbeiten (die vorige Fassung bleibt), Löschen
  und Wiederherstellen wie bei einer Meldung.
- Er zählt nicht in der Zusammenfassung, steht nicht auf der Karte, nicht in
  der Bezug-Liste und nicht in einer Weiterleitung. Im gedruckten Meldebuch
  steht er als graues Band; im Geschäftsbuch (CSV) nur mit dem Kästchen
  „mit Operator-Kommentaren“.

## Die Karte

![Karte der Meldungen](../../img/notfunk-karte.png)

*Im Bild der Beispiel-Einsatz zum Ausprobieren
([notfunk-full.json](https://raw.githubusercontent.com/oe1ebg/tools/main/examples/backups/notfunk-full.json),
über „Wiederherstellen…“ einspielen).*

„Karte“ (neben der Suche) zeigt die Meldungen der aktuellen Auswahl an ihrem
Ort, auf einer Wien-Karte, die auch ohne Internet funktioniert. Die Farbe
eines Punkts ist die höchste Dringlichkeit: rot Notfall, gelb Dringend, blau
Routine. Eine Zahl auf dem Punkt heißt: mehrere Meldungen am selben Ort. Mit
der Maus darüber (am Handy: antippen) sehen Sie Nummer, Zeit, Betreff und
Status; die Nummer führt zur Meldung. Der Stern ist der Standort Ihrer
Station. Unter der Karte steht, welche Meldungen keinen Ort haben.

## Eine Meldung im Detail

![Meldung im Detail](../../img/notfunk-meldung-detail.png)

Ein Klick auf die Zeile (oder die Nummer) öffnet die Meldung: oben Status,
Art, Richtung und Zeit, dann **Von → An**, der **Wortlaut**, darunter
Übermittlung, Ort (mit kleiner Karte), Ursprung und Anmerkungen. Rechts steht
der **Ablauf**: wann und von wem die Meldung erfasst, übergeben bzw.
übertragen und bestätigt wurde.

- **Eingang:** „Übergeben an“ (z. B. die Meldesammelstelle), dann „Übernommen
  durch“ und, wenn genannt, die Referenz der Meldesammelstelle.
- **Ausgang:** „Übertragen an“ (die Funkstelle), ggf. ob sie zurückgelesen hat,
  dann „Empfang bestätigt durch“. Klappt eine Übertragung nicht oder gibt es
  eine Rückfrage: „Fehlversuch / Rückfrage eintragen“.
- Zeitpunkt leer = jetzt; sonst die Uhrzeit, z. B. `14:10`.

**Referenz der Meldesammelstelle:** die Nummer, unter der die
Meldesammelstelle die Meldung in ihrem Geschäftsbuch führt. Tragen Sie sie
ein, sobald sie zurückgemeldet wird; so lassen sich die beiden Listen
zuordnen. Die Notfunk-Nummer (`W1-007`) ist **nicht** die
Geschäftsbuchnummer.

Weitere Knöpfe bei der Meldung:

- **Antwort erfassen:** Richtung, Absender und Adressat sind vertauscht, der
  Bezug ist gesetzt.
- **Weiterleiten** (nur bei einem Eingang): die Meldung als neuer Ausgang
  weitergeben, siehe unten.
- **Bearbeiten:** korrigiert die Meldung; die vorige Fassung bleibt
  gespeichert.
- **Ausdruck / PDF:** siehe [Ausdruck und PDF](printout.de.md).
- **Löschen:** die Meldung verschwindet aus der Liste, ihre Nummer bleibt
  vergeben und wird nie wieder verwendet. Unter „Gelöschte Meldungen“ lässt
  sie sich wiederherstellen.

## Eine Meldung weiterleiten (Verbindungsstation)

An einer Verbindungsstation nimmt dieselbe Person eine Meldung auf und gibt
sie weiter: über Funk auf einer anderen Frequenz oder einem Relais, auf Papier
mit einem Melder oder mündlich. Dafür braucht es keine zweite Eingabe von
Hand:

1. **„Weiterleiten“** wählen, auf einem dieser Wege:
   - gleich nach dem Speichern des Eingangs **„Jetzt weiterleiten“** in der
     Statuszeile über dem Meldebuch (neben „W1-007 gespeichert“), oder
     <kbd>Alt</kbd>+<kbd>W</kbd> (Mac: <kbd>⌥</kbd>+<kbd>W</kbd>), auch aus
     einem Textfeld; das Angebot gilt, bis die Statuszeile etwas Neues meldet
     oder Sie den Einsatz verlassen;
   - **„Weiterleiten“** in der Zeile des Eingangs im Meldebuch (am Handy auf
     seiner Karte), solange er nicht übergeben ist; der Filter
     **„noch weiterzugeben“** zeigt diese Eingänge;
   - in der geöffneten Meldung.

   Steht im Formular schon eine Eingabe (z. B. die nächste Meldung), wird
   nicht weitergeleitet, und unter dem Formular und in der Statuszeile über
   dem Meldebuch steht „… nicht weitergeleitet“; am Handy rückt die
   Statuszeile ins Bild. Speichern oder verwerfen Sie die Eingabe zuerst,
   dann „Weiterleiten“ in der Zeile. Ist das Formular wieder leer, verschwindet
   der Hinweis.
2. Das Formular kommt als **Ausgang** mit demselben Absender (Von), Betreff
   und **wörtlichem Inhalt**, Art, Dringlichkeit, Ort und Verteiler, dem
   Bezug **„Weiterleitung von …“** und dem **Ursprung**: wie beim Eingang
   eingetragen, sonst dessen Funkstelle (oder Absender-Rufzeichen) und
   Empfangszeit. Alles bleibt änderbar.
3. **An** und die **Übermittlung** prüfen oder eintragen: Funk mit Frequenz,
   Relais und Funkstelle, **Melder** (auf Papier), **mündlich** oder anders.
   **An** ist der Adressat des Eingangs, wenn das nicht die eigene Stelle ist,
   sonst das An der letzten Weiterleitung dieses Einsatzes. Die Übermittlung
   kommt von der letzten Weiterleitung. Bei der ersten Weiterleitung im
   Einsatz kommt beides von der **Standard-Leitstelle**, wenn sie
   [im Einsatz eingetragen](operation.de.md#standard-leitstelle) ist; sonst
   tragen Sie es einmal ein.
4. Speichern. Der Ausgang bekommt die nächste Nummer; im selben Schritt wird
   der Eingang als **übergeben** vermerkt: an den Adressaten, zur Zeit des
   Ausgangs, mit „weitergeleitet als W1-… · Melder“. War die Übergabe schon
   eingetragen, bleibt sie, wie sie ist. Danach ist das Formular wieder ein
   **Eingang** mit der Übermittlung des weitergeleiteten Eingangs: bereit für
   die nächste Meldung der Lichtinsel.

Den Rest erledigt der Ablauf des Ausgangs: „übertragen“ und „Empfang
bestätigt“, sobald die Gegenstelle oder der Empfänger den Empfang bestätigt.
Beim Eingang stehen die Weiterleitungen unter „Weitergeleitet als“; im
Ausdruck und in der Geschäftsbuch-CSV steht beim Ausgang der Bezug
„Weiterleitung von …“, beim Eingang die Übergabe.

Weiter: [Ausdruck und PDF](printout.de.md)
