# Mitgelieferte Klänge

- `grand/*.mp3`: Salamander Grand Piano V3, Alexander Holm, CC BY 3.0 (Fassung aus `@audio-samples/piano-mp3-velocity8`).
- `*.snd`: Instrumente aus dem SoundFont *MuseScore_General* (MIT, siehe `LICENSE-MuseScore_General.txt`), einzeln entnommen und als MP3 verkleinert (Töne mit sehr kurzer Klangschleife als FLAC).

Aufbau einer `.snd`-Datei: 4 Byte Länge (little endian), JSON mit den Tastenbereichen (Felder wie in `js/sf2.js`), danach die MP3-Daten; `a`/`b` sind Byte-Positionen darin.
