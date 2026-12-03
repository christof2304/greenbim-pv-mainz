# Ermittlung des PV-Potenzials von Gebäuden mittels Open-Source-Software

Gastvortrag im Wahlmodul **Green Building Information Modeling**, Hochschule Mainz
Montag, 07.12.2026, 17:00–18:30 Uhr (online)

> Muss man Software kaufen, um herauszufinden, wie viel Solarstrom ein Dach liefert?
> Nein. In diesem Repo steckt der komplette Weg vom amtlichen 3D-Stadtmodell bis zum BIM-Modell mit PV-Belegung, und zwar ausschließlich mit offenen Werkzeugen.

![Ablauf](docs/ablauf.svg)

| Schritt | Was | Werkzeug | Wer |
|---|---|---|---|
| 1 | Cesium-ion-Account anlegen | Browser | **ihr, vorab** ([Vorbereitung](00_vorbereitung.md)) |
| 2 | LoD2-Daten (CityGML) laden und in Cesium ion hochladen | ion | **gemeinsam** |
| 3 | Daten in Sandcastle anzeigen, Sonnenstand berechnen | CesiumJS | **gemeinsam** |
| 4 | Einstrahlung auf jede Dachfläche berechnen und einfärben | CesiumJS | **gemeinsam** (Mitmach-Code mit Lücken) |
| 5 | Ein Gebäude aus CityGML in ein echtes IFC-Modell umwandeln | Python, IfcOpenShell, Bonsai | Demo |
| 6 | Jahresertrag simulieren, Module aufs Dach legen | pvlib, IfcOpenShell, Bonsai | Demo, danach eure Hausarbeit |

## Inhalt

```
data/
  campus_lod2.gml            LoD2-Ausschnitt Campus HS Mainz + Bretzenheim (450 Gebäude)
  campus_roofs.geojson       1205 Dachflächen mit Neigung, Azimut, Fläche
  campus_roofs_pv.geojson    + Einstrahlung, Ertrag, Eignung (für Sandcastle)
  campus_roofs_pv.csv        dasselbe als Tabelle (Excel: Trennzeichen ;)
  poa_lookup.json            Jahreseinstrahlung/Ertrag nach Neigung x Azimut (Mainz)
  tmy_mainz.csv              Referenzwetterjahr (PVGIS) für Mainz
  haus_bretzenheim(_pv).ifc  Einfamilienhaus (Satteldach) als IFC, mit PV-Belegung
  hs_mainz_gebaeude(_pv).ifc Hochschulgebäude (Flachdach) als IFC, mit PV-Belegung
sandcastle/
  mitmachen/                 Mitmachteil der Vorlesung: 3 Blöcke zum Anhängen
    block1_gebaeude.js       LoD2-Gebäude aus Cesium ion, Attribute per Klick
    block2_pv_potenzial.js   PV-Potenzial berechnen, Gebäude einfärben
    block3_module.js         Gebäude auswählen, PV-Module legen, Python-Befehl
    README.md                Anleitung Schritt für Schritt
  01_load_ion.js             eigenes ion-Asset laden, Attribute per Klick
  02_sun.js                  Sonnenstand über dem Campus
  schritt4/                  Einstrahlung in 4 Stufen, jede Stufe eine lauffähige Datei
    stufe0_start.js          drei Lücken, Dächer weiß
    stufe1_farbe.js          TODO 1 gelöst
    stufe2_normale.js        TODO 2 gelöst
    stufe3_einfallswinkel.js TODO 3 gelöst = Lösung
    README.md                die drei Code-Zeilen zum Kopieren
  make_stufen.py             erzeugt die Stufen aus schritt4/_vorlage.js
python/
  clip_citygml.py            Kachel zuschneiden
  citygml_roofs.py           Dachflächen aus CityGML -> GeoJSON
  pv_yield.py                Einstrahlung und Ertrag (pvlib, PVGIS-TMY)
  citygml_to_ifc.py          ein Gebäude -> georeferenziertes IFC4
  ifc_roofs.py               Dachflächen aus beliebigem IFC (z. B. Revit) bewerten
  module_layout.py           Modulbelegung als IfcSolarDevice ins IFC schreiben
  SCHRITT5.md                Anleitung: Gebäude-ID aus Sandcastle → IFC
  SCHRITT6.md                Anleitung: Modulbelegung, Ertrag, Ökobilanz
```

