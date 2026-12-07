# 🎹 WebPiano – Klavier & Noten üben

Virtuelles Klavier als statische Web-App, optimiert für Handy und Tablet (Querformat empfohlen), installierbar als App (PWA) und offline nutzbar.

## Funktionen

**Klavier**
- 88 Tasten, Multitouch, Glissando (über die Tasten gleiten), Anschlagdynamik über Tipp-Position
- Übersichtsleiste über der Klaviatur zum schnellen Verschieben, Tastenbreite zoombar, Tastatur einklappbar
- Zwei Tastaturen übereinander (wie bei „Perfect Piano“)
- Klänge: Konzertflügel (Salamander-Samples), Klavier, E-Piano, Orgel, Cembalo, Streicher, Gitarre, Vibraphon, Chor (Aah/Ooh), Synthesizer
- Haltepedal, Hall, Transponieren, Notennamen auf den Tasten (Deutsch/Englisch/Solfège)
- Akkord- und Intervallerkennung, Computer-Tastatur, MIDI-Keyboard (Web MIDI)
- Aufnahme mit Wiedergabe und MIDI-Export

**Notenleser**
- capella (`.capx`) inkl. Liedtext, MusicXML (`.musicxml`, `.xml`, `.mxl`)
- Bibliothek im Browser (IndexedDB) mit Favoriten, Suche, Sicherung/Wiederherstellung
- Anhören mit Cursor und farbigen Tasten (rechte/linke Hand)
- **Warte-Modus**: die Noten warten, bis du die richtigen Tasten triffst
- **Mitspielen**: im Tempo mitspielen, Treffer/Fehler werden gezählt
- Hand/Stimme zum Üben wählen, Begleitung an/aus, Tempo 25–150 %, Einzählen, Metronom
- Takt-Schleife (A–B), Takt vor/zurück, Zoom
- Stimmen-Mixer (Lautstärke, Stumm, Solo, Zeile ausblenden) und Chor-Presets „Meine Stimme: Solo / Betont / Ohne meine“
- Übungsstücke und Tonleiter-/Arpeggio-Generator für alle Tonarten

**Trainer & Werkzeuge**
- Noten lesen (Violin-/Bassschlüssel, Hilfslinien, Vorzeichen) mit Statistik
- Gehörbildung: Ton nachspielen, Intervalle, Akkorde
- Metronom mit Tap-Tempo

## Technik
Reines HTML/CSS/JavaScript (ES-Module), kein Build-Schritt. Notensatz mit [OpenSheetMusicDisplay](https://opensheetmusicdisplay.org/) (CDN), Flügel-Samples: Salamander Grand Piano (CC-BY 3.0). Lokal starten:

```
python -m http.server 8000
```
