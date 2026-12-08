# Cantoro – Klavier, Noten & Stimme

**Cantoro** (von *canto* – Gesang – und *oro* – Gold) ist die Profi-Übe-App für Pianisten und Sänger. Statische Web-App, installierbar als Chrome-PWA (offline nutzbar), optimiert für Handy und Tablet.

**Live:** https://piano.daeubler.eu/

## Daten, Sicherung & Speicherort
- **Wo:** Bibliothek (Originaldateien + Ordner, Favoriten, Tempo, Mixer), Notensatz-Tabs, Aufnahmen und Einstellungen liegen im Browser-Speicher (IndexedDB). Die App bittet den Browser um *dauerhaften* Speicher (Status unter Einstellungen → Daten & Speicherort).
- **Versioniertes Datenformat (`js/schema.js`):** jeder Datensatz, jede Projektdatei und jede Sicherung trägt eine Formatversion. Ältere Daten werden beim Lesen schrittweise auf den aktuellen Stand gehoben, unbekannte Felder bleiben erhalten. `node tests/schema.test.mjs` prüft mit Beispieldateien aller alten Formate (`tests/fixtures/`), dass sie lesbar bleiben.
- **Komplett-Sicherung (ZIP):** Bibliothek als Originaldateien in ihren Ordnern, Notensatz-Tabs als `.cantoro.json` + `.musicxml`, Aufnahmen, Einstellungen, `manifest.json` mit Formatversion – auch ohne Cantoro lesbar. „Laden“ stellt Cantoro-ZIPs, alte `.json`-Sicherungen, Projektdateien und Chorfolio-Sicherungen wieder her.
- **Speicherort-Ordner (Chrome/Edge am PC):** Ordner wählen → alles wird als normale Dateien in `…/Cantoro/` abgelegt und automatisch abgeglichen; neu hineingelegte Noten in `Bibliothek/<Ordner>/` übernimmt Cantoro samt Ordner, außen geänderte Dateien ebenso.
- **Automatische Sicherung (Tablet/Handy):** täglich/wöchentlich/monatlich eine Erinnerung, sobald sich etwas geändert hat – ein Tipp speichert die ZIP oder teilt sie (z. B. an Google Drive).

