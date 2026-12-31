# Vorbereitung

[← Notfunk-Anleitung](../index.de.md) · [Notfunk-Meldebuch öffnen](../../notfunk/index.html)
{ .doc-nav }

Erledigen Sie diese Schritte vor einem Einsatz oder einer Übung.

## Offline verwenden

Das Meldebuch muss im Einsatz ohne Internet laufen. Es gibt zwei empfohlene
Wege. Richten Sie einen davon **vor** dem Einsatz ein, und probieren Sie ihn
aus.

!!! warning "Nur die Adresse im Browser öffnen genügt nicht"
    Der Browser kann das Meldebuch ohne Verbindung nicht immer wieder öffnen,
    auch wenn er es schon einmal geladen hat. Das passiert zum Beispiel nach
    einem Neustart des Geräts oder wenn der Browser Speicher aufräumt.
    Installieren Sie das Meldebuch deshalb als App, oder nehmen Sie die
    Offline-Datei.

### Weg 1: als App installieren (empfohlen)

Die installierte App liegt wie jedes andere Programm auf dem Gerät, mit
eigenem Symbol und eigenem Fenster. Sie läuft ohne Internet. Dafür öffnen
Sie das Meldebuch **einmal mit Internet**:

1. Öffnen Sie das [Notfunk-Meldebuch](../../notfunk/index.html) im Browser und
   warten Sie, bis oben rechts **„offline bereit ✓“** steht. Dabei lädt das
   Meldebuch alles, was es braucht (Rufzeichenliste, Relaisliste, Wiener Adressen).
2. Installieren Sie das Meldebuch:
    - **Computer mit Chrome oder Edge:** das Installieren-Symbol rechts in der
      Adresszeile anklicken (oder Menü ⋮ → „Notfunk-Meldebuch installieren“).
      Die App bekommt ein Symbol auf dem Desktop oder im Startmenü.
    - **Android (Chrome):** Menü ⋮ → „App installieren“ oder „Zum
      Startbildschirm hinzufügen“.
    - **iPhone und iPad (Safari):** Teilen-Symbol → „Zum Home-Bildschirm“.
    - **Mac (Safari):** Ablage → „Zum Dock hinzufügen“.
    - **Firefox am Computer** kann Web-Apps meist nicht installieren. Nehmen
      Sie dort die Offline-Datei, Chrome oder Edge.
3. Starten Sie die App über ihr Symbol.
4. **Probe:** Schalten Sie das Netz ab (Flugmodus, WLAN aus) und starten Sie
   die App neu. Sie muss sich öffnen und „offline bereit ✓“ zeigen.

Wenn oben „offline nicht bereit“ steht, hat der Browser die Offline-Kopie
gelöscht. Öffnen Sie dann die App einmal mit Internet. Sie richtet sich danach
von selbst wieder ein.

### Weg 2: die Offline-Datei für den USB-Stick

Für Laptops ohne Internet oder als zweite Absicherung gibt es die
**Offline-Datei**. Das ist eine einzelne HTML-Datei (etwa 8 MB), die alles
enthält. Sie finden sie unten auf der Startseite des Meldebuchs oder hier:
[Offline-Datei herunterladen](../../notfunk/notfunk-offline.html){ download="notfunk-meldebuch-offline.html" }.
Kopieren Sie sie auf einen USB-Stick oder auf das Gerät. Öffnen Sie sie mit
einem Doppelklick im Browser. Die Offline-Datei braucht keine Installation und
kein Internet.

- Die Offline-Datei und die installierte App haben **getrennte Daten**.
  Entscheiden Sie sich in einem Einsatz für **eine** davon. Wenn Sie
  wechseln, nehmen Sie die Daten mit der [Sicherung](backup.de.md) mit.

## Ortslisten: Lichtinseln und andere eigene Orte

In Meldungen heißen Orte oft nur beim Namen: eine Lichtinsel, ein
K-Vorsorgestandort, eine Verbindungsstation. Damit das Meldebuch diese Namen
kennt, laden Sie **vor dem Einsatz** eine eigene Ortsliste. Das Meldebuch
selbst enthält keine solchen Orte. Ihre Liste bleibt auf diesem Gerät. Das
Meldebuch schickt sie nirgends hin.

Die Ortsliste ist eine CSV-Datei (Excel, LibreOffice oder ein Texteditor).
Die erste Zeile benennt die Spalten, jede weitere ist ein Ort:

```
Name;Typ;Adresse;Breite;Länge;Aliase
Lichtinsel Musterpark;Lichtinsel;Mustergasse 1, 1210 Wien;48,2701;16,4012;LI Musterpark|Musterpark
```

