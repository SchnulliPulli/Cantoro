# Cantoro

Statische PWA (HTML, CSS, ES-Module, kein Build-Schritt), online unter cantoro.de. Jeder Push auf `main` veröffentlicht die Seite. `CNAME` nicht ändern.

## Arbeitsweise
- Antworten auf Deutsch, einfach und kurz.
- Fertige, getestete Änderungen direkt auf `main` committen und pushen. Keine Pull Requests, außer es wird danach gefragt. Unfertiges nicht auf `main`.
- **Das Repo ist öffentlich.** Nichts aus `.testdata/` committen (geschützte Noten) und keine persönlichen Daten in Dateien oder Commits.
- Bei jeder Änderung an der App: `VERSION` in `sw.js` und der oberste Eintrag in `js/news.js` bekommen dieselbe neue Nummer. Neue Dateien in `js/` in `SHELL` in `sw.js` eintragen. Lädt `js/app.js` sie gleich beim Start, danach `node tests/start.test.mjs --schreiben` (Liste zum Vorausladen in `index.html`).

## Lokal starten
`python -m http.server 8765` im Repo-Ordner, dann http://localhost:8765 öffnen.

## Noten-Erkennung testen und verbessern
Anleitung: `tests/scan/README.md`. Kurz:
1. `node tests/scan/scan.mjs --merken` liest alle Blätter in `.testdata/` und merkt sich den Stand vor der Änderung.
2. Ergebnisse in `.testdata/ergebnis/<Stück>/`: `ergebnis.json` (falsche Takte, Fragen) und `takte-01.png` … (Blatt und Lesung nebeneinander). Gibt es keine richtige Fassung, die Bilder Takt für Takt ansehen und vergleichen.
3. Ursache in der Erkennung beheben, nicht das einzelne Blatt.
4. `node tests/scan/scan.mjs` zeigt danach, welche Takte sich geändert haben. Jede Änderung prüfen: Kein anderes Blatt darf schlechter werden.

