# Prompts: die drei Blöcke mit einer KI schreiben lassen

Statt die fertigen Blöcke zu kopieren, könnt ihr sie euch von einem KI-Assistenten schreiben lassen, zum Beispiel ChatGPT, Claude, Copilot oder Gemini. Ihr arbeitet genauso wie mit den fertigen Blöcken: leeres Sandcastle öffnen, zur HS fliegen, dann einen Block nach dem anderen.

So geht ihr vor:

1. Prompt kopieren und in den Chat der KI einfügen.
2. Ab Block 2 an der markierten Stelle euren **kompletten bisherigen Code** aus dem Sandcastle-Editor einfügen.
3. Die Antwort der KI ist der komplette neue Code. Im Editor alles markieren (Strg+A), die Antwort einfügen, **Run**.
4. Fehler in der Konsole? Die Fehlermeldung in den Chat kopieren und die KI um eine Korrektur bitten.

Was die KI liefert, sieht bei jedem etwas anders aus. Vergleicht das Ergebnis mit den Prüfwerten unter jedem Prompt. Wenn ihr nicht weiterkommt, nehmt den fertigen Block aus diesem Ordner.

Euren Token gebt ihr **nicht** in den Chat der KI ein. Die KI schreibt eine Platzhalterzeile, den Token setzt ihr erst in Sandcastle ein.

---

## Block 1: LoD2-Gebäude laden

```text
Ich arbeite in CesiumJS Sandcastle (sandcastle.cesium.com, "New Sandcastle").
Der Code läuft als ES-Modul, top-level await ist erlaubt. Im Editor steht bisher nur:

import * as Cesium from "cesium";
const viewer = new Cesium.Viewer("cesiumContainer");

Erweitere den Code so:
1. Eine Zeile Cesium.Ion.defaultAccessToken = "HIER_EUREN_TOKEN_EINFÜGEN"; als Platzhalter,
   den ich selbst ersetze.
2. Cesium World Terrain als Gelände (viewer.scene.setTerrain(Cesium.Terrain.fromWorldTerrain())).
3. Kamera sofort auf 8.2335° Ost, 49.9775° Nord, 900 m Höhe, schräg nach unten (Pitch -35°).
4. Das 3D-Tileset mit der Cesium-ion-Asset-ID 6169981 laden
   (Cesium.Cesium3DTileset.fromIonAssetId) und zur Szene hinzufügen. Das sind die
   LoD2-Gebäude des Campus der Hochschule Mainz aus einem CityGML.
   Wenn das Laden scheitert, eine verständliche Meldung anzeigen statt abzubrechen.
5. Ein Info-Kasten oben links (per JavaScript erzeugtes div, halbtransparent dunkel).
6. Bei Linksklick auf ein Gebäude (Cesium3DTileFeature) im Info-Kasten alle Attribute
   anzeigen (getPropertyIds / getProperty). Als Überschrift die Adresse aus dieser Liste
   (JSON-Objekt gml:id -> "Straße Nr.", mit fetch laden):
   https://raw.githubusercontent.com/christof2304/greenbim-pv-mainz/main/data/campus_adressen.json
   Steht das Gebäude nicht in der Liste: "Gebäude ohne eigene Adresse". Darunter das Attribut "gml:id".
7. Schattenwurf: viewer.shadows einschalten, das Gelände empfängt Schatten,
   globe.enableLighting. Unten links eine Box mit Auswahl des Stichtags
   (21.03., 21.06., 23.09., 21.12. 2026, Ortszeit Mainz mit MEZ/MESZ) und einem Regler
   für die Uhrzeit (5 bis 22 Uhr). Beides stellt viewer.clock. Daneben Sonnenhöhe und
   Azimut über dem Campus anzeigen (Cesium.Simon1994PlanetaryPositions,
   Transforms.computeIcrfToFixedMatrix, in das lokale Ost-Nord-Oben-System umrechnen).

Gib mir den kompletten Code zurück, Kommentare kurz und auf Deutsch.
```

**Prüfen:** Graue Gebäude stehen auf dem Gelände (nicht 48 m darüber). Ein Klick zeigt Adresse und Attribute, die `gml:id` beginnt mit `DERPLP`. Lucy-Hillebrand-Straße 2 hat die `gml:id` `DERPLP150000jVVi`. Am 21.12. um 12:20 Uhr zeigt die Box etwa 16,6° Sonnenhöhe und 179° Azimut, die Schatten fallen lang nach Norden.

---

## Block 2: PV-Potenzial berechnen und einfärben

