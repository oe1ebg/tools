# Netlog: Anleitung

[Netlog öffnen <span aria-hidden="true">→</span>](netlog/index.html){ .tool-launch }
[Alle Tools](index.md) ·
[Offline-Datei](netlog/netlog-offline.html){ download="netlog-offline.html" } ·
[Quellcode](https://github.com/oe1ebg/tools/tree/main/tools/netlog)
{ .tool-actions }

[Netlog](netlog/index.html) ist ein Notizblock für Funkrunden auf einem Relais
oder einer Frequenz. Sie nehmen die Stationen auf und notieren, was Sie hören.
Sie bereiten vor, was Sie selbst sagen wollen. Als Rundenleitung behalten Sie
Sprechreihenfolge, Runden und Übergaben im Blick. Netlog läuft im Browser und
ohne Internet. Alle Daten bleiben auf dem Gerät.

Die Kurzfassung steht im Werkzeug selbst: **„? Hilfe“** ganz rechts in der
Kopfzeile oder die Taste <kbd>?</kbd> außerhalb von Textfeldern. Die Bilder
zeigen die Beispieldaten `netlog-full.json`. Alle Rufzeichen und Namen darin
sind erfunden.

## Kurz: so geht's los

1. [Netlog öffnen](netlog/index.html), einmal mit Internet
   ([Vorbereitung](#vorbereitung)).
2. Eine Sitzung mit „+ Neue Sitzung“ beginnen
   ([Eine Sitzung anlegen](#eine-sitzung-anlegen)).
3. Jede Station unter „Station zur Runde hinzufügen“ eintragen.
4. Die Rundenleitung bestimmen
   ([Sprechfolge](#sprechfolge-sternverkehr-reihum-oder-freie-runde)).
5. Bei jedem Wechsel „▶ Weiter“ drücken
   ([Wer ist dran](#wer-ist-dran-die-sprechreihenfolge)).
6. Wenn Sie dran sind, „Ich bin dran“ öffnen ([Ich bin dran](#ich-bin-dran)).
7. Am Ende die Sitzung sichern
   ([Sichern und Wiederherstellen](#sichern-und-wiederherstellen)).

## Vorbereitung

**Offline verwenden.** Öffnen Sie Netlog einmal mit Internet. Danach
funktioniert es auch ohne Verbindung. „offline bereit ✓“ im Statusfeld zeigt
das an. Für einen Laptop ohne Server gibt es die **Offline-Datei**, eine
einzige HTML-Datei. Diese Datei hat einen eigenen Datenbestand. Sie übertragen
Daten zwischen beiden Versionen mit einer Sicherung.

**Speicher.** „Speicher dauerhaft ✓“ heißt: Der Browser löscht die Daten nicht
von selbst. Bei „Speicher nicht dauerhaft“ kann der Browser die Daten bei
Platzmangel löschen. Sichern Sie dann regelmäßig.

**Sprache und Zeit.** „DE“ und „EN“ in der Kopfzeile wechseln die Sprache.
„UTC“ und die Zeitzone daneben, zum Beispiel „Europe/Vienna (MESZ)“, wechseln die
Zeitanzeige. Netlog speichert alle Zeiten in
UTC.

## Eine Sitzung anlegen

Eine **Sitzung** ist eine Funkrunde an einem Tag. Eine **Serie** fasst
regelmäßige Sitzungen zusammen, zum Beispiel jeden Mittwoch. Eine Serie ist
nicht nötig.

![Eine Serie mit ihren Sitzungen](img/netlog-sitzungen.png)

1. Unter „Sitzungen & Serien“ „+ Neue Sitzung“ wählen.
2. Wenn die Runde zu einer Serie gehört, die Serie wählen.
3. „Mein Rufzeichen“ eintragen.
4. Wenn bekannt, Relais, Frequenz und Betriebsart eintragen.
5. Die „Sprechfolge“ wählen.
6. „Sitzung beginnen“ wählen.

Wenn die Runde schon läuft, tragen Sie unter „Beginn bei Runde“ die aktuelle
Runde ein. Haken Sie dann „Einstieg in eine laufende Runde (Beginnzeit
unbekannt)“ an. Netlog erfindet keine früheren Runden und keine Beginnzeit.

Eine Serie legen Sie mit „+ Neue Serie“ an. Sie speichert Relais, Frequenz,
Sprechfolge und die „Übliche Rundenleitung (nur Vorschlag)“. Eine neue
Sitzung der Serie übernimmt diese Werte. „+ Sitzung“ auf der Karte einer Serie
beginnt eine neue Sitzung dieser Serie.

**Stationen aufnehmen.** Tragen Sie das Rufzeichen unter „Station zur Runde
hinzufügen“ ein. Ein unvollständiges Rufzeichen ist erlaubt, zum Beispiel
`OE0QX?` oder nur `?`. Netlog schlägt bekannte Stationen aus früheren Sitzungen
und aus der Rufzeichenliste vor. <kbd>Enter</kbd> im Feld „Name (optional)“
oder „+ Teilnehmer hinzufügen“ nimmt die Station auf.

## Sprechfolge: Sternverkehr, Reihum oder Freie Runde

Die **Sprechfolge** legt fest, wer nach wem spricht. Sie ändern sie in der
Ansicht „Rundenleitung“ unter „Diese Sitzung“. Die Änderung behält alle
Notizen und Durchgänge.

![„Diese Sitzung“ mit der Sprechfolge](img/netlog-diese-sitzung.png)

| Sprechfolge | Ablauf |
| --- | --- |
| **Sternverkehr** | Jede Station gibt an die Rundenleitung zurück. Die Rundenleitung ruft die nächste Station auf. |
| **Reihum** | Jede Station übergibt direkt an die nächste Station der Reihe. Die Rundenleitung spricht als Erste. |
| **Freie Runde** | Die Stationen sprechen spontan. Netlog sagt keine Reihenfolge voraus und braucht keine Rundenleitung. |

**Die Rundenleitung bestimmen.** „Zur Rundenleitung machen“ neben dem
Rufzeichen einer Station bestimmt die Rundenleitung. In der Ansicht
„Rundenleitung“ macht „☆ NCS“ dasselbe. Danach steht dort „★ Rundenleitung“
und „★ NCS“. Ein zweiter Klick nimmt die Rundenleitung wieder weg. Eine
Sitzung hat höchstens eine Rundenleitung. Netlog zeichnet jeden Wechsel als
Übergabe mit Uhrzeit auf.

**Sternverkehr braucht eine Rundenleitung.** Ohne Rundenleitung zeigt Netlog
„▶ zuerst Rundenleitung bestimmen“ und sagt niemanden voraus.

**Die Reihenfolge.** Die Teilnehmerliste links ist die Sprechreihenfolge. Die
Rundenleitung steht immer oben. „↑ Nach oben“ und „↓ Nach unten“ unter der
Liste verschieben die gewählte Station um einen Platz. Das ändert nie, wer
schon gesprochen hat.

**Stationen, die nicht dran sind.** Netlog überspringt Stationen mit dem Status
„Pause / kurz weg“, „im Hintergrund“ und „abgemeldet“. Die Liste zeigt sie
grau und schraffiert. „Retour“ macht eine Station wieder aktiv.

## Wer ist dran: die Sprechreihenfolge

Über der Teilnehmerliste zeigt Netlog die Sprechreihenfolge dieser Runde. Ein
kleines Bild zeigt die Sprechfolge: einen Stern, einen Ring oder lose Punkte.
Daneben steht der Name der Sitzung.

- **Rot** ist die Station, die gerade spricht. In der Liste hat ihre Zeile
  einen roten Balken.
- **Gelb** ist die Station, die als Nächstes dran ist.
- „NCS“ kennzeichnet die Rundenleitung, „ich“ Ihre eigene Station.

Ein Klick auf ein Rufzeichen öffnet die Notizen dieser Station.

![Sternverkehr: die Rundenleitung spricht, alle anderen waren dran](img/netlog-sternverkehr.png)

**Weitergeben.** „▶ Weiter: …“ unter dem Notizfeld zeichnet einen Durchgang
der nächsten Station auf. Netlog öffnet dann diese Station. Dieselbe Wirkung
haben <kbd>⌘</kbd>+<kbd>Enter</kbd> (Mac) oder <kbd>Strg</kbd>+<kbd>Enter</kbd>
im Notizfeld. Außerhalb von Textfeldern macht <kbd>.</kbd> dasselbe bei der
Station, die gerade spricht.

**Nur ansehen.** Ein Klick auf eine Station, <kbd>j</kbd> oder <kbd>k</kbd>
öffnet die Station nur. Das zeichnet keinen Durchgang auf. <kbd>.</kbd> und
<kbd>,</kbd> bei einer anderen Station bewegen nur die Auswahl vor oder
zurück.

**Sternverkehr.** Nach jeder Station ist wieder die Rundenleitung dran. Wenn
alle Stationen dran waren, zeigt die Seite der Rundenleitung den grünen Knopf
„▶ Runde 5 beginnen · weiter: …“. Erst dieser Knopf beginnt die nächste Runde.

**Reihum.** Nach der letzten Station ist wieder die erste dran. Das Zeichen ↺
unter der Liste zeigt das. Die Übergabe nach der letzten Station beginnt die
nächste Runde. Auf der Seite der Rundenleitung bietet das auch der grüne Knopf
„▶ Runde … beginnen“ an.

![Reihum: die Rundenleitung spricht, „ich“ ist als Nächstes dran](img/netlog-reihum.png)

**Freie Runde.** Der Knopf heißt „🎙 … spricht“ für die gewählte Station. Er
zeichnet einen Durchgang auf, auch mehrmals. Das ist freiwillig. Ohne gewählte
Station steht dort „Station wählen“.

**Ihr Stand.** Neben „Runde …“ über den Notizen steht immer eine Zeile für
Sie:

| Anzeige | Bedeutung |
| --- | --- |
| „🎙 Du bist jetzt dran“ | Ihre Station spricht. |
| „▶ Du bist als Nächstes dran“ | Ihre Station kommt als nächste. |
| „Du kommst nach der Rundenleitung“ | Sternverkehr: nach der Rundenleitung kommt Ihre Station. |
| „5 von 6 waren dran“ | So viele Stationen haben in dieser Runde gesprochen. |

**Runden.** Eine neue Runde beginnt nur, wenn Sie sie beginnen. Eine Notiz,
ein Umsortieren oder ein Wechsel der Rundenleitung beginnt keine Runde.
„Rückgängig“ (↺ in der Kopfzeile, <kbd>⌘</kbd>/<kbd>Strg</kbd>+<kbd>Z</kbd>)
nimmt eine Runde wieder zurück.

**Die Ansicht „Rundenleitung“.** Dort stehen alle Stationen mit ihrem Status
und der Reihenfolge. Sie melden Stationen an und ab und setzen sie auf Pause.
Jede Änderung hat ihre Uhrzeit. „Runde beenden“ meldet alle Stationen ab.

![Stationen und Reihenfolge in der Ansicht „Rundenleitung“](img/netlog-rundenleitung.png)

## Ich bin dran

„Ich bin dran“ sammelt auf einer Seite, was Sie selbst sagen wollen. Sie öffnen
die Seite auf drei Wegen:

- mit der Taste <kbd>m</kbd> außerhalb von Textfeldern,
- mit „Das bist du: „Ich bin dran“ öffnen“ bei Ihrer eigenen Station,
- von selbst, wenn „▶ Weiter“ an Ihre Station übergibt.

Netlog erkennt Ihre Station an „Mein Rufzeichen“. Die Listen kennzeichnen sie
mit „ich“.

![Ich bin dran: Übergabe, offene Antworten und ein eigenes Thema](img/netlog-ich-bin-dran.png)

**Übergabe.** Ganz oben steht, an wen Sie übergeben. Im Sternverkehr ist das
„Zurück an die Rundenleitung: …“. Sonst steht dort „Übergabe an: …“.
„Weitergeben ▶“ oder <kbd>⌘</kbd>/<kbd>Strg</kbd>+<kbd>Enter</kbd> übergibt.
Diese Tasten wirken auch in einem Textfeld.

**Offene Antworten.** Eine Notiz mit „○ Antwort“ kommt in diese Liste. Die Taste
<kbd>r</kbd> bei einer gewählten Notiz macht dasselbe. Darunter schreiben Sie
Ihre Antwort vor. Ein Haken markiert den Eintrag als erledigt. Er steht dann unter
„Beantwortet“. Dort holt „Wieder öffnen“ ihn zurück. „↑“ und „↓“ ändern
die Reihenfolge.

**Eigenes Thema.** Ins Feld unter der Liste schreiben Sie, was Sie erwähnen
wollen. <kbd>Enter</kbd> oder „Hinzufügen“ fügt das Thema hinzu.

**Rundennotizen.** Darunter stehen alle Notizen der aktuellen und der vorigen
Runde, nach Stationen geordnet. „R4“ kennzeichnet eine Notiz aus Runde 4. Ein
Klick auf „→“ öffnet die Notiz bei ihrer Station. <kbd>b</kbd> führt zurück.

**Durchgang beenden.** „Durchgang beenden“ schließt Ihren Durchgang ab. Offene
Einträge bleiben für den nächsten Durchgang. „Ich bin dran“ beginnt
und beendet nie eine Runde.

## Sichern und Wiederherstellen

Netlog speichert jede Änderung sofort im Browser. „gespeichert“ in der
Kopfzeile bestätigt das. Eine Sicherung ist eine Kopie außerhalb des Browsers.
Wenn der Browser die Daten löscht, bleibt Ihnen nur die Sicherung. Netlog
speichert die Sicherung als JSON-Datei.

**Das Statusfeld.** Das Feld neben „gespeichert“ zeigt „✓ OK“ oder einen
Hinweis mit „⚠“. Ein Klick öffnet die Einzelheiten. Die Zeile „Sicherung“ zeigt
für die offene Sitzung zum Beispiel „Noch keine Sicherung · 28 Notizen“. Ein
Klick auf diese Anzeige lädt eine Sicherung der Sitzung herunter.

![Das Statusfeld mit Offline-Betrieb, Speicher und Sicherung](img/netlog-status.png)

**Wo Sie sichern.**

| Was | Wo |
| --- | --- |
| eine Sitzung | „Sichern (JSON)“ in der Zeile der Sitzung oder die Anzeige „Sicherung“ im Statusfeld |
| eine Serie mit allen Sitzungen | „Sichern (JSON)“ auf der Karte der Serie |
| alles | „Alles sichern (JSON)“ unter „Sicherung und Daten“ |

Netlog meldet nur den Beginn des Downloads. Prüfen Sie selbst, ob die Datei
angekommen ist. Eine Sicherung ist nicht verschlüsselt. Wer die Datei hat, kann
sie lesen.

**Wiederherstellen.**

1. Wenn eine Sitzung offen ist, „← Sitzungen“ wählen.
2. Zu „Sicherung und Daten“ blättern.
3. „Wiederherstellen…“ wählen.
4. Die Sicherungsdatei wählen.
5. Die Meldung unter den Knöpfen lesen.

![Sichern und Wiederherstellen mit der Meldung nach einem Import](img/netlog-sichern.png)

Netlog prüft die ganze Datei, bevor es etwas ändert. Eine fehlerhafte Datei
lehnt es mit dem Grund ab, und nichts ändert sich. Ein Import überschreibt nie
gespeicherte Daten. Eine gleiche Sitzung überspringt Netlog. Eine geänderte
Sitzung kommt als Kopie mit „(Import)“ im Namen dazu. „Wiederherstellen…“ auf
der Karte einer Serie nimmt nur eine Sicherung dieser Serie an.

**Grenzen.** Eine Sicherung hat höchstens 50 MB und 200.000 Einträge. Wenn
„Alles sichern (JSON)“ größer wäre, sichern Sie die Sitzungen einzeln.

## Hilfe und Tastatur

„? Hilfe“ oder die Taste <kbd>?</kbd> öffnet die Hilfe mit allen Tasten.
„Ausführliche Anleitung mit Bildern (online)“ unten in der Hilfe öffnet diese
Anleitung.

![Die Hilfe mit den Tasten](img/netlog-hilfe.png)

Einzelne Buchstaben wirken nur außerhalb von Textfeldern. <kbd>Esc</kbd>
verlässt ein Feld, und der Text bleibt als Entwurf. Die wichtigsten Tasten:

| Taste | Wirkung |
| --- | --- |
| <kbd>j</kbd> / <kbd>k</kbd> | nächste oder vorige Station |
| <kbd>i</kbd> | in das Notizfeld der gewählten Station |
| <kbd>Enter</kbd> | Notiz speichern |
| <kbd>.</kbd> / <kbd>,</kbd> | eine Station vor oder zurück in der Runde, bei der sprechenden Station: weitergeben |
| <kbd>⌘</kbd>/<kbd>Strg</kbd>+<kbd>Enter</kbd> | Notiz speichern und weitergeben |
| <kbd>r</kbd> | gewählte Notiz für eine Antwort markieren |
| <kbd>m</kbd> | „Ich bin dran“ |
| <kbd>x</kbd> | in „Ich bin dran“: Eintrag erledigen oder wieder öffnen |
| <kbd>b</kbd> | zurück, woher Sie gekommen sind |
| <kbd>/</kbd> | Suche in allen Sitzungen |
| <kbd>⌘</kbd>/<kbd>Strg</kbd>+<kbd>Z</kbd> | Rückgängig |

---

[Netlog öffnen <span aria-hidden="true">→</span>](netlog/index.html){ .tool-launch }
{ .tool-actions }