## Notensatz-Editor
- **Bedienansicht Einfach / Profi:** Automatisch (PC mit Maus und breitem Bildschirm = Profi mit allen Funktionen, Handy/Tablet = Einfach mit dem Wichtigsten) oder fest wählbar – per Knopf im Notensatz (Auto → Einfach → Profi), im Menü oder in Einstellungen → App. In der einfachen Ansicht bleiben Profi-Funktionen über „Paletten → Alle Profi-Paletten zeigen“ und die Befehlssuche (Lupe / Strg+K) erreichbar.
- **Tonart & Takt (♯♭-Knopf / Taktart-Knopf):** Vorzeichen des Stücks in Dur oder Moll per Klick, Tonartwechsel und Taktwechsel ab beliebigem Takt (auch wieder entfernen), wahlweise mit Mittransponieren der Noten; Auftakt einstellen. Reiter „Transponieren“: um ein Intervall oder direkt in eine Zieltonart, ganzes Stück oder nur die Auswahl.
- **Klavier-Eingabe (PC, F2):** Die PC-Tastatur wird zur Klaviatur (Y/Z–M, Q–P, schwarze Tasten darüber). Gleichzeitig gehaltene Tasten ergeben einen Akkord, Klicks auf die Bildschirm-Klaviatur schreiben ebenfalls. 1 = Pause, 4 = Punkt, 8 = Haltebogen, Bild↑/↓ = Oktave, Notenwerte über den Ziffernblock.
- **Akkord-Eingabe (F3):** Stufen-Akkorde der aktuellen Tonart (I, ii, … V7, auch Moll) antippen oder Akkordnamen bzw. ganze Folgen tippen („C Am F G7 D/F#“). Die Akkorde werden mit kurzen Stimmführungswegen als Noten gesetzt, optional mit Akkordsymbol und Grundton im Bass.
- **Weitere:** Fingersatz 1–5, Pedal (Ped. … *), Metronom bei der Wiedergabe, Solo eines Systems – über Paletten und Befehlssuche.
- **Transponieren der Klaviatur** gilt jetzt überall: Auch die Wiedergabe von Noten und Editor klingt um denselben Wert versetzt, sodass gleiche Taste = gleicher Ton. Geschrieben wird die gedrückte (notierte) Taste.
- **Mehrere Stücke in Tabs** (wie im Browser, unter der Kopfleiste): beliebig viele Stücke gleichzeitig offen, jedes mit eigener Rückgängig-Historie und Auswahl; Tabs per Ziehen umsortieren, Doppelklick = umbenennen, Mittelklick = schließen, Rechtsklick/langes Drücken = Menü (duplizieren, andere schließen, in Bibliothek speichern). Ein Punkt zeigt ungespeicherte Änderungen; geschlossene Tabs lassen sich wiederherstellen (Alt+Shift+T). Tabs bleiben nach dem Neuladen erhalten. Geöffnete Dateien und „Bearbeiten“ aus dem Noten-Bereich landen in einem neuen Tab.
- **Wiederholungen & Sprünge beim Abspielen:** Noten-Ansicht und Editor spielen in der richtigen Reihenfolge – Wiederholungszeichen (auch „3×“), 1./2./3. Schluss (Volta), D.C., D.S., al Fine, al Coda, To Coda, Segno/Coda. Stehen mehrere Sätze in einer Datei (Arie da capo, danach Choral), springt D.C. an den Satzanfang und nach „Fine“ geht es mit dem nächsten Satz weiter. Ein Klick in die Noten wählt den Durchgang, der der aktuellen Position am nächsten ist.
- **Einsingen im Notensatz – zwei Modi:** *Manuell*: den Ton singen und kurz halten, er erscheint groß als Vorschau (mit Cent-Abweichung) und kommt erst durch Antippen oder die Leertaste in die Vor-Eingabe. *Auto (Melodie)*: „Melodie singen“, die ganze Phrase singen, „Fertig“ – Töne, Notenwerte und Tempo werden erkannt. Statt auf jedes Zittern der Tonhöhe zu reagieren, wird der Tonhöhenverlauf ausgewertet: Rauschpegel des Raums, hohe Klarheit, Glättung, Mindestdauer, Vibrato und Gleiten werden toleriert, kurze Störgeräusche verworfen, ein wiederholter Ton auf neuer Silbe als eigener Ton erkannt. Was Lautsprecher oder Klaviertasten gerade spielen, zählt nicht als Gesang.
- **Einspielen zum Metronom (Klavier/MIDI) – genauerer Rhythmus:** Anschläge werden nicht mehr stur aufs 1/16-Raster gerundet: bevorzugt werden Schlag- und Achtelpositionen, eine gleichbleibende Verzögerung (Touch, Bluetooth) wird herausgerechnet, leicht gebrochene Akkorde bleiben ein Akkord, kurz losgelassene Noten gelten als gebunden (Viertel bleibt Viertel statt Achtel + Pause), jede Hand wird für sich ausgewertet. Versehentlich gestreifte Nachbartasten und Töne, die das Mikrofon dabei vom Instrument selbst hört, werden verworfen.
- **Sauberer Klang bei vollen Akkorden:** Noten, die gleichzeitig anschlagen, teilen sich eine Pegelstufe, die mit der Zahl der Töne sanft abgesenkt wird – große Akkorde treiben den Limiter nicht mehr in die Verzerrung. Beim Loslassen werden Hüllkurven an ihrem aktuellen Wert gehalten statt zurückzuspringen (kein Klick bei kurzen Noten, Sprüngen und schnellem Neuanschlag); der Limiter arbeitet weicher.
- **capella-Import erweitert:** Volta-Klammern, Sprungtexte (D.C./D.S./Fine/To Coda), Segno/Coda, Dynamik (p, mf, f …), Tempo- und Ausdruckstexte (z. B. „Andante“, Satzüberschriften) sowie Titel und Komponist aus Rich-Text-Objekten werden übernommen; mehrere Taktstrich-Objekte an einer Stelle (z. B. Wiederholungsbeginn nach normalem Strich) werden richtig erkannt.
- **Kontextmenü im Notensatz (PC, Rechtsklick):** Rechtsklick auf eine Note/Pause wählt sie aus und öffnet ein eigenes Menü – Notenwert-Leiste, Punktierung, Triole, Bögen, Tonhöhe (Halbton/Oktave/enharmonisch), Akkordtöne hinzufügen, Artikulation, Dynamik, Auswahl-Werkzeuge, Text, Kopieren/Einfügen, Takt einfügen/löschen, Wiederholungen und Sprungzeichen (D.C., D.S., Coda, Fine). Auf leerer Fläche: Einfügen, Takt-Funktionen, Rückgängig.
- **Klaviatur bleibt stehen:** Beim Abspielen verschiebt sich die Klaviatur nicht mehr von selbst; „Klaviatur folgt den Noten“ ist eine Option in den Einstellungen. Der Teiler zwischen Noten und Klaviatur hat einen Griff über die ganze Breite, langes Drücken öffnet kein Browser-Menü mehr.
- **Neues Stück:** Vorlagen (Klavier, Gesang, Gesang + Klavier, SATB, SSAA, TTBB, Leadsheet, Gitarre, Streichquartett, Flöte/Violine + Klavier, Orgel …) mit Titel, Tonart, Taktart, Tempo, Auftakt und vorbereiteten leeren Takten. Neue Noten überschreiben die Pausen – die Takte bleiben intakt.
- **Paletten (P) und Befehlssuche (Strg+K):** jede Funktion per Stichwort auffindbar, mit Tastenkürzel.
- **Notation:** Bindebögen, Crescendo/Decrescendo-Gabeln, Dynamik ppp–fff/sf/sfz/fp, Staccato, Staccatissimo, Tenuto, Akzent, Marcato, Fermate, Atemzeichen, Zäsur, Triller, Mordent, Pralltriller, Doppelschlag, Arpeggio, Auf-/Abstrich, Vorschlagsnoten (kurz/lang), Doppelpunktierung, Intervalle per Shift+Zahl, zwei Stimmen pro System (Strg+Alt+1/2), Text/Ausdruck (dolce, rit., a tempo …), mehrere Liedtext-Strophen.
- **Struktur:** Wiederholungen, 1./2. Klammer, Segno, Coda, To Coda, Fine, D.C./D.S. (al Fine/al Coda), Doppel-/Schluss-/gestrichelte Taktstriche, Studierzeichen, Zeilen- und Seitenumbruch, Auftakt, Tonart-, Taktart-, Tempo- und Schlüsselwechsel mitten im Stück, Takte einfügen/löschen/auswählen, „Gehe zu Takt“.
- **Wiedergabe & Export mit Wiederholungen:** Abspielen und MIDI folgen Wiederholungen, Klammern und Sprüngen, Tempowechseln, Dynamik, Gabeln, Artikulation und Arpeggio.
- **Instrumente:** hinzufügen, umbenennen, umsortieren, entfernen; Untertitel, Textdichter, Copyright; Seiten- oder Endlos-Ansicht, Takte pro Zeile.
- **Schnelle Eingabe:** Notenwert wählen und auf der Bildschirm-Klaviatur, per MIDI-Keyboard oder per PC-Tastatur (A–H, deutsch B = b) setzen; gleichzeitig gedrückte Tasten werden zum Akkord. Gesungene Töne lassen sich einzeln eingeben („Singen“).
- **Noten-Erkennung:** „Erkennen“ zählt ein und nimmt zum Metronom auf, was du spielst oder singst; Tonhöhen und Rhythmus werden auf 1/16, 1/8 oder 1/4 quantisiert und gesetzt. Klavier wird bei c¹ auf zwei Systeme verteilt.
- **Satz:** automatische Taktstriche und Haltebögen über Taktgrenzen, Punktierung, Triolen, Pausen, Vorzeichen nach Tonart, enharmonische Verwechslung, Staccato/Akzent/Tenuto/Fermate, Dynamik, Liedtext mit Silbentrennung (Silbe-), Notenschlüssel je System.
- **Besetzungen:** Klavier, Singstimme, Gesang + Klavier, Chor SATB (mit/ohne Klavier), Bassschlüssel; Tonart, Taktart, Tempo jederzeit änderbar.
- **Bedienung:** Note antippen wählt sie aus, Pfeiltasten verschieben/transponieren, Rückgängig/Wiederholen, Abspielen ab Auswahl.
- **Dateien:** offenes Stück aus dem Noten-Bereich „Bearbeiten“, MusicXML/capella öffnen, in der Bibliothek speichern, MusicXML exportieren, mit einem Tipp im Noten-Bereich üben. Gescannte Noten: per OMR (z. B. Audiveris) nach MusicXML und dann hier bearbeiten.

## Smarte Funktionen
- **Problemstellen-Erkennung:** Im Mitspiel- und Warte-Modus zählt Cantoro Fehler je Takt; eine farbige Fehlerkarte unter der Notenleiste zeigt schwierige Takte (Tipp springt hin). „Schwierig: T. x–y üben“ bzw. Alt+W startet eine Smart-Schleife um die schwierigste Stelle mit langsamem Tempo.
- **Smart-Tempo:** In der Schleife wird nach einem sauberen Durchlauf (≥ 90 %) um 5 % beschleunigt, nach einem fehlerhaften (< 70 %) um 5 % verlangsamt.
- **Tonart-Erkennung** beim freien Spielen (Krumhansl-Profile); Tipp auf die Anzeige markiert die Tonleiter auf den Tasten.
- **Einsingen-Generator:** 5-Ton-Skala, Dreiklang, große Skala, Oktavsprung, Staccato, Summen, Messa di voce – halbtonweise durch den gemessenen Stimmumfang, mit Intonationsbewertung jeder Stufe per Mikrofon.
- **Stimmwahl:** In Chorsätzen wählt Cantoro anhand des gemessenen Stimmumfangs die passende Stimme zum Üben.
- **Überblick & Coach:** Übezeit pro Tag (Tagesziel-Ring), Serie, Wochen-Diagramm, Verteilung auf Bereiche, Vorschläge für heute (Problemstelle, Einsingen, Gehörbildung, Notenlesen), „Weiter üben“ in der Bibliothek.
- **Haptischer Anschlag:** kurze Vibration genau beim Antippen einer Taste (Android), kein Long-Press-Summen beim Halten.
- **10 Finger:** Touch und PC-Tastatur erkennen beliebig viele gleichzeitige Tasten.

## Bedienung
- **Navigation:** Handy hochkant mit Leiste unten (Klavier, Noten, Gesang, Üben, Mehr); ☰-Menü mit allen Bereichen und Aktionen; ⟳ lädt neu (Stück und Takt bleiben erhalten)
- **Nur-Tasten-Modus** (⛶): Vollbild nur mit Klaviatur – Cantoro startet standardmäßig darin (abschaltbar unter Optionen → „Beim Start im Tasten-Vollbild öffnen“); im Hochformat automatisch zwei Tastaturen; ✕, Esc oder Zurück beendet ihn
- **Touch:** Zwei-Finger-Zoom direkt auf den Tasten oder der Übersichtsleiste (Tastenanzahl), im Notenblatt (Notengröße); von oben nach unten ziehen lädt die Seite neu – Tab, Stück und Takt bleiben erhalten
- **PC-Tastatur:** zwei Reihen wie eine Klaviatur (Y/Z–M untere, Q–P obere Oktave), Shift = forte, ←/→ Oktave, Leertaste = Pedal bzw. Start/Pause, Bild↑/↓ Takte, Esc stoppt alles, Alt+1…9 Tabs, F1/? zeigt alle Kürzel; Beschriftung „PC-Tasten“ zeigt die Belegung auf dem Klavier
- Bildschirm bleibt beim Üben an, optionale Vibration, Tonleiter-Anzeige auf der Tastatur, Metronom-Schnellstart 🥁

## Klavier
- Große Tasten: Größe als Anzahl sichtbarer weißer Tasten, getrennt für Hoch-/Querformat (Standard Handy: 10 quer / 7 hoch)
- Pinch-Zoom mit zwei Fingern auf der Übersichtsleiste, Schiebe-Modus (↔), zwei Tastaturen übereinander
- Tastaturhöhe pro Tab und Ausrichtung, Klavier-Tab mit kompakter Kopfzeile
- Pedal: Tippen = umschalten, Halten = halten (einstellbar); MIDI-Keyboard inkl. Haltepedal
- Klänge: Konzertflügel (Salamander – lädt beim Start im Hintergrund, einheitlicher Klang über alle Tasten), E-Piano, Orgel, Cembalo, Streicher, Chor u. a.
- Akkord-/Intervallerkennung, Transponieren, MIDI-Aufnahme und -Export

## Stimmung
- Kammerton a¹ frei einstellbar (Presets 415 / 430 / 435 / 440 / 442 / 443 / 466 Hz)
- Temperaturen: gleichstufig, rein, pythagoreisch, mitteltönig, Werckmeister III, Kirnberger III, Vallotti – mit wählbarem Grundton

## Noten (capella .capx, MusicXML .musicxml/.xml/.mxl)
- **Ansicht wie im PDF-Reader:** Schwebende Leiste unten rechts über den Noten: −/+ und ein Menü mit Größe (Seitenbreite, Ganze Seite, 50–200 %) und Seitenformat (Endlos, A4/Letter hoch/quer). Seiten stehen nebeneinander, wenn sie passen. Beim Abspielen scrollt die Partitur mit (Pfeil-Knopf oder Taste A); scrollt man selbst, wartet das Mitscrollen kurz.
- **capella-Import:** Tempowechsel je System (z. B. Chor 120 → Choral 70) werden übernommen; kleine Stichnoten (Instrumental-Einsätze) erscheinen klein, klingen mit, zählen aber nicht als Übe-Noten.
- **„Klavier“ öffnet das Tasten-Vollbild:** auf dem Handy als echtes Vollbild, auf Tablet und PC füllt es nur das App-Fenster (ein selbst eingeschaltetes Vollbild bleibt erhalten). ✕ führt zur normalen Klavier-Seite mit den Einstellungen; abschaltbar unter Einstellungen.
- **Startbildschirm & Sperrbildschirm (Android):** App-Symbol lange drücken → Schnellaktionen „Weiterüben“ (letztes Stück an der letzten Stelle), Noten, Klavier, Stimmgerät, Metronom – jede lässt sich als eigenes Symbol auf den Startbildschirm ziehen. Beim Abspielen erscheinen Titel, Takt und Start/Pause/Takt zurück/vor auf dem Sperrbildschirm und in der Benachrichtigungsleiste.
- **Stift im Notensatz (z. B. Samsung S Pen):** Sobald ein Stift das Blatt berührt oder darüber schwebt, erscheint die Stiftleiste. Tippen auf die Linien setzt eine Note in genau dieser Tonhöhe (beim Schweben zeigt eine Vorschau den Ton), tippen über/unter eine Note fügt einen Akkordton hinzu, Noten lassen sich direkt mit dem Stift ziehen. S-Pen-Taste gedrückt halten = Radierer (auch Wischen über mehrere Noten). Finger scrollen und zoomen dann nur – der Handballen setzt keine Noten (in der Leiste umschaltbar). Stift-Werkzeug „Auswählen“: Noten antippen wählt sie dazu, über freie Fläche ziehen = Lasso; mit Auswahl ändern die Notenwerte der Stiftleiste die ausgewählten Noten.
- **Stift + Finger + Handballen:** Im Stift-Modus wählt ein kurzer Finger-Tipp den Takt (und das System), in dem gearbeitet wird; weitere Finger-Tipps in diesem Takt wählen dort Noten aus (nochmal auf einen Akkord = einzelner Akkordton) – der Stift setzt dann dort Noten in die Pausen; ein Stift-Tipp in einen anderen Takt wählt zuerst nur diesen Takt. Langer Stift-Druck auf eine Note greift sie (kurzes Vibrieren, Hinweis „ziehen“) – ohne dass der Browser Text wie „Klavier“ markiert; ausgewählte Noten haben eine etwas größere Greifzone. Mit dem Stift ausgewählte Noten lassen sich ziehen (hoch/runter = Tonhöhe, links/rechts = Position) oder über ◀▲▼▶ in der Stiftleiste verschieben (Tastatur: Alt+Pfeile). Handballen werden ignoriert: große Auflageflächen, Berührungen während der Stift aufliegt oder in der Nähe schwebt (S-Pen-Schwebemodus), samt der ganzen Geste. Schwebemodus: eine durchsichtige Notenkopf-Vorschau zeigt Linie/Zwischenraum, über einem anderen Takt erscheint „Tippen = Takt wählen“, mit gedrückter Stifttaste die Radierer-Vorschau.
- **Intelligente Vorschläge beim Notensetzen** (Standard an, per × in der Leiste, in Einstellungen oder über die Befehlssuche ausschaltbar): eine Leiste unter der Palette zeigt, welcher Ton im Akkord noch fehlt (Terz, Grundton, Septime – über alle Systeme gedacht), welcher Ton als nächstes passen könnte (Motiv-Gedächtnis „wie vorher“ samt Rhythmus, Schrittbewegung, Ausgleich nach Sprüngen, Leitton → Grundton, Akkordtöne der Begleitung), welcher Akkord folgen könnte (Funktionsharmonik, mit guter Stimmführung gesetzt) und wie viel im Takt noch frei ist. Antippen setzt den Vorschlag, mit der Maus darüberfahren spielt ihn vor.
- **Eingabe nur im aktiven Takt:** Der Takt, in den die nächste Note kommt, ist dezent hervorgehoben. Neue Noten füllen nur dessen Pausen – ist der Takt voll (oder reicht der Platz nicht für den Notenwert), wird nichts verschoben, sondern der Takt blinkt rot mit einem Hinweis. Eine angetippte Pause wird direkt durch die neue Note ersetzt; am Ende des Stücks wachsen neue Takte wie gewohnt.
- **Auswahl wie in Notenprogrammen:** Akkord antippen, nochmal auf einen Notenkopf tippen = nur dieser Akkordton (Alt+Shift+↑/↓ wandert im Akkord). Strg+Klick oder der Knopf „Mehrfachauswahl“ wählt beliebige Noten dazu/weg – auch über mehrere Systeme; Maus oder Stift über freie Fläche ziehen = Lasso (nur teilweise umrahmte Akkorde wählen einzelne Töne). Die Auswahl-Leiste verschiebt alles auf einmal (Tonleiterschritt, Halbton, Oktave – oder ausgewählte Noten einfach nach oben/unten ziehen), ändert Notenwerte (Notenwert-Knöpfe, Punkt, ×2 / ÷2), Krebs und Umkehrung, filtert (oberste/unterste Akkordnote, alle gleichen Töne, ganzer Takt in allen Systemen) und löscht (Noten werden zu Pausen, Takte bleiben heil). Die Palette ist in Gruppen geordnet (Wert · Takt · Ton · Zeichen · Auswahl).
- **Auto-Begleitung & Generalbass** (Übe-Optionen → Auto-Begleitung, Chip „Begleitung“ oder Taste K): begleitet aus Akkordsymbolen (MusicXML `<harmony>`, capella-Texte wie „D7“), aus Generalbass-Ziffern (MusicXML `<figured-bass>` oder Ziffern als Liedtext unter dem Bass, z. B. „6“, „#“, „4 3“, „7“) oder aus Akkorden, die aus den Noten erkannt werden. Muster: liegend, Schläge, Bass + Akkord, Arpeggio, Alberti, Ballade; Klang, Lautstärke und Bass wählbar. „Akkorde über den Noten“ schreibt die ausgesetzten Akkorde (z. B. Em/G für G mit 6) über die erste Zeile.
- **Lange Pausen:** Wo die gerade hörbaren Stimmen länger als zwei Takte schweigen, erscheint der Knopf „Pause überspringen“ (oder Taste S): Er springt einen Takt vor den nächsten Einsatz und spielt weiter. Wahlweise geht das automatisch (Übe-Optionen → „Lange Pausen automatisch überspringen“).
- **Ladeanzeige** beim Öffnen von Noten; mehrere Stücke nacheinander antippen lädt sauber eins nach dem anderen.
- **Übe-Vollbild (⛶-Knopf in der Noten-Leiste oder Taste F):** nur Noten und Klavier im Vollbild, ohne Leisten und Einstellungen. Eine kleine schwebende Steuerung (Beenden, Takt zurück/vor, Start/Pause, Taktanzeige) wird beim Spielen blass; Esc oder ✕ beendet.
- **Zu einer Note springen:** In die Noten klicken/tippen setzt den Cursor auf die nächstgelegene Note (auch mitten im Takt); die Wiedergabe läuft von dort weiter bzw. startet dort.
- **Was abgespielt wird:** Unter der Leiste ein Knopf je Stimme/Hand – antippen schaltet an/aus, doppelt tippen spielt nur diese Stimme, „Alle“ schaltet alles wieder an.
- **Feste Tastatur:** Beim Abspielen bewegt sich die große Klaviatur nicht. Alle gespielten Töne leuchten in der Gesamt-Tastatur darüber (ganze Tasten farbig), sichtbare Tasten zusätzlich auch unten.
- **capella-Import überarbeitet:** Stimmen, die erst später im Stück einsetzen, liegen jetzt zeitlich richtig; Noten über den Taktstrich werden als übergebundene Noten gelesen. Die Wiedergabe plant weiter voraus und schneidet gehaltene Töne nicht mehr ab (keine Aussetzer mehr bei dichten Stellen).
- **Bibliothek:** Ordner (auch verschachtelt), Favoriten, Sortierung (zuletzt geöffnet, A–Z, neu), Stücke umbenennen/verschieben, Originaldatei exportieren; Sicherung als Datei. **Chorfolio-Sicherungen (ZIP)** werden mit Ordnern, Favoriten, Tempo, Mixer und Klang übernommen.
- **Klang je Stück:** wie eingestellt, Klavier, Chor „Aah“ oder Stimmen „Ooh“ für die Singstimmen (Begleitung bleibt Klavier); Mixer (Lautstärke, Stumm, Solo) wird pro Stück gespeichert.
- **Zeitleiste:** Position und Länge im aktuellen Tempo, Ziehen springt im Stück.
- Anhören, Mitspielen, Warte-Modus – per Tastatur, MIDI **oder Gesang (Mikrofon)**
- Live-Intonationsanzeige beim Mitsingen (Cent-Abweichung zur Zielnote), Auswertung am Ende
- Transponieren der Partitur mit korrekter Schreibweise der Vorzeichen
- 🎵 Anfangston: Tonika-Akkord + erster Ton der eigenen Stimme
- Takt-Sprung per Tipp ins Notenblatt, A–B-Schleife mit Tempo-Steigerung je Durchlauf
- Stimmen-Mixer (Solo/Betont/Ohne meine Stimme), Audio-Aufnahme mit Begleitung
- Öffnen per „Teilen → Cantoro“ (Android) bzw. Dateizuordnung (Desktop-Chrome)

## Gesang
- Stimmgerät mit Cent-Anzeige und 10-Sekunden-Tonhöhenkurve
- Referenzton, Akkord und Bordun (Grundton + Quinte); mit Bordun wird gegen reine Intervalle gemessen
- Intonationsstatistik (im Ziel, Ø Abweichung, Tendenz), Stimmumfang mit Stimmlagen-Schätzung

## Stimmgerät
- **Chromatisch oder nach Instrument:** Gitarre (Standard, Drop D/C, Eb, D, DADGAD, Open G/D, 12-saitig), Bass 4/5, Ukulele, Bariton-Ukulele, Mandoline, Violine, Bratsche, Cello, Kontrabass; Saite wird automatisch erkannt oder per Tipp gewählt, „Weiter zur nächsten Saite“ nach dem Einstimmen.
- **Anzeige:** Zeigerinstrument mit Toleranzzone, Stroboskop (steht still, wenn gestimmt), Frequenz/Abweichung/Zielfrequenz, Verlauf der letzten 10 s.
- **Experten:** Kammerton 380–480 Hz (0,1 Hz), historische Stimmungen mit Grundton, transponierende Anzeige (B, Es, F, A), Ansprechzeit, Toleranz, Cent-Versatz (z. B. Stretch-Tuning), Rauschschwelle, Zehntel-Cent, Referenzton (einmalig oder gehalten), „App so stimmen“ überträgt alles auf Klavier und Noten.

## Gitarre
- **Persönlicher Gitarrenlehrer (Startseite des Gitarren-Tabs):** Fünf Einstiegsfragen (Vorkenntnisse, Gitarrentyp, Hand, Ziel, Übungszeit) mit automatischer Einstufung in den Kurs. Danach stellt der Lehrer jeden Tag eine Übung zusammen: Aufwärmen, kurz stimmen, Wiederholung des schwächsten Akkords, die Aufgaben des aktuellen Kursschritts und zum Schluss eine Selbsteinschätzung, nach der sich das Tempo anpasst. Aufgaben sind messbar – Saiten-/Bund-Quiz, Einzeltöne mit Tonhöhenprüfung, Griff-Trainer, Akkord-Check per Mikrofon mit konkretem Hinweis je Saite („die hohe E-Saite fehlt – Finger 3 berührt sie wohl“, „klingt nach G – nicht nach Em“), 1-Minute-Wechsel, Schlagmuster mit Metronom, Lieder mit Wertung, Tonleitern. Ist alles geschafft, wird der Kursschritt automatisch abgehakt; Tage in Folge werden gezählt. Ohne Mikrofon gibt es zu jeder Prüfung eine Selbstbestätigung.
- **Gitarrenkurs:** 14 Schritte mit Anleitung – Gitarre kennenlernen, Haltung & Stimmen, sauber greifen, Em/Am, Anschlag, Akkordwechsel, erstes Lied, G–C–D, Pop-/Folk-Schlag, Septakkorde, ¾-Takt, Zupfen, Barré, Pentatonik. Jeder Schritt führt direkt zur Übung, zum Griff-Trainer oder zum passenden Lied; der Fortschritt wird gespeichert.
- **Lieder zum Begleiten:** 14 gemeinfreie Lieder (Bruder Jakob, Hejo spann den Wagen an, Kumbaya, Oh! Susanna, Amazing Grace, Stille Nacht, House of the Rising Sun …) mit Text und Akkorden. Mitspielen mit Einzählen, Metronom, Begleitung durch Cantoro (Schlag- oder Zupfmuster), mitlaufendem Takt, aktuellem/nächstem Akkord mit Griffbild, Tempo, Transponieren, „Einfache Griffe“ und Mikrofon-Prüfung jedes Takts; jedes Lied lässt sich auch im Griff-Trainer im Takt üben (mit Liedtext).
- **Griffe:** alle 12 Grundtöne × 16 Akkordtypen mit bis zu 4 Griffvarianten (offen, Barré E-/A-Form), Fingersatz, Anschlagen/Zupfen zum Anhören, Linkshänder-Ansicht; „Zuhören“ erkennt gespielte Akkorde per Mikrofon.
- **Gitarrenlehrer:** 9 Lektionen von den ersten Akkorden bis Barré, Septakkorde und Pentatonik – Akkord-Check per Mikrofon, 1-Minute-Wechsel mit Bestwert, Schlagmuster mit Metronom und Mitspiel-Begleitung, Akkordfolgen mit Takt-für-Takt-Prüfung, Zupfmuster als Tabulatur, Tonleitern auf dem Griffbrett mit Ton-für-Ton-Prüfung; Fortschritt wird gespeichert.
- **Griff-Trainer:** Das Handy wird zum Stück Gitarrenhals mit echten Bundabständen (quer ≈ die ersten 4 Bünde). Finger auf die virtuellen Saiten legen: jede Saite wird live geprüft (grün/rot), Anschlagzone zum Schlagen oder Zupfen der gegriffenen Saiten, Saiten am Sattel dämpfen, Barré mit flachem Finger. Übungen: Lernen (Griff wird gezeigt), Prüfen (nur Akkordname, Zeit wird gemessen), Wechsel im Takt mit Metronom, freies Greifen mit Akkord-Erkennung; Bestzeiten je Akkord.
- **Griffbrett:** Tonleitern (Dur, Moll, Pentatonik, Blues, Modi) mit Tonnamen oder Stufen, Antippen spielt den Ton, gespielte Töne werden live angezeigt.

## Trainer & Werkzeuge
- Noten lesen (spielen oder singen), Gehörbildung: Ton/Intervalle/Akkorde erkennen, **Ton nachsingen, Intervalle singen**
- Metronom: 1–12 Schläge, Unterteilungen, Betonungsmuster, Tempo-Trainer, Lücken-Training, **Tempo-Erkennung per Mikrofon** (Klatschen oder laufende Musik; ½×/2×, übernehmen oder Metronom folgt laufend)
- Audio-Aufnahmen (Mikrofon + App-Klang) zum Anhören und Herunterladen

## Noten aus Scans
Im Browser noch nicht zuverlässig. Empfehlung: Scan/PDF mit einem OMR-Programm (z. B. Audiveris) in MusicXML umwandeln und hier öffnen.

## Technik
Reines HTML/CSS/JavaScript (ES-Module), kein Build-Schritt. Notensatz: OpenSheetMusicDisplay 1.9.0 (BSD-3, lokal in `vendor/`). Tonhöhenerkennung: McLeod Pitch Method. Flügel-Samples: Salamander Grand Piano (CC-BY 3.0, per CDN, offline gecacht).

```
python3 -m http.server 8000
```
