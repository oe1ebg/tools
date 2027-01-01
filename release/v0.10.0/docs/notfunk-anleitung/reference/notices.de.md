# Wenn etwas nicht klappt

[← Notfunk-Anleitung](../index.de.md) · [Notfunk-Meldebuch öffnen](../../notfunk/index.html)
{ .doc-nav }

Das Meldebuch überschreibt nie stillschweigend etwas. Arbeiten Sie an einem
Einsatz am besten nur in **einem** Fenster. Passiert es doch in zwei, helfen
diese Hinweise.

## „NICHT GESPEICHERT“

Die Meldung (oder der Einsatz) wurde zwischen dem Öffnen und dem Speichern
anderswo geändert, zum Beispiel in einem anderen Fenster. Es wurde **nichts**
geschrieben, die aktuelle Fassung ist geladen, und Ihre Eingabe steht noch im
Formular. Prüfen Sie und speichern Sie erneut; übernommen werden dann nur die
Felder, die Sie selbst geändert haben.

![Hinweis NICHT GESPEICHERT](../../img/notfunk-nicht-gespeichert.png)

## „ENTWURF NICHT GESICHERT“

Zwei Fenster haben je einen Entwurf für diesen Einsatz; es gibt aber nur einen.
Wählen Sie „Meinen Entwurf sichern (ersetzt den anderen)“ oder „Den anderen
Entwurf laden (ersetzt meine Eingabe)“.

![Hinweis ENTWURF NICHT GESICHERT](../../img/notfunk-entwurf-nicht-gesichert.png)

## „Entwurf nicht gelesen!“

Steht das oben im Formular, konnte der gesicherte Entwurf beim Öffnen des
Einsatzes nicht gelesen werden. Er wurde nicht gelöscht; laden Sie die Seite
neu, um es erneut zu versuchen. Schreiben Sie stattdessen weiter, erscheint
„ENTWURF NICHT GESICHERT“, auch wenn nur ein Fenster offen ist: Der „andere“
Entwurf ist dann der nicht gelesene, und Sie wählen, welcher bleibt.

## „ENTWURF PRÜFEN“

Ein Entwurf, der eine gespeicherte Meldung bearbeitet, stammt aus der Zeit vor
einem Update. Das Hinweisfeld nennt die abweichenden Felder. Mit „Entwurf auf
die aktuelle Fassung anwenden“ bleibt Ihre Eingabe im Formular, mit „Entwurf
verwerfen (gespeicherte Fassung laden)“ gilt die gespeicherte Fassung. Bis zur
Wahl wird nichts gespeichert.

![Hinweis ENTWURF PRÜFEN](../../img/notfunk-entwurf-pruefen.png)

Auch bei einem Entwurf für eine **neue** Meldung kann „ENTWURF PRÜFEN“
erscheinen: Der Einsatz wurde geändert, seit der Entwurf gesichert wurde (zum
Beispiel die Frequenz in einem anderen Fenster), und Sie haben in diesem
Entwurf selbst einen anderen Wert eingetragen. Ihr Wert bleibt; der Hinweis
nennt ihn und den Wert des Einsatzes, z. B. „Frequenz 433,500 (Einsatz:
438,950)“. Prüfen Sie ihn vor dem Speichern. Werte, die Sie nicht selbst
eingetragen haben, folgen dem Einsatz ohne Hinweis.

## „ENTWURF – die Meldung gibt es nicht mehr“

Die Meldung, die der Entwurf bearbeitet, gibt es in diesem Einsatz nicht mehr.
Der Entwurf würde als **neue** Meldung mit einer neuen Nummer gespeichert.

## „SPEICHERN FEHLGESCHLAGEN“

Es wurde nichts gespeichert und keine Nummer vergeben; Ihre Eingabe steht noch
im Formular. Laden Sie sofort eine Sicherung herunter und versuchen Sie es
erneut.

## „Update wartet“

Siehe [Vorbereitung, Neue Version](../manual/preparation.de.md#neue-version).

## „localStorage (Ersatzspeicher)“ in der Fußzeile

Der Speicher des Browsers ist eingeschränkt. Verwenden Sie dann nur **ein**
Fenster und sichern Sie häufig.

Weiter: [Tastatur und Hilfe](keyboard.de.md)
