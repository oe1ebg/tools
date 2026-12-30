# Wenn etwas nicht klappt

[← Notfunk-Anleitung](../index.de.md) · [Notfunk-Meldebuch öffnen](../../notfunk/index.html)
{ .doc-nav }

Das Meldebuch überschreibt nie stillschweigend etwas. Arbeiten Sie an einem
Einsatz nur in **einem** Fenster. Wenn Sie doch in zwei Fenstern arbeiten,
helfen diese Hinweise.

## „NICHT GESPEICHERT“

Zwischen dem Öffnen und dem Speichern hat sich die Meldung (oder der Einsatz)
anderswo geändert, zum Beispiel in einem anderen Fenster. Das Meldebuch hat
**nichts** gespeichert. Es hat die aktuelle Fassung geladen. Ihre Eingabe
steht noch im Formular. Prüfen Sie die Eingabe und speichern Sie erneut. Das
Meldebuch übernimmt dann nur die Felder, die Sie selbst geändert haben.

![Hinweis NICHT GESPEICHERT](../../img/notfunk-nicht-gespeichert.png)

## „ENTWURF NICHT GESICHERT“

Zwei Fenster haben je einen Entwurf für diesen Einsatz. Das Meldebuch sichert
aber nur einen Entwurf für jeden Einsatz.
Wählen Sie „Meinen Entwurf sichern (ersetzt den anderen)“ oder „Den anderen
Entwurf laden (ersetzt meine Eingabe)“.

![Hinweis ENTWURF NICHT GESICHERT](../../img/notfunk-entwurf-nicht-gesichert.png)

## „Entwurf nicht gelesen!“

Wenn das oben im Formular steht, konnte das Meldebuch den gesicherten Entwurf
beim Öffnen des Einsatzes nicht lesen. Das Meldebuch hat ihn nicht gelöscht. Laden
Sie die Seite neu. Dann versucht das Meldebuch es erneut.

Wenn Sie stattdessen weiterschreiben, erscheint „ENTWURF NICHT GESICHERT“. Das
geschieht auch, wenn nur ein Fenster offen ist. Der „andere“ Entwurf ist dann
der nicht gelesene. Sie wählen, welcher Entwurf bleibt.

## „ENTWURF PRÜFEN“

Der Entwurf bearbeitet eine gespeicherte Meldung und stammt aus der Zeit vor
einem Update. Das Hinweisfeld nennt die abweichenden Felder. Mit „Entwurf auf
die aktuelle Fassung anwenden“ bleibt Ihre Eingabe im Formular. Mit „Entwurf
verwerfen (gespeicherte Fassung laden)“ gilt die gespeicherte Fassung. Bis Sie
wählen, speichert das Meldebuch nichts.

![Hinweis ENTWURF PRÜFEN](../../img/notfunk-entwurf-pruefen.png)

Auch bei einem Entwurf für eine **neue** Meldung kann „ENTWURF PRÜFEN“
erscheinen. Das geschieht unter zwei Bedingungen:
Erstens hat sich der Einsatz geändert, seit das Meldebuch den Entwurf gesichert
hat. Ein Beispiel ist die Frequenz, geändert in einem anderen Fenster.
Zweitens haben Sie in diesem Entwurf selbst einen anderen Wert eingetragen.

Ihr Wert bleibt. Der Hinweis nennt ihn und den Wert des Einsatzes, zum Beispiel
„Frequenz 433,500 (Einsatz: 438,950)“. Prüfen Sie Ihren Wert vor dem
Speichern. Werte, die Sie nicht selbst eingetragen haben, folgen dem Einsatz
ohne Hinweis.

## „ENTWURF – die Meldung gibt es nicht mehr“

Die Meldung, die der Entwurf bearbeitet, gibt es in diesem Einsatz nicht mehr.
Wenn Sie speichern, legt das Meldebuch den Entwurf als **neue** Meldung mit
einer neuen Nummer an.

## „SPEICHERN FEHLGESCHLAGEN“

Das Meldebuch hat nichts gespeichert und keine Nummer vergeben. Ihre Eingabe
steht noch im Formular. Laden Sie sofort eine Sicherung herunter. Versuchen Sie
es dann erneut.

## „Update wartet“

Lesen Sie dazu [Vorbereitung, Neue Version](../manual/preparation.de.md#neue-version).

## „localStorage (Ersatzspeicher)“ in der Fußzeile

Der Speicher des Browsers ist eingeschränkt. Verwenden Sie dann nur **ein**
Fenster und sichern Sie häufig.

Weiter: [Tastatur und Hilfe](keyboard.de.md)
