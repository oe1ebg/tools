# Tutorial: eine Notmeldung von der Lichtinsel zum Stab

[← Notfunk-Anleitung](../index.de.md) · [Notfunk-Meldebuch öffnen](../../notfunk/index.html)
{ .doc-nav }

Das Beispiel: Übung „Blackout Wien“. Sie sind Operator an der Lichtinsel
Floridsdorf. Frau Huber, Pflegedienstleiterin eines Pflegeheims in der
Brünner Straße 68, kommt zu Fuß: Das Notstromaggregat läuft nur bis etwa
18 Uhr, und 6 beatmete Bewohner sind auf den Strom angewiesen. Das Heim
braucht Diesel für das Aggregat. Rufzeichen und Namen im Beispiel sind frei
erfunden.

Zum Nachspielen gibt es eine fertige Datei:
[notfunk-full.json](https://raw.githubusercontent.com/oe1ebg/tools/main/examples/backups/notfunk-full.json)
(über „Wiederherstellen…“ einspielen). Für das Tutorial legen Sie lieber
einen eigenen Einsatz an, dann sehen Sie jeden Schritt.

## 1. Vorbereiten

1. [Notfunk-Meldebuch öffnen](../../notfunk/index.html), einmal mit Internet, und
   als App installieren; danach läuft es auch offline („offline bereit ✓“
   oben rechts, [Vorbereitung](../manual/preparation.de.md)).
2. **„+ Neuer Einsatz“.** Tragen Sie ein: Einsatz „Übung Blackout Wien“,
   Stationskürzel **W1**, Ihr Stationsrufzeichen (hier OE1ABC), den Standort
   („Lichtinsel 12 Floridsdorf“), Ihr Rufzeichen als Operator, „Für Stelle“
   **Stab** und die Frequenz des lokalen Informationsnetzes. Kreuzen Sie
   **„Übung“** an: Dann erinnert das Formular daran, jede Meldung am Funk mit
   „ACHTUNG ÜBUNG“ einzuleiten und zu beenden, und die Ausdrucke tragen
   „ÜBUNG“. Zum Schluss „Einsatz anlegen“.

    ![Neuer Einsatz](../../img/notfunk-einsatz-neu.png)

   Das Stationskürzel steht vor jeder Nummer. Hat die Lichtinsel zwei
   Geräte, bekommt jedes ein eigenes Kürzel (W1, W2), damit die Nummern nie
   doppelt vorkommen.

## 2. Die Meldung aufnehmen

Frau Huber schildert den Notfall. Sie nehmen im Formular oben auf. Weil Sie
die Meldung **weiterfunken**, ist die Richtung **Ausgang (↑)**.

1. **Richtung:** Ausgang. **Übermittlung:** Funk. **Funkstelle:** das
   Rufzeichen der Gegenstelle, an die Sie funken (hier OE1DEF, die
   Verbindungsstation); Frequenz und Relais sind vorbelegt.
2. **Von:** „Pflegeheim Brünner Straße 68, Frau Huber“. **An:** „Stab“.
   Den Absender nennt die Person, nicht Sie.
3. **Dringlichkeit:** hier „Dringend“ (vor Routine zu übermitteln); „Notfall“
   ist für Gefahr für Leib und Leben, die sofort droht
   ([Dringlichkeit](../manual/message.de.md#dringlichkeit)). Im Zweifel fragen Sie die Leitstelle.
4. **Betreff:** „Stromausfall Pflegeheim, Diesel benötigt“. **Ort:** die
   Adresse; beim Tippen schlägt die Ortssuche Treffer vor (offline).
5. **Inhalt – wörtlich:** der Wortlaut, wie ihn Frau Huber nennt.
6. **Rücklesen** (empfohlen, nicht zwingend): Lesen Sie die Meldung der
   Person vor. Sagt sie „stimmt“,
   setzen Sie das Häkchen (<kbd>Leertaste</kbd>).

    ![Formular „Neue Meldung“](../../img/notfunk-tutorial-meldung.png)

7. **Speichern** mit <kbd>⇧</kbd>+<kbd>Enter</kbd>. Erst jetzt wird die
   Nummer vergeben, hier **W1-001**. Fehlt etwas, das nicht zwingend ist
   (zum Beispiel die Funkstelle), fragt das Formular nach; mit
   „Trotzdem speichern“ geht es weiter.

Die Meldung steht jetzt im Meldebuch mit dem Status **zur Übertragung**.

## 3. Funken und Übertragung festhalten

Sie rufen die Verbindungsstation und lesen die Meldung vor. Der Empfänger
liest zurück.

1. Klicken Sie in der Zeile von W1-001 auf **„übertragen“**; es öffnet sich
   ein kleines Fenster. **Übertragen an:** das Rufzeichen der Gegenstelle,
   Zeitpunkt leer = jetzt; <kbd>Enter</kbd> trägt ein.
2. Hat die Gegenstelle den Empfang bestätigt, tragen Sie
   „**Empfang bestätigt**“ ein (durch wen, wann).
3. Nennt die Meldesammelstelle später eine **Referenz** (hier „GZ 0412“),
   tragen Sie sie in der Meldung ein.

    ![Meldung im Detail mit Ablauf](../../img/notfunk-tutorial-ablauf.png)

Der **Ablauf** rechts in der Meldung zeigt jeden Schritt mit Uhrzeit und
Operator. Hier endet Ihre Aufgabe für diese Meldung, bis die Antwort kommt.

## 4. Die Antwort entgegennehmen

Der Stab antwortet: „Tankwagen mit 200 Liter Diesel ist unterwegs, Ankunft
ca. 15:30.“ Die Antwort geht über die Meldesammelstelle, die Funkstelle der ELS und die
Verbindungsstation an Sie.

1. Öffnen Sie W1-001 und wählen Sie **„Antwort erfassen“**. Das Formular
   kommt mit Richtung **Eingang**, vertauschtem Absender und Adressat und
   gesetztem Bezug „Antwort auf W1-001“.
2. Tragen Sie den **Wortlaut** der Antwort ein, lesen Sie zurück und
   speichern Sie (**W1-002**).
3. Die ursprüngliche Meldung W1-001 steht jetzt auf **beantwortet**.
4. Sagen Sie Frau Huber die Antwort, und halten Sie fest, dass Sie sie
   weitergegeben haben („übergeben“ an Frau Huber).

    ![Das Meldebuch nach der Antwort](../../img/notfunk-tutorial-buch.png)

## Variante: als Verbindungsstation weiterleiten

Sitzen Sie stattdessen am K-Vorsorgestandort (OE1DEF), kommt die Meldung bei
Ihnen als **Eingang** an, und Sie geben sie weiter, zum Beispiel mit einem
Melder auf Papier an die Meldesammelstelle.

1. Nehmen Sie die Meldung der Lichtinsel wie gewohnt als **Eingang** auf
   (Funkstelle OE1ABC) und speichern Sie, z. B. als **K1-001**.
2. Wählen Sie gleich danach **„Jetzt weiterleiten“** in der Statuszeile
   (oder <kbd>Alt</kbd>+<kbd>W</kbd>; später: „Weiterleiten“ in der Zeile
   von K1-001). Das Formular kommt als **Ausgang** mit Absender, Betreff und
   Wortlaut der Lichtinsel, Bezug „Weiterleitung von K1-001“ und Ursprung
   OE1ABC.
3. **An:** „Meldesammelstelle“. **Übermittlung:** „Melder“. Speichern
   (**K1-002**). Bei der nächsten Weiterleitung sind An und Übermittlung
   damit schon vorbelegt. Mit einer Standard-Leitstelle im Feld „Einsatz“
   ([Einen Einsatz anlegen](../manual/operation.de.md#standard-leitstelle))
   gilt das schon für die erste.
4. K1-001 steht jetzt auf **übergeben** („weitergeleitet als K1-002 ·
   Melder“). Bestätigt die Meldesammelstelle den Empfang, tragen Sie bei
   K1-002 „Empfang bestätigt“ ein.

## 5. Am Ende

- **Sichern:** Der Sicherungsstand oben rechts zeigt, wie viele Meldungen
  noch nicht gesichert sind; ein Klick lädt eine Sicherung (JSON) herunter
  ([Exporte und Sicherung](../manual/backup.de.md)). Legen Sie die Datei
  an einen sicheren Ort.
- **Drucken:** Das leere Formular für die Arbeit auf Papier: [Leeres Formular (PDF) herunterladen](../../downloads/notfunk-vordruck.pdf){ download="notfunk-vordruck.pdf" }. Eine einzelne Meldung als Formular, das ganze Meldebuch oder
  einen Zeitraum als PDF ([Ausdruck und PDF](../manual/printout.de.md)).
- **Schichtwechsel:** den Operator im Feld „Einsatz“ ändern.
- Wenn etwas schiefgeht (anderer Tab, Update, voller Speicher), sagen die
  Hinweise, was zu tun ist ([Speichern, Hinweise, Verwerfen](../manual/message.de.md#speichern-hinweise-verwerfen)).

Weiter: [Vorbereitung](../manual/preparation.de.md)