| Datei | Aufgabe |
|---|---|
| `js/omr.js` | Einstieg (`recogniseSmart`, `toScore`), altes Verfahren als Ersatz |
| `js/omrcore.js`, `js/omrnet.js`, `js/omrworker.js` | neuronales Netz: Notenlinien, Zeichen, Bögen |
| `js/omrvor.js` | Bild vor dem Lesen gerade drehen, Größe schätzen und reparieren und nach dem Netz das Zusammensetzen der Seite (`assembled`), in einem eigenen Worker (`ready`, `sized` in `js/omrnet.js`). Solange jemand die App bedient (`inUse`), macht das Netz Platz |
| `js/omrbild.js` | Bild vor dem Lesen reparieren (ausgebleichte Köpfe und Balken) |
| `js/omrclef.js`, `js/omrbalken.js` | im Bild nachsehen: kleine Schlüsselwechsel, vier Balken (Vierundsechzigstel), wo ein Balken anfängt und endet, zweiter Punkt an einer Note (`twoDots`, `h.dd`) |
| `js/omrquer.js`, `js/omrkopf.js` | dichter Klaviersatz. `crossBeams`: Noten an einem Balken über beide Zeilen (`h.cg`) werden zusammen gezählt (`gather`) und danach wieder auf ihre Zeilen verteilt (`apart`). `omrkopf`: Kopf zwischen zwei Zeilen gehört dorthin, wo seine Hilfslinien sind; die Note einer Tempoangabe (♩ = 100) und Schlangenlinien vor Akkorden sind keine Noten und Vorzeichen (Test: `node tests/klaviersatz.test.mjs`) |
| `js/omrart.js` | Zeichen an Noten, die das Netz nicht kennt, an ihrer Form im Bild: Marcato (^), Staccatissimo; kurze „Gabel“ an einer Note = breiter Akzent (Test: `node tests/zeichen.test.mjs`) |
| `js/omrkreuz.js` | Kreuzköpfe (gerufene Noten, Schlagzeug), die das Netz nicht kennt: Form im Bild und ein Hals; ein einzelnes schwaches Kreuz auf einer Seite zählt nicht (Test: `node tests/fusszeile.test.mjs`) |
| `js/omrtrommel.js` | Schlagzeugzeilen: Schlüssel und Kreuzköpfe kennt das Netz nicht, beide werden im Bild gesucht (`st.perc`). Nur auf solchen Zeilen gibt es Trommeln; normale Stücke dürfen nie welche bekommen. Das zweite Netz lässt sie aus (Test: `node tests/trommellesen.test.mjs`) |
| `js/handnotiz.js`, `js/handnotizui.js` | Handschriftliches im gedruckten Blatt (farbiger Stift, blasser Bleistift, in der App Gezeichnetes): Gelesen wird ohne die farbigen Striche (`without`), die Funde warten an den Noten (`e.hw`, Ende `e.hwE`) und kommen nur auf Wunsch in die Noten. Farbsäume vom Scanner, gelbe Balken und die durchscheinende Rückseite dürfen nie als Handschrift zählen (Test: `node tests/handnotiz.test.mjs`) |
| `js/omrsprung.js` | Segno, Coda und Sprünge finden; Reihenfolge und Sprungziele in `js/navorder.js` (Test: `node tests/ablauf.test.mjs`), Knöpfe im Blatt: `js/sprung.js` |
| `rhythmLines` in `js/omrtrommel.js` | Zeilen mit nur einer Linie (Klatschen). Im Zweifel keine: Normale Stücke dürfen nie eine bekommen. `single` in `js/omrnet.js` verhindert, dass so eine Linie als Fünfliniensystem zählt; mit verschiedenen Bildbreiten testen (1000 bis 2500), Handys lesen kleiner. In der Prüfung nur Rhythmus, keine Tonhöhen (Test: `node tests/klatschen.test.mjs`) |
| `js/omrsilben.js` | einzeln stehende „Oo/oo“, die die Texterkennung übersieht, an ihrer Form (Test: `node tests/silben.test.mjs`) |
| `js/omrscore.js` | aus Zeichen werden Takte: Rhythmus, Triolen, Stimmen, Bögen |
| `js/omrblock.js`, `js/strophen.js` | Lieder einer Seite trennen, Textblöcke mit Strophen, Angaben zu Text und Melodie; Strophen unter die Noten oder ausgeschrieben (Test: `node tests/strophen.test.mjs`) |
| `js/gleichtext.js` | Text, der einmal für zwei Stimmen gedruckt ist, auch der Stimme darunter geben; was eine von zwei gleichen Textzeilen verloren hat, aus der anderen ergänzen; `evenRows` berichtigt zerfallene und verklebte Wörter schon in den Zeilen eines Systems, wenn zwei andere Stimmen dort dasselbe haben (Test: `node tests/gleichtext.test.mjs`) |
| `js/aufteilen.js` | „Stimmen auf Zeilen verteilen“ im Notensatz: eine Zeile mit mehreren Stimmen wird zu eigenen Zeilen und zurück, nur auf Wunsch. Nicht gedruckte Pause (`e.hid`) = beide singen dasselbe. Danach `sc.scan.lines`: keine Trainingspaare mehr aus diesem Stück (Test: `node tests/aufteilen.test.mjs`) |
| `js/teilen.js` | „In Teile aufteilen“: ein langes Stück wird ein Stapel, mehrere Dateien in einer Mappe (`r.teil` = Nummer, `r.tn` = Name im Stapel, `r.nm` = Name allein; `stackOf`, `stack` in `js/mappe.js`). Nie in Wiederholungen oder Sprüngen schneiden; die Nummern in `sc.scan` wandern mit. Geöffnet läuft er wie eine Setliste (`adopt` in `js/setlist.js`). Nach dem Lesen fragt die App nur bei sehr langen Stücken (`longPiece` in `js/app.js`); neue Felder in `sc.scan` auch in `cutPiece` umrechnen (Test: `node tests/teilen.test.mjs`) |
| `js/omrpartitur.js` | Orchesterpartituren: Namen am Rand jeder Zeile (`text.rows`) und feste Reihenfolge der Partitur ordnen die Zeilen den Stimmen zu (Test: `node tests/partitur.test.mjs`); Namen auch klein über den Zeilen (`above` in `js/omrtext.js`); Stimmung transponierender Instrumente (`tuneOf`, in `js/omrscore.js` `tuneParts`); „Nur die Singstimmen“ |
| `js/omrstimmen.js` | Chorsätze mit wechselnder Zahl der Zeilen: Buchstaben am Rand (`margin` in `js/omrtext.js`, `text.rim`), Schlüssel und Lage ordnen jede Zeile einer oder mehreren Stimmen zu; eine Zeile für mehrere Stimmen („S“, „T/B“, beide Chöre) bekommen alle (`shared`). Sind alle Zeilen immer gleich viele, entscheidet es nichts. In Üben singen beide Stimmen einer Zeile mit, wo nur eine gedruckt ist (`unison` in `js/score.js`, `n.un`), eine gedruckte Pause bleibt Pause (Test: `node tests/stimmen.test.mjs`) |
| `js/omrklavier.js` | Singstimmen mit Klavier: die zwei untersten Zeilen sind immer das Klavier, die übrigen finden ihre Stimme an Schlüssel und Namen am Rand (Test: `node tests/klavier.test.mjs`) |
| `js/omrteile.js` | Werke aus mehreren Teilen: Titel über einer Zeile (`meas[m].head`), Lesezeichen (Test: `node tests/teile.test.mjs`) |
| `js/omrnach.js`, `js/omrnachnet.js` | zweites kleines Netz für zweifelhafte Takte |
| `js/scanstore.js`, `js/scanwork.js` | Seiten zwischenspeichern, Weiterlesen, Zusammensetzen im Hintergrund |
| `js/wachton.js` | nur Android, nur auf Wunsch (`settings.scanWake`): Ein unhörbarer Ton hält das Lesen hinter anderen Apps am Laufen, Anzeige in der Benachrichtigungsleiste. Nie ganz stumm machen: Chrome misst den Pegel (Test: `node tests/wachton.test.mjs`) |
| `js/fortschritt.js` | Balken beim Lesen: Anteil an der Zeit, lernt das Tempo des Geräts (Test: `node tests/fortschritt.test.mjs`) |
| `js/omrblatt.js` | das Blatt auf „Noten erkennen“ ansehen: Größe, Blättern, Vollbild. Die Leiste liegt über dem Blatt, nie darauf |
| `js/lesbar.js` | Hinweis nach dem Lesen: Handschrift, Bild zu klein. Sieht eine Seite nach Handschrift aus, liest `recogniseSmart` sie mit dem Handschrift-Netz noch einmal (`r.hand`); „Art der Noten“ (`#omrArt`) legt es fest. Gedruckte Seiten bleiben davon unberührt (Test: `node tests/lesbar.test.mjs`) |
| `handKey`, `handLine`, `handLen` in `js/omrscore.js`, `beamValues` in `js/omrbalken.js` | nur bei Handschrift (`r.hand`): Schlüssel und Tonart aus allen Zeilen einer Seite zusammen, Taktart aus der Länge, mit der die meisten Takte aufgehen, Notenwerte vom Balken (Test: `node tests/handschrift.test.mjs`) |
| `js/scancmp.js` | Vergleich: Blatt und gelesene Noten untereinander |
| `js/ausschnitt.js` | Ausschnitt vom Blatt in der Prüfung: verschieben, vergrößern, merken |
| `js/omrtext.js`, `js/spell.js` | Titel, Liedtext und Angaben; Akkordsymbole als Reihe, einzeln stehende mit `strayChords` (nur auf Seiten, die schon sichere Akkorde haben) |
| `js/plausible.js`, `js/plausauto.js`, `js/gleich.js`, `js/lesart.js` | Fragen nach dem Scan, automatische Korrekturen, gleiche Stellen, andere Lesarten |
| `js/ki.js`, `js/kiui.js` | „KI fragen“ in der Prüfung: Bild und feste Anweisung für ein Sprachmodell, Antwort prüfen und übernehmen. Die App sendet selbst nichts, die Antwort ist fremde Eingabe (Test: `node tests/ki.test.mjs`) |
| `js/ganzki.js`, `js/ganzkiui.js` | „Mit KI lesen“: das ganze Blatt an ein Sprachmodell, MusicXML zurück, Takte nachzählen und reparieren, Vergleich mit der eigenen Lesung (`scan.two` = Takte mit zwei Lesungen, `scan.whole: 'ki'` = Trainingspaare zählen als von einer KI gelesen). Sendet nichts, die Antwort ist fremde Eingabe (Test: `node tests/ganzki.test.mjs`) |
| `js/lern.js`, `js/nachtrag.js`, `js/spende.js`, `cloudflare/` | berichtigte Takte sammeln und mit Zustimmung (`js/datenschutz.js`) hochladen. `by: 'ki'` = von einer KI gelesen und übernommen; wird erst hochgeladen, wenn der Worker das kennt (`ki: true` an seiner Adresse), und beim Training nie als Maßstab benutzt |
| `training/` | Netz nachtrainieren (Python), eigene Anleitung im Ordner |
| `training/hand.py`, `training/handseiten.py` | eigenes Netz nur für Handschrift: Sammlungen einlesen (MuNG, COCO), künstliche Handschrift, Schlüssel, Ziffern und Vorzeichen als freie Federzüge in `training/feder.py` (Test: `python training/test_hand.py`). Alt und neu immer gleich gewichten und getrennt messen; das Ergebnis nie nach `vendor/omr`, sondern nach `vendor/omrhand` mit neuem Dateinamen (`NETS` in `js/omrcore.js`, `VENDOR` in `sw.js`) |
| `training/vielfalt.py` | Seiten für viel mehr Arten gedruckter Noten (Klavier, Jazz, Gitarre, Orchester, alte Drucke …) in zwölf Schriften (`schriften.bin`), Menüpunkt 8; misst je Art einzeln |

