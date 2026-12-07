# Cantoro – Klavier, Noten & Stimme

**Cantoro** (von *canto* – Gesang – und *oro* – Gold) ist die Profi-Übe-App für Pianisten und Sänger. Statische Web-App, installierbar als Chrome-PWA (offline nutzbar), optimiert für Handy und Tablet.

**Live:** https://piano.daeubler.eu/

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
- **Nur-Tasten-Modus** (⛶): Vollbild nur mit Klaviatur; im Hochformat automatisch zwei Tastaturen; ✕, Esc oder Zurück beendet ihn
- **Touch:** Zwei-Finger-Zoom direkt auf den Tasten oder der Übersichtsleiste (Tastenanzahl), im Notenblatt (Notengröße); von oben nach unten ziehen lädt die Seite neu – Tab, Stück und Takt bleiben erhalten
- **PC-Tastatur:** zwei Reihen wie eine Klaviatur (Y/Z–M untere, Q–P obere Oktave), Shift = forte, ←/→ Oktave, Leertaste = Pedal bzw. Start/Pause, Bild↑/↓ Takte, Esc stoppt alles, Alt+1…6 Tabs, F1/? zeigt alle Kürzel; Beschriftung „PC-Tasten“ zeigt die Belegung auf dem Klavier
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

## Trainer & Werkzeuge
- Noten lesen (spielen oder singen), Gehörbildung: Ton/Intervalle/Akkorde erkennen, **Ton nachsingen, Intervalle singen**
- Metronom: 1–12 Schläge, Unterteilungen, Betonungsmuster, Tempo-Trainer, Lücken-Training
- Audio-Aufnahmen (Mikrofon + App-Klang) zum Anhören und Herunterladen

## Noten aus Scans
Im Browser noch nicht zuverlässig. Empfehlung: Scan/PDF mit einem OMR-Programm (z. B. Audiveris) in MusicXML umwandeln und hier öffnen.

## Technik
Reines HTML/CSS/JavaScript (ES-Module), kein Build-Schritt. Notensatz: OpenSheetMusicDisplay 1.9.0 (BSD-3, lokal in `vendor/`). Tonhöhenerkennung: McLeod Pitch Method. Flügel-Samples: Salamander Grand Piano (CC-BY 3.0, per CDN, offline gecacht).

```
python3 -m http.server 8000
```