## Schnellstart Sandcastle (Mitmachteil)

1. https://sandcastle.cesium.com öffnen, **New Sandcastle** klicken.
2. Mit der Lupe (Geocoder) nach `Lucy-Hillebrand-Straße Mainz` suchen und hinfliegen.
3. [`block1_gebaeude.js`](sandcastle/mitmachen/block1_gebaeude.js) unten anhängen, Token aus dem Zoom-Chat einsetzen, **Run**: LoD2-Gebäude der HS.
4. [`block2_pv_potenzial.js`](sandcastle/mitmachen/block2_pv_potenzial.js) anhängen, **Run**: Gebäude nach PV-Potenzial eingefärbt.
5. [`block3_module.js`](sandcastle/mitmachen/block3_module.js) anhängen, **Run**: Gebäude anklicken, **Module legen**.

Details und Fehlerhilfe: [`sandcastle/mitmachen/README.md`](sandcastle/mitmachen/README.md).

## Schnellstart Python (Schritte 5–6)

Ausführliche Anleitungen:
- Schritt 5 (Gebäude aus Sandcastle auswählen → IFC): [`python/SCHRITT5.md`](python/SCHRITT5.md)
- Schritt 6 (Module legen, Ertrag, Ökobilanz): [`python/SCHRITT6.md`](python/SCHRITT6.md)

```bash
cd python
pip install -r requirements.txt

# eigenes Revit-/Archicad-Modell bewerten:
python ifc_roofs.py ../pfad/zu/eurem_modell.ifc
python module_layout.py ../pfad/zu/eurem_modell.ifc eurem_modell_pv.ifc

# kompletter Weg ab CityGML (andere Gebäude-ID per Klick in Cesium ermitteln):
python citygml_roofs.py ../data/campus_lod2.gml ../data/campus_roofs.geojson
python pv_yield.py ../data/campus_roofs.geojson ../data/campus_roofs_pv.geojson
python citygml_to_ifc.py ../data/campus_lod2.gml DERPLP150000jSeO haus.ifc
python module_layout.py haus.ifc haus_pv.ifc
```

Die IFC-Dateien lassen sich in **Blender + Bonsai** öffnen (kostenlos, https://bonsaibim.org), ebenso in jedem anderen IFC-Viewer und in Revit.
Die Psets `PV_Potenzial`, `PV_Belegung` und `PV_Anlage` enthalten die Ergebnisse.

## Andere Orte

LoD2-Daten für ganz Rheinland-Pfalz gibt es frei als 2×2-km-Kacheln unter
`https://geobasis-rlp.de/data/geb3dlo/current/gml/LoD2_32_<E km>_<N km>_2_RP.gml`, wobei E und N gerade km-Werte in UTM32 sind.
Die anderen Bundesländer bieten ihre LoD2-Daten ebenfalls als Open Data an, z. B. Hessen, NRW, Bayern und Berlin.
Für einen anderen Ort müssen `LAT`/`LON` in `pv_yield.py` angepasst und `data/tmy_mainz.csv` gelöscht werden. Das Referenzjahr wird dann neu von PVGIS geladen.

## Was das Modell (noch) nicht kann – Diskussionsstoff

- **Verschattung**: Nachbargebäude, Bäume und Gauben werden bei der Jahreszahl nicht berücksichtigt. In Sandcastle sieht man die Schatten zwar, sie fließen aber nicht in die Berechnung ein.
- LoD2-Dächer sind generalisiert, Dachfenster, Gauben und Schornsteine fehlen. Deshalb gibt es einen pauschalen Belegungsgrad von 70 %.
- Statik, Brandschutzabstände, Denkmalschutz und Netzanschluss bleiben außen vor.
- Graue Energie und CO₂ der Module, also die Ökobilanz, ist die Brücke zu eurer Hausarbeit.

## Quellen und Lizenzen

- 3D-Gebäudemodelle LoD2: © GeoBasis-DE / LVermGeoRP (2026), [dl-de/by-2-0](https://www.govdata.de/dl-de/by-2-0), Ausschnitt und Weiterverarbeitung durch den Autor
- Wetterdaten: PVGIS © European Union, 2001–2026
- Code: MIT-Lizenz