Gemessen und verworfen (nicht noch einmal versuchen): Durchscheinende Rückseite aus dem Bild entfernen (frisst Notenlinien und Punkte), blasse Köpfe nachträglich streichen, die ganze Seite in anderer Größe noch einmal lesen. Wölbung und Schatten am Falz gleicht die Erkennung schon aus. Den Text einer ganzen Seite in Streifen lesen: nur bei Partituren (`sparse` in `js/omrtext.js`), bei Liedern liest er sonst anders. Nach dem Netz ist die Texterkennung am PC der langsamste Teil, nicht die Grafikkarte.

Quintolen, Sextolen, Septolen (`e.tup` = 5, 6, 7): `beamLinks` in `js/omrbalken.js` sieht im Bild nach, welche Noten an einem Balken hängen (`h.bj`, Test: `node tests/balken.test.mjs`); eine Gruppe muss ihren Balken genau ausfüllen. Bekannte Schwächen: solche Gruppen ohne gemeinsamen Balken oder mit Pausen, dichte Klaviersätze, Handschrift.

## Bedienung, die so bleiben soll
- Das Klavier öffnet auf keinem Gerät von selbst im Vollbild, weder beim Start der App noch wenn man auf „Klavier“ tippt (Knopf über den Tasten, Einstellung möglich). Die Klaviatur verschiebt sich nie von allein. Über den Tasten stehen keine Schnellstart-Kacheln.
- Menü auf allen Geräten gleich, Reihenfolge: Noten, Üben, Klavier, Editor, Mehr (Handy unten, sonst oben); im Einsteiger-Modus Coach statt Editor. „Editor“ klappt ein kleines Menü auf: Notensatz, Noten erkennen, Arrangieren oder Audio. „Kamera“ (Dateien → Neu) macht ein PDF und fragt danach, ob die Noten erkannt werden sollen. Keine Unter-Reiter.
- Klavier unter dem Notensatz aufgeklappt = PC-Tastatur liegt wie ein Klavier (Y X C V …), zugeklappt = Buchstaben C–H.
- Üben, Einfach: Abspielknöpfe schweben als kleine Leiste unten über den Noten (verschiebbar), daneben bzw. in den Optionen nur „Meine Stimme“ und die Übungsarten. Profi: Abspielknöpfe oben, alle Einstellungen in acht aufklappbaren Zeilen (`.ue-sec`, immer nur eine offen, rechts der aktuelle Stand; `NOW` in `js/ueben.js`). Einsteiger-Modus: nur drei Übungsarten, keine Tabs; „Üben“ öffnet immer zuerst die Dateien, es ist ein Stück offen.
- Beim Mitsingen spielt die eigene Stimme lauter als die anderen.
- Dateien: oben genau drei Reiter (Verlauf, Meine Stücke, Setlisten); es gibt nur Sammlungen, keine Ordner daneben (`js/sammlung.js`): Sie sehen aus wie Ordner, ein Stück kann in mehreren liegen (`rec.folder` = die erste, dort liegt die Datei in der Sicherung, `rec.in` = weitere). „Meine Stücke“ zeigt von sich aus Sammlungen. Drei getrennte Fragen, je ein Knopf: wie geordnet (Sammlungen, eine Liste, Komponisten …), welche Reihenfolge, Kacheln oder Liste. Mehrere Dateien eines Stücks (PDF, erkannte Noten, Bilder) liegen in einer Mappe und sind ein Eintrag (`js/mappe.js`, `rec.mp` = id der Datei, die vorn steht). Links am PC stehen nur die Sammlungen. Oben rechts zwei Knöpfe (`js/neu.js`): „Neu“ öffnet ein Fenster mit allen Wegen zu einem neuen Stück (Kamera, Datei, Noten erkennen ganz oben; auch Übungsstücke und IMSLP), „⋯“ (Ordner einlesen, MobileSheets, empfangen, Selteneres und die Geräte: Tablets, Fußpedal, MIDI; kein eigener Knopf dafür).
- Beim ersten Öffnen: erst Willkommen, dann Datenschutz-Hinweis.
- Noten (Bereich `sing`, hieß früher „Singen“): Noten schließen führt direkt zu den Dateien. Einzeichnen: Werkzeug noch einmal antippen öffnet seine Einstellungen (`js/werkzeug.js`).
- Handy hochkant: wenige, kleine Knöpfe, möglichst viel Platz für Noten.
- Notensatz am PC (Maus, ab 1241 Pixel Breite): Menüband über dem Blatt wie in Word (`#app.band`, `applySide` in `js/app.js`, `settings.edBand`), jeder Reiter ohne Scrollen; Handy, Tablet und schmale Fenster wie bisher.
- Lesen im Hintergrund: `omrBgSync` (Anzeige) und `omrEnd` (Fenster mit „Prüfen“) in `js/app.js`, nie über offenen Noten im Bereich Noten.
- Pausierende Stimmen werden nie von selbst ausgeblendet: `askHide` in `js/app.js` fragt einmal je Stück (`layout.hide` true, false; ohne Antwort `null`). Nur Klatschzeilen (eine Linie) fallen ohne Frage weg, wo niemand klatscht, auch in der ersten Zeile (`hideRule` in `js/leerzeilen.js`).
- Notensatz: Alles, was aus der App herausgeht, steht nur unter „Stück → Exportieren und drucken“ (`exTab` in `js/app.js`). Neu, Öffnen und Speichern nur im Reiter „Stück“. Reiter: Stück, Noten, Vortrag, Text, Takt, Ansicht (`js/edreiter.js`); alles zur Auswahl steht in einer eigenen Leiste (`#edSelBar`, Knöpfe in `js/auswahlleiste.js`): Spalte links oder rechts (`placeSelBar`, `settings.selSide`), am Handy unten und nur mit Auswahl, die Größe unten rechts wie in Üben. Gezeigt wird das ganze Stück; ist es für das Gerät zu lang (`wholeOk` in `js/editor.js`), ein Teil mit „Weiter“. Die Leiste „Takte a–b“ gibt es nur auf Wunsch (Ansicht → Ausschnitt).
- Notensatz: Assistent = Kacheln und Seiten in `js/assistent.js`; Rhythmus auf vorhandene Noten: `js/rhythmus.js` (Test: `node tests/rhythmus.test.mjs`). Beim Abspielen darf man frei blättern (`setRoam` in `js/editor.js`), das Blatt springt erst mit „Zum Cursor“ zurück.
- Noten erkennen: Anhalten und ✕ behalten immer alles, nur „Verwerfen“ löscht. „Jetzt singen“ (`omrSing`) öffnet das Blatt in Noten, gelesen wird weiter (`omr.along`).
- Notensatz: Doppelklick ändert, was im Blatt steht (`js/direkt.js`): Titel, Namen, Tempo, Dynamik, Schlüssel, Akkorde; unter einer Note Liedtext Silbe für Silbe (Tab, Leertaste, Bindestrich). Keine Eingabefelder dafür in der Leiste. Werkzeuge möglichst als Knöpfe mit Zeichen (`js/notenzeichen.js`), nicht in Klappmenüs; Suchen nur oben in der Leiste der App. Jede Seite im Blatt ist ein eigenes Bild mit eigenen Maßen: Orte immer über `placeOf` in `js/editor.js`.
- Metronom in Noten: Fenster `js/metrofenster.js` (gemerkt in `rec.view.mt`), langes Drücken auf den Knopf, die laufenden Punkte oder „Einstellen …“ unter Mitlaufen.
- Menüs und Fenster überdecken sich nicht. Einfach und Profi gibt es nur in den Übe-Optionen (Presets oder alle Einstellungen).
- Einsteiger-Modus für die ganze App (`js/leicht.js`): blendet nur aus, umschaltbar unter „Mehr“ und in den Einstellungen. Neue Knöpfe, die kein Anfänger braucht, dort in `OUT` eintragen.
- Nach dem Scan so wenige Fragen wie möglich. Der Prüfdialog zeigt immer Blatt und gelesenen Takt zusammen.
- Vorführungen ohne Worte: `js/vorfuehrung.js` (Szenen für Tour, Handbuch und „Kurz gezeigt“). Neue Hauptfunktion = möglichst neue Szene.
- Tasten, die beim Abspielen gedrückt werden, erzeugen keine Noten.
- Neue Version: lädt sich im Hintergrund vollständig, dann lädt die App von selbst neu; sind Noten offen oder läuft etwas, fragt die Karte (`updTry` in `js/app.js`). Dateien verschiedener Versionen nie mischen (`sw.js`).
- Sehr große Stücke gehen beim Start nie von selbst auf (`heavy` in `js/app.js`).

