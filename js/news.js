// What is new, newest first. Shown once after an update (and in Einstellungen → App).
// v must be the number of VERSION in sw.js.
export const NEWS = [
  { v: 98, items: [
    'Notensatz neu geordnet: fünf Reiter Noten, Vortrag, Text, Takt und Bearbeiten. Es sind immer nur die Werkzeuge zu sehen, die dazugehören. Am Handy zeigt langes Drücken den Namen eines Knopfs',
    'Neue Touren: Rundgang, Notensatz, Player und Scannen (Menü → Tour starten)',
    'Schnellstart über dem Klavier: zuletzt benutzte Stücke, Datei öffnen, scannen, schreiben, üben. Einstellungen am PC mit fester Übersicht links',
    'Notensatz: Dynamik deutlicher. Gabeln ohne Zielangabe steigen und fallen stärker, f und ff sind besser zu unterscheiden, auch das Schlagzeug spielt laut und leise',
    'Notensatz: „Lebendigkeit“, Metronom und Akkorde wirken sofort beim Abspielen, ohne neu zu starten',
    'Das Dynamik-Menü kennt jetzt alle Stufen von ppp bis fff, dazu sf, sfz und fp',
    'Scannen: Fotos mit Schatten werden nicht mehr mit doppelt so vielen Notenzeilen gelesen',
  ] },
  { v: 97, items: [
    'Scannen: Partituren mit vielen Stimmen (Doppelchor, Chor mit Klavier) werden als Ganzes erkannt. Vorher fielen auf manchen Seiten Stimmen weg',
    'Scannen: Stehen Solozeilen und Chor auf einer Seite, bleibt der Chor erhalten',
    'Scannen: Liedtext wird nur übernommen, wenn die Silben zu den Noten passen. Strophen und Hinweise am Seitenrand landen nicht mehr unter den Noten, Text an ungewohnter Stelle wird eher gefunden',
  ] },
  { v: 96, items: [
    'Dynamik auch ohne Zeichen: Fehlen p, f und Gabeln in den Noten (wie in vielen capella-Chorsätzen), gestaltet der Player die Lautstärke selbst, mit leisen und lauten Abschnitten und Steigerungen zum Höhepunkt',
    'Betonte Schläge je nach Taktart, dazu Höhepunkte von Figuren, Sprünge, Synkopen und Bogenanfänge',
    'Wie stark, stellst du in den Übe-Optionen unter „Lebendigkeit“ ein. „Exakt“ spielt nur, was dasteht',
    'Die Erinnerung ans Sichern erscheint nicht mehr mitten im Abspielen',
  ] },
  { v: 95, items: [
    'Der Player spielt Dynamik jetzt deutlich hörbar: p, f, Gabeln und „cresc.“ klingen klar verschieden, auch auf langen Tönen bei Chor, Streichern und Bläsern',
    'Lebendiger statt mechanisch: Phrasen mit Bogen, betonte Schläge, Melodie über der Begleitung, atmendes Tempo. Mit Metronom und beim Mitspielen bleibt das Tempo gerade',
    'Haltebögen werden durchgehalten, auch über den Taktstrich und bei einzelnen Tönen im Akkord. Bindebögen klingen gebunden, Pedal klingt weiter',
    'capella-Dateien: Dynamik, Gabeln, Bögen, Betonungen, Fermaten, Triller und Vorschläge werden übernommen',
  ] },
  { v: 94, items: [
    'Scannen: Triolen werden als ganze Gruppe gelesen, auch Vierteltriolen, Triolen mit Pausen und mit lang + kurz',
    'Scannen: Bindebögen und Haltebögen werden auch gefunden, wenn ihre Enden schlecht zu sehen sind',
    'Note ändern: Halbe-, Viertel-, Achtel- und Sechzehnteltriole zur Wahl (Knopf 3), dazu Bindebogen setzen, kürzen und verlängern',
  ] },
  { v: 93, items: [
    'Prüfung nach dem Scannen: nur noch eine Frage pro Takt. Einzelne Wörter und Kleinigkeiten kommen erst, wenn du sie ansehen willst',
    'Gleiche oder sehr ähnliche Stellen: Eine Korrektur gilt gleich auch für die anderen unsicheren Takte',
    'Im Takt des Prüffensters lässt sich jede Note einzeln antippen, auch im Akkord, in jeder Stimme und bei Vorschlagsnoten',
  ] },
  { v: 92, items: [
    'Tablet: Kamera füllt auch quer den ganzen Bildschirm, nach dem Lesen steht das Blatt groß neben den Knöpfen',
    'Blatt im Scan-Fenster vergrößern: mit zwei Fingern oder der Lupe. So triffst du beim Antippen die richtige Note',
    'Tablets mit Tastatur oder in der Desktop-Ansicht werden als Tablet erkannt und lesen sparsam mit Speicher',
    'Zerrissene Wörter im Liedtext (se Uig) werden von selbst zusammengesetzt (selig)',
    'Die Version steht jetzt unten in den Einstellungen und im Menü',
  ] },
  { v: 91, items: [
    'Handy und Tablet: Das Einlesen von Noten braucht nur noch einen Bruchteil des Speichers und lässt die App dabei bedienbar. Vorher konnte der Browser abstürzen',
    'Danach wird der Speicher sofort wieder freigegeben',
  ] },
  { v: 90, items: [
    'Noten scannen geht schneller: Der Liedtext wird von mehreren Lesern gleichzeitig gelesen, und unklare Seiten werden nicht mehr doppelt durchgerechnet',
    'Der Balken beim Einlesen läuft nur noch vorwärts, auch bei mehreren Seiten',
    'Viel weniger Rückfragen nach dem Scannen. Eindeutiges (fehlende Fermate, falsch gelesene Buchstaben, Bögen ohne Ziel) berichtigt Cantoro selbst; was geändert wurde, steht in der Prüfkarte',
    'Übersehene Pausen landen öfter an der richtigen Stelle im Takt statt immer am Ende',
    'Prüfkarte: Unter dem Ausschnitt vom Blatt steht jetzt derselbe Takt, wie Cantoro ihn gelesen hat. Tippe darin eine Note an und ändere sie gleich dort',
    'Im Fenster „Note ändern“: Noten und Pausen im Takt nach vorn und nach hinten schieben, Pause davor einfügen',
  ] },
  { v: 89, items: [
    'Scannen am Handy: quer liegen jetzt alle Knöpfe neben dem Bild statt außerhalb; Drehen, Zuschneiden und Löschen sind größer',
    'Die Zurück-Taste schließt beim Scannen erst die Kamera, dann das Fenster – nicht mehr die App',
    'Scan aus Versehen geschlossen? Die Fotos sind beim nächsten Öffnen noch da, und der Balken „wird gelesen“ bleibt nicht mehr hängen',
    'Prüfung: Ein kurzer Schlusstakt in allen Stimmen gilt nicht mehr als Fehler; mitten im Stück gibt es nur noch eine Meldung statt einer je Stimme',
    'Der Hinweis „jetzt sichern?“ legt sich nicht mehr über das Scan-Fenster oder die Prüfung',
  ] },
  { v: 88, items: [
    'Behoben: Die Kamera beim Scannen brach manchmal mit „Kamera nicht verfügbar“ ab und blieb im Hintergrund an',
    'Beim Öffnen der Kamera steht jetzt „Kamera wird geöffnet …“ im Bild',
  ] },
  { v: 87, items: [
    'Player: Das Einzählen kommt jetzt genau gleichmäßig, auch nach dem Springen mitten in einen Takt',
  ] },
  { v: 86, items: [
    'Noten erkennen: Ein zweites kleines Netz liest zweifelhafte Takte noch einmal genauer; mehr richtige Notenwerte, deutlich weniger fragliche Stellen',
    'Noten erkennen ist schneller, vor allem auf Geräten ohne nutzbare Grafikeinheit; es bereitet sich schon beim Öffnen des Scan-Fensters vor',
    'Die Prüfung kennt viel mehr Schreibweisen: Triolen, Bögen, Gabeln, Wiederholungen, Klammern, D.C./D.S., Liedtext, Oktavlage, vertauschte Stimmen, Akkordsymbole, falsche Taktart',
    'Sie achtet auf die Art des Stücks und meldet Übliches nicht mehr, zum Beispiel Orgelpunkte, Jazz-Harmonik, freie Takte oder geteilte Takte an Wiederholungen',
  ] },
  { v: 85, items: [
    'Behoben: Manche Klaviersätze, vor allem gescannte, ließen sich beim Wechsel von „Bearbeiten“ zu „Ansehen & Üben“ nicht öffnen',
    'Kommt die Anzeige mit einer Datei nicht zurecht, bereinigt die App sie und versucht es noch einmal',
  ] },
  { v: 84, items: [
    'Falsch erkannte Noten einzeln ändern: Note antippen, und ein kleines Fenster zeigt Tonhöhe, Vorzeichen, Notenwert, Pause, Ton oder Note dazu und Entfernen',
    'Das geht schon im gescannten Bild, in der Prüfung und bei gesungenen oder eingespielten Noten vor dem Übernehmen',
    'Daneben steht der Ausschnitt vom Blatt mit der markierten Note; fragliche Noten sind im Notenblatt orange',
  ] },
  { v: 83, items: [
    'Kamera: ins Bild tippen stellt an dieser Stelle scharf, dazu ein Knopf für die Bildmitte',
    'Automatik: das Foto löst von selbst aus, sobald das ganze Blatt ruhig und scharf im Bild liegt, Seite für Seite',
    'Der Blattrand wird erkannt, das Foto zugeschnitten und entzerrt; Ecken lassen sich von Hand nachziehen',
    'Zoom mit zwei Fingern, Kamera wechseln, Hinweis bei unscharfen Fotos, Doppelseiten teilen',
    'Fotografierte Seiten als sauberes PDF bei den Dateien ablegen',
  ] },
  { v: 82, items: [
    'Noten öffnen und bearbeiten geht deutlich schneller, schnelle Eingaben stauen sich nicht mehr',
    'Zoomen geht jederzeit, auch während der Wiedergabe (Knöpfe, zwei Finger, Strg + Mausrad)',
    'Mehrfaches Springen bringt das Einzählen nicht mehr durcheinander',
    'Begleitung neu: spielt nach den Akkordangaben der Noten, wählt das Muster passend zum Stück, neu auch Pop und Swing',
    'Generalbass: Ziffern werden gelesen, angezeigt, ausgesetzt und gespielt – und lassen sich im Notensatz eintippen (6, 6/5, 4-3, #)',
  ] },
  { v: 81, items: [
    'Scannen: Blitz, mehrere Fotos hintereinander, Übersicht zum Löschen, Drehen und Umsortieren',
    'Quer oder auf dem Kopf fotografierte Blätter werden von selbst richtig herum gelesen',
    'Liedtext wird viel sicherer gelesen und den Noten zugeordnet, die Prüfung schlägt Wörter vor (7 Sprachen, auch Latein)',
    'Taktzahlen, Abschnittsbuchstaben, Akkordnamen und Verlagsangaben werden übernommen',
    'Keine Trennung in Einfach und Profi mehr: alle Funktionen sind immer da',
    'Zehn Töne auf der PC-Tastatur: neue Belegung mit den Umschalttasten, eigene Tasten im Test übernehmen',
  ] },
  { v: 80, items: ['Noten scannen: neues Erkennungsnetz, findet kleine Dynamikzeichen und Gabeln besser'] },
  { v: 79, items: [
    'Noten scannen erkennt jetzt auch Dynamik (p, mf, f …), Crescendo-Gabeln, Bögen, Staccato, Akzente und Fermaten',
    'Titel, Komponist, Texter und Stimmennamen werden vom Blatt gelesen',
    'Prüfung nach dem Scan: unstimmige Takte und Töne werden gemeldet, mit Vorschlag zum Übernehmen',
    'Notenansicht: Endlos, A4 oder genau wie die Originalseite',
    'Suche bei IMSLP unter Noten → Dateien',
    'Übe-Vollbild: Player-Leiste frei verschiebbar',
  ] },
];
