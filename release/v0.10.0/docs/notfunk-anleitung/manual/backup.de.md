# Sicherung und Wiederherstellung

[← Notfunk-Anleitung](../index.de.md) · [Notfunk-Meldebuch öffnen](../../notfunk/index.html)
{ .doc-nav }

Alle Daten liegen nur im Browser dieses Geräts. Eine Sicherungsdatei schützt
vor Verlust und ermöglicht den Umzug auf ein anderes Gerät.

## Sichern

**„Sichern (JSON)“** lädt eine Datei mit dem ganzen Einsatz herunter: alle
Meldungen, auch gelöschte, mit allen Fassungen. Auch ein Klick auf den
Sicherungsstand oben rechts sichert.

- Die Datei ist **nicht verschlüsselt**. Bewahren Sie sie an einem Ort auf,
  den Sie kontrollieren (USB-Stick, anderer Rechner).
- „Sicherung gestartet 14:40“ heißt nur: Der Download hat begonnen. Prüfen
  Sie, dass die Datei wirklich angekommen ist, und probieren Sie die
  Wiederherstellung einmal aus.
- Bei einem sehr großen Einsatz teilt das Meldebuch die Sicherung selbst in
  mehrere Dateien („…_teil-1-von-3.json“). Erlauben Sie dem Browser
  mehrere Downloads und prüfen Sie, dass alle angekommen sind. Meldet das
  Meldebuch „Zu groß für eine einzige Sicherung“, exportieren Sie das
  Geschäftsbuch (siehe unten) und beginnen für weitere Meldungen einen neuen
  Einsatz; heruntergeladen wird in diesem Fall nichts.
- Eine Sicherung mit [Operator-Kommentaren](logbook.de.md#operator-kommentare)
  hat ein neueres Format. **Bringen Sie vor einer Übung alle Geräte auf
  dieselbe, aktuelle Version:** eine ältere Version des Meldebuchs lehnt eine
  Sicherung mit Kommentaren ab („Sicherung stammt von einer neueren Version
  des Werkzeugs“), auch jeden Teil einer geteilten Sicherung. Es geht dabei
  nichts verloren, aber das ältere Gerät kann die Daten nicht übernehmen.
  Öffnet eine ältere Version (bis v0.10.0) einen Einsatz, der schon
  Kommentare hat, bleibt dort das Meldebuch leer, und die Einsatzliste zählt
  die Kommentare als Meldungen mit. Neue Meldungen speichert sie mit der
  richtigen Nummer, und ihre Sicherung enthält die Kommentare; die aktuelle
  Version stellt sie vollständig wieder her.

## Wiederherstellen

Auf der Startseite **„Wiederherstellen…“**, dann die Sicherungsdatei wählen,
auch auf einem anderen Gerät.

- Bei geteilten Sicherungen markieren Sie **alle Teile gemeinsam**. Fehlt ein
  Teil, wird nichts importiert, und die Meldung nennt den fehlenden Teil.
  Die Teile lassen sich nur im Meldebuch importieren, und nur mit einer
  aktuellen Version des Werkzeugs: eine ältere Version könnte einen einzelnen
  Teil als unvollständige Sicherung einspielen.
- Das Meldebuch prüft die Datei vollständig, bevor es etwas ändert. Ist sie
  unbrauchbar („Nicht importiert“), bleibt alles unverändert.
- Einzelne fehlerhafte Einträge werden ausgelassen und mit Grund aufgelistet;
  der Rest wird übernommen. Das Ergebnis sagt, wie viele Meldungen neu und wie
  viele aktualisiert wurden. Bereits vorhandene, neuere Meldungen werden nicht
  überschrieben, und die Nummern gehen nie zurück.
- Die Angaben des Einsatzes (Name, Station, „Übung“ …) kommen nur mit, wenn
  es den Einsatz auf dem Gerät noch nicht gibt; ein vorhandener Einsatz
  behält seine eigenen. Ausnahme: Hatte der vorhandene Einsatz noch nie eine
  Standard-Leitstelle, kommt sie aus der Sicherung, und das Ergebnis sagt es.
  Ältere Sicherungen ohne „Übung“ gelten als keine Übung.
- Meldungen, deren Nummer schon für eine andere Meldung vergeben ist, werden
  unter „Nicht übernommen“ mit der Nummer aufgelistet.
- Operator-Kommentare werden über ihre Kennung zusammengeführt; das Ergebnis
  nennt sie getrennt („2 Kommentare neu“). Sie ändern keine Nummer.
- Bücher mehrerer Geräte lassen sich so zusammenführen, wenn jedes Gerät sein
  eigenes Stationskürzel hat.

## Geschäftsbuch für Excel

**„Geschäftsbuch (CSV)“** schreibt eine Tabelle mit einer Zeile pro Meldung:
Nummer, Referenz der Meldesammelstelle, Datum, Uhrzeit, Richtung,
Betreff, Inhalt, Dringlichkeit, Funkstelle, Status, Übergabe und Bezug; die
letzte Spalte „Übung“ sagt „ja“ bei einem als Übung markierten Einsatz,
sonst „nein“. Sie lässt sich in Excel oder LibreOffice öffnen. Alle Zeiten stehen in Ortszeit
mit der Abweichung von UTC, z. B. `2026-10-08T14:05:00+02:00`; so sind sie
auch in der Nacht der Zeitumstellung eindeutig.

Mit dem Kästchen **„mit Operator-Kommentaren“** neben dem Knopf kommen auch
die Kommentare dazu, jeder als eigene Zeile an seiner Zeit, mit „Kommentar“
in der Spalte „Art“, der Kategorie im Betreff und dem Text im Inhalt; die
Spalten bleiben dieselben. Das Kästchen ist nach jedem Laden der Seite aus.

## Daten schützen

- Die Daten und Sicherungen sind unverschlüsselt. Verwenden Sie
  Bildschirmsperre und Festplattenverschlüsselung und teilen Sie das Gerät
  nicht über ein gemeinsames Benutzerkonto.
- Der Verlauf der Fassungen schützt vor Versehen, nicht vor Manipulation.
- Die Offline-Datei und die Seite im Netz haben **getrennte** Daten. Zum
  Umziehen verwenden Sie die Sicherung.
- Personenbezogene Daten sind zu löschen, wenn sie nicht mehr gebraucht
  werden (Richtlinie Notfunk Wien, Abschnitt Datenschutz). Das Meldebuch
  löscht nie von selbst.

Weiter: [Wenn etwas nicht klappt](../reference/notices.de.md)