## Gesangscoach Toro
`js/coach.js` (Übungen, Anzeige), `js/stimmanalyse.js` (Messung, reine Funktionen, Test: `node tests/stimmanalyse.test.mjs`), `js/toro.js` (Figur, Hinweise am Rand), `js/coachcam.js` und `js/haltung.js` (Kamera: Mund, Kopf, Schultern; Test: `node tests/haltung.test.mjs`). `vendor/vision/` ist MediaPipe 0.10.21; neuere Fassungen melden Nutzungsdaten an Google, darum nicht aktualisieren. Toro erscheint nie, während im Bereich Noten ein Blatt ist oder etwas spielt. Alles bleibt auf dem Gerät.

## Handbuch in der App
Text: `js/handbuchtext.js` (ein Kapitel je Bereich), Anzeige: `js/handbuch.js`. Ändert sich eine Funktion oder heißt ein Knopf anders, den Text dort mit anpassen.

## Oktavklammern, Faulenzer, leere Zeilen
Oktavklammer: `e.ott` an der ersten, `e.ottE` an der letzten Note; `n.m` bleibt der klingende Ton, nur vollständige Paare werden geschrieben (`ottPairs`, `ottAt` in `js/editor.js`). Faulenzer (`js/faulenzer.js`): Der Takt enthält echte Noten, `e.rp` an der ersten heißt nur „als Zeichen zeichnen“; `syncReps` zieht sie nach jeder Änderung nach. Die Notenzeichnung lässt die Noten weg, Player und Mitlaufen kennen sie. Leere Zeilen (`js/leerzeilen.js`, `layout.hide`): auf Seiten, im Notensatz (`setHide` in `js/editor.js`, die Zeile mit dem Cursor bleibt) und in Üben (`score.hide`); die erste Zeile zeigt alle Stimmen, außer bei `layout.hideTop` (setzt die Erkennung bei wechselnder Besetzung). Kurze Namen an jeder Zeile: `part.abbr`.

