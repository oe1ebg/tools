# Das Meldebuch

[← Notfunk-Anleitung](../index.de.md) · [Notfunk-Meldebuch öffnen](../../notfunk/index.html)
{ .doc-nav }

![Meldebuch](../../img/notfunk-meldebuch.png)

Das Meldebuch zeigt alle Meldungen eines Einsatzes, die neuesten zuerst.
Oben steht die Zusammenfassung: offene Notfälle, noch nicht bestätigte
Meldungen, die Nummern und ob sie lückenlos sind. Eine Meldung finden Sie
schnell mit den Filtern und der Suche. Die Filter sind: alle, offen, Eingang,
Ausgang, Notfall + Dringend, noch weiterzugeben. Die Suche sucht in Nummer,
Referenz, Betreff, Station und Text. Der Filter „noch weiterzugeben“ zeigt die
Eingänge, die noch nicht übergeben oder weitergeleitet sind.

## Eine Zeile lesen

- **Nr. · Zeit:** die Notfunk-Nummer, darunter die Zeit (Ortszeit Wien) und
  die Referenz der Meldesammelstelle. Bei einer Antwort steht dort auch „↪“
  mit der Nummer der Meldung, auf die sie antwortet.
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

Die Schaltfläche in der Zeile („übergeben“, „Übernahme bestätigt“,
„übertragen“, „Empfang bestätigt“) öffnet ein kleines Fenster für diesen
Schritt. Dort tragen Sie ein: **an wen** oder **durch wen** und den
**Zeitpunkt**. Wenn der Zeitpunkt leer bleibt, gilt jetzt. Bei „Übernahme
bestätigt“ kommt die **Referenz der Meldesammelstelle** dazu, wenn die
Meldesammelstelle sie nennt. <kbd>Enter</kbd> trägt ein, <kbd>Esc</kbd>
schließt ohne Eintrag.

„Beantwortet“ setzt das Meldebuch von selbst, sobald Sie eine Antwort mit
Bezug auf die Meldung speichern. „Übergeben“ setzt es von selbst, wenn Sie
einen Eingang weiterleiten (siehe unten).

## Operator-Kommentare

Für den Betrieb selbst („Pause“, „Betrieb aufgenommen“, „Notstrom läuft“)
gibt es den **Operator-Kommentar**. Er ist keine Meldung und bekommt **keine
Nummer**: Die nächste Nummer im Formular bleibt, und es entsteht keine Lücke.

- **Eingeben:** Tippen Sie im leeren Formular ein **!** als erstes Zeichen in
  „Von“ oder „Funkstelle“. Oder wählen Sie oben im Formular **„Kommentar“**.
  Der Text nach dem „!“ bleibt stehen. Wenn schon etwas anderes im Formular
  steht, wechselt das Formular nicht. Es sagt dann neben dem Feld, warum:
  Speichern oder verwerfen Sie zuerst.
- **Kategorie** (optional): Frequenzwechsel, Schichtwechsel / Übergabe,
  Unterbrechung, Technik, Sonstiges. Sie wählen sie mit den Ziffern
  **1**–**5**, ⌫ leert. Ein Kommentar braucht einen Text, eine Kategorie oder
  beides.
- Speichern Sie mit ⇧+Enter. ⌫ im leeren Kommentar oder Esc führt zurück zur
  Meldung.
- Im Meldebuch steht er als **Band „Kommentar“** über die ganze Zeile, an
  seiner Zeit. Er steht nur unter dem Filter „alle“, die Suche findet ihn. Ein
  Klick auf seine Zeit öffnet ihn. Bearbeiten (die vorige Fassung bleibt),
  Löschen und Wiederherstellen gehen wie bei einer Meldung.
- Er zählt nicht in der Zusammenfassung. Er steht nicht auf der Karte, nicht in
  der Bezug-Liste und nicht in einer Weiterleitung. Im gedruckten Meldebuch
  steht er als graues Band. Im Geschäftsbuch (CSV) steht er nur mit dem
  Kästchen „mit Operator-Kommentaren“.

