# Scan-Test

Liest Notenblätter mit der Erkennung aus diesem Ordner, auf demselben Weg wie die App, und zeigt Takt für Takt Blatt und Lesung.

Nötig sind Node.js (ab 18) und Chrome oder Edge. Beim ersten Start wird `playwright-core` in diesen Ordner installiert (klein, ohne eigenen Browser).

## Blätter ablegen
Im Repo-Ordner `.testdata/` anlegen (wird nie mit Git hochgeladen):

```
.testdata/
  lied1.jpg                Foto, Scan oder PDF
  lied1.musicxml           richtige Fassung mit gleichem Namen, wenn vorhanden (.musicxml, .xml, .mxl oder .capx)
  lied2.pdf
  messe/                   ein Stück aus mehreren Bildern: Unterordner
    seite1.jpg
    seite2.jpg
    messe.capx
```

Eine richtige Fassung entsteht am schnellsten so: Blatt in Cantoro scannen, fertig korrigieren, als MusicXML exportieren.

## Starten
```
node tests/scan/scan.mjs --beispiel     mitgeliefertes Blatt, prüft ob alles läuft
node tests/scan/scan.mjs                alle Blätter
node tests/scan/scan.mjs lied1 messe    nur diese Stücke
node tests/scan/scan.mjs --merken       Lesung als Vergleichsstand speichern
node tests/scan/scan.mjs --ohne-bilder  schneller, nur Zahlen
```

## Ergebnis
`.testdata/ergebnis/index.html` im Browser öffnen. Je Stück gibt es dort:
- `index.html` und `takte-01.png` …: jeder Takt mit Blatt und Lesung. Rot = falsch, Orange = die App würde nachfragen
- `ergebnis.json`: falsche Takte, Fragen und was sich gegenüber dem gemerkten Stand geändert hat
- `gelesen.musicxml`: die Lesung

Mit richtiger Fassung zählt der Test Fehler bei Ton, Notenwert, Triole, Haltebogen, Einsatz, fehlenden und überzähligen Noten. Bindebögen, Dynamik und Liedtext zählt er nicht, Bindebögen sieht man aber in den Bildern. Das Ende ist mit Code 1 markiert, wenn ein Stück mehr falsche Takte hat als gemerkt.