## Audio-Editor
Editor → Audio (`#tab-audio`). `js/tonkern.js` (Spuren und Ausschnitte, ohne Bildschirm), `js/tonfx.js` (Effekte, reine Funktionen, gerechnet in `js/tonworker.js`), `js/tonmix.js` (Klang: Klangregler, Kompressor, Hall; gleich beim Hören und Ausgeben), `js/tonrec.js` (Aufnahme), `js/tonstudio.js` (Seite), `js/tonmehr.js` (Mischpult, Klangregler, Marken, Pausen, Tempo), `js/tonstimme.js` (Tonhöhe einer einzelnen Stimme hören und ändern), `js/tonnoten.js` (Notenspuren: Noten in `t.mid.list`, der Klang daraus ist eine gewöhnliche Quelle `t.mid.src`). Test: `node tests/ton.test.mjs`. Der Ton selbst wird nie verändert: Ein Ausschnitt zeigt nur auf eine Quelle, ein Effekt macht eine neue. Projekte liegen in `kv` unter `ton:p:`, Quellen unter `ton:s:`. Aufnehmen gibt es nur hier, nicht in Noten oder Tools.

## Seiten in Noten
Um das Blatt ist es immer schwarz. `js/rand.js` findet den bedruckten Teil einer Seite (Test: `node tests/rand.test.mjs`); wichtigste Regel: nie Noten abschneiden, im Zweifel die Seite ganz lassen. Gemessenes steht in `rec.view.auto` mit `v: 2`; ändert sich das Verfahren deutlich, die Zahl erhöhen (`js/stage.js`, `cutOf` in `js/docview.js`). Im Querformat zeigen große Bildschirme von selbst zwei Seiten (`looks` in `js/docview.js`, abschaltbar mit `settings.pair`); die gewählte Art zu blättern (`mode`) bleibt dabei gemerkt.

