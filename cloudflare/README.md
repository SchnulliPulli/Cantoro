# Trainingsdaten über Cloudflare sammeln (kostenlos)

Berichtigte und bestätigte Takte aus dem Prüfen nach dem Scan werden im Hintergrund hochgeladen. Wer die App benutzt, braucht kein Konto. Abholen kannst nur du.

Du brauchst nur: ein kostenloses Cloudflare-Konto, einen KV-Speicher und einen Worker. **Keine** Domain, **keine** DNS-Änderung, **keine** Zahlungsdaten. Die Namen der Menüs können bei Cloudflare leicht abweichen.

## 1. Konto
Auf <https://dash.cloudflare.com/sign-up> mit E-Mail und Passwort anmelden und die E-Mail bestätigen. Fragt Cloudflare nach einer Domain oder einem Tarif: überspringen bzw. „Free“ wählen. Danach am besten die Anmeldung in zwei Schritten einschalten.

## 2. Speicher
1. Links **Speicher und Datenbanken → Workers KV** („Storage & databases → Workers KV“).
2. **Instanz erstellen** („Create instance“ / „Create namespace“), Name `cantoro-paare`.

## 3. Worker
1. Links **Compute → Workers und Pages**, dann **Erstellen** („Create“).
2. **Mit „Hello World“ beginnen**, Name `cantoro-paare`, **Bereitstellen** („Deploy“).
3. **Code bearbeiten** („Edit code“): Alles in `worker.js` löschen, den ganzen Inhalt von [`worker.js`](worker.js) aus diesem Ordner einfügen, **Bereitstellen**.

## 4. Verbinden
Im Worker:
1. **Bindungen** („Bindings“) → **Hinzufügen** → **KV-Namespace**. Variablenname `PAARE` (genau so), Namespace `cantoro-paare`.
2. **Einstellungen → Variablen und Geheimnisse** („Variables and Secrets“) → **Hinzufügen**. Typ **Geheimnis** („Secret“), Name `SCHLUESSEL`, Wert: ein langes, zufälliges Passwort mit mindestens 16 Zeichen, am besten aus einem Passwort-Manager. Gut aufheben und niemandem schicken.
3. Noch einmal **Bereitstellen**, falls Cloudflare danach fragt.

## 5. Prüfen
Die Adresse des Workers steht oben auf seiner Seite, etwa `https://cantoro-paare.DEIN-NAME.workers.dev`. Im Browser geöffnet, muss dort stehen:

```
{"cantoro":"bereit","speicher":true,"schluessel":true,"google":false,"ki":true,"hand":true}
```

## 6. In der App eintragen
Die Adresse kommt in `js/spende.js` in die Zeile `export const ZIEL = '';`. Solange sie leer ist, lädt die App nichts hoch. Mit der Adresse fragt die App beim nächsten Öffnen jeden einmal im Datenschutz-Hinweis. Läuft die App nicht unter `cantoro.de`, muss die andere Adresse oben in `worker.js` in `HERKUNFT` stehen.

## 7. Abholen und trainieren
Am PC im Ordner `training`:

```bash
python holen.py https://cantoro-paare.DEIN-NAME.workers.dev
```

Das Programm fragt nach dem Schlüssel, prüft alles noch einmal und legt eine Datei in `training/paare`. Sie wird beim nächsten Training von selbst benutzt. Mit `--loeschen` wird bei Cloudflare gelöscht, was sicher angekommen ist.

## Notensuche (IMSLP)
Der gleiche Worker sucht auch bei IMSLP und listet die Ausgaben eines Werks, weil imslp.org anderen Seiten keine Abfrage aus dem Browser erlaubt. Dafür ist nichts weiter einzurichten. War der Worker schon vorher da: Schritt 3.3 wiederholen (neuen Inhalt von `worker.js` einfügen, bereitstellen). Speicher und Passwort bleiben. Noten lädt der Worker nie.

## Mit Google anmelden (Abgleich über Google Drive)
Einmal einrichten, danach reicht auf jedem Gerät der Knopf „Mit Google anmelden“.

1. **Projekt:** <https://console.cloud.google.com> → neues Projekt, Name `Cantoro` (kostenlos).
2. **Drive einschalten:** APIs & Dienste → Bibliothek → **Google Drive API** → Aktivieren.
3. **Zustimmung:** APIs & Dienste → OAuth-Zustimmungsbildschirm. App-Name `Cantoro`, Typ **Extern**. Die Support-E-Mail sieht jeder, der sich anmeldet. Danach unter „Zielgruppe“ **App veröffentlichen**, sonst läuft jede Anmeldung nach 7 Tagen ab.
4. **Client:** Clients → Client erstellen → **Webanwendung**. JavaScript-Quelle `https://cantoro.de`, Weiterleitungs-URI `https://cantoro.de/` (mit Schrägstrich am Ende).
5. **Worker:** Schritt 3.3 wiederholen (neuen Inhalt von `worker.js`). Dann Einstellungen → Variablen und Geheimnisse, zweimal hinzufügen, beide als Typ **Geheimnis**: `GOOGLE_ID` (die Client-ID) und `GOOGLE_GEHEIMNIS` (der Clientschlüssel). Bereitstellen.
6. **Prüfen:** Unter der Adresse des Workers steht jetzt `"google":true`.

Der Clientschlüssel gehört nur in den Worker, nie ins Repo oder in eine Nachricht. Der Worker setzt ihn bei der Anmeldung ein und speichert nichts. Die Noten gehen direkt vom Gerät zu Google.

## Sicherheit
- Es gibt nur zwei Formate: JSON mit festen Feldern (Zahlen und kurze Kürzel) und PNG-Bilder. Beides wird nie ausgeführt.
- Die App zeichnet jeden Ausschnitt neu, der Worker prüft jedes Feld, baut das Paar neu auf und behält vom PNG nur die Bilddaten. Beim Abholen wird das Bild am PC noch einmal gelesen und neu geschrieben.
- Hochladen geht nur von der Seite der App aus, höchstens 40 Takte und 3 MB je Paket, mit einer Bremse je Anschluss. Diese Bremse ist einfach: Wer es darauf anlegt, kann falsche Noten schicken oder die Tagesgrenze ausschöpfen. Deshalb vor dem Training kurz in die Bilder schauen.
- Gespeichert werden keine IP-Adresse und keine Angaben zur Person oder zum Stück. Im Bildausschnitt kann Text stehen, der direkt an den Noten steht (Liedtext, Überschrift). Ausschnitte aus geschützten Noten bleiben geschützt: nur selbst zum Trainieren benutzen, nicht weitergeben. Cloudflare selbst sieht beim Hochladen technisch die IP-Adresse.

## Grenzen im kostenlosen Tarif
1 GB Speicher und 1.000 Schreibvorgänge am Tag ([Cloudflare](https://developers.cloudflare.com/kv/platform/pricing/)). Ein Paket ist ein Schreibvorgang. Ist die Grenze erreicht, wartet die App und versucht es später noch einmal. Kosten entstehen dabei nicht.
