# Mitmachen: PV-Potenzial der HS Mainz in Sandcastle

Ihr braucht nur einen Browser. Der Code kommt in drei Blöcken, die ihr nacheinander **unten anhängt**. Nach jedem Block klickt ihr auf **Run** (oder drückt F8).

Einen Block kopieren: Datei öffnen, oben rechts auf *Copy raw file* klicken, in Sandcastle ans Ende einfügen.

Ihr könnt die Blöcke auch von einer KI schreiben lassen. Die Prompts dafür stehen in [PROMPTS.md](PROMPTS.md).

## 1. Leeres Sandcastle öffnen

[sandcastle.cesium.com](https://sandcastle.cesium.com) öffnen, oben links auf **New Sandcastle** klicken und mit **</>** den Code-Editor öffnen. Dort stehen nur drei Zeilen:

```js
import * as Cesium from "cesium";

const viewer = new Cesium.Viewer("cesiumContainer");
```

## 2. Zur HS Mainz fliegen

Oben rechts auf die **Lupe** klicken, `Lucy-Hillebrand-Straße Mainz` eingeben und den Vorschlag „Lucy-Hillebrand-Straße, 55128 Mainz“ anklicken oder Enter drücken. Cesium sucht die Adresse (Geocoder) und fliegt hin. Noch seht ihr nur Luftbild und Gelände, aber keine Gebäude.

## 3. Block 1: LoD2-Gebäude laden → [block1_gebaeude.js](block1_gebaeude.js)

Anhängen und **Run** klicken. Vorher in der Zeile `// Cesium.Ion.defaultAccessToken = "HIER_EUREN_TOKEN_EINFÜGEN";` die `//` löschen und euren eigenen Token einsetzen, bei `ION_ASSET_ID` eure Asset-ID eintragen. Wie ihr beides bekommt (kostenloser Account, Upload von `campus_lod2.gml`): [README im Hauptordner](../../README.md#eigener-cesium-ion-account).

Ergebnis: Die grauen LoD2-Gebäude aus dem CityGML stehen auf dem Campus. Ein Klick auf ein Gebäude zeigt seine Adresse, die `gml:id` und alle Attribute. Das Hauptgebäude der Hochschule, Lucy-Hillebrand-Straße 2, hat die `gml:id` `DERPLP150000jVVi`. Eine Hausnummer hat im Kataster meist nur das Hauptgebäude; Neben- und Anbauten stehen „ohne eigene Adresse“ da.

Außerdem werfen die Gebäude Schatten. Unten links wählt ihr einen Stichtag (21.03., 21.06., 23.09., 21.12.) und stellt mit dem Regler die Uhrzeit ein. Daneben stehen Sonnenhöhe und Azimut. Mit Play in der Uhr unten links läuft der Tag ab. Probiert den 21.12. um 12:20 Uhr: Die Sonne steht nur 16,6° hoch. Mit genau diesem Wert legt Block 3 den Reihenabstand auf Flachdächern fest.

Ohne Token gibt es keine Gebäude. Die Blöcke 2 und 3 funktionieren trotzdem, sie zeigen dann die Dachflächen.

Die Kästen (Info, Sonne und Schatten, später die Legende) lassen sich an ihrer Titelleiste verschieben und mit **–** einklappen, falls sie etwas verdecken.

## 4. Block 2: PV-Potenzial berechnen und einfärben → [block2_pv_potenzial.js](block2_pv_potenzial.js)

Anhängen und **Run** klicken. Der Block lädt zwei Dateien aus diesem Repo:

- die Dachflächen mit Neigung, Ausrichtung und Fläche;
- die Ertragstabelle aus pvlib.

Für jede Dachfläche sucht er in der Tabelle den Ertrag in kWh/kWp heraus und summiert pro Gebäude.

Ergebnis: Die Gebäude haben jetzt Farben, von blau (850 kWh/kWp) bis rot (1100 kWh/kWp). Gebäude ohne lohnendes Dach bleiben grau. Unten rechts steht das Potenzial des ganzen Campus, ein Klick auf ein Gebäude zeigt kWp und kWh/a.

## 5. Block 3: Gebäude auswählen und Module legen → [block3_module.js](block3_module.js)

Anhängen und **Run** klicken.

1. **Auswählen:** Ein Gebäude anklicken, es wird weiß.
2. **Module legen:** Die Module werden so verteilt wie in `python/module_layout.py`. Auf geneigten Dächern liegen sie parallel zum Dach. Auf Flachdächern sind sie 15° nach Süden aufgeständert, mit einem Reihenabstand, bei dem die Reihen sich im Winter nicht verschatten. Ihr seht die Zahl der Module, kWp, kWh/a und CO₂.
3. **Befehl Schritt 5+6:** Zeigt den Python-Befehl, mit dem aus genau diesem Gebäude ein IFC mit PV-Modulen wird.

## Etwas klappt nicht?

- **Rote Meldung in der Konsole:** Wahrscheinlich wurde ein Block doppelt eingefügt (`Identifier ... has already been declared`). Den Editor leeren, die drei Startzeilen stehen lassen und die Blöcke noch einmal der Reihe nach anhängen.
- **Kamera springt nach Run zurück:** Das ist normal, denn Run startet alles neu. Ab Block 1 fliegt die Kamera selbst zum Campus.