## Sicherung und Abgleich
Ordner (`syncNow` in `js/data.js`) und Abgleich (`js/syncore.js`) geben Gelöschtes weiter. Fehlen auf einmal viele Stücke (`tooMany`), halten beide an und `manyGone` in `js/app.js` fragt. Diese Bremse nie umgehen.

## Mischer
`js/mischer.js` (AudioWorklet) rechnet beim Hören alle Töne aus Aufnahmen in einem Zug (`deskVoice` in `js/audio.js`), klingt wie die Bausteine des Browsers und braucht einen Bruchteil davon. Ausgegebene Dateien, künstliche Klänge und das Pad-Pult laufen weiter über Bausteine. Was in `fontVoice` oder `sampleVoice` geändert wird, muss auch in `deskVoice` stehen (Test: `node tests/mischer.test.mjs`).

## Übe-Plan, Probenplan, Eintragungen weitergeben
`js/ueplan.js`: schwere Stellen kommen nach 1, 3, 7, 14, 30 Tagen wieder (`judge` urteilt je Stelle einmal am Tag, `rest` nach jedem Anhalten; Test: `node tests/ueplan.test.mjs`). Angezeigt oben im Verlauf, nie über Noten. `js/probenplan.js`: Ein Probenplan ist eine Setliste mit `pr: 1` (`d`, `at`, `ort`; je Zeile `a`, `b`, `pg`, `min`), die Bedienung steht in `js/setlist.js` (Test: `node tests/probenplan.test.mjs`). Takte sind dort gedruckte Nummern (`barIndex` in `js/app.js` rechnet um). `js/ebenen.js`: Eingezeichnetes von anderen liegt in eigenen Ebenen (`view.layers[].by`), eigene Notizen werden beim Empfangen nie angefasst (Test: `node tests/ebenen.test.mjs`). Ein Stapel spielt in Üben weiter: `nextOfStack`.

## Klang je Stimme
`js/orchester.js` (Besetzungen, Sitzplätze, Fenster für Üben und Notensatz; Test: `node tests/orchester.test.mjs`). Im Stück an der Zeile: `s.snd`, `s.vol`, `s.pan`, in MusicXML als `virtual-library` „Cantoro“ mit `midi-instrument` (`soundXml`, `soundsIn` in `js/editor.js`). Üben übernimmt sie einmal, danach gilt `rec.settings.mix` (`fs` = zuletzt übernommene Fassung). Spielweisen (`js/spielart.js`): Tremolo ist eine eigene Aufnahme (`tremstrings`), Dämpfer, gestopft, sul pont. und sul tasto werden aus der gewöhnlichen gerechnet (`violin~m`, `horn~g`, `~p`, `~t`). Räume: `js/raum.js` (`engine.setRoom`; je Stück `rec.settings.room`, im Notensatz `sc.room`). Neue Klänge: `BUNDLED` und `BY_NAME` in `js/sounds.js`, `INSTRUMENTS` in `js/audio.js`, `PROG` in `js/editor.js`.

## Dirigieren, Orchester setzen
`js/dirigieren.js` (Übungsart „Dirigieren“, `score.conduct`; der Modus des Players bleibt dabei `listen`): Schläge aus den Schritten des Players (`beatsOf`), Töne, die bis zum nächsten Schlag dauern, enden erst mit ihm (`engine.hold` in `playNote`). Test: `node tests/dirigieren.test.mjs`. Orchester in Arrangieren: `orchestrate` in `js/arrange.js` verteilt vier fertige Stimmen je Abschnitt auf die Instrumente (`TARGETS` mit `orch`, Test: `node tests/orchestrieren.test.mjs`).

## Schlagzeug
Mehr → Schlagzeug und das Fenster in Üben: `js/trommel.js` (Zeichnung, Tasten, Beatbox; Test: `node tests/trommel.test.mjs`), Nummern und Plätze der Trommeln, Rhythmen und Fills: `js/drums.js`. Raster im Notensatz: `js/drumgrid.js` (Test: `node tests/drumgrid.test.mjs`). Ghost Note `n.gh` = Kopf in Klammern, die OSMD nicht kennt: `patchHeads` in `js/osmdfast.js` zeichnet sie. Klänge `sounds/drums*.snd` (`loadDrums`, `playDrum` in `js/audio.js`). In den Schritten des Players (`score.steps`) ist eine Trommel ihre Nummer + `DRUM` (1000), nie eine Klaviertaste. Gibt es nur Schlagzeug, öffnet sich das Fenster in Üben von selbst, bis man es schließt.

Beatbox und Schlagzeug aus einer Aufnahme: `js/schlagohr.js` (ohne Netz: Schläge suchen, Klang einordnen, Takt und Tempo aus Trommel und Snare; Test: `node tests/schlagohr.test.mjs`), im Fenster „Aufnahme in Noten“ (`#a2n`).

