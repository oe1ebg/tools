# Sicherung und Wiederherstellung

[← Notfunk-Anleitung](../index.de.md) · [Notfunk-Meldebuch öffnen](../../notfunk/index.html)
{ .doc-nav }

Alle Daten liegen nur im Browser dieses Geräts. Eine Sicherungsdatei schützt
vor Verlust. Mit ihr ziehen Sie auch auf ein anderes Gerät um.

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
  mehrere Downloads, und prüfen Sie, dass alle angekommen sind. Wenn das
  Meldebuch „Zu groß für eine einzige Sicherung“ zeigt, lädt es nichts
  herunter. Exportieren Sie dann das Geschäftsbuch (siehe unten). Beginnen Sie
  für weitere Meldungen einen neuen Einsatz.
- Eine Sicherung mit [Operator-Kommentaren](logbook.de.md#operator-kommentare)
  hat ein neueres Format. **Bringen Sie vor einer Übung alle Geräte auf
  dieselbe, aktuelle Version.** Eine ältere Version des Meldebuchs lehnt eine
  Sicherung mit Kommentaren ab („Sicherung stammt von einer neueren Version
  des Werkzeugs“). Sie lehnt auch jeden Teil einer geteilten Sicherung ab.
  Dabei geht nichts verloren, aber das ältere Gerät kann die Daten nicht
  übernehmen. Wenn eine ältere Version (bis v0.10.0) einen Einsatz mit
  Kommentaren öffnet, bleibt dort das Meldebuch leer. Die Einsatzliste zählt
  dann die Kommentare als Meldungen mit. Neue Meldungen speichert die ältere
  Version mit der richtigen Nummer. Ihre Sicherung enthält die Kommentare. Die
  aktuelle Version stellt sie vollständig wieder her.

## Wiederherstellen

Wählen Sie auf der Startseite **„Wiederherstellen…“**, dann die
Sicherungsdatei. Das geht auch auf einem anderen Gerät.

- Bei geteilten Sicherungen markieren Sie **alle Teile gemeinsam**. Wenn ein
  Teil fehlt, stellt das Meldebuch nichts wieder her. Der Hinweis nennt dann
  den fehlenden Teil. Nur das Meldebuch kann die Teile
  wiederherstellen. Das geht
  nur mit einer aktuellen Version des Werkzeugs: eine ältere Version könnte
  einen einzelnen Teil als unvollständige Sicherung einspielen.
- Das Meldebuch prüft die Datei vollständig, bevor es etwas ändert. Wenn sie
  unbrauchbar ist („Nicht importiert“), bleibt alles unverändert.
- Einzelne fehlerhafte Einträge lässt das Meldebuch aus und listet sie mit
  Grund auf. Den Rest übernimmt es. Das Ergebnis sagt, wie viele Meldungen neu
  und wie viele aktualisiert sind. Bereits vorhandene, neuere Meldungen
  überschreibt das Meldebuch nicht. Die Nummern gehen nie zurück.
- Die Angaben des Einsatzes (Name, Station, „Übung“ …) kommen nur mit, wenn
  es den Einsatz auf dem Gerät noch nicht gibt. Ein vorhandener Einsatz
  behält seine eigenen. Ausnahme: Wenn der vorhandene Einsatz noch nie eine
  Standard-Leitstelle hatte, kommt sie aus der Sicherung. Das Ergebnis sagt es
  dann. Ältere Sicherungen ohne „Übung“ gelten als keine Übung.
- Manche Meldungen haben eine Nummer, die schon eine andere Meldung hat. Das
  Meldebuch listet sie unter „Nicht übernommen“ mit der Nummer auf.
- Operator-Kommentare führt das Meldebuch über ihre Kennung zusammen. Das
  Ergebnis nennt sie getrennt („2 Kommentare neu“). Sie ändern keine Nummer.
- So können Sie die Bücher mehrerer Geräte zusammenführen, wenn jedes Gerät
  sein eigenes Stationskürzel hat.

## Geschäftsbuch für Excel

**„Geschäftsbuch (CSV)“** schreibt eine Tabelle mit einer Zeile pro Meldung.
Die Spalten sind: Nummer, Referenz der Meldesammelstelle, Datum, Uhrzeit,
Richtung, Betreff, Inhalt, Dringlichkeit, Funkstelle, Status, Übergabe und
Bezug. Die letzte Spalte „Übung“ sagt „ja“ bei einem als Übung markierten
Einsatz, sonst „nein“. Sie können die Tabelle in Excel oder LibreOffice öffnen.
Alle Zeiten stehen in Ortszeit mit der Abweichung von UTC, zum Beispiel
`2026-10-08T14:05:00+02:00`. So sind sie auch in der Nacht der Zeitumstellung
eindeutig.

Mit dem Kästchen **„mit Operator-Kommentaren“** neben der Schaltfläche kommen
auch die Kommentare dazu. Jeder Kommentar ist eine eigene Zeile an seiner
Zeit. Die Spalte „Art“ sagt „Kommentar“, der Betreff hat die Kategorie und der
Inhalt den Text. Die Spalten bleiben dieselben. Nach jedem Laden der Seite ist
das Kästchen aus.

## Daten schützen

- Die Daten und Sicherungen sind unverschlüsselt. Verwenden Sie eine
  Bildschirmsperre und verschlüsseln Sie die Festplatte. Teilen Sie das Gerät
  nicht über ein gemeinsames Benutzerkonto.
- Der Verlauf der Fassungen schützt vor Versehen, nicht vor Manipulation.
- Die Offline-Datei und die Seite im Netz haben **getrennte** Daten. Zum
  Umziehen verwenden Sie die Sicherung.
- Löschen Sie personenbezogene Daten, wenn Sie sie nicht mehr brauchen
  (Richtlinie Notfunk Wien, Abschnitt Datenschutz). Das Meldebuch löscht nie
  von selbst.

Weiter: [Wenn etwas nicht klappt](../reference/notices.de.md)