## Die Karte

![Karte der Meldungen](../../img/notfunk-karte.png)

*Im Bild der Beispiel-Einsatz zum Ausprobieren
([notfunk-full.json](https://raw.githubusercontent.com/oe1ebg/tools/main/examples/backups/notfunk-full.json),
mit „Wiederherstellen…“ wiederherstellen).*

„Karte“ (neben der Suche) zeigt die Meldungen der aktuellen Auswahl an ihrem
Ort. Die Wien-Karte funktioniert auch ohne Internet. Die Farbe eines Punkts
ist die höchste Dringlichkeit: rot Notfall, gelb Dringend, blau Routine. Eine
Zahl auf dem Punkt heißt: mehrere Meldungen am selben Ort. Mit der Maus
darüber (am Handy: antippen) sehen Sie Nummer, Zeit, Betreff und Status. Die
Nummer führt zur Meldung. Der Stern ist der Standort Ihrer Station. Unter der
Karte steht, welche Meldungen keinen Ort haben.

## Eine Meldung im Detail

![Meldung im Detail](../../img/notfunk-meldung-detail.png)

Ein Klick auf die Zeile (oder die Nummer) öffnet die Meldung. Oben stehen
Status, Art, Richtung und Zeit. Dann folgen **Von → An** und der **Wortlaut**.
Darunter stehen Übermittlung, Ort (mit kleiner Karte), Ursprung und
Anmerkungen. Rechts steht der **Ablauf**. Er zeigt, wer die Meldung wann
erfasst, übergeben oder übertragen und bestätigt hat.

- **Eingang:** „Übergeben an“ (zum Beispiel die Meldesammelstelle), dann
  „Übernommen durch“. Wenn die Meldesammelstelle eine Referenz nennt, steht
  sie dabei.
- **Ausgang:** „Übertragen an“ (die Funkstelle), wenn nötig mit der Angabe, ob
  sie zurückgelesen hat. Dann folgt „Empfang bestätigt durch“. Wenn eine
  Übertragung nicht klappt oder es eine Rückfrage gibt: „Fehlversuch /
  Rückfrage eintragen“.
- Zeitpunkt leer heißt jetzt. Sonst tragen Sie die Uhrzeit ein, zum Beispiel
  `14:10`.

**Referenz der Meldesammelstelle:** die Nummer, unter der die
Meldesammelstelle die Meldung in ihrem Geschäftsbuch führt. Tragen Sie sie
ein, sobald die Meldesammelstelle sie zurückmeldet. So können Sie die beiden
Listen einander zuordnen. Die Notfunk-Nummer (`W1-007`) ist **nicht** die
Geschäftsbuchnummer.

Weitere Schaltflächen bei der Meldung:

- **Antwort erfassen:** Das Meldebuch vertauscht Richtung, Absender und
  Adressat und setzt den Bezug.
- **Weiterleiten** (nur bei einem Eingang): gibt die Meldung als neuen Ausgang
  weiter, siehe unten.
- **Bearbeiten:** korrigiert die Meldung. Die vorige Fassung bleibt
  gespeichert.
- **Ausdruck / PDF:** siehe [Ausdruck und PDF](printout.de.md).
- **Löschen:** Die Meldung verschwindet aus der Liste. Ihre Nummer bleibt
  vergeben, und das Meldebuch verwendet sie nie wieder. Unter „Gelöschte
  Meldungen“ können Sie die Meldung wiederherstellen.

## Eine Meldung weiterleiten (Verbindungsstation)

An einer Verbindungsstation nimmt dieselbe Person eine Meldung auf und gibt
sie weiter. Das geht über Funk auf einer anderen Frequenz oder einem Relais, auf
Papier mit einem Melder oder mündlich. Dafür brauchen Sie keine
zweite Eingabe von Hand:

1. Wählen Sie **„Weiterleiten“**, auf einem dieser Wege:
   - Gleich nach dem Speichern des Eingangs: **„Jetzt weiterleiten“** in der
     Statuszeile über dem Meldebuch (neben „W1-007 gespeichert“). Oder
     <kbd>Alt</kbd>+<kbd>W</kbd> (Mac: <kbd>⌥</kbd>+<kbd>W</kbd>), auch aus
     einem Textfeld. Das Angebot gilt, bis die Statuszeile etwas Neues meldet.
     Es endet auch, wenn Sie den Einsatz verlassen.
   - **„Weiterleiten“** in der Zeile des Eingangs im Meldebuch (am Handy auf
     seiner Karte), solange er nicht übergeben ist. Der Filter
     **„noch weiterzugeben“** zeigt diese Eingänge.
   - In der geöffneten Meldung.

   Wenn im Formular schon eine Eingabe steht (zum Beispiel die nächste
   Meldung), leitet das Meldebuch nicht weiter. Dann steht „… nicht
   weitergeleitet“ unter dem Formular und in der Statuszeile über dem
   Meldebuch. Am Handy rückt die Statuszeile ins Bild. Speichern oder verwerfen
   Sie die Eingabe zuerst. Wählen Sie dann „Weiterleiten“ in der Zeile. Wenn
   das Formular wieder leer ist, verschwindet der Hinweis.
2. Das Formular kommt als **Ausgang**. Es hat denselben Absender (Von), Betreff
   und **wörtlichen Inhalt**. Auch Art, Dringlichkeit, Ort und Verteiler sind
   gleich. Der Bezug ist **„Weiterleitung von …“**. Den **Ursprung** übernimmt
   das Meldebuch, wie er beim Eingang eingetragen ist. Wenn dort keiner steht,
   nimmt es die Funkstelle des Eingangs (oder das Absender-Rufzeichen) und die
   Empfangszeit. Alles bleibt änderbar.
3. Prüfen Sie **An** und die **Übermittlung**, oder tragen Sie sie ein. Die
   Übermittlung ist Funk mit Frequenz, Relais und Funkstelle, **Melder** (auf
   Papier), **mündlich** oder anders. **An** ist der Adressat des Eingangs,
   wenn das nicht die eigene Stelle ist. Sonst ist es das An der letzten
   Weiterleitung dieses Einsatzes. Die Übermittlung kommt von der letzten
   Weiterleitung. Wenn die **Standard-Leitstelle**
   [im Einsatz eingetragen](operation.de.md#standard-leitstelle) ist, kommt bei
   der ersten Weiterleitung im Einsatz beides von ihr. Sonst tragen Sie beides
   einmal ein.
4. Speichern Sie. Der Ausgang bekommt die nächste Nummer. Im selben Schritt
   vermerkt das Meldebuch den Eingang als **übergeben**. Als Übergabe trägt es
   ein: an den Adressaten, zur Zeit des Ausgangs, mit „weitergeleitet als W1-… ·
   Melder“. Wenn die Übergabe schon eingetragen war, bleibt sie, wie sie ist.
   Danach ist das Formular wieder ein **Eingang** mit der Übermittlung des
   weitergeleiteten Eingangs. Es ist bereit für die nächste Meldung der
   Lichtinsel.

Den Rest erledigt der Ablauf des Ausgangs: „übertragen“ und „Empfang
bestätigt“, sobald die Gegenstelle oder der Empfänger den Empfang bestätigt.
Beim Eingang stehen die Weiterleitungen unter „Weitergeleitet als“. Im
Ausdruck und in der Geschäftsbuch-CSV steht beim Ausgang der Bezug
„Weiterleitung von …“. Beim Eingang steht dort die Übergabe.

Weiter: [Ausdruck und PDF](printout.de.md)