## Pad-Pult
Mehr → Pads: `js/padpult.js` (Belegung, Klang, Schleife; Test: `node tests/padpult.test.mjs`). Belegung in `kv` unter `pad:cfg`, Klangdateien unter `pad:s:`. Die Schleife merkt sich Anschläge, nie den Ton. Umstellen durch Halten und Ziehen (`grab`, `swap`), Vollbild über die Klasse `pp-full`. Töne laufen hier immer über Bausteine (`engine.bus` = eigener Eingang), sonst gehen die Effekte an ihnen vorbei. Reihenfolge der Tools: `js/umstellen.js`. Eigenes Aussehen, kein Nachbau eines Geräts. Das Bild des Schlagzeugs (`icons/schlagzeug.webp`) rechnet `training/bilder/schlagzeug.py` mit Blender; ändert es sich, die Flächen `SHAPE` und `CYM` in `js/trommel.js` mitziehen.

## Tempo
`js/tempo.js` liest das Tempo und alle Wechsel aus den Noten (nicht OSMD: das kennt nur ein Tempo je Takt und übersieht Halbe = 60) und zeichnet die Liste „Tempo im Stück“. Beim Üben gesetzte Wechsel stehen in `rec.settings.tempi`, im Editor in `sc.tempo` und `sc.meas[m].tempo`.

## PDF und Seiten, Transponieren
Was unter den Noten steht (Seitenzahl, Fußzeile, Copyright, Fußnoten `e.fn`, Zeichen der App), kommt nur aus `js/fusszeile.js` (Test: `node tests/fusszeile.test.mjs`). Das Zeichen steht unter erkannten Noten (`sc.omr`, in MusicXML `cantoro-read`); abschalten lässt es sich nur in den Einstellungen unter „Kleingedrucktes“ (`settings.sign`), und das wird nirgends beworben.

Die Seiteneinstellungen gibt es nur einmal (`#edPg` in `index.html`). `pdfDialog` in `js/app.js` hängt sie für Stücke aus Üben, Noten und Dateien in ein eigenes Fenster (`pgX` = das Stück darin). Gemerkt wird in `rec.settings.layout` und `layoutP`. In Noten ändert „Format“ (`js/notenform.js`, nur bei Stücken ohne PDF) dieselben Werte direkt am Blatt; was nur für „Bildschirm füllen“ gilt, steht in `layout.scr`. Transponieren in Üben und Noten steht in `rec.settings.transpose`, die Datei bleibt unverändert.

Wenige Takte auf der letzten Seite: `squeeze` in `js/pagelay.js` (`layout.fit`) nimmt sie mit auf die Seite davor. Ohne Haken fragt `tailAsk` in `js/app.js` jedes Mal beim Speichern und Drucken, aber nur, wenn es passt.

PDFs immer über `openPdf` in `js/docview.js` öffnen: Safari versucht einen gescheiterten `import` nie noch einmal, darum gibt es dort drei Wege. `vendor/pdfjs/` ist die „legacy“-Fassung von pdf.js, mit esbuild für Safari 15 umgeschrieben; die normale braucht Safari 17.4.

## Herkunft
`js/herkunft.js` schreibt den Vermerk „Cantoro“ in die Angaben ausgegebener Dateien (Test: `node tests/herkunft.test.mjs`).

## Sicherheit
Texte aus Dateien (Titel, Liedtext, Namen, Sammlungen) immer mit `esc` ausgeben. Zweite Mauer: die Content-Security-Policy in `index.html`. Sie erlaubt nur eigene Dateien und die Skripte in `index.html` an ihrer Prüfsumme; keine `onclick="…"` im HTML, nichts von fremden Servern laden. Ändert sich ein Skript in `index.html`: `node tests/start.test.mjs --schreiben`. Entpacken nur mit `limited` in `js/zip.js` (Test: `node tests/zip.test.mjs`). Nachrichten eines verbundenen Geräts (`js/paar.js`) sind fremde Eingaben: nur geben, was gezeigt wurde, nur nehmen, was angefragt ist.

## Browser
Ziel: Chrome und Edge ab 109, Firefox ab 128, Safari (iPhone, iPad, Mac) ab 15. Kein `(?<=` oder `(?<!` in Suchmustern und kein `static {`: Safari vor 16.4 startet die App dann gar nicht (Test: `node tests/browser.test.mjs`). Was älteren Browsern fehlt, ergänzt `js/altgeraet.js`, auch die Farben aus `color-mix` (dort nur die Form `color-mix(in srgb, A 20%, B)`).

iPhone und iPad: `js/apfel.js` (nur dort geladen). Langes Drücken wird zum `contextmenu`, die Dateiauswahl bekommt keine unbekannten Endungen, `download` geht in der installierten App ans Teilen-Fenster (`saving` in `js/tools.js`), gedruckt wird über die ganze Seite statt aus einem Rahmen.

## Lange Stücke, Geschwindigkeit
S Pen mit gedrückter Taste **auf dem Glas**: Chrome meldet dann gar keine Zeiger-Ereignisse, sondern wählt Text aus. Darum liegt solange ein unsichtbares Textraster über dem Blatt (`glassGrid` in `js/stiftknopf.js`), aus der Auswahl ergibt sich die Stelle des Stifts. Nicht entfernen. Das Raster darf nie in einem Element liegen, das beim Radieren neu gezeichnet wird: Im Notensatz liegt es um das Blatt herum, und gelöscht wird erst am Ende des Strichs (`penErase`, `penWipe` in `js/editor.js`).

