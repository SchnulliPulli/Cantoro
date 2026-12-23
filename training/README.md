# Notenerkennung auf dem eigenen Rechner trainieren

Dieses Paket trainiert das Netz der Notenerkennung von Cantoro auf einer NVIDIA-Grafikkarte weiter, auch mit eigenen gescannten Noten. Eine Lösung zu den Scans ist nicht nötig. Alles bleibt auf dem Rechner, hochgeladen wird nichts.

## Voraussetzungen
- Windows 10/11 oder Linux, NVIDIA-Karte mit mindestens 4 GB (z. B. RTX A2000) und aktuellem Treiber
- Python 3.11 bis 3.13 (64 Bit) von python.org, bei der Installation „Add python.exe to PATH“ ankreuzen
- etwa 15 GB freier Platz, Netzteil angeschlossen

## So geht es
1. Ordner an einen kurzen Pfad entpacken, z. B. `C:\cantoro-training`.
2. Gescannte Noten in den Ordner `scans` legen: PDF, JPG, PNG oder TIFF, auch in Unterordnern. Am meisten bringen verschiedene Verlage, Drucke und Scanqualitäten.
3. `start.bat` doppelklicken (Linux: `./start.sh`), **1 Einrichten** wählen. Das lädt einmalig mehrere GB.
4. **3 Kurzer Probelauf**: prüft, ob alles läuft. Das Ergebnis ist noch nicht zu gebrauchen.
5. **2 Alles**: am besten über Nacht. Das Grundtraining dauert 8 Stunden, das Training mit Scans noch einmal 4, dazu kommen das Erzeugen der Seiten und das Lesen der Scans.
   Zwischendurch öffnet sich zweimal ein Browserfenster, in dem die App die Seiten liest. Es muss sichtbar offen bleiben.
6. Am Ende steht da, ob das neue Netz besser ist. Netz und Bericht liegen im Ordner `ergebnis`. Zum Einbauen `model.bin` und `model.json` nach `vendor/omr/` kopieren und `VERSION` in `sw.js` erhöhen.

Strg+C hält jederzeit an, beim nächsten Start geht es weiter. Kommen später neue Scans dazu: **5** wählen. Andere Dauer: `start.bat alles --stunden 12`. Meldet die Karte zu wenig Speicher, wird der Stapel von selbst kleiner (`--stapel 16` legt ihn fest).

## Was dabei passiert
1. **Künstliche Seiten** (`seiten.py`, `zufall.py`): Verovio setzt freie Werke und Zufallsmusik in fünf Notenschriften. Die Lage jedes Zeichens ist genau bekannt.
2. **Grundtraining** (`lernen.py`, `daten.py`): beginnt beim jetzigen Netz (`start.pt`). Jeder Ausschnitt wird neu verzerrt, verwaschen, beschattet und verrauscht wie ein Foto oder Scan.
3. **Scans lesen** (`werkstatt.py`, `scans.py`): Die App liest die Scans im Browser. Gelernt wird nur aus Takten, die rechnerisch aufgehen. Zweifelhafte Takte und unsichere Zeichen sind ausgeblendet, Seiten mit weniger als 60 % stimmigen Takten bleiben ganz draußen.
4. **Training mit Scans:** Dieselben Stellen, stärker verfremdet. Künstliche Seiten bleiben in der Überzahl, damit sich eigene Lesefehler nicht verstärken.
5. **Vergleich:** altes und neues Netz lesen dieselben Seiten. Etwa jede achte Scan-Datei wird dafür zurückgehalten und nie gelernt. Weil dort die Lösung fehlt, zählt der Anteil der Takte, die aufgehen. Das ist ein guter Anhaltspunkt, aber kein Beweis: Ein Takt kann aufgehen und trotzdem einen falschen Ton haben.

**Genauer messen:** ein paar eigene Seiten in Cantoro scannen, von Hand berichtigen, als MusicXML ausgeben und mit gleichem Namen neben das Bild oder PDF in `testseiten` legen (`Lied.pdf` + `Lied.musicxml`). Dann vergleicht das Paket Ton für Ton.

## Wenn etwas nicht klappt
- **„keine NVIDIA-Karte gefunden“:** Treiber von nvidia.com aktualisieren, dann „Einrichten“ wiederholen.
- **Der Browser meldet sich nicht:** die angezeigte Adresse `http://127.0.0.1:…` von Hand in Chrome, Edge oder Firefox öffnen.
- **Von vorn beginnen:** den Ordner `arbeit` löschen, die Scans bleiben erhalten.

## Zweites Netz (Nachlesen)

Kleines Netz für einzelne Zeichen in zweifelhaften Takten, unabhängig vom ersten (Trainingspaket und Oberfläche betreffen nur das erste).

```bash
python nachlesen.py seiten 1600   # Übungsseiten in hoher Auflösung
python nachlesen.py lernen 1.1    # Stunden
python nachlesen.py export ../vendor/omr
```

Arbeitsordner: `arbeit/` oder Umgebungsvariable `CANTORO_ARBEIT`. Eingreifschwellen: `OPT` in `js/omrnach.js`. In `sw.js` nach neuem Netz `VCACHE` hochzählen.
