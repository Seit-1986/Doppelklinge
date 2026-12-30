# Doppelklinge

Ein lokales Koop-Jump’n’Run für zwei an einer Tastatur. Diese erste Version verwendet eigene animierte 2D-Pixelgrafik, Canvas und Web Audio für Spieleffekte. Musik ist vorerst ausgenommen.

## Start

Das Repo herunterladen und im entpackten Ordner `index.html` öffnen. Alternativ im Projektordner `python3 -m http.server 8000` starten und [localhost:8000](http://localhost:8000) besuchen. Kein Build und keine externen Dienste nötig. Für verlässliche Speicherstände denselben Browser und dieselbe Adresse verwenden. Bei lokalen Dateien kann der Browser die Speicherung einschränken.

| Aktion | Glut (rot) | Frost (blau) |
| --- | --- | --- |
| Laufen | A / D | ← / → |
| Springen | W | ↑, erneut für Doppelsprung |
| Unten | S hält ab dem Schwertfund den Schild | ↓ beschleunigt den Fall |
| Angreifen, auch gehalten | F | L |
| Waffe wechseln | Q | K |
| Spurt ab dem zweiten Sieg | S + F | ↓ + L |

Esc pausiert, M schaltet den Ton um. Im Pausenmenü könnt ihr zum letzten Feuer zurückkehren. Die aktuelle Spielzeit steht im Pausenmenü und am Ende. Beim Laden wird die Zeit des gespeicherten Feuers verwendet.

## Gemeinsamer Weg

Die folgenden Festlegungen sind Entwurfsentscheidungen für den ersten Spieltest.

- Beide kommen nur gemeinsam rechts durch das Tor. Erst springen, im zweiten Raum Spitzen überspringen, im dritten das Schwert einsammeln. Danach alle Gegner im Raum besiegen.
- Für Siegel stellt sich Glut auf die rote Rune und hält S. Frost hält auf der blauen Rune ↓. Hohe Siegel erfordern einen zweiten Sprung nahe dem Scheitelpunkt. Das gelöste Rätsel baut Glut eine Brücke.
- Fünf Herzen pro Figur. Ein Sturz kostet alle Herzen. Nach drei Sekunden springt der gefallene Partner mit zwei Sekunden Schutz aus dem Überlebenden. Über einem Abgrund oder direkt an Spitzen dient dessen letzte sichere Position als Rückfallpunkt.
- Die Räume 1, 9 und 16 aktivieren beim Betreten ein Leuchtfeuer und heilen beide. Bei gemeinsamem Tod startet ihr dort mit voller Gesundheit und unbegrenzten Versuchen. Räume ab dem Feuer inklusive Boss werden neu aufgebaut. Freigeschaltete Ausrüstung bleibt erhalten. Der Browser speichert am Feuer automatisch. Neues Spiel und Abschluss löschen den Speicherstand.
- Jeder Raum passt komplett ins Bild. Beide Lichtkreise folgen den Figuren und ihrer Blickrichtung. Entfernte Bereiche werden wieder dunkel. Das Wetter ist an das Reich gebunden.
- Beide erhalten dieselben Belohnungen. Waffen lassen sich unabhängig wechseln, passive Fähigkeiten kombinieren sich. Nach dem letzten Sieg fliegt ihr mit gehaltenem Sprung zum Morgenfeuer.

## Reiche und Belohnungen

| Reich | Besonderheit | Boss und Angriff | Gemeinsamer Gewinn |
| --- | --- | --- | --- |
| Mondforst | Sicherer Einstieg | Geweihkönig, Bodenwelle | Speer |
| Regenwacht | Regen und Rutschen | Kettenturm, Rückkehrgeschosse | Spurt |
| Eisenwerk | Förderbänder | Pressmeister, fallende Gewichte | Gewehr mit Zielhilfe |
| Fremdmond | Niedrige Schwerkraft | Orbitauge, Projektilringe | Gleiten mit gehaltenem Sprung |
| Glaswüste | Hitze und Sand | Sichelpharao, Wellenklingen | Brandschaden |
| Tiefenstadt | Auftrieb | Flutkrake, Blasensäulen | Ein Herz pro Raum |
| Eisgrat | Schnee und Eis | Frosthirsch, Ansturm mit abprallenden Geschossen | Dreifachschuss |
| Donnerkliff | Sturm und Seitenwind | Blitzlanze, markierte Einschläge | Rückstoß |
| Feuerschlund | Thermik | Basaltdrache, Lava im Bogen | Landeschaden an Gegnern |
| Prismagrotte | Sprungverstärkung | Spiegelprisma, Teleport und Streuschuss | Durchdringende Schüsse |
| Nachtchor | Pulsierendes Licht | Grabkantor, seitliche Schallwellen | Nahkampfsiege heilen |
| Sonnenhof | Wechselnde Schwerkraft | Sonnenkaiser, Strahlen und Fächer | Freier Flug im Epilog |

## Prüfung der Akzeptanzkriterien

`python3 tests/browser.py` benötigt Python mit Playwright sowie Chromium. Der Test startet einen temporären lokalen Server und nutzt einen isolierten Browser. Er lädt Räume gezielt, simuliert Eingaben und prüft Zustandswechsel. Die Arena-Tests kämpfen mit regulärem Schaden. Die Tests ersetzen keinen vollständigen menschlichen Durchlauf.

| Kriterien | Stand |
| --- | --- |
| A01, A02, A17 | Gleichzeitige Bewegungs- und Sprungeingaben in Chromium unter Linux getestet. MacBook, Safari und Grenzen der Tastatur bei vielen gleichzeitig gedrückten Tasten noch offen. |
| A03 | Einzelne Rune genügt nicht. Beide Runen sowie Doppelsprünge zu hohen Siegeln getestet. |
| A04, A15, A16 | Wechsel aller Reiche geprüft. Landschaft, Gegner, Wetter und Physik wechseln. Die Übergänge erzählen kurze Zwischentexte. Musik zurückgestellt. |
| A05–A07 | Reihenfolge, Schwertfund, Nahkampftreffer, Partikel und Waffenfortschritt getestet. |
| A08, A09, A13 | Einzelrückkehr, Gruppentod, Feuer vor jeder Arena und Boss-Neustart getestet. |
| A10, A18 | Startbild und Beispielräume in Chromium gesichtet. Licht, Pixelgrafik, animierte Hintergründe, Leuchteffekte und Spielgeräusche vorhanden. Biom-Musik ausstehend. |
| A11 | Zielwert 60 Minuten, etwa fünf pro Reich mit 15 Hindernisräumen, Rast und Boss. Reale Dauer und Balancing noch nicht durch zwei Menschen validiert. |
| A12, A14 | Zwölf automatisierte Kämpfe, Siegfenster, Waffenfortschritt und Epilog getestet. Einzelwirkungen aller passiven Fähigkeiten noch nicht separat abgenommen. |

Die lokal eingebundenen Schriften Cinzel und IBM Plex Mono stammen aus Fontsource. Lizenztexte liegen in `assets/`. Optionale eigene Musik lässt sich als elfter Eintrag je Reich in `world.js` über einen relativen Audiopfad eintragen.