Solange der Stift schreibt oder radiert (`penBusy` in `js/docview.js`, auch mit gedrückter S-Pen-Taste, die Chrome nur als Schweben meldet), startet nichts Aufwendiges: kein Speichern, Vorladen oder Ausmessen. Nur Anmerkungen speichern: `store.patch`, nicht `store.put`.

Der Marker liegt in einer eigenen Lage (`P.mk`, `.dv-mk`) zwischen Blatt und Anmerkungen und färbt nur (`multiply`), Schwarz bleibt schwarz. Wer eine Seite mit Anmerkungen ausgibt, muss beide Lagen nehmen (`picture` in `js/stagemore.js`). Fingertipps beim Einzeichnen: `bindFingers` in `js/docview.js`, `settings.tapsEdit`.

Nichts darf das Handy länger als etwa eine halbe Sekunde blockieren. `js/nachzeichnen.js`: nur die Zeilen um den Bildschirm sind in der Seite (über hunderttausend Elemente bremsen sonst jeden Wechsel). `prepare` in `js/score.js` und `preLay` in `js/pagelay.js`: Anordnen in kleinen Schritten; dafür hat `vendor/osmd-schritte.min.js` gegenüber dem Original Schritt-Fassungen einiger Methoden (siehe `vendor/OSMD-LICENSE.txt`). `js/blattlager.js`: fertige Seiten für den Bereich Noten. Player geben immer nur die nächsten Sekunden an den Ton.

## Mikrofon
Immer über `openMic()` in `js/mikro.js` öffnen, nie direkt: iPhone und iPad erlauben die Aufnahme nur, wenn vorher die Art der Tonausgabe umgestellt wird. Danach bekommt der Player dort einen neuen `AudioContext` (`fresh` in `js/audio.js`), weil der alte stumm bleiben kann: `engine.ctx` also immer erst nach `openMic()` holen (Test: `node tests/mikro.test.mjs`).

Hört das Mikrofon in Üben zu, während die App spielt, dann immer über `js/eigenton.js` (`openEar`, für `js/pitch.js` `pastSpeaker`): Der eigene Ton wird abgezogen, die Ausgabe ist solange mono (zwei verschiedene Kanäle lassen sich nicht herausrechnen). `js/echo.js`: `doubt` schätzt, wie viel eigener Ton noch übrig sein kann, `onsets` findet die Verzögerung an den Einsätzen (gehaltene Klänge, Bluetooth); `doubtful` in `js/mitsing.js`: Töne, die am Anfang nicht zählen. Immer auch mit gehaltenen Klängen und „niemand singt“ prüfen (Test: `node tests/mitsing.test.mjs`).

## Freie Noten (IMSLP)
`js/imslp.js` (Suche, Ausgaben, Karte „PDF geladen?“). IMSLP antwortet anderen Seiten nicht, darum fragt der Worker (`cloudflare/worker.js`, `/noten` und `/noten/werk`); kennt er das noch nicht, sucht die App bei Wikidata. Die PDFs selbst nie über den Worker laden: Die Bedingungen müssen auf imslp.org bestätigt werden.

## MobileSheets
`js/msb.js` (Sicherung, Datenbank, Übernahme), `js/msann.js` (Eingezeichnetes; Test: `node tests/msann.test.mjs`). Das Format ist nicht öffentlich beschrieben: Gelesen wird nur, was bei allen Daten genau aufgeht, der Rest wird gezählt und gemeldet, nie geraten. „Aufbau kopieren“ nach der Übernahme liefert, was zum Verbessern nötig ist.

## Google
`info/index.html` ist die Seite „Über Cantoro“ für Suchmaschinen und zum Weitergeben, dazu `robots.txt`, `sitemap.xml` und die Vorschau `icons/vorschau.jpg`. Kommt eine Hauptfunktion dazu, dort ergänzen.

## Weitere Tests
`node tests/scanlive.test.mjs` (Seiten, die während der Prüfung dazukommen: Klatschzeilen verschieben die Nummern der Stimmen), `node tests/start.test.mjs`, `node tests/satz.test.mjs` (Notensatz übersteht Speichern und Öffnen), `node tests/sammlung.test.mjs` (Sammlungen und Mappen), `node tests/schema.test.mjs`, `node tests/takt.test.mjs`, `node tests/transponieren.test.mjs`, `node tests/tempo.test.mjs` (rit./accel. im Player), `node tests/syncore.test.mjs`, `node tests/rhythm.test.mjs`, `node tests/singcap.test.mjs`, `node tests/spende.test.mjs` (Cloudflare-Worker), `node tests/mscz.test.mjs` (MuseScore-Dateien), `node tests/mitsing.test.mjs` (Mitsingen trotz Lautsprecher: `js/echo.js`, `js/mitsing.js`), `node tests/mehrstimmig.test.mjs` (mehrere singen zugleich: `js/mehrstimmig.js` sucht nur die erwarteten Töne, `mix` = steckt in den Obertönen einer anderen Stimme und zählt nicht), `node tests/mithoeren.test.mjs` (Noten: Mikrofon findet die Stelle, `js/mithoeren.js`)
