# Tutorial: eine Notmeldung von der Lichtinsel zum Stab

[← Notfunk-Anleitung](../index.de.md) · [Notfunk-Meldebuch öffnen](../../notfunk/index.html)
{ .doc-nav }

Das Beispiel: Übung „Blackout Wien“. Sie sind Operator an der Lichtinsel
Floridsdorf. Frau Huber leitet die Pflege in einem Pflegeheim in der Brünner
Straße 68 und kommt zu Fuß. Das Notstromaggregat läuft nur bis etwa
18 Uhr. Im Heim sind 6 beatmete Bewohner auf den Strom angewiesen. Das Heim
braucht Diesel für das Aggregat. Rufzeichen und Namen im Beispiel sind frei
erfunden.

Zum Nachspielen gibt es eine fertige Sicherung:
[notfunk-full.json](https://raw.githubusercontent.com/oe1ebg/tools/main/examples/backups/notfunk-full.json).
Sie stellen sie mit „Wiederherstellen…“ wieder her. Für das Tutorial ist ein
eigener Einsatz besser: Dann sehen Sie jeden Schritt.

## 1. Vorbereiten

1. Öffnen Sie das [Notfunk-Meldebuch](../../notfunk/index.html) einmal mit
   Internet. Installieren Sie es als App. Danach läuft es auch offline
   („offline bereit ✓“ oben rechts, [Vorbereitung](../manual/preparation.de.md)).
2. Wählen Sie **„+ Neuer Einsatz“**. Tragen Sie als Einsatz „Übung Blackout
   Wien“ ein, als Stationskürzel **W1**. Tragen Sie Ihr Stationsrufzeichen
   (hier OE1ABC) und den Standort („Lichtinsel 12 Floridsdorf“) ein. Tragen
   Sie Ihr Rufzeichen als Operator ein, bei „Für Stelle“ **Stab**. Tragen Sie
   die Frequenz des lokalen Informationsnetzes ein. Kreuzen Sie **„Übung“**
   an. Dann erinnert das Formular daran, jede Meldung am Funk mit „ACHTUNG
   ÜBUNG“ einzuleiten und zu beenden. Die Ausdrucke tragen dann „ÜBUNG“.
   Wählen Sie zum Schluss „Einsatz anlegen“.

    ![Neuer Einsatz](../../img/notfunk-einsatz-neu.png)

   Das Stationskürzel steht vor jeder Nummer. Wenn die Lichtinsel zwei
   Geräte hat, bekommt jedes ein eigenes Stationskürzel (W1, W2). So kommt
   keine Nummer doppelt vor.

## 2. Die Meldung aufnehmen

Frau Huber schildert den Notfall. Sie nehmen die Meldung im Formular oben
auf. Weil Sie
die Meldung **weiterfunken**, ist die Richtung **Ausgang (↑)**.

1. **Richtung:** Ausgang. **Übermittlung:** Funk. **Funkstelle:** das
   Rufzeichen der Gegenstelle, an die Sie funken (hier OE1DEF, die
   Verbindungsstation). Das Meldebuch belegt Frequenz und Relais vor.
2. **Von:** „Pflegeheim Brünner Straße 68, Frau Huber“. **An:** „Stab“.
   Den Absender nennt die Person, nicht Sie.
3. **Dringlichkeit:** hier „Dringend“ (vor Routine übermitteln). „Notfall“
   gilt bei Gefahr für Leib und Leben, die sofort droht
   ([Dringlichkeit](../manual/message.de.md#dringlichkeit)). Im Zweifel fragen Sie die Leitstelle.
4. **Betreff:** „Stromausfall Pflegeheim, Diesel benötigt“. **Ort:** die
   Adresse. Beim Tippen schlägt die Ortssuche Treffer vor, auch offline.
5. **Inhalt – wörtlich:** der Wortlaut, wie ihn Frau Huber nennt.
6. **Rücklesen** (empfohlen, nicht zwingend): Lesen Sie die Meldung der
   Person vor. Wenn sie „stimmt“ sagt, setzen Sie das Häkchen
   (<kbd>Leertaste</kbd>).

    ![Formular „Neue Meldung“](../../img/notfunk-tutorial-meldung.png)

7. **Speichern** mit <kbd>⇧</kbd>+<kbd>Enter</kbd>. Erst jetzt vergibt das
   Meldebuch die Nummer, hier **W1-001**. Wenn ein freiwilliges Feld leer
   ist, fragt das Formular nach. Ein Beispiel ist die Funkstelle.
   Mit „Trotzdem speichern“ speichert das Meldebuch die Meldung trotzdem.

Die Meldung steht jetzt im Meldebuch mit dem Status **zur Übertragung**.

## 3. Funken und Übertragung festhalten

Sie rufen die Verbindungsstation und lesen die Meldung vor. Der Empfänger
liest zurück.

1. Klicken Sie in der Zeile von W1-001 auf **„übertragen“**. Ein kleines
   Fenster öffnet sich. **Übertragen an:** das Rufzeichen der Gegenstelle.
   Wenn der Zeitpunkt leer bleibt, gilt die aktuelle Zeit. <kbd>Enter</kbd>
   trägt ein.
2. Wenn die Gegenstelle den Empfang bestätigt hat, tragen Sie
   „**Empfang bestätigt**“ ein (durch wen, wann).
3. Wenn die Meldesammelstelle später eine **Referenz** nennt (hier
   „GZ 0412“), tragen Sie sie in der Meldung ein.

    ![Meldung im Detail mit Ablauf](../../img/notfunk-tutorial-ablauf.png)

Der **Ablauf** rechts in der Meldung zeigt jeden Schritt mit Uhrzeit und
Operator. Hier endet Ihre Aufgabe für diese Meldung, bis die Antwort kommt.

## 4. Die Antwort entgegennehmen

Der Stab antwortet: „Tankwagen mit 200 Liter Diesel ist unterwegs, Ankunft
ca. 15:30.“ Die Antwort geht über die Meldesammelstelle, die Funkstelle der ELS und die
Verbindungsstation an Sie.

1. Öffnen Sie W1-001 und wählen Sie **„Antwort erfassen“**. Das Formular
   kommt mit der Richtung **Eingang**. Das Meldebuch vertauscht Absender und
   Adressat und setzt den Bezug „Antwort auf W1-001“.
2. Tragen Sie den **Wortlaut** der Antwort ein, lesen Sie zurück und
   speichern Sie (**W1-002**).
3. Die ursprüngliche Meldung W1-001 steht jetzt auf **beantwortet**.
4. Sagen Sie Frau Huber die Antwort. Halten Sie fest, dass Sie die Antwort
   weitergegeben haben („übergeben“ an Frau Huber).

    ![Das Meldebuch nach der Antwort](../../img/notfunk-tutorial-buch.png)

## Variante: als Verbindungsstation weiterleiten

Wenn Sie stattdessen am K-Vorsorgestandort (OE1DEF) sitzen, kommt die
Meldung bei Ihnen als **Eingang** an. Sie geben die Meldung weiter, zum
Beispiel mit einem Melder auf Papier an die Meldesammelstelle.

1. Nehmen Sie die Meldung der Lichtinsel wie gewohnt als **Eingang** auf
   (Funkstelle OE1ABC). Speichern Sie die Meldung, zum Beispiel als
   **K1-001**.
2. Wählen Sie gleich danach **„Jetzt weiterleiten“** in der Statuszeile
   (oder <kbd>Alt</kbd>+<kbd>W</kbd>). Später wählen Sie „Weiterleiten“ in
   der Zeile von K1-001. Das Formular kommt als **Ausgang**. Es hat Absender,
   Betreff und Wortlaut der Lichtinsel. Der Bezug ist „Weiterleitung von
   K1-001“, der Ursprung OE1ABC.
3. **An:** „Meldesammelstelle“. **Übermittlung:** „Melder“. Speichern Sie
   (**K1-002**). Bei der nächsten Weiterleitung belegt das Meldebuch An und
   Übermittlung mit diesen Werten vor. Wenn der Bereich „Einsatz“ eine
   Standard-Leitstelle hat
   ([Einen Einsatz anlegen](../manual/operation.de.md#standard-leitstelle)),
   gilt das schon für die erste Weiterleitung.
4. K1-001 steht jetzt auf **übergeben** („weitergeleitet als K1-002 ·
   Melder“). Wenn die Meldesammelstelle den Empfang bestätigt, tragen Sie bei
   K1-002 „Empfang bestätigt“ ein.

## 5. Am Ende

- **Sichern:** Der Sicherungsstand oben rechts zeigt, wie viele Meldungen
  noch nicht gesichert sind. Ein Klick darauf lädt eine Sicherung (JSON)
  herunter ([Sicherung und Wiederherstellung](../manual/backup.de.md)). Legen
  Sie die Datei an einen sicheren Ort.
- **Drucken:** Für die Arbeit auf Papier gibt es das leere Formular: [Leeres Formular (PDF) herunterladen](../../downloads/notfunk-vordruck.pdf){ download="notfunk-vordruck.pdf" }.
  Sie drucken auch eine einzelne Meldung als Formular. Das ganze Meldebuch
  oder einen Zeitraum erhalten Sie als PDF ([Ausdruck und PDF](../manual/printout.de.md)).
- **Schichtwechsel:** Ändern Sie den Operator im Bereich „Einsatz“.
- Wenn etwas schiefgeht (anderer Tab, Update, voller Speicher), zeigt das
  Meldebuch einen Hinweis. Er nennt den nächsten Schritt ([Speichern, Hinweise, Verwerfen](../manual/message.de.md#speichern-hinweise-verwerfen)).

Weiter: [Vorbereitung](../manual/preparation.de.md)
