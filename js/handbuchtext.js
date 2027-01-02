// The manual (js/handbuch.js shows it). One chapter: { id, ico, name, sub, tab, items: [[heading, text, action]] }
// text: an empty line = new paragraph, "- " = list, "1. " = steps, **bold**, `key`. action: [button, where]
export const BUCH = [
  { id: 'start', ico: 'spark', name: 'Erste Schritte', sub: 'Aufbau der App, erstes Stück, Suche', items: [
    ['So ist Cantoro aufgebaut', `Das Menü ist auf allen Geräten gleich. Am Handy liegt es unten, sonst oben:

- **Noten**: Noten vom Blatt zeigen, für Probe und Auftritt. Hier zeichnest du ein, blätterst und nutzt Setlisten.
- **Üben**: Das Stück erklingt. Du hörst zu, singst mit oder spielst mit.
- **Klavier**: die Tasten zum freien Spielen, auf Wunsch mit Noten darüber.
- **Editor**: zwei Teile. Im **Notensatz** schreibst und änderst du Noten, **Noten erkennen** macht aus Foto oder PDF spielbare Noten.
- **Mehr**: Tools, Klang, Hilfe und Einstellungen.

Dasselbe Stück kannst du in Noten, Üben und im Editor öffnen. Beim Wechsel zwischen Üben und Editor kommt es mit.`],
    ['Einsteiger-Modus', `Im Einsteiger-Modus siehst du nur das Wichtigste: Noten, Üben, Klavier und wenige Knöpfe. Editor, Sammlungen, Filter, Lesezeichen und die meisten Einstellungen sind ausgeblendet, aber nicht weg.

Umschalten: **Mehr → Einsteiger-Modus** oder **Mehr → Alle Funktionen zeigen**, auch unter Einstellungen → App. Deine Noten und Einstellungen bleiben dabei gleich.

Dieses Handbuch beschreibt alle Funktionen. Findest du einen Knopf nicht, schalte zuerst alle Funktionen ein.`],
    ['Das erste Stück öffnen', `1. Tippe auf **Noten** oder **Üben** und dann auf **Dateien**.
2. Tippe auf **Neu** und wähle: **Kamera**, **Datei öffnen**, **Noten erkennen** und mehr.
3. Ein Fenster fragt nach Titel, Setlisten, Seiten und weiteren Angaben. Was die App schon kennt, steht drin.
4. Bestätige mit **OK**. Das Stück liegt jetzt in deinen Dateien.

Hast du noch keine Noten zur Hand? Unter **Neu → Übungsstück** gibt es Lieder und Chorsätze zum Ausprobieren.`, ['Dateien öffnen', 'files']],
    ['Welche Dateien gehen', `- **MuseScore** (.mscz, .mscx), **capella** (.capx), **MusicXML** (.musicxml, .xml, .mxl) und **MIDI**: Diese Noten kannst du abspielen, üben und ändern.
- **PDF und Bilder**: zum Anzeigen, Singen und Einzeichnen. Abspielbar werden sie mit „Noten erkennen“.
- **Liedtexte mit Akkorden** (ChordPro, .txt).

Das sehr alte capella-Format .cap geht nicht. Speichere es in capella als .capx.`],
    ['Suchen statt suchen', `Die **Lupe** oben (am Handy unter **Mehr**) findet Stücke, Funktionen, Einstellungen und Abschnitte dieses Handbuchs. Am PC geht das mit \`Strg\` + \`K\`.`, ['Suche öffnen', 'find']],
    ['Als App installieren', `Mehr → **Als App installieren** installiert Cantoro sofort oder zeigt die Schritte für dein Gerät und deinen Browser. Kurz:
- **Android**: Menü ⋮ → **Zum Startbildschirm hinzufügen** oder **App installieren**.
- **iPhone und iPad**: **Teilen** → **Zum Home-Bildschirm** → **Hinzufügen** (Chrome ab iOS 16.4).
- **Windows, Linux, Mac mit Chrome oder Edge**: Installieren-Zeichen rechts in der Adresszeile.
- **Mac mit Safari**: Menü Ablage → **Zum Dock hinzufügen** (ab macOS 14).
- **Firefox**: unter Windows das Web-App-Zeichen in der Adresszeile (ab Version 143).
- **iPhone, iPad und Safari am Mac:** Im Browser kann Safari deine Noten löschen, wenn du länger als eine Woche nicht da warst. Als App installiert passiert das nicht. Mache trotzdem ab und zu eine Sicherung.
- **Dateien sichern in der installierten App (iPhone, iPad):** Im Teilen-Fenster „In Dateien sichern“ wählen.
- **Vorher schon Stücke angelegt?** Auf iPhone und iPad haben App und Browser getrennte Speicher. Mache im Browser eine Sicherung (Einstellungen → Daten) und lies sie in der App ein.
- **Fertige Android-App**: Sie liegt auf der GitHub-Seite von Cantoro unter „Releases“ und fragt nur einmal nach dem Speicherzugriff.

Danach startet Cantoro ohne Browserleiste und geht auch ohne Internet. Eine neue Version lädt die App von selbst, startet neu und zeigt danach, was neu ist. Sind gerade Noten offen, fragt sie vorher. Ein sehr großes Stück geht nach einem Neustart nicht von selbst auf, damit nichts hängt: einfach antippen.`],
    ['Rundgang', '**Mehr → Kurz gezeigt** führt die wichtigsten Funktionen ohne Worte vor: Eine Hand macht jeden Schritt vor. Die Tour zeigt die wichtigsten Knöpfe direkt am Bildschirm. Es gibt eigene Touren für die App, den Notensatz, den Player und Noten erkennen.', ['Tour starten', 'tour']],
  ] },
  { id: 'files', ico: 'folder', name: 'Dateien', sub: 'Ordnen, suchen, sortieren, senden', items: [
    ['Die drei Reiter', `- **Verlauf**: was zuletzt offen war, Stücke und Setlisten.
- **Meine Stücke**: alles, was du abgelegt hast.
- **Setlisten**: Stücke in fester Reihenfolge, zum Beispiel für ein Konzert.

Am Handy und Tablet wischst du seitwärts, um zum nächsten Reiter zu kommen.

**Weiter** macht dort weiter, wo du aufgehört hast, auch mitten in einer Setliste.`, ['Dateien öffnen', 'files']],
    ['Sammlungen, Reihenfolge, Aussehen', `Deine Stücke ordnest du in **Sammlungen**. Sie sehen aus wie Ordner am Computer: Antippen öffnet eine Sammlung, darin kann es Untersammlungen geben, darüber steht der Weg zurück. Auf Tablet und PC stehen alle Sammlungen auch links.

Anders als bei Ordnern kann ein Stück **in mehreren Sammlungen** liegen, zum Beispiel unter „Weihnachten“ und unter „Kirchenchor“. Es bleibt trotzdem ein einziges Stück: Was du einzeichnest oder änderst, siehst du überall. Über ⋯ → **Sammlungen** setzt du die Häkchen. **Aus dieser Sammlung nehmen** entfernt das Stück nur dort, **Löschen** entfernt es ganz.

Eine Sammlung lässt sich über ⋯ auch nacheinander öffnen, senden oder zur Setliste machen. **Setlisten** sind für Auftritte da: Dort zählt die Reihenfolge.

Über den Stücken gibt es genau drei Knöpfe: links, wie sie geordnet sind (nach Sammlungen, alle in einer Liste oder z. B. nach Komponisten), in der Mitte die Reihenfolge, rechts Kacheln oder Liste. Die Suche findet immer alle Stücke.`],
    ['Die Mappe: alles zu einem Stück', `Zu einem Stück gehören oft mehrere Dateien: das PDF, die erkannten Noten, ein Foto, der Text. In einer **Mappe** liegen sie zusammen und sind in der Liste ein Eintrag. Die Zahl neben dem Stück sagt, wie viele es sind. Antippen zeigt sie.

- **Dazulegen**: am Stück ⋯ → **Weitere Datei dazulegen**, vom Gerät oder aus deinen Dateien.
- **Von selbst**: Erkennst du die Noten aus einem PDF deiner Dateien und speicherst sie, kommen sie in dieselbe Mappe.
- **Öffnen**: „Noten“ zeigt die Datei, die vorn steht. „Üben“ und „Editor“ nehmen die Noten dazu.
- **Ändern**: Im Fenster der Mappe stellst du über ⋯ eine andere Datei nach vorn, nimmst eine heraus oder löschst sie.
- **Alte Stücke**: Der Knopf links über den Stücken → **Gleiche Titel zusammenlegen** findet PDFs und Noten mit gleichem Titel. Du kannst auch mehrere auswählen und auf **Mappe** tippen.

Jede Datei behält ihr Eingezeichnetes. Senden und Löschen gelten für die ganze Mappe.`],
    ['Der Stapel: ein langes Stück in Teilen', `Eine Messe oder ein Oratorium am Stück öffnet sich am Handy langsam. Als **Stapel** liegt es in Teilen, ist in der Liste aber ein Eintrag.

- **Aufteilen**: ⋯ am Stück → **In Teile aufteilen**. Nach Sätzen, wenn es welche gibt, sonst gleich lang. Die App schneidet nie in einer Wiederholung. Namen und Zahl der Teile kannst du ändern. Das ganze Stück bleibt daneben in der Mappe.
- **Durchgehen**: Antippen öffnet den ersten Teil. In Noten geht es am Ende von selbst mit dem nächsten weiter, sonst mit den Pfeilen. In Üben spielt **Anhören** von selbst mit dem nächsten Teil weiter, mit deinem Tempo und deinen Lautstärken. Ein Tipp auf die Zahl zeigt alle Teile.
- **Aus mehreren Stücken**: Stücke in der richtigen Reihenfolge auswählen, unten auf **Mappe** tippen und **Stapel** wählen.
- **In einer Setliste** stehen alle Teile nacheinander.`],
    ['Verschieben und mehrere auswählen', `- **Verschieben**: Stück oder Sammlung auf eine Sammlung ziehen. Am Handy und Tablet erst kurz gedrückt halten, dann ziehen.
- **Mehrere**: Stücke auswählen und dann in Sammlungen oder eine Setliste legen, Angaben ändern, zusammenfügen, senden oder löschen.`],
    ['Angaben, Seiten, Audio und MIDI eines Stücks', `Das Fenster kommt bei jedem neuen Stück und später über ⋯ → **Bearbeiten**. Es hat drei Reiter:

- **Angaben**: Titel, Sterne, Setlisten, Sammlungen, Komponist, Tonart und mehr.
- **Seiten** (PDF und Bilder): drehen, zuschneiden, weglassen, weitere Dateien anhängen. Die Reihenfolge kannst du eintippen, zum Beispiel 1-4, 2, 5. Die Datei selbst bleibt unverändert.
- **Audio & MIDI**: eine Tonspur mit Anfang, Ende, Tempo und Lautstärke, auf Wunsch spielt sie beim Öffnen gleich los. Dazu Befehle an dein Keyboard, sobald das Stück aufgeht.

Bei PDFs und Bildern fragt die App am Ende, ob die Noten erkannt werden sollen. **Nein, nur das Blatt** speichert und zeigt es, **Ja, erkennen** schickt es gleich zur Erkennung.`],
    ['Suchen, sortieren, filtern', `Die Suche findet auch Komponist, Tonart, Besetzung und Stichwörter. Sortieren geht nach zwölf Merkmalen, auf- und absteigend. Über die **Register** (Alle Stücke ▾) blätterst du nach Komponisten, Tonarten, Besetzung und mehr. Filter, zum Beispiel nach Bewertung oder Tonspur, lassen sich merken.`],
    ['Das Menü ⋯ am Stück', `Hier findest du alles zu einem Stück: Noten anzeigen, Üben, am Klavier öffnen, im Editor öffnen, bearbeiten (Angaben, Seiten, Audio, MIDI), senden, Original speichern, löschen. Am PC geht auch ein Rechtsklick.`],
    ['Viele Noten auf einmal', `Unter **⋯ → Ganzen Ordner einlesen** (oben in den Dateien) kommen Hunderte Dateien samt Unterordnern herein. Unterordner werden auf Wunsch zu Sammlungen, Komponisten oder zur Art. Doppelte überspringt die App. Am Ende steht, was nicht gelesen werden konnte und warum.

Gibt Android einen Ordner nicht frei, bietet die App an, die Dateien selbst auszuwählen.`],
    ['Umzug von MobileSheets', `In den Dateien **⋯ → Aus MobileSheets übernehmen**. Es gibt zwei Wege:

- **Sicherung**: in MobileSheets eine Sicherung (.msb) machen oder Stücke als .msf teilen und die Datei öffnen.
- **Ganzer Ordner**: den Ordner wählen, in dem MobileSheets seine Dateien speichert. Schalte vorher in MobileSheets unter Einstellungen → Speicher **Datenbankdatei verfügbar machen** ein, dann kommen auch Titel, Komponisten, Setlisten und Eingezeichnetes mit. Ohne sie kommen nur die Noten. Beginnt der Pfad mit Android/data, sperrt Android ihn: Dann in MobileSheets einen eigenen Ordner einstellen oder die Sicherung nehmen.

Noten, Angaben, Sammlungen, Lesezeichen, Setlisten und Tonspuren werden übernommen. Mehrere Dateien eines Stücks kommen in eine Mappe.

**Eingezeichnetes** (Stift, Textmarker, Texte, Linien) kommt mit, soweit Cantoro es lesen kann. Du änderst es danach wie selbst Gezeichnetes. MobileSheets beschreibt sein Format nicht: Manche Stempel und Formen fehlen deshalb, am Ende steht, wie viele. Hast du die Stücke früher schon übernommen, lies die Sicherung einfach noch einmal ein. Dann kommt nur das Fehlende dazu. Versteht Cantoro eine Sicherung nicht, erklärt es den Weg über den Ordner.`],
    ['Senden und empfangen', `Ein Stück, mehrere, eine Setliste oder eine ganze Sammlung verschickst du über ⋯ → **Senden**:

- direkt an ein anderes Gerät mit Cantoro,
- mit einer App wie Quick Share, AirDrop, WhatsApp oder E-Mail,
- als eine Datei mit allem.

Am anderen Gerät: **⋯ → Von einem Gerät empfangen**.`],
    ['Eintragungen an den Chor geben', `Atemzeichen und Dynamik einmal einzeichnen, alle bekommen sie:

1. Stück einzeichnen, dann ⋯ → **Senden**.
2. **Mein Eingezeichnetes als eigene Ebene** einschalten und einen Namen wählen, zum Beispiel Chorleitung.
3. Senden wie gewohnt, auch als Datei über eine App.

Wer das Stück schon hat, wählt beim Empfangen **meins behalten, Eintragungen dazu**. Eigene Notizen bleiben. Sendest du später noch einmal, wird nur deine Ebene erneuert. Was du ausgeblendet hast, geht nicht mit. Die Ebene lässt sich unter **Ebenen** ausblenden.`],
    ['Tablets, Pedal und Keyboard einrichten', 'Oben in den Dateien im Menü **⋯** unter **Geräte**: **Tablets verbinden** (zwei nebeneinander wie ein Buch, oder alle zeigen dieselbe Seite), **Fußpedal und Tasten**, **MIDI-Keyboard**.'],
    ['PDFs zusammenfügen und teilen', `- **Zusammenfügen**: mehrere Dateien auswählen → **Zusammenfügen**, oder **⋯ → Ein Stück aus mehreren Dateien**.
- **Teilen**: Ein Liederbuch öffnen, **Mehr → In einzelne Stücke teilen**. Grundlage sind die Lesezeichen.
- **Liederbuch behalten**: Lesezeichen → **Inhaltsverzeichnis eintippen**. Danach steht jedes Lied einzeln in den Dateien.`],
    ['Freie Noten suchen', 'Unter **Neu → Freie Noten suchen** durchsuchst du die Sammlung IMSLP. Werk antippen, Ausgabe wählen: imslp.org öffnet sich, dort bestätigst du die Bedingungen und lädst das PDF. Zurück in Cantoro erscheint **PDF geladen?** Ein Tippen auf **Öffnen** zeigt die Noten, Titel und Komponist stehen schon dabei. In der Android-App kannst du das fertige PDF auch gleich aus der Download-Meldung mit Cantoro öffnen. Dafür brauchst du Internet.'],
  ] },
  { id: 'sing', ico: 'mic', name: 'Noten anzeigen & Aufführen', sub: 'Blatt zeigen, blättern, Töne, Auftritt', tab: 'sing', items: [
    ['Ein Stück zeigen', `Tippe in den Dateien auf ein Stück. Du siehst nur das Blatt.

- **Rand antippen oder wischen**: blättern.
- **In die Mitte tippen**: Übersicht zum Blättern und Springen holen oder wegnehmen.
- **Stift auf das Blatt oder mit zwei Fingern tippen**: Einzeichnen öffnen.
- **✕, Zurück oder Esc**: zurück zu den Dateien.

Nach dem Öffnen bereitet die App alle Seiten im Hintergrund vor. Öffne ein langes PDF vor einem Auftritt deshalb eine halbe Minute früher. Wird die App mitten im Stück beendet, startet sie wieder auf derselben Seite.`, ['Noten öffnen', 'sing']],
    ['Ansicht einstellen', `Unter **Ansicht** wählst du:

- untereinander rollen, Seite für Seite, halbe Seiten oder zwei Seiten nebeneinander,
- **Im Querformat zwei Seiten**: Drehst du ein Tablet oder nutzt einen PC, stehen von selbst zwei Seiten nebeneinander. Das ist von Anfang an eingeschaltet,
- Papier weiß, warm oder dunkel für die Bühne,
- Ränder: Sie werden von selbst abgeschnitten, auch Flecken, Schatten und Fußzeilen am Rand. Passt es einmal nicht, wähle **Ränder → Von Hand** oder **Ganze Seiten zeigen**,
- einen Scan aufhellen,
- Seiten ordnen, drehen, einfügen und entfernen.

**Halbe Seiten**: Oben steht schon die nächste Zeile, unten noch der Rest dieser Seite. So liest du beim Umblättern weiter.`],
    ['Noten formatieren', 'Bei Stücken aus Notendateien (MusicXML, MuseScore, capella) und erkannten Noten steht oben **Format**: Notengröße, Takte je Zeile, Zeilen je Seite, Abstände, Liedtextgröße, Taktzahlen, Stimmennamen und pausierende Stimmen. Das Blatt ändert sich sofort. Als Papierseite und für den Bildschirm merkt sich die App eigene Werte. Alles Weitere (Papier, Ränder, Fußzeile) steht unter **Alle Einstellungen**.'],
    ['Anfangstöne', '**Töne** gibt für jede Stimme den ersten Ton an, nacheinander oder als Akkord, ab jedem Takt. Bei PDFs trägst du die Töne einmal ein, dann sind sie gespeichert.'],
    ['Meine Stimme', 'Bei spielbaren Noten hebst du deine Stimme farbig hervor oder zeigst nur sie. Das Stück lässt sich höher oder tiefer setzen.'],
    ['Mitlaufen und automatisch blättern', `Das Metronom dort zählt ein oder läuft durch. Bei **Schlag** wählst du, ob du es hörst, nur siehst oder (Handy und Tablet, nicht iPhone und iPad) nur spürst.

**Mitlaufen** markiert den klingenden Takt und blättert von selbst. Die Begleitung kommt aus den Noten, auch ohne deine Stimme.

Bei PDFs blättert die App nach Zeit, zu einer Tonspur oder so, wie du es ihr einmal vorgemacht hast (Zeiten lernen).`],
    ['Metronom einstellen', `Das Metronom in Noten hat ein eigenes Fenster: Knopf **Metronom** lange drücken (am PC rechte Maustaste), die laufenden Punkte antippen oder unter **Mitlaufen** auf **Einstellen …**.

- **Tempo** mit Regler, Zahl oder durch Tippen, **Takt** mit 1 bis 12 Schlägen und Unterteilung
- **Betonung**: jeder Schlag betont, normal oder stumm
- **Schlag**: hören, vibrieren oder nur sehen, dazu vier Klänge und die Lautstärke
- **Hört auf** nach einigen Takten oder läuft durch
- **Schneller werden** und **Stumme Takte** zum Üben

Alles bleibt beim Stück gespeichert. **Für alle Stücke so** übernimmt es überall, nur Tempo und Takt nicht.`],
    ['Mikrofon hört mit', `Cantoro hört zu und findet die Stelle, an der ihr gerade seid. Der Takt wird markiert und die Seite blättert kurz vor dem Ende um, ganz ohne festes Tempo.

1. Stück mit spielbaren Noten öffnen. Ein PDF schickst du vorher an **Noten erkennen**.
2. Singst du allein, wähle unter **Mehr → Meine Stimme** deine Stimme.
3. **Mitlaufen** öffnen, **Mikrofon: hört mit** einschalten, ▶ antippen und singen.

Cantoro folgt den Tönen, nicht den Wörtern. Hat es sich verlaufen, blättere selbst: Es hört dann auf dieser Seite weiter. Probiere es in der Probe aus, bevor du dich im Konzert darauf verlässt. Der Ton wird nicht gespeichert und nicht verschickt.`],
    ['Lesezeichen und verlinkte Knöpfe', 'Unter **Lesezeichen** merkst du dir Stellen. **Knopf, der zu einer Stelle springt** setzt einen Knopf auf das Blatt, der dich mit einem Tipp zum Ziel bringt, zum Beispiel für Wiederholungen, D. S. und Coda. Am Ziel steht auf Wunsch ein Knopf zurück. Lange drücken: verschieben, neues Ziel, Aufschrift, Farbe, löschen. Unter **Mehr → Knöpfe auf dem Blatt** gibt es außerdem Aktions-Knöpfe, etwa für Metronom, einen Ton oder ein anderes Stück. Bringt ein PDF eigene Lesezeichen mit, kannst du sie übernehmen. Hat ein Stück mehrere Teile mit eigenem Titel, etwa ein Requiem, stehen sie von selbst oben in der Liste. Fehlt einer: im Editor den Takt wählen, dann **Takt → Takte … → Neuer Teil mit eigenem Titel**.'],
    ['Aufführmodus', `**Aufführen** sperrt alles außer dem Blättern. Unten rechts wartet eine kleine Schnellwahl: Mitlaufen, Anfangstöne, Metronom, nächstes Stück. So verstellst du im Konzert nichts aus Versehen.`],
    ['Fußpedal', `1. Pedal in den Bluetooth-Einstellungen des Geräts verbinden.
2. In Noten **Mehr → Bluetooth-Pedal** öffnen.
3. Einmal treten. Die App zeigt, was ankommt.
4. Mit einem Tipp belegen: vor, zurück oder etwas anderes.

Die meisten Pedale funktionieren sofort.`],
    ['Zwei Tablets oder mehrere Geräte', `**Mehr → Zwei Tablets als Buch, Geräte verbinden**: Links steht die linke Seite, rechts die rechte. Blättern geht auf beiden. Oder ein Gerät öffnet und blättert, und alle anderen folgen.`],
    ['Kleines Klavier', 'Der Knopf **Klavier** legt eine kleine Klaviatur auf das Blatt. Du ziehst sie, wohin du willst, und machst sie beliebig groß, mit einer oder zwei Oktaven. Du kannst mehrere Tasten zugleich drücken. Mit **Halten** klingen angetippte Töne weiter, so entsteht auch mit einem Finger ein Akkord. Das geht auch beim Üben.'],
    ['Seite einrichten', '**Ansicht → Seite einrichten**: Takte je Zeile, Zeilen je Seite, Notengröße, Abstände, Ränder und Papier für dieses Stück, ohne ein PDF zu machen. Das geht mit Noten (MusicXML, capella, erkannte Stücke), nicht mit PDFs. Eingezeichnetes wandert mit.'],
    ['Fingertipps festlegen', '**Mehr → Fingertipps, Stift und Ecken**: Hier wählst du, was ein kurzer Tipp mit **2, 3 oder 4 Fingern** tut, zum Beispiel einzeichnen, Metronom, Anfangstöne, Nachtansicht oder nächstes Stück. Darunter stellst du ein, was sie **beim Einzeichnen** tun: Stift ↔ Radierer, Stift ↔ Marker, Rückgängig oder Wiederholen. Auch die Ecken im Vollbild kannst du belegen. Manche Tablets nutzen 3 oder 4 Finger selbst (Bildschirmfoto, App wechseln). Das schaltest du in den Einstellungen des Geräts ab.'],
    ['Transponieren', 'Mit **Mehr → Transponieren** wählst du die Tonart, die dir liegt. Üben zeigt und spielt dann dieselbe Tonart. Die Datei selbst bleibt, wie sie ist. Dauerhaft änderst du die Tonart im Notensatz über den Knopf mit der Tonart. Bei PDFs geht es erst nach **Noten erkennen**.'],
    ['Als PDF speichern und drucken', `**Mehr → Als PDF speichern** öffnet eine Vorschau mit allen Seiteneinstellungen: Papier, Takte je Zeile, Zeilen je Seite, Notengröße, Abstände, Ränder, Titel und mehr. Unter **Inhalt** wählst du die ganze Partitur, eine Stimme oder alle Stimmen einzeln. **Ziel** ist das Gerät, deine Dateien oder beides.

Denselben Weg gibt es in **Üben** (Übe-Optionen und Größen-Menü) und in den Dateien unter **⋯**. Die Einstellungen bleiben beim Stück. Mit **+ Vorlage** merkst du sie dir für andere Stücke.

Hast du etwas eingezeichnet, kommt es mit **PDF mit Eingezeichnetem** aufs Papier. Bei PDFs und Bildern heißt der Eintrag **Drucken und PDF**.`],
  ] },
  { id: 'pen', ico: 'pen', name: 'Einzeichnen & Stift', sub: 'Stift, Marker, Radierer, Zeichen, Ebenen', tab: 'sing', items: [
    ['Loslegen', `In Noten auf **Einzeichnen** tippen, den Stift aufsetzen oder mit zwei Fingern tippen. **Fertig** schließt die Werkzeuge. Solange du mit dem Stift schreibst, malen Finger und Handballen nicht mit.`, ['Noten öffnen', 'sing']],
    ['Werkzeuge', `- **Bewegen**: nur blättern und verschieben
- **Stift** und **Marker**. Der Marker färbt nur das Papier, Noten und Text bleiben schwarz
- **Zeichen**: Atemzeichen, Fermate, p bis ff, cresc., Fingersatz und viele mehr, auch eigene
- **Form**: Linie, Pfeil, Kasten, Kreis, Gabeln, abdecken, Ausschnitt kopieren
- **Text**
- **Radierer**
- **Auswahl**: Eingezeichnetes verschieben, ändern, löschen

**Tippe ein Werkzeug noch einmal an**, dann öffnen sich seine Einstellungen: Stärke, Deckkraft, Linie, Schrift. Jedes Werkzeug merkt sich Farbe und Größe. Der Stern ☆ legt es als Favorit ab.`],
    ['Radieren', `Der Kreis zeigt, wie weit der Radierer reicht. In seinen Einstellungen wählst du ganze Striche oder nur die Stelle.

Schneller geht es mit dem Stift:

- **S Pen**: Taste halten: Der Radierer erscheint sofort, dann über das Blatt fahren. Kurz drücken wechselt zwischen Stift und Radierer.
- **Stifte mit Radierer-Ende**: umdrehen.
- **Alle Stifte**: zweimal kurz tippen wechselt.
- **Mit drei Fingern** kurz tippen wechselt ebenfalls zwischen Stift und Radierer. Nimm den Stift dabei vom Blatt.
- **Apple Pencil**: den Radierer-Knopf mit dem Finger halten, solange du radierst.`],
    ['Fester drücken, dicker schreiben', 'S Pen und Apple Pencil melden den Druck. Abschalten: Noten → **Mehr** → **Fingertipps, Stift und Ecken**.'],
    ['Ebenen', 'Lege je Dirigent, Konzert oder Stimme eine eigene Ebene an. Ausgeblendetes bleibt gespeichert.'],
    ['Was gespeichert wird', 'Eingezeichnetes liegt getrennt von den Noten. Die Datei bleibt unverändert, und die Striche sitzen bei jedem Zoom an ihrer Stelle. Sie wandern mit in Sicherung und Abgleich.'],
  ] },
  { id: 'set', ico: 'list', name: 'Setlisten', sub: 'Konzert, Probe, Gottesdienst', items: [
    ['Setliste anlegen', `1. Dateien → **Setlisten** → neue Setliste.
2. Stücke hinzufügen, auch mehrere auf einmal.
3. In die richtige Reihenfolge ziehen. Notizen und Pausen kommen dazwischen.

Du siehst die Gesamtdauer und kannst sortieren, mischen und die Liste als Text teilen.`, ['Dateien öffnen', 'files']],
    ['Probenplan', `Dateien → Setlisten → **Neuer Probenplan**: Tag, Beginn und Ort eingeben, dann Stücke und andere Punkte (Ansagen, Pause) aufnehmen.

- **Antippen** einer Zeile: Takte von bis, Minuten und eine Notiz. Daraus rechnet die App die Uhrzeiten.
- **Teilen**: als Text für WhatsApp oder E-Mail, oder mit allen Noten an andere mit Cantoro. Ein neu gesendeter Plan ersetzt den alten.
- **Start** öffnet das erste Stück gleich bei seinem Takt. Bei einem PDF gibst du dafür die Seite an.
- Über **⋯** an der Zeile übst du genau diese Takte.`, ['Dateien öffnen', 'files']],
    ['Aus der Setliste singen', 'Am Ende eines Stücks geht es gleich mit dem nächsten weiter. Die Nachbarstücke sind schon geladen, deshalb gibt es kein leeres Blatt.'],
    ['Notenheft drucken', 'Eine Setliste oder mehrere ausgewählte Stücke werden **ein PDF** mit Inhaltsverzeichnis und Seitenzahlen.'],
    ['Noten fehlen noch', 'Mit **⋯ → Platzhalter** (oben in den Dateien) hältst du den Platz in der Setliste frei. Kommt die Datei später dazu, bleibt alles an seiner Stelle.'],
  ] },
  { id: 'ueben', ico: 'play', name: 'Üben', sub: 'Anhören, Tempo, Stimmen, Schleife', tab: 'score', items: [
    ['Abspielen', `In **Einfach** schwebt unten über den Noten eine kleine Leiste: Takt zurück, Start, Takt vor, Tempo, Anfangston, Vollbild und die Stelle im Stück. Du kannst sie am Griff verschieben. In **Profi** stehen die Knöpfe fest oben. **Tippe in die Noten**, um an eine Stelle zu springen. Am PC: \`Leertaste\` startet und hält an.

Der Knopf daneben gibt den Anfangston an.`, ['Üben öffnen', 'score']],
    ['Dirigieren', `**Üben → Dirigieren** legt eine Schlagfläche unter die Noten.

1. Tippe auf die Fläche: Das ist dein Vorschlag, er gibt das Tempo.
2. Mit dem nächsten Tippen beginnt die Musik. Jedes Tippen ist ein Schlag.
3. Schlägst du schneller oder langsamer, folgen alle. Wartest du, halten sie den Ton (Fermate).

Oben auf der Fläche heißt laut, unten leise. Es geht auch mit der Leertaste, einem Fußpedal, einem MIDI-Klavier oder MIDI-Pads. Rechts oben stellst du ein, ob du jeden Schlag, doppelt oder halb so oft schlägst.`, ['Üben öffnen', 'score']],
    ['Einfach oder Profi', `**Einfach** hat fertige Übungsarten zum Antippen:

- **Anhören**: Alles spielt, du hörst zu.
- **Meine Stimme lernen**: Deine Stimme laut, der Rest leise.
- **Mitsingen**: Deine Stimme führt laut, die anderen spielen leise. Cantoro hört dir zu.
- **Ohne Hilfe singen**: Nur die anderen Stimmen spielen.
- **Schwere Stelle**: kurze Schleife, die von selbst schneller wird.
- **Dirigieren**: Du schlägst den Takt, alle folgen dir.
- **Am Klavier: Ton für Ton**: Die Noten warten auf deine Taste.
- **Am Klavier: Im Takt**: Du spielst mit, Treffer werden gezählt.

Was zum Stück passt, steht oben. Im Einsteiger-Modus siehst du nur drei Arten.

**Profi** zeigt alle Einstellungen, geordnet in acht Zeilen: Singen, Meine Stimmen, Einzählen, Schleife, Klang, Begleitung, Tonart und Speichern. Rechts steht, was gerade eingestellt ist. Eine Zeile antippen klappt sie auf. Unter **Singen** wählst du Aus, Mitsingen oder Ohne Hilfe. Tempo und Schleife bleiben dabei, wie du sie eingestellt hast.`],
    ['Übe-Plan', `Was beim Mitsingen oder Mitspielen nicht geklappt hat, merkt sich die App und schlägt es am nächsten Tag wieder vor. Klappt es dann, kommt die Stelle nach 3, 7, 14 und 30 Tagen noch einmal, bis sie sitzt. Klappt es nicht, kommt sie morgen wieder.

- **Was heute dran ist**, steht in den Dateien oben im **Verlauf** und unter **Mehr → Training**.
- **Selbst merken** (Profi): Schleife einstellen, dann **Schleife → Stelle merken**.
- **Übe-Plan …** in den Übe-Optionen zeigt alle Stellen. Dort schaltest du das Merken auch aus.`, ['Üben öffnen', 'score']],
    ['Tempo', 'Tippe auf das Tempo und stelle es in Prozent oder in Schlägen pro Minute (BPM) ein. **Smart-Tempo** (Profi) wird nach einem sauberen Durchlauf schneller und nach vielen Fehlern langsamer.'],
    ['Tempowechsel im Stück', 'Tippe beim Üben auf das Tempo. Unter **Tempo im Stück** stehen alle Wechsel. Springe zu einem Takt und wähle **Ab Takt …**, dann gib die Schläge pro Minute ein. **Wie in den Noten** nimmt deine Wechsel wieder zurück. Im Notensatz findest du die Liste unter **Takt → Wechsel**, bei der Prüfung nach dem Erkennen über die Taktart → **Tempo …**'],
    ['Stimmen lauter, leiser, stumm', `Unter der Leiste steht ein Knopf je Stimme. Antippen schaltet sie an oder aus, doppelt tippen spielt nur diese Stimme. **Lautstärke** daneben regelt jede Stimme einzeln.`],
    ['Schleife', `1. An die Anfangsstelle springen, im Profi-Teil **A** tippen.
2. An die Endstelle springen, **B** tippen.
3. **Schleife an** einschalten.

„+% je Durchlauf“ macht jede Runde etwas schneller. Am PC geht auch ein Rechtsklick auf den Takt.`],
    ['Klingt es zu gerade oder zu bewegt?', `Der Player spielt Dynamik, Bögen, Betonungen, Triller, rit. und Fermaten. Unter **Profi → Klang** stellst du ein:

- **Lebendigkeit**: von „exakt“ bis stark gestaltet
- **Betonung**: nach Taktart, auf 2 und 4, nur auf der 1 oder keine

Mit Metronom und beim Mitspielen bleibt das Tempo gerade.`],
    ['Begleitung und lange Pausen', '**Rest begleiten** oder die Auto-Begleitung spielt nach Akkordsymbolen oder Generalbass mit. Schweigt deine Stimme lange, erscheint **Pause überspringen**. Auf Wunsch geht das automatisch.'],
    ['Wie ein Orchester klingen', `**Lautstärke → Klang je Stimme** gibt jeder Stimme ein eigenes Instrument. Oben stehen fertige Besetzungen: **Streicher**, **Holzbläser**, **Blechbläser**, **Orchester**, **Chor** oder **Nach dem Namen** (Violine klingt nach Violine). Danach kannst du jede Stimme einzeln ändern und mit dem Pfeil anhören.

- **Im Raum verteilen** setzt jede Stimme an ihren Platz, wie auf der Bühne. Mit Kopfhörern hörst du es am besten.
- „pizz.“, „arco“, „con sord.“, „senza sord.“, „sul pont.“, „sul tasto“, „gestopft“ und Tremolo (drei Striche am Hals) in den Noten klingen von selbst so.
- **Raum**: Probenraum, Konzertsaal, Kirche oder Dom. „Wie eingestellt“ nimmt den Raum aus **Einstellungen → Klang**; wie stark er klingt, regelt dort „Hall“.
- Im Notensatz heißt es **Stück → Klang der Stimmen**. Dort gehört die Wahl zum Stück und wird mitgespeichert.
- Eigene SoundFonts (Einstellungen → Klang) stehen auch in der Auswahl.`],
    ['Größe und Seitenformat', 'Unten stellst du Größe, Seitenbreite, Takte je Zeile und Zeilen je Seite ein. Mit zwei Fingern zoomst du jederzeit. **Pausierende Stimmen ausblenden** lässt Stimmen weg, die eine ganze Zeile lang Pause haben; sobald sie wieder singen, sind sie da. Beim ersten Öffnen fragt Cantoro danach. Zeilen zum Klatschen stehen immer nur dort, wo geklatscht wird. Dort gibt es auch Notennamen in den Köpfen und farbige Noten.'],
    ['Sprungknöpfe', 'Bei D. C., D. S., Coda, Fine und Segno steht ein kleiner Knopf im Blatt, der zum richtigen Takt springt und wieder zurück. Das geht in Üben und im Bereich Noten. Abschalten: Einstellungen → **Sprungknöpfe in den Noten**.'],
    ['Vollbild', 'Das Vollbild zeigt nur Noten und Klavier. Die kleine Leiste mit den Knöpfen verschiebst du mit dem Finger. Zurück geht es mit ✕ oder `Esc`.'],
    ['Als Audio mitnehmen', 'Unter Profi → Speichern → **Als Audio speichern** entstehen MP3 oder WAV: das ganze Stück oder je Stimme eine Datei, zum Beispiel „Alt laut, Rest leise“. Gut für den Chor.'],
  ] },
  { id: 'mit', ico: 'mic', name: 'Mitsingen', sub: 'Cantoro hört zu und gibt Rückmeldung', tab: 'score', items: [
    ['So geht es', `1. Stück in **Üben** öffnen und unter „Meine Stimme“ deine Stimme wählen.
2. **Mitsingen** oder **Ohne Hilfe singen** antippen.
3. Das Mikrofon erlauben, wenn der Browser fragt.
4. Start drücken und singen.

Cantoro spielt über den Lautsprecher, hört gleichzeitig zu und zieht den eigenen Ton ab. In den ersten Sekunden lernt es deinen Lautsprecher kennen; unsichere Töne zählen dann nicht. Solange das Mikrofon zuhört, klingt alles in Mono, damit das sicher geht. Mit Kopfhörern ist die Erkennung am sichersten.`, ['Üben öffnen', 'score']],
    ['Zu mehreren singen', `Bei „Meine Stimme“ **Mehrere zusammen …** wählen und bis zu vier Stimmen ankreuzen. Alle singen in dasselbe Mikrofon. Cantoro sucht im Klang nach jedem erwarteten Ton und zeigt am Ende für jede Stimme ein eigenes Ergebnis.

- Cantoro hört, ob ein Ton da ist und stimmt, aber nicht, **wer** ihn singt.
- Liegt eine Stimme genau in den Obertönen einer anderen, zum Beispiel eine Oktave darüber, ist sie nicht einzeln zu hören. Solche Töne zählen nicht.
- Stellt euch gleich weit vom Gerät auf. Am besten geht es mit Kopfhörern oder leisem Lautsprecher.`],
    ['Tonspur und Text', 'Über den Noten läuft eine Spur mit: Balken zeigen, was kommt, die Linie zeigt deine Stimme. Darunter steht der **Liedtext**, jede Silbe unter ihrem Ton. Hat das Lied mehrere Strophen, wählst du sie oben rechts in der Spur.'],
    ['Rückmeldung', `Jede Note wird bewertet: getroffen, zu hoch, zu tief, anderer Ton oder nicht gehört. Am Ende siehst du das Ergebnis und kannst die schwerste Stelle gleich üben.

**Genauigkeit** hat fünf Stufen von Anfänger (ungefähr genügt) bis Profi (fast genau).`],
    ['Es wird nichts gehört', `- Näher ans Mikrofon gehen, Lautsprecher leiser stellen.
- Prüfen, ob der Browser das Mikrofon erlaubt (Schloss-Zeichen neben der Adresse).
- Singst du eine Oktave höher oder tiefer: Profi → **Andere Oktave zählt auch**.
- Keine andere App darf das Mikrofon gerade benutzen.
- iPhone und iPad: Hilft das nicht, die App einmal ganz schließen und neu öffnen.`],
  ] },
  { id: 'piano', ico: 'piano', name: 'Klavier', sub: 'Tasten, PC-Tastatur, MIDI, Noten darüber', tab: 'play', items: [
    ['Spielen', `Mit Fingern, Maus, PC-Tastatur oder MIDI-Klavier. In der Leiste über den Tasten stehen Oktave, Tastengröße, Schieben, Metronom und Pedal. Tippst du weiter unten auf die Taste, wird der Ton lauter (abschaltbar).

Der Vollbild-Knopf in der Leiste zeigt nur die Klaviatur, am Handy hochkant mit zwei Reihen. ✕ führt zurück. Unter Einstellungen kannst du festlegen, dass „Klavier“ immer im Vollbild aufgeht.`, ['Klavier öffnen', 'play']],
    ['Noten über den Tasten', 'Der Knopf **Noten** öffnet ein Stück aus deinen Dateien über den Tasten. Das Blatt läuft mit deinem Spiel mit oder im eingestellten Tempo.'],
    ['PC-Tastatur', `Die untere Reihe (\`Y\` \`X\` \`C\` \`V\` …) und die obere (\`Q\` \`W\` \`E\` \`R\` …) liegen wie zwei Klaviaturen, die Reihen dazwischen sind die schwarzen Tasten.

Viele Tastaturen melden nur wenige Tasten gleichzeitig. Das liegt an der Tastatur, nicht an der App. Einstellungen → Tastatur → **Testen** zeigt, wie viele es bei dir sind. Dort gibt es auch Belegungen, mit denen zehn Töne eher gelingen.`, ['Belegung zeigen', 'keys']],
    ['MIDI-Klavier anschließen', `1. Klavier per USB oder Bluetooth verbinden.
2. Einstellungen → MIDI-Keyboard → **Verbinden**.
3. Die Frage des Browsers erlauben.

Klingt alles doppelt, schalte „Klang aus Cantoro“ aus. Safari auf iPhone und iPad unterstützt MIDI nicht.`],
    ['Klang und Stimmung', 'Unter Einstellungen → **Klang** wählst du das Instrument und lädst eigene SoundFonts. Unter **Stimmung** stellst du den Kammerton (415 bis 466 Hz) und alte Stimmungen ein.', ['Einstellungen', 'settings']],
  ] },
  { id: 'edit', ico: 'music', name: 'Notensatz: Noten schreiben', sub: 'Eingeben, ändern, auswählen', tab: 'edit', items: [
    ['Neues Stück', `**Editor → Notensatz**, dann das **+** bei den Tabs. Wähle eine Vorlage (Chor, Klavier, Lied …), Tonart und Taktart. Gespeichert wird von selbst. Mit **Speichern** kommt das Stück in deine Dateien. Ein Punkt am Tab zeigt, was dort noch nicht gespeichert ist.`, ['Notensatz öffnen', 'edit']],
    ['Noten eingeben', `1. Den Takt oder eine Pause antippen.
2. Den Notenwert wählen.
3. Den Ton spielen oder schreiben.

Das geht mit:

- **Klaviatur** am Bildschirm oder MIDI-Klavier,
- **PC-Tastatur**: \`C\` \`D\` \`E\` \`F\` \`G\` \`A\` \`H\`, Werte mit \`1\` bis \`7\`, Pause mit \`0\`. Ist das Klavier unten aufgeklappt, liegt die Tastatur wie ein Klavier,
- **Stift**: Der Tipp auf die Linie setzt die Note, langes Drücken greift sie,
- **Radieren**: Radierer in der Stiftleiste, die Taste am S Pen halten oder den Stift umdrehen und über die Noten fahren. Sie werden blass und verschwinden, wenn du loslässt,
- **Einsingen, Einspielen, Audiodatei** unter **Eingabe**.

Neue Noten füllen nur die Pausen im aktiven Takt. Ist er voll, blinkt er, und nichts wird verschoben.`],
    ['Noten ändern', `- **Tonhöhe**: Note ziehen, oder \`↑\` \`↓\`, mit \`Strg\` eine Oktave.
- **Wert**: Note wählen, neuen Wert antippen. Kürzer lässt Pausen stehen, länger nimmt Platz dahinter. Die Takte bleiben heil.
- **Löschen**: Aus der Note wird eine Pause.
- **Schnell ändern**: Rechtsklick oder langes Drücken öffnet ein kleines Fenster mit allem auf einmal.
- **Zurück**: \`Strg\` + \`Z\` oder der Pfeil oben.`],
    ['Einzelne Töne und mehrere Noten', `- Akkord antippen, dann noch einmal auf einen Kopf tippen: nur dieser Ton.
- **Mehrere** oder \`Strg\` + Klick: Noten dazu wählen.
- Über freie Fläche ziehen: alles im Rahmen.

Die Leiste zur Auswahl verschiebt, verdoppelt, halbiert, spiegelt und löscht alles gemeinsam.`],
    ['Akkorde, Stimmen, Triolen', `- **Akkord**: Akkord-Modus einschalten (\`N\`) oder mit \`Shift\` einen Ton dazusetzen.
- **Stimmen**: bis zu vier je Zeile, unten wählbar. Das Lautsprecher-Zeichen schaltet stumm.
- **Triole**: Knopf **3** oder \`Strg\` + \`3\`. Quintolen und andere: \`Strg\` + \`5\`, \`6\`, \`7\` oder unter **Mehr**.`],
    ['Vorschläge und Assistent', 'Die Zeile bei den Stimmen schlägt passende Töne und Akkorde vor. Antippen übernimmt. Der **Assistent** hat eine Kachel für jede Aufgabe: Akkorde, zweite Stimme, Begleitung, Chorsatz, Klavierauszug, Rhythmus und Prüfen. Du hörst alles erst an und kannst es zurücknehmen.'],
    ['Rhythmus ändern', 'Wähle Noten oder einen Takt und öffne im **Assistenten** den **Rhythmus**. Die Töne bleiben, die Notenwerte kommen aus einem Muster, aus einer anderen Zeile oder du klopfst sie. Über die Leiste **Auswahl** fügst du aus einer Kopie auch nur den Rhythmus, die Töne, den Text oder die Zeichen ein.'],
    ['Lange Stücke', 'Der Notensatz zeigt das ganze Stück. Ist es für dein Gerät zu lang, zeichnet er einen Teil; **Weiter** am Ende des Blatts zeigt die nächsten Takte. Mit **Ansicht → Ausschnitt** zeichnet er immer nur einige Takte, mit einer kleinen Leiste zum Weitergehen.'],
  ] },
  { id: 'edit2', ico: 'text', name: 'Notensatz: Zeichen, Text, Ausgabe', sub: 'Vortrag, Liedtext, Takte, Drucken', tab: 'edit', items: [
    ['Sechs Reiter', `- **Stück**: neu, öffnen, speichern, Versionen, exportieren, Titel, Instrumente, Klang
- **Noten**: Werte, Pausen, Vorzeichen, Bögen
- **Vortrag**: Dynamik, Gabeln, Artikulation, Verzierungen, Pedal
- **Text**: Liedtext, Akkordsymbole, Ausdruck
- **Takt**: Tonart, Taktart, Tempo, Schlüssel, Wiederholungen, Sprünge, Takte
- **Ansicht**: Seiten oder endlos, Takte je Zeile, Notennamen, Farben, Übersicht, Tour

Die Leiste **Auswahl** am Rand hat alles, was du mit ausgewählten Noten tun kannst: verschieben, höher und tiefer, kopieren, umformen. Der Knopf mit den zwei Pfeilen setzt sie auf die andere Seite. Am Handy erscheint sie unten, sobald etwas ausgewählt ist. Läuft das Stück, kannst du frei blättern, **Zum Cursor** bringt dich zurück. Die **Größe** stellst du unten rechts ein, wie in Üben.

Am PC liegen alle Werkzeuge in einem **Menüband** über dem Blatt, wie in Word: oben die Reiter, darunter alles auf einen Blick. Umschalten mit dem Knopf ganz rechts neben **Speichern**.

Der **Pfeil** neben den Reitern zeigt alle Werkzeuge auf einmal, mit Überschriften. Am Handy und Tablet zeigt langes Drücken, was ein Knopf tut.`, ['Notensatz öffnen', 'edit']],
    ['Im Blatt ändern: Doppelklick', `Doppelklick (am Tablet und Handy zweimal kurz tippen) auf das, was du ändern willst:
- **Titel, Untertitel, Komponist, Textdichter, Name der Stimme, Tempo, Studierzeichen**: ein Feld geht an Ort und Stelle auf. Steht oben noch nichts, legt der Doppelklick es an.
- **Silbe** oder die Stelle unter einer Note: Liedtext schreiben.
- **Note**: das kleine Fenster „Note ändern“.
- **Dynamik, Schlüssel, Tonart, Taktart**: Auswahl.
- **Über dem System**: Akkord, Text, Tempo oder Studierzeichen einfügen.
- **Leere Stelle im Takt**: ganzer Takt dieser Zeile, noch einmal: in allen Zeilen.`],
    ['Liedtext', `Doppelklick unter eine Note, \`L\` oder **Text → Im Blatt schreiben**. Dann tippst du Silbe für Silbe: \`Tab\` oder Leertaste geht zur nächsten Note, der Bindestrich trennt Silben, Pfeil auf und ab wechselt die Strophe, \`Enter\` beendet. Ein ganzer Text lässt sich auch auf einmal einfügen.

Steht der Text nur bei einer von zwei Stimmen, die zusammen singen: Rechtsklick oder langes Drücken auf eine Note, dann **Text & Verzierung → Text in Stimmen ohne Text übernehmen**.`],
    ['Zwei Stimmen einer Zeile trennen', `In Chornoten stehen Sopran und Alt oft in einer Zeile. **Stück → Stimmen auf Zeilen verteilen** gibt jeder Stimme eine eigene. Du entscheidest für jede Zeile einzeln und kannst die Namen gleich ändern.

- Steht im Blatt nur eine Stimme, singen beide dasselbe. Der Schalter im Fenster macht daraus Pausen für die untere Stimme. Gedruckte Pausen bleiben Pausen.
- Liedtext und Dynamik, die nur einmal gedruckt sind, bekommen beide.
- **Mit der Zeile darunter zusammen** macht aus zwei Zeilen wieder eine.
- Das Klavier bleibt immer zusammen. Danach kannst du in **Üben** jede Stimme einzeln hören, stummschalten und mitsingen.`],
    ['Takte, Tonart, Wiederholungen', 'Im Reiter **Takt** änderst du Tonart, Taktart und Tempo ab jeder Stelle. Hier stehen auch Auftakt, Wiederholungen, Klammern, D. C. und D. S., Umbrüche und Takte einfügen oder löschen.'],
    ['Schlagzeug schreiben', `Neues Stück „Schlagzeug“, „Band“ oder „Rhythmus auf einer Linie“ wählen. Unter dem Blatt steht der Takt als Raster: Ein Feld antippen setzt einen Schlag, noch einmal nimmt ihn weg.

- **Rhythmus …** füllt den Takt mit einem fertigen Rhythmus, **Fill …** macht aus dem Taktende ein Fill. Hat der nächste Takt schon Noten, beginnt er danach mit einem Becken.
- **Normal** ist die Schlagart: betont, leise (Ghost Note, Kopf in Klammern), Wirbel, Flam oder Drag. Sie gilt für die nächsten Felder, die du antippst. Eine Betonung gilt für alles, was die Hände zugleich schlagen.
- **Raster** lässt sich auf **Schlagzeug-Bild** umstellen: Dann schreibst du, indem du auf die Trommeln tippst.
- **Mehr → Takt weiter kopieren** füllt die folgenden Takte, auf Wunsch mit einem Fill in jedem 2., 4. oder 8. Takt.
- **Mehr → Als eigenen Rhythmus merken** legt den Takt in die Liste der Rhythmen.
- **Mehr → R und L verteilen** schreibt über die ausgewählten Noten, welche Hand schlägt.`, ['Notensatz öffnen', 'edit']],
    ['Oktavklammern (8va, 8vb)', `Stehen Noten auf vielen Hilfslinien, wähle sie aus und tippe im Reiter **Vortrag** auf **8va** (über den Noten) oder **8vb** (darunter). Sie stehen dann eine Oktave tiefer oder höher, klingen aber wie vorher. **15ma** und **15mb** verschieben um zwei Oktaven. Noch einmal antippen entfernt die Klammer.`],
    ['Faulenzer (Takt wiederholen)', `\`%\` oder **Takt → Takte → Faulenzer** schreibt das Zeichen für „Takt davor wiederholen“. Ohne Auswahl kommt es in den nächsten Takt, mehrmals drücken setzt mehrere. Änderst du den Takt davor, spielt der Faulenzer die neuen Noten mit. Noch einmal auf einen gewählten Faulenzer schreibt die Noten wieder aus.`],
    ['PDF und Druck', '**Stück → Exportieren und drucken → PDF und Druck** zeigt eine Vorschau: Takte je Zeile, Zeilen je Seite, Größe, Abstände, Ränder, Titel und Fußzeile. Stehen auf der letzten Seite nur wenige Takte, zeigt Cantoro beim Speichern und Drucken, wie sie noch auf die Seite davor passen: **Zusammenrücken** oder **So lassen**. Der Haken **Wenige Takte der letzten Seite …** macht es bei diesem Stück immer. Vorlagen gibt es zum Beispiel für Großdruck und Chorheft A5. Was nicht passt, wird von selbst kleiner. **Leere Zeilen ausblenden** druckt Stimmen, die eine ganze Zeile lang pausieren, dort nicht mit. Dasselbe gibt es im Notensatz unter **Ansicht → Pausierende Stimmen ausblenden**; die Zeile mit dem Cursor bleibt immer sichtbar.'],
    ['Fußnoten, Copyright, Anmerkung', `Drei Dinge können unter den Noten stehen:

- **Fußnote** zu einer Stelle: im Notensatz die Note wählen, dann **Text → Fußnote …**. An der Note steht eine kleine Zahl, der Text unten auf derselben Seite. Gleicher Text bekommt dieselbe Zahl. Feld leeren entfernt sie.
- **Copyright**: unter **PDF und Druck → Titel, Text und Zahlen**. **© Jahr** setzt Zeichen und Jahr davor. Du wählst: jede Seite, nur die erste, nur die letzte oder gar nicht.
- **Anmerkung unter den Noten** (am selben Ort): zum Beispiel Quelle oder Übersetzung, auf der ersten, der letzten oder jeder Seite.

Unter Noten, die aus einem Bild oder PDF erkannt wurden, steht klein das Cantoro-Zeichen.`],
    ['Herkunft in den Dateien', 'PDF, MusicXML, MIDI, MP3 und andere Dateien tragen in ihren Angaben den Vermerk, dass sie mit Cantoro erstellt wurden. Andere Programme können ihn entfernen.'],
    ['Exportieren', `Alles, was aus der App herausgeht, steht an einer Stelle: **Stück → Exportieren und drucken**. Oben wählst du **PDF und Druck**, **Andere Formate**, **Audio** oder **Einzelstimmen**:

- **PDF**, Partitur oder Einzelstimmen
- **MusicXML** für MuseScore, Sibelius, Dorico und andere
- **MIDI**
- **MP3 oder WAV**, auch als Übe-Dateien je Stimme

Als Ziel wählst du das Gerät, die Dateien von Cantoro oder beides.`],
    ['Frühere Stände', '**Stück → Versionen** zeigt frühere Fassungen des Stücks. Du kannst sie ansehen, vergleichen und zurückholen.'],
  ] },
  { id: 'scan', ico: 'omr', name: 'Noten erkennen', sub: 'Aus Foto oder PDF werden spielbare Noten', tab: 'scan', items: [
    ['So geht es', `1. **Editor → Noten erkennen** öffnen.
2. **Kamera**, **Foto / PDF** oder **Einfügen** (Zwischenablage) wählen.
3. Seiten auswählen, die gelesen werden sollen.
4. Erkennung starten. Du kannst die App solange weiter benutzen.
5. Unsichere Takte prüfen, dann öffnen.

Alles wird auf deinem Gerät gelesen, ohne Internet.`, ['Noten erkennen öffnen', 'scan']],
    ['Gute Vorlagen', `- Am besten: ein PDF aus einem Notenprogramm oder ein Scan mit 300 dpi.
- Beim Foto: Blatt flach, gerade von oben, gleichmäßiges Licht, kein Schatten.
- Die **Automatik** löst aus, sobald das ganze Blatt ruhig und scharf im Bild liegt.
- Ins Bild tippen stellt scharf.

**Handschrift** liest Cantoro mit einem eigenen Netz. Die App merkt von selbst, wenn ein Blatt danach aussieht, und liest es dann ein zweites Mal. Irrt sie sich, stelle **Art der Noten** auf „Gedruckt“ oder „Handschrift“ und tippe noch einmal auf **Noten lesen**. Handschrift ist noch neu und macht viele Fehler, vergleiche die Noten darum mit dem Blatt. Ist ein Blatt gar nicht zu lesen oder das Bild zu klein, sagt die App das. Zum Ansehen und Hineinschreiben legst du es mit **Nur als PDF** in den Dateien ab.`],
    ['Im Hintergrund lesen', 'Tippe beim Lesen auf **Im Hintergrund** oder wechsle einfach den Bereich: Das Lesen läuft weiter, eine kleine Anzeige zeigt, wie weit es ist. Halte sie kurz fest und ziehe sie dann an eine andere Stelle am Rand, wenn sie stört. Ist es fertig, erscheint ein Fenster mit **Prüfen**. Solange im Bereich Noten ein Blatt offen ist, stört nichts; Handys und Tablets machen dann mit dem Lesen Pause. Die App muss dabei geöffnet bleiben. **Android:** Schalte unter **Noten erkennen** ein, dass Cantoro **auch bei anderer App weiterliest**. In der Benachrichtigungsleiste steht dann, wie weit es ist. Das braucht mehr Akku und hält andere Musik an. Beendet Android die App trotzdem, liest sie beim nächsten Mal ab der letzten fertigen Seite weiter.'],
    ['Rhythmuszeilen', 'Zeilen mit nur einer Linie, etwa zum Klatschen, werden mitgelesen und klingen in Üben als Klatschen. Die Prüfung fragt dort nur nach dem Rhythmus, nie nach Tonhöhen.'],
    ['Beim Lesen schon singen', '**Jetzt singen** öffnet das Blatt oder die Fotos sofort im Bereich Noten. Cantoro liest dabei weiter, und die erkannten Noten landen beim selben Stück. Vor dem Lesen heißt der Knopf **Blatt singen**.'],
    ['Prüfen', `Die App zeigt den Ausschnitt vom Blatt und darunter, was sie gelesen hat.

- Stimmt beides überein? **Passt so**.
- Sonst einen Vorschlag antippen oder Noten direkt ändern: Tonhöhe, Wert, Pause, Triole, Bogen, Reihenfolge.
- Gleiche oder sehr ähnliche Stellen werden mitkorrigiert.
- Die **Lupe** oben am Ausschnitt vergrößert die Stelle unter Maus oder Finger.
- Der Ausschnitt passt nicht? Verschiebe ihn mit dem Finger, vergrößere mit zwei Fingern oder dem Mausrad. **So merken** behält ihn für diesen Takt.
- Wurde eine Stimme als zwei gelesen (Hälse nach oben und unten)? Beim Verschieben ordnet Cantoro das selbst. Sonst hilft **Eine Stimme**.
- Eine zweite Stimme darf mitten im Takt aufhören. Nur die erste muss den Takt füllen.

Taktart und Auftakt änderst du auch dort, für einen Takt oder ab hier. Fertige Seiten kannst du schon prüfen, während die nächsten gelesen werden.`],
    ['Schlagzeug und Rhythmus', `Zeilen mit Schlagzeugschlüssel (zwei dicke Striche) liest Cantoro als Schlagzeug: Kreuze sind Becken und Hi-Hat, runde Köpfe Trommeln. Welche Trommel gemeint ist, ergibt sich aus dem Platz in der Zeile. In **Üben** klingen sie wie ein Schlagzeug, und du kannst mitspielen.

Steht kein solcher Schlüssel da, entstehen keine Trommeln. Einzelne Kreuzköpfe in einer Singstimme bleiben gerufene Noten.`],
    ['Blatt ansehen und vergrößern', `Über dem Blatt liegt eine Leiste: links die Seiten, rechts Größe, ganze Breite und Vollbild.

- Blättern: wischen, Mausrad oder Pfeiltasten.
- Größer: zwei Finger, doppelt tippen, die Lupe, **+** und **−** oder Strg und Mausrad. **Esc** zeigt wieder die ganze Seite.
- Reihenfolge ändern: kleine Seite halten und ziehen.`],
    ['Handschrift im Blatt', `Hat jemand etwas ins Blatt geschrieben, liest Cantoro zuerst nur das Gedruckte. Die Eintragungen merkt es sich: Gabeln, Bögen, Atemzeichen, Akzente, Dynamik und Wörter.
1. Nach dem Lesen steht in der Prüfung **Handschrift im Blatt** mit der Zahl der Fundstellen, wenn etwas gefunden wurde. Im Notensatz findest du es unter **Assistent → Fehler suchen**.
2. Zu jeder Stelle siehst du den Ausschnitt vom Blatt, die Schrift in Rot. Wähle, was es bedeutet, oder **Weglassen**. Wörter kannst du berichtigen.
3. **Einbauen** schreibt es in die Noten.

Am besten klappt es mit farbigen Stiften und mit dem, was du in der App ins PDF gezeichnet hast. Bleistift findet Cantoro nur, wenn er viel heller als der Druck ist und nicht über Noten läuft. Schwarzer Stift lässt sich vom Druck nicht unterscheiden.`],
    ['Mit KI lesen: das ganze Blatt', `Schwierige Blätter kann auch eine KI abschreiben, die Bilder lesen kann, zum Beispiel Claude, ChatGPT oder Gemini.

- Seiten öffnen, am besten zuerst **Noten lesen**, dann auf **Mit KI lesen** (nach dem Lesen unter **Weitere Möglichkeiten → Mit KI vergleichen**).
- Das Blatt speichern oder an die App der KI senden und die **Anweisung** dazu in den Chat einfügen. Sie enthält alle Regeln zum Abschreiben.
- Die Antwort (MusicXML) hier einfügen oder als Datei öffnen. Kommt sie in mehreren Teilen, alle untereinander.
- Cantoro zählt jeden Takt nach. **Rückfrage kopieren** nennt der KI die Stellen, die nicht aufgehen.
- **Übernehmen und prüfen**: Takte, die KI und Cantoro verschieden gelesen haben, siehst du neben dem Blatt und wählst aus.

Cantoro schickt selbst nichts ab. Was du weitergibst, sieht der Anbieter der KI.`],
    ['KI fragen', `Unklare Takte kannst du einer KI zeigen, die Bilder lesen kann, zum Beispiel Claude, ChatGPT oder Gemini. In der Prüfung auf **KI fragen** tippen:

1. **Bild** und **Anweisung** in den Chat mit der KI geben. Am Handy geht beides zusammen mit **An eine App senden**. Bis zu zwölf Stellen passen in eine Anfrage: zuerst die unklaren Takte, dann die Kleinigkeiten, also einzelne Noten und Wörter im Liedtext.
2. Die Antwort kopieren und **Antwort einfügen** tippen.
3. Jede Stelle mit dem Blatt vergleichen und anhaken, was stimmt. Weiß die KI nicht weiter, kannst du damit auch bestätigen, was Cantoro schon richtig gelesen hat.

Takte, die nicht aufgehen, nimmt Cantoro nicht an. Auch eine KI verliest sich, sieh also genau hin. Cantoro schickt selbst nichts ab: Was du weitergibst, sieht der Anbieter der KI. Übernommene Takte zählen beim Sammeln fürs Training mit und sind dort als „KI“ gekennzeichnet. Im Einsteiger-Modus fehlt der Knopf.`],
    ['Vergleichen', 'Unter **Gescannte Noten** bleiben Original und gelesene Noten zusammen gespeichert. **Vergleichen** zeigt sie unter- oder nebeneinander.'],
    ['Sehr lange Stücke', 'Ist ein Stück sehr lang, fragt die App nach dem Lesen, ob sie es in Teile aufteilen soll. In den Dateien ist es dann ein Eintrag, ein Stapel. Jeder Teil behält seine Seiten zum Prüfen, nach dem ersten geht es mit **Teil 2 prüfen** weiter. Später geht es auch: ⋯ unter **Gescannte Noten**, oder im Notensatz **Stück → In Teile**.'],
    ['Was oft schiefgeht', `Schwierig sind unscharfe Fotos, dichte Klaviersätze, Handschrift und Gruppen wie Quintolen, wenn sie keinen gemeinsamen Balken haben. Höre das Stück nach dem Erkennen einmal an, Fehler fallen so am schnellsten auf.

Mit deiner Zustimmung helfen berichtigte Takte, die Erkennung zu verbessern. Das stellst du unter Einstellungen → Datenschutz ein.`],
    ['Chor mit geteilten Stimmen', `Teilen sich Stimmen nur auf manchen Seiten oder singen zwei Chöre, liest Cantoro die Buchstaben am Rand (S1, S2, A, T, B) und die Schlüssel.

Ist eine Zeile für mehrere Stimmen gedruckt, bekommen alle ihre Noten und ihren Text.`],
    ['Partituren mit Orchester', `Ganze Partituren gehen auch. Cantoro liest auf jeder Seite die Namen am Rand und ordnet die Zeilen den richtigen Stimmen zu, auch wenn Instrumente fehlen.

In der Prüfung oder unter **Partitur** wählst du **Alle Stimmen** oder **Nur die Singstimmen**. Zum Üben im Chor ist das zweite übersichtlicher und schneller.

Bei langen Werken lies am besten einen Satz nach dem anderen: Trage unter **Seiten** ein, welche du brauchst. Eine Seite mit vielen Zeilen dauert deutlich länger als ein Lied. Gelesene Seiten bleiben gespeichert, du kannst anhalten und später weiterlesen.

Am PC rechnet die Grafikkarte mit. Nach dem Lesen steht unter dem Ergebnis, was gerechnet hat, zum Beispiel der Name deiner Grafikkarte oder „Prozessor“. Hat ein Windows-Laptop zwei Grafikchips, stelle deinen Browser unter Einstellungen → System → Anzeige → Grafik auf „Hohe Leistung“.`],
    ['Gesangbuch und Strophen', `Fotografiere am besten Seite für Seite, die Buchfalz möglichst flach. Stehen mehrere Lieder auf dem Blatt, nimmt Cantoro das Hauptlied. Unter **Lied** wählst du ein anderes oder jedes als eigenes Stück.

Unter **Strophen** wählst du, was mit dem Text geschieht:

- **Als Text unter dem Stück**: wie im Gesangbuch.
- **Alle nummeriert unter die Noten**: bis zu sechs Zeilen, weitere Strophen bleiben als Text.
- **Stück für jede Strophe ausschreiben**: Die Noten stehen für jede Strophe noch einmal da, mit ihrem Text.

Im Notensatz geht das auch später: **Stück → Weitere Strophen**. In der dunklen Falz fehlen manchmal Buchstaben, lies den Text einmal durch.`],
    ['Lange Dokumente', 'Jede gelesene Seite wird sofort gesichert. Nach einem Abbruch geht es unter **Weiterlesen** genau dort weiter. **Anhalten** und ✕ stoppen sofort und behalten alles. Fertige Seiten haben einen grünen Haken. Gelöscht wird erst mit **Verwerfen**.'],
    ['Nur ein PDF machen', '**Neu → Kamera** macht aus Notenblättern ein sauberes PDF: gerade, zugeschnitten, ohne Schatten. Danach fragt die App, ob die Noten erkannt werden sollen. Das geht auch später noch.'],
    ['Aus einer Aufnahme', 'Im Notensatz unter **Eingabe** wandelst du eine Aufnahme oder Audiodatei in Noten um. Am besten geht ein einzelnes Klavier oder eine einzelne Stimme.'],
    ['Beatbox und Schlagzeug', `Dasselbe Fenster schreibt auch Rhythmus auf. Wähle unter **Was ist zu hören?** „Beatbox“ oder „Schlagzeug“, nimm auf oder wähle eine Datei.

Beim Beatboxen erkennt Cantoro große Trommel („bumm“), Hi-Hat („ts“, lang = offen) und Snare („ka“). Klappt es nicht gut, tippe auf **Meine Klänge zeigen** und mache jeden Klang viermal vor. Hilfreich: gleichmäßiges Tempo, wenig Hall, keine Musik im Hintergrund.`],
  ] },
  { id: 'arr', ico: 'spark', name: 'Arrangieren', sub: 'Für Chor, Klavier, Ensemble oder Orchester setzen', tab: 'arrange', items: [
    ['Ein Stück neu setzen', `1. **Editor → Arrangieren**, Stück wählen.
2. Besetzung und Stil wählen, zum Beispiel vierstimmiger Chor, klassisch.
3. Anhören. Der Cursor läuft in den Noten und im Bild mit, Antippen springt.
4. Einen Abschnitt antippen und für ihn einen anderen Satz wählen.
5. **Andere Fassung** zeigt weitere Lösungen. Gefällt es, mit **Anlegen** als neues Stück übernehmen.

Hat das Stück noch keine Akkorde und ist die Melodie ein ruhiges Kirchenlied, bekommt der Chor Akkorde wie in einem Bach-Choral: je Schlag einen, mit eigener Basslinie. Unter **Akkorde → Neu finden** kannst du das auch selbst wählen oder ruhigere Akkorde nehmen.

Akkorde lassen sich ändern, Stimmen beim Anhören stumm schalten.`, ['Arrangieren öffnen', 'arrange']],
    ['Für Orchester', `Im Reiter **Orchester** wird aus einer Melodie oder einem Chorsatz eine Partitur: kleines oder großes Orchester, Chor mit Orchester oder Chor mit Streichern.

Die Klangfarben wechseln von Abschnitt zu Abschnitt: mal Streicher mit einem Solobläser, mal alle zusammen. Mit **Verlauf** bestimmst du, wo es groß wird. Klarinette, Horn und Trompete stehen gleich in ihrer Stimmung.`, ['Arrangieren öffnen', 'arrange']],
  ] },
  { id: 'audio', ico: 'wave', name: 'Audio bearbeiten', sub: 'Aufnehmen, schneiden, Spuren mischen', tab: 'audio', items: [
    ['Loslegen', `**Editor → Audio**. Eine Audiodatei öffnen, aufnehmen, eine Aufnahme aus der App nehmen oder die **Stimmen eines Stücks** laden: Dann spielt die App jede Stimme auf eine eigene Spur, und du kannst dazu singen.

Mit **Spur** (+) kommen weitere dazu. Alles bleibt auf deinem Gerät.`, ['Audio öffnen', 'audio']],
    ['Schneiden', `1. **Auswählen**: über die Welle ziehen. Doppelt tippen wählt das ganze Stück.
2. Ausschneiden, kopieren, einfügen, löschen. **Zuschneiden** behält nur die Auswahl.
3. **Teilen** schneidet am Cursor. Mit **Verschieben** legst du die Teile an eine andere Stelle oder auf eine andere Spur und ziehst sie an den Rändern kürzer oder länger.

Zwei Finger vergrößern, am PC \`Strg\` und Mausrad. Jeder Schritt lässt sich zurücknehmen, die Aufnahme selbst geht nie verloren.`],
    ['Effekte und Probe hören', `**Effekte** gelten für die Auswahl, ohne Auswahl für die ganze Spur. **Probe hören** spielt ein paar Sekunden im Kreis. Dabei kannst du die Regler verstellen und mit **Vorher / Nachher** vergleichen. Erst **Anwenden** ändert etwas.

- **Lautstärke**: lauter, einheitliche Lautheit, laut und leise angleichen, Kompressor, Begrenzer
- **Reparieren**: Rauschen, Knackser, Brummen, Trittschall, scharfes S, Pausen still machen. Beim Rauschen hilft eine Probe: vorher eine Stelle nur mit Rauschen auswählen und merken
- **Stimme**: Töne begradigen, eine zweite Stimme dazu, Tonhöhe oder Tempo ändern
- **Klang**: Wärme, Chor-Effekt, Breite, Tonbereich

Sollen Schnitte und Effekte für alle Spuren zusammen gelten: **Spur → Schnitte und Effekte für alle Spuren**.`],
    ['Töne begradigen und zweite Stimme', `Beides geht nur mit **einer einzelnen Stimme** oder einem einstimmigen Instrument, nicht mit Chor oder Akkorden. Cantoro sucht die Tonart selbst, du kannst sie ändern.

**Wie genau** sagt, wie nah der Ton an die richtige Höhe rückt. **Weich** lässt Vibrato und Schleifer stehen. **Zweite Stimme dazu** singt dieselbe Melodie zum Beispiel eine Terz höher und legt sie auf eine neue Spur.`],
    ['Lautstärke-Kurve und Blenden', `**Kurve** zeigt auf jeder Spur eine Linie. Antippen setzt einen Punkt, Ziehen verschiebt ihn, ein Tipp auf den Punkt öffnet Wert und Löschen. So wird zum Beispiel die Begleitung leiser, solange jemand singt.

Mit **Verschieben** hat jedes Stück oben zwei kleine Punkte: nach innen ziehen blendet ein oder aus. Unter **Mehr → Weicher Übergang** gehen zwei Stücke ineinander über, die sich berühren.`],
    ['Notenspuren (MIDI)', `**+ → Notenspur** legt eine Spur aus Noten an. Jede Zeile ist ein Ton, links steht die Klaviatur.

- **Setzen**: Antippen setzt eine Note, Ziehen verschiebt sie, am rechten Rand ziehen macht sie länger
- **Auswählen**: einen Rahmen um mehrere Noten ziehen, dann verschieben, löschen oder den **Anschlag** ändern
- **Raster** sagt, worauf Noten einrasten. Mit zwei Fingern vergrößerst und verschiebst du
- Der rote Knopf nimmt auf, was du auf dem MIDI-Klavier oder den PC-Tasten (Y X C V …) spielst. Ein Takt wird vorgezählt
- **Mehr**: ins Raster rücken, Oktave ändern, wiederholen, **Im Notensatz öffnen**

**Fertig** macht aus den Noten den Klang der Spur. Das Notenzeichen an der Spur öffnet sie wieder. Auch MIDI-Dateien und die Stimmen eines Stücks kommen als Notenspuren. **Mehr → In eine Notenspur umwandeln** hört die Töne aus einer Aufnahme heraus; am besten geht das mit einem Klavier oder einer einzelnen Stimme.`],
    ['Mischpult', `**Mischpult** zeigt alle Spuren mit Reglern und Pegeln und rechts die Summe. M schaltet stumm, S lässt nur diese Spur klingen. Das Regler-Zeichen öffnet den Klang: Klangregler zum Ziehen, fertige Vorlagen, Kompressor, Hall und Echo.

Der **Begrenzer** der Summe verhindert, dass es verzerrt. **Lautheit messen** sagt, wie laut die Mischung wirkt, und stellt sie auf Wunsch richtig ein.`],
    ['Probe aufteilen, Marken', `**Mehr → Pausen finden** zerlegt einen langen Mitschnitt: An jeder Pause entsteht eine Marke. Eigene Marken setzt der Knopf mit der Nadel (Taste K). Oben im Lineal antippen: umbenennen, bis zur nächsten auswählen, löschen.

Unter **Ausgeben → Jeder Abschnitt zwischen den Marken** bekommst du aus jedem Teil eine eigene Datei mit dem Namen der Marke.`],
    ['Takte und Tempo', `**Mehr → Tempo erkennen** hört, wie schnell eine Aufnahme ist. Danach zeigt das Lineal Takte, das Metronom läuft mit und Schnitte rasten auf den Schlägen ein. Du kannst die Aufnahme auch auf ein anderes Tempo bringen. Freies Tempo ohne klaren Schlag geht nicht.`],
    ['Nur eine Stelle neu aufnehmen', `Die misslungene Stelle auswählen und **Aufnehmen** drücken. Die Musik beginnt kurz davor, aufgenommen wird nur die Auswahl, danach hört die Aufnahme von selbst auf.`],
    ['Verbunden mit dem Rest der App', `- **Dateien → ⋯ → Im Audio-Editor öffnen**: die Stimmen eines Stücks oder seine Tonspur
- **Als Audio speichern** im Üben und im Notensatz → „Im Audio-Editor mischen“
- **Noten → Mitlaufen**: Das Wellen-Zeichen öffnet die Tonspur hier
- **Ausgeben → Wohin → An ein Stück hängen**: Die fertige Mischung liegt gleich zum Mitlaufen beim Stück
- **Ausgeben → In Noten umwandeln**`],
    ['Mischen', '**M** macht eine Spur stumm, **S** spielt nur sie. Der Regler-Knopf (oder der Name) öffnet Lautstärke, links/rechts, Tiefen, Mitten, Höhen, Kompressor, Hall und Echo. Das hörst du sofort, und es lässt sich immer wieder ändern.'],
    ['Aufnehmen', 'Der rote Knopf nimmt am Cursor auf eine freie Spur auf, die anderen Spuren spielen mit. Nimm dafür Kopfhörer. Das Metronom daneben zählt auf Wunsch einen Takt vor. Liegt deine Aufnahme immer etwas zu spät (oft bei Bluetooth), stell dort **Aufnahme verschieben** ein.'],
    ['Ausgeben und merken', '**Ausgeben** macht eine MP3- oder WAV-Datei: alles gemischt, nur die Auswahl oder jede Spur einzeln. **In Noten umwandeln** schickt die Aufnahme an den Notensatz. Projekte merkt sich die App von selbst, sie stehen unter dem Namen oben rechts. Sie sind nicht Teil der Sicherung: Was wichtig ist, bitte ausgeben.'],
  ] },
  { id: 'tools', ico: 'metro', name: 'Tools', sub: 'Coach, Training, Stimmgerät, Metronom, Gitarre, Schlagzeug, Pads', tab: 'voice', items: [
    ['Toro, dein Gesangscoach', `Toro führt dich durch kurze Übungen. Er spielt vor, du singst nach, und er sagt dir, was schon gut klingt und was du ändern kannst.

- **Heute üben**: etwa sieben Minuten, zusammengestellt nach deinen letzten Ergebnissen.
- **Einzeln**: Haltung, Atem, Einsingen, Ton halten, Töne treffen, Vokale.
- **Farben**: grün = passt, orange = zu hoch, blau = zu tief. Eine andere Oktave zählt mit.
- **Meine Stimme**: Wähle deine Stimmlage, dann liegen die Übungen bequem.
- **Mit Kamera**: Toro achtet auch auf Mund, Kinn, Kopf und Schultern. Stell das Gerät auf Augenhöhe, etwa eine Armlänge entfernt. Das Bild wird nur auf dem Gerät ausgewertet und nicht gespeichert.
- **Toro spricht**: liest die Hinweise vor, wenn dein Gerät eine deutsche Stimme hat.

Die vier Balken zeigen den Schnitt deiner letzten fünf Übungstage. Alles wird auf deinem Gerät ausgewertet, nichts wird aufgenommen. Toro ersetzt keinen Unterricht: Tut etwas weh oder wirst du heiser, mach eine Pause.`, ['Coach öffnen', 'voice']],
    ['Werkzeuge für die Stimme', 'Unter dem Coach, wenn alle Funktionen eingeschaltet sind: Tonhöhe sehen, Einsingen durch den ganzen Umfang, Referenzton und Bordun, Intonation auswerten, Stimmumfang messen.', ['Coach öffnen', 'voice']],
    ['Training', 'Noten lesen und Gehörbildung: Töne, Intervalle und Akkorde erkennen oder nachsingen.', ['Training öffnen', 'trainer']],
    ['Stimmgerät', 'Chromatisch oder nach Instrument: Gitarre, Bass, Ukulele, Geige, Bratsche, Cello und mehr. Die Saite wird von selbst erkannt. **Für die ganze App übernehmen** überträgt Kammerton und Stimmung auf Klavier und Noten.', ['Stimmgerät öffnen', 'tune']],
    ['Metronom', '1 bis 12 Schläge, Unterteilungen, Betonungen, Tempo-Trainer und Lücken-Training. Auf Handys und Tablets, die vibrieren können, stellst du bei **Schlag** „hören und vibrieren“ oder „nur vibrieren“ ein. iPhone und iPad erlauben das Webseiten nicht. Die App erkennt auch das Tempo von Klatschen oder Musik.', ['Metronom öffnen', 'tools']],
    ['Gitarre', 'Ein Kurs in 14 Schritten, Griffe, Griff-Trainer, Lieder zum Begleiten und Tonleitern auf dem Griffbrett.', ['Gitarre öffnen', 'guitar']],
    ['Schlagzeug', `Ein Schlagzeug zum Spielen: mit den Fingern, der Maus, der PC-Tastatur oder einem elektronischen Schlagzeug über MIDI. In der Mitte einer Trommel klingt der Schlag lauter als am Rand, mit der Umschalttaste schlägt die PC-Tastatur betont.

- **Klang**: Schlagzeug, Besen oder Drumcomputer. **Pads** zeigt sechzehn große Felder statt des Schlagzeugs. Die Hi-Hat klingt links am Rand offen, sonst geschlossen.
- **Tasten**: Die Buchstaben stehen auf den Trommeln, die Leertaste ist die Bassdrum. **Tasten ändern** legt sie anders: Trommel antippen, dann die Taste drücken.
- **Rhythmus**: Unten wählst du einen fertigen Rhythmus oder tippst eigene Schläge ins Raster. Mit **Mitschreiben** kommt alles dazu, was du beim Abspielen spielst.
- **In den Notensatz** macht daraus Noten.
- **In Üben**: Hat ein Stück eine Schlagzeugzeile, steht bei den Abspielknöpfen eine Trommel. Sie öffnet das Schlagzeug über den Noten: Es leuchtet mit, und du kannst mitspielen. „Ton für Ton“ wartet auf deinen Schlag.`, ['Schlagzeug öffnen', 'drums']],
    ['Pad-Pult', `Zwei Felder mit je sechzehn Pads, die du selbst belegst: mit Trommeln, Tönen, Akkorden oder eigenen Klangdateien. Acht Bänke (A bis H) merken sich je sechzehn Belegungen. Am Handy hochkant ist ein Feld zu sehen, quer beide. Der Knopf oben rechts füllt den ganzen Bildschirm.

- **Belegen** antippen, dann ein Pad: Klang, Name, Farbe, Lautstärke, Tonhöhe, Anfang und Ende. Pads mit derselben **Gruppe** beenden sich gegenseitig. Am PC ziehst du Klangdateien einfach auf ein Pad.
- **Umstellen**: Ein Pad lange halten und auf ein anderes ziehen, dann tauschen beide ihren Platz. Über einem Buchstaben oben kurz warten, um in eine andere Bank zu kommen. Halten ohne Ziehen öffnet **Belegen**.
- **Regler-Knopf oben**: Tempo, Länge, Raster und Klick der Schleife (am PC immer zu sehen).
- **Abspielen**: einmal ganz, solange gehalten oder als Schleife, die ein Antippen startet und das nächste beendet. Läuft der Takt, beginnt sie mit dem nächsten Takt.
- Unter den Pads: **Wirbel** wiederholt den Klang im Takt, solange du hältst. **Scheiben** teilt die zuletzt gespielte Klangdatei in sechzehn Stücke. **Tonleiter** spielt den zuletzt gespielten Klang in sechzehn Tonhöhen. Wurde noch nichts gespielt, gilt das erste passende Pad der Bank.
- **Filter, Echo und Hall** wirken auf alles. Doppelklick stellt einen Regler zurück.
- **Aufnehmen** schreibt in einer Schleife von 1 bis 8 Takten mit, was du spielst, jede Runde kommt dazu. Der Pfeil nimmt die letzte Aufnahme weg.
- Spielen kannst du auch mit der PC-Tastatur (die Zeichen stehen auf den Pads) oder einem Pad-Gerät über MIDI. **Taste zuweisen** legt eine andere Taste fest.

Belegung und Klänge liegen auf diesem Gerät. Sie sind noch nicht Teil der Sicherung.

Die Reihenfolge der Tools änderst du genauso: unter „Mehr“ oder in der Leiste oben eines lange halten und ziehen.`, ['Pad-Pult öffnen', 'pads']],
  ] },
  { id: 'data', ico: 'lock', name: 'Sichern & mehrere Geräte', sub: 'Wo deine Noten liegen und wie sie sicher sind', items: [
    ['Wo alles liegt', `Deine Noten liegen auf deinem Gerät, im Speicher des Browsers oder der App. Es gibt kein Konto. **Löschst du die Browserdaten, sind sie weg.** Richte deshalb eine Sicherung ein.`, ['Einstellungen', 'settings']],
    ['Ordner auf dem Gerät', `Einstellungen → Daten & Speicherort → **Ordner wählen**. Danach liegt alles zusätzlich als normale Dateien im Ordner „Cantoro“ und wird automatisch aktuell gehalten. Noten, die du dort hineinlegst, übernimmt die App.

Du kannst alles **nach Art** ablegen oder in **einem Ordner je Lied** mit Original, MusicXML, PDF und Scan. Der Browser fragt manchmal neu nach der Erlaubnis. Die Android-App fragt nur einmal.`],
    ['ZIP-Datei', '**ZIP sichern** packt alles in eine Datei: Noten, Eingezeichnetes, Setlisten, Aufnahmen, Einstellungen. **Laden** holt es zurück, auch auf einem anderen Gerät.'],
    ['Abgleich zwischen Geräten', 'Mit **Google Drive**, **WebDAV** (zum Beispiel Nextcloud) oder einer **Synology** bleiben Handy, Tablet und PC gleich: Einstellungen → Daten & Speicherort → Abgleich zwischen Geräten. Bei Google Drive genügt **Mit Google anmelden**, auf jedem Gerät mit demselben Konto. Für die anderen steht die Anleitung direkt daneben.'],
    ['Schutz vor Datenverlust', `Am sichersten sind **zwei Kopien an verschiedenen Orten**: der Ordner oder der Abgleich für jeden Tag und ab und zu eine **ZIP-Datei**, zum Beispiel auf einem USB-Stick. Die ZIP-Datei ändert niemand mehr, auch kein Fehler.

Ordner und Abgleich übernehmen auch Gelöschtes. Fehlen **auf einmal viele Stücke**, hält Cantoro deshalb an und fragt: **Zurückholen** oder **Wirklich löschen**. Bei Google Drive liegt Gelöschtes noch 30 Tage im Papierkorb.`],
    ['Datenschutz', 'Noten, Aufnahmen und Mikrofon bleiben auf dem Gerät. Nur wenn du zustimmst, werden berichtigte Takte mit ihrem Ausschnitt vom Blatt hochgeladen. Das kannst du jederzeit ändern. Datenschutzerklärung, Impressum und Lizenzen stehen unten im Menü **Mehr** und in den Einstellungen.'],
  ] },
  { id: 'help', ico: 'help', name: 'Wenn etwas nicht geht', sub: 'Häufige Fragen', items: [
    ['Kein Ton', `- Einmal auf den Bildschirm tippen. Browser spielen erst nach einer Berührung.
- iPhone: den Stummschalter an der Seite prüfen.
- Lautstärke in Einstellungen → Klang prüfen.
- Bluetooth-Kopfhörer kurz trennen und wieder verbinden.`],
    ['Es knackt oder stockt', 'Einstellungen → Klang → Audio-Wiedergabe auf **Stabil** stellen. Andere Apps und viele offene Browser-Tabs schließen.'],
    ['Nach einem Update sieht etwas falsch aus', '**Mehr → Neu laden**. Welche Version läuft, steht unten im Menü und in den Einstellungen.'],
    ['Die Kamera geht nicht', 'Erlaubnis im Browser prüfen und andere Apps schließen, die die Kamera benutzen. Blitz und Zoom gibt es nur, wenn Browser und Gerät sie anbieten.'],
    ['Datei lässt sich nicht öffnen', 'Prüfe die Endung. Aus Sibelius, Finale oder Dorico exportierst du am besten **MusicXML**.'],
    ['Etwas aus Versehen gelöscht', '`Strg` + `Z` oder der Pfeil im Notensatz. Einen geschlossenen Tab holst du mit `Alt` + `Shift` + `T` zurück, ältere Fassungen über **Stück → Versionen**.'],
    ['Der Stift radiert nicht', 'Die Taste drücken und **halten**, dann über das Blatt fahren. In den Einstellungen des Radierers steht, ob Cantoro die Taste schon erkannt hat. In den S-Pen-Einstellungen von Android darf die Taste nicht anders belegt sein.'],
    ['Alle Tasten und Gesten', 'Die Übersicht mit allen Tastenkürzeln und Fingergesten. Am PC auch mit `?`.', ['Kürzel & Gesten', 'keys']],
  ] },
];