```text
Hier ist mein bisheriger CesiumJS-Sandcastle-Code (ES-Modul, top-level await erlaubt):

<<< HIER EUREN KOMPLETTEN CODE EINFÜGEN >>>

Erweitere ihn so, dass jedes Gebäude nach seinem PV-Potenzial eingefärbt wird:

1. Lade mit fetch diese GeoJSON-Datei mit den Dachflächen:
   https://raw.githubusercontent.com/christof2304/greenbim-pv-mainz/main/data/campus_roofs_pv.geojson
   Jedes Feature ist eine Dachfläche (Polygon, Koordinaten lon/lat/Höhe) mit den properties
   building_id (= gml:id des Gebäudes), tilt (Neigung in Grad), azimuth (Ausrichtung in Grad,
   0 = Nord, 90 = Ost, 180 = Süd) und area (Fläche in m²).
2. Lade die Ertragstabelle aus pvlib:
   https://raw.githubusercontent.com/christof2304/greenbim-pv-mainz/main/data/poa_lookup.json
   Aufbau: tilts = [0, 5, ..., 90], azimuths = [0, 10, ..., 350],
   yield_kwh_kwp[i][j] = Jahresertrag in kWh pro kWp für tilts[i] und azimuths[j].
   Schreib eine Funktion, die für beliebige Neigung und Ausrichtung bilinear interpoliert
   (Azimut ringförmig: nach 350 kommt wieder 0).
3. Für jede Dachfläche:
   - Neigung unter 10° = Flachdach: Ertrag für 15° Neigung nach Süden (180°), Belegung 45 %.
   - sonst: Ertrag für Neigung und Ausrichtung des Dachs, Belegung 70 %.
   - Leistung in kWp = Fläche × Belegung × 210 W/m² / 1000.
   - Dächer unter 700 kWh/kWp zählen mit 0 kWp.
   Summiere pro building_id die kWp und die kWh pro Jahr (kWp × Ertrag).
4. Färbe die Gebäude im Tileset über tileset.style (Cesium3DTileStyle, color mit
   evaluateColor in JavaScript, Zuordnung über das Attribut "gml:id") nach dem mittleren
   Ertrag kWh/kWp des Gebäudes: 850 = blau bis 1100 = rot (HSL-Verlauf),
   Gebäude ohne lohnendes Dach grau.
5. Legende unten rechts: Anzahl Gebäude, Summe kWp und GWh/a für den ganzen Campus,
   Farbskala als Verlauf von 850 bis 1100 mit Beschriftung alle 50 kWh/kWp. Zahlen mit deutschem Komma.
6. Beim Klick auf ein Gebäude zeigt der Info-Kasten zusätzlich dessen kWp, kWh/a und kWh/kWp.

Gib mir den kompletten Code zurück, ohne Namen doppelt zu deklarieren.
Kommentare kurz und auf Deutsch.
```

**Prüfen:** Legende ungefähr 450 Gebäude · 14.654 kWp · 14,77 GWh/a. Südseitige Steildächer rot, Nordlagen blau.

---

## Block 3: Gebäude auswählen und Module legen

```text
Hier ist mein bisheriger CesiumJS-Sandcastle-Code (ES-Modul, top-level await erlaubt):

<<< HIER EUREN KOMPLETTEN CODE EINFÜGEN >>>

Erweitere ihn so, dass man ein Gebäude auswählen und PV-Module auf seine Dächer legen kann:

1. Auswählen: Klick auf ein Gebäude färbt es gelb (feature.color), die vorher gewählte
   Auswahl bekommt ihre Potenzialfarbe zurück. Im Info-Kasten erscheinen die Knöpfe
   "Module legen", "Module entfernen" und "Befehl Schritt 5+6".
2. Module legen, für jede Dachfläche des gewählten Gebäudes (Dachflächen aus dem GeoJSON):
   - Modul 1,722 m × 1,134 m, 430 Wp, 2 cm Fuge.
   - Rechne die Dachfläche in ein lokales Koordinatensystem um
     (Cesium.Transforms.eastNorthUpToFixedFrame am ersten Eckpunkt), Dachnormale nach Newell.
   - Steildach (Neigung ab 10°): Module parallel zum Dach in einem Raster entlang der
     Traufe, hochkant und quer ausprobieren, das mit mehr Modulen nehmen. 0,4 m Abstand
     zum Dachrand.
   - Flachdach (unter 10°): Module quer, 15° nach Süden aufgeständert, 1 m Randabstand,
     Reihenabstand so, dass die Wintersonne am 21.12. mittags (16,6° hoch) die nächste
     Reihe nicht verschattet.
   - Ein Modul zählt nur, wenn alle vier Ecken im Dachpolygon liegen und der Randabstand
     eingehalten ist. Verschiebe das Raster in 4 × 4 Schritten und nimm die Lage mit den
     meisten Modulen.
   - Dachflächen unter 800 kWh/kWp bleiben leer.
   - Module als dunkelblaue Polygone mit heller Kante, leicht über dem Dach.
   Im Info-Kasten je Dachfläche Anzahl Module, kWp und kWh/kWp, darunter die Summe:
   Module, kWp, kWh/a und CO₂-Einsparung mit 380 g/kWh.
3. "Befehl Schritt 5+6" zeigt den Hinweis, im Explorer den Ordner python des Repos zu öffnen
   und in die Adresszeile powershell zu tippen. Darunter diese zwei Befehle, jeder in einem
   eigenen Kasten zum Kopieren, mit der gml:id des Gebäudes statt <ID>:
   python citygml_to_ifc.py ../data/campus_lod2.gml <ID> ../data/<ID>.ifc
   python module_layout.py ../data/<ID>.ifc ../data/<ID>_pv.ifc

Gib mir den kompletten Code zurück, ohne Namen doppelt zu deklarieren.
Kommentare kurz und auf Deutsch.
```

**Prüfen:** Gebäude `DERPLP150000jSeO` (Einfamilienhaus mit Satteldach) ergibt mit dem fertigen Block 52 Module und 22,4 kWp. Eine KI-Lösung darf etwas abweichen. Fragt euch, woran das liegt: Raster, Randabstand oder Prüfung der Ecken?
