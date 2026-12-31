# Einen Einsatz anlegen

[← Notfunk-Anleitung](../index.de.md) · [Notfunk-Meldebuch öffnen](../../notfunk/index.html)
{ .doc-nav }

Ein **Einsatz** (oder eine Übung) ist ein eigenes Meldebuch mit eigener
Nummerierung. Legen Sie ihn mit **„+ Neuer Einsatz“** an.

![Neuer Einsatz](../../img/notfunk-einsatz-neu.png)

| Feld | Bedeutung | Beispiel |
| --- | --- | --- |
| Einsatz / Übung | Name des Einsatzes | Übung Blackout Wien |
| Stationskürzel | steht vor jeder Nummer. Jedes Gerät eines Einsatzes bekommt ein eigenes. | W1 |
| Übung | Kästchen: der Einsatz ist eine Übung (siehe unten) | angekreuzt |
| **Eigene Station:** | | |
| Stationsrufzeichen | Rufzeichen Ihrer Funkstation, kann vom Rufzeichen des Operators abweichen | OE1ABC |
| Standort der Station (Adresse) | wo Ihr Funkgerät steht. Der Ausdruck zeigt ihn oben. | Lichtinsel 12 Floridsdorf |
| Für Stelle | für wen die Station arbeitet: Adressat eingehender und Absender ausgehender Meldungen | Stab |
| Frequenz, Relais | Vorgabe für neue Meldungen. Relais leer = direkt | 438,950 |
| **Standard-Leitstelle** (optional): | an wen „Weiterleiten“ vorbelegt (siehe unten) | |
| Leitstelle | Vorgabe für An einer Weiterleitung | Leitstelle |
| Funkstelle | Rufzeichen der Funkstelle, an die Sie weiterleiten | OE1DEF |
| Frequenz, Relais | Weg zur Leitstelle. Beides leer = wie bei der eigenen Station. Nur Relais leer = direkt | 438,950 |
| **Am Gerät:** | | |
| Operator | wer am Gerät aufnimmt | OE1EBG |

Das Meldebuch speichert Stationsrufzeichen und Operator bei jeder Meldung mit.
Beide stehen im Ausdruck („Aufgenommen von OE1EBG, an Station OE1ABC“).

## Standard-Leitstelle

Wenn Sie als Verbindungsstation Meldungen immer an dieselbe Leitstelle
weiterleiten, tragen Sie sie hier einmal ein. „Weiterleiten“ belegt damit schon bei
der ersten Weiterleitung An, Frequenz, Relais und Funkstelle vor. Ab dann gilt
die letzte Weiterleitung des Einsatzes, auch wenn sie woanders hinging. „Für
Stelle“ bleibt davon unberührt: es ist der Adressat der Eingänge. Die
Standard-Leitstelle steht nicht im Ausdruck und nicht im Geschäftsbuch. Dort
hat jede Weiterleitung ihr eigenes An
([Eine Meldung weiterleiten](logbook.de.md#eine-meldung-weiterleiten-verbindungsstation)).

## Übung

Bei einer Übung leiten Sie jede Meldung am Funk mit **„ACHTUNG ÜBUNG“** ein
und beenden sie damit. Setzen Sie dafür beim Anlegen das Kästchen **„Übung“**.
Dann gilt:

- Oben in der Kopfzeile steht **„ÜBUNG“**, solange der Einsatz offen ist.
- Unter dem Inhalt erinnert der Hinweis **„Vor und nach dem Spruch:
  „ACHTUNG ÜBUNG““**.
- Die Ausdrucke (Meldung, Meldebuch, leeres Formular) tragen oben und in der
  Fußzeile „ÜBUNG“. Das Geschäftsbuch (CSV) hat am Ende die Spalte „Übung“
  mit „ja“.

Das Meldebuch fügt „ACHTUNG ÜBUNG“ **nicht** in den Inhalt ein. Es speichert
den Wortlaut so, wie Sie ihn eintippen. Einsätze aus der Zeit vor dieser
Funktion gelten nicht als Übung. Sie können das Kästchen jederzeit im Bereich
„Einsatz“ setzen oder löschen.

## Später ändern

Alles außer dem Stationskürzel ändern Sie im aufklappbaren Bereich
**„Einsatz“** über dem Formular. Änderungen gelten für neue Meldungen. Das
Kästchen „Übung“ gilt für den ganzen Einsatz, auch für Ausdrucke älterer
Meldungen. Sobald Sie die erste Meldung speichern, bleibt das Stationskürzel
fest.

**Schichtwechsel:** Ändern Sie im Bereich „Einsatz“ den Operator, oder klicken
Sie oben im Formular auf „Aufnahme OE1EBG“. Gespeicherte Meldungen behalten den
Operator, der sie aufgenommen hat.

<kbd>Esc</kbd> setzt ein Feld auf den Wert zurück, den es vor dem Bearbeiten
hatte. „Rückgängig“ nimmt die Änderungen zurück, die Sie seit dem Öffnen des
Bereichs in diesem Fenster gemacht haben. Wenn der Einsatz in zwei Fenstern
offen ist, bleiben die Änderungen aus dem anderen Fenster erhalten. Neue
Meldungen bekommen in beiden Fenstern die aktuellen Angaben. Das gilt auch für
einen Entwurf, den das Meldebuch beim Öffnen wiederherstellt. Frequenz, Relais
und die eigene Stelle folgen dem Einsatz. Ihre eigenen Eintragungen bleiben.
Wenn sich der Einsatz seither geändert hat, nennt der Hinweis „ENTWURF PRÜFEN“
die betroffenen Angaben. Prüfen Sie diese Angaben vor dem Speichern.

Weiter: [Eine Meldung aufnehmen](message.de.md)