1. Legen Sie die Datei an:
    - **Name**, **Breite** und **Länge** sind Pflicht. Geben Sie Breite und
      Länge in Grad an (WGS84, wie in einer Karten-App), mit Komma oder Punkt.
    - **Typ**, **Adresse** und **Aliase** sind freiwillig. Aliase sind andere
      Namen desselben Orts, getrennt durch `|`.
    - Trennen Sie die Spalten mit Strichpunkt oder Komma. Die Datei darf UTF-8 sein oder
      so, wie Excel sie als „CSV (Trennzeichen-getrennt)“ speichert.
2. Klicken Sie unten auf der Seite auf **„Ortslisten … verwalten…“** →
   **„Liste hinzufügen…“**, und wählen Sie die Datei. Das Meldebuch nennt Zeilen, die es
   überspringt (ohne Name, ohne gültige Koordinaten, Breite und Länge
   vertauscht), mit ihrer Zeilennummer.
3. **Probe:** Tippen Sie im Dialog unter „Ort suchen“ einen Namen oder Alias ein.

Im Einsatz schlagen die Felder **Ort**, **Ursprungsort** und **Standort der
Station** die passenden Orte mit ihrer Adresse vor. Wenn Sie einen Namen oder
Alias genau tippen, ordnet das Meldebuch den Ort automatisch zu. So steht die Meldung auf der Karte.

- **Ersetzen…** liest eine neue Fassung der Liste ein. **Rückgängig** holt die
  vorige zurück. **Exportieren** speichert die Liste wieder als CSV.
  **Löschen** blendet sie aus, und Sie können sie wiederherstellen. Erst
  **Endgültig löschen** entfernt sie vom Gerät.
- Höchstens 2 MB und 10.000 Orte je Datei, 50.000 Orte insgesamt. Eine
  größere Datei lehnt das Meldebuch ab, ohne etwas zu ändern.
- Die Ortslisten gelten für alle Tools auf diesem Gerät. Sie sind aber
  **nicht in der Sicherung** enthalten. Bewahren Sie deshalb die CSV-Datei auf.
  Die Offline-Datei hat ihren eigenen Speicher. Laden Sie die Liste dort
  ebenfalls.
- Bereits gespeicherte Meldungen behalten den Ort, den sie beim Speichern
  hatten.

## Papier als Rückfall

Auch das beste Gerät kann ausfallen. Drucken Sie vor dem Einsatz das
[leere Formular](printout.de.md#das-leere-formular-fur-papier) aus. Halten Sie
einen Stapel bereit, zusammen mit Stift und Notizpapier. Das Formular können
Sie [hier
herunterladen](../../downloads/notfunk-vordruck.pdf){ download="notfunk-vordruck.pdf" }.

## Daten sichern

Alle Meldungen liegen nur auf diesem Gerät. Sichern Sie deshalb regelmäßig.

- Oben rechts steht der **Sicherungsstand**, zum Beispiel „Sicherung
  gestartet 14:40 · 3 Meldungen ungesichert“. Wenn Sie darauf klicken, lädt
  das Meldebuch eine Sicherungsdatei herunter.
- „Gestartet“ heißt: Der Download hat begonnen. Prüfen Sie, dass die Datei
  im Download-Ordner liegt, und kopieren Sie sie an einen sicheren Ort (USB-Stick,
  anderer Rechner).
- Wenn oben **„Speicher dauerhaft ✓“** steht, löscht der Browser die Daten
  nicht von selbst. Wenn dort „nicht dauerhaft“ steht, sichern Sie besonders
  oft.

Mehr dazu: [Sicherung und Wiederherstellung](backup.de.md).

## Neue Version

Wenn es eine neue Version des Meldebuchs gibt, erscheint oben der Balken
**„Neue Version bereit“**. Das Meldebuch verwendet sie erst, wenn Sie auf
**„Jetzt verwenden“** klicken. Mit „Später“ schließen Sie den Balken.

- Das Meldebuch lädt dabei in **allen** offenen Fenstern neu. Gespeicherte
  Meldungen und Nummern bleiben unverändert. Eine halb ausgefüllte Meldung
  merkt sich das Meldebuch und setzt sie danach wieder ein.
- Speichern Sie vorher fertige Meldungen. Wenn ein Einsatz läuft,
  aktualisieren Sie erst in einer ruhigen Phase.
- Wenn auf der Schaltfläche **„Update wartet: Eingabe klären“** steht, lädt
  das Meldebuch nicht neu. Es konnte Ihre halb fertige Eingabe nicht sicher
  aufheben. Ein roter Hinweis unter der Kopfzeile sagt, was Sie tun müssen. Er
  bietet die möglichen Schritte gleich als Schaltflächen an.

![Update wartet: Eingabe klären](../../img/notfunk-update-wartet.png)

Weiter: [Einen Einsatz anlegen](operation.de.md)
