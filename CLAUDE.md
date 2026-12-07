# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Teaching material for a guest lecture (HS Mainz, module “Green Building Information Modeling”, 07.12.2026): PV potential from the official LoD2 city model (CityGML) to a BIM model (IFC) using only open tools — Cesium ion/Sandcastle, IfcOpenShell/Bonsai, pvlib. Audience: students who will paste the Sandcastle code and run the Python scripts on Windows. All user-facing text (comments, READMEs, panel strings) is German. Public repo: `christof2304/greenbim-pv-mainz`.

## Pipeline (data flows through files in `data/`)

```
CityGML tile (RLP open data) ─clip_citygml.py→ data/campus_lod2.gml ──(upload)→ Cesium ion asset 6169981 (3D Tiles)
   └─citygml_roofs.py→ campus_roofs.geojson ─pv_yield.py→ campus_roofs_pv.geojson + .csv + poa_lookup.json + tmy_mainz.csv
            └─(--adressen)→ campus_adressen.json                     │ (both fetched by Sandcastle from raw.githubusercontent.com/…/main/data/)
   └─citygml_to_ifc.py <gml_id>→ building.ifc ─module_layout.py→ building_pv.ifc (IfcSolarDevice)
                     own Revit IFC ─ifc_roofs.py / module_layout.py┘
```

Run everything from `python/` (paths are relative `../data/...`):

```bash
cd python
pip install -r requirements.txt
python clip_citygml.py <LoD2_32_444_5536_2_RP.gml> ../data/campus_lod2.gml --bbox 444300 5536900 445400 5537900 --epsg
python citygml_roofs.py ../data/campus_lod2.gml ../data/campus_roofs.geojson --adressen ../data/campus_adressen.json
python pv_yield.py ../data/campus_roofs.geojson ../data/campus_roofs_pv.geojson   # uses cached data/tmy_mainz.csv, else fetches PVGIS
python citygml_to_ifc.py ../data/campus_lod2.gml DERPLP150000jSeO ../data/haus_bretzenheim.ifc
python module_layout.py ../data/haus_bretzenheim.ifc ../data/haus_bretzenheim_pv.ifc
python ifc_roofs.py some_model.ifc
```

There is no test suite. Verification used so far:
- IFC scripts print `Validierung: N Meldungen` (ifcopenshell.validate with express rules) — must stay 0.
- Reference results to compare against after changes: `jSeO` → 52 modules / 22.4 kWp; `DERPLP200003IGOM` → 720 / 309.6 kWp; `jVVf` (flat roof) → 727 / 312.6 kWp; yield optimum 35°/190° ≈ 1093 kWh/kWp.
- JS: `node --check` on a copy renamed to `.mjs` (files use top-level `await` and `import`), then a real run in https://sandcastle.cesium.com.
- Renders: `blender -b --python python/render_bonsai.py -- <in.ifc> <out.png> [az] [elev]` (use absolute paths with forward slashes). Never call `read_factory_settings` in Blender scripts — it disables extensions and Blender tries to delete Bonsai's wheels.

On this machine Python packages are in the user site-packages, so do not run scripts with `python -I`.

## Sandcastle code (`sandcastle/`)

- **Lecture hands-on = `sandcastle/mitmachen/`** (replaces the old ion-upload/TODO flow): students open an empty New Sandcastle, geocode „Lucy-Hillebrand-Straße Mainz“, then append `block1_gebaeude.js` (ion tileset + click info + shadows with a date/time box driving `viewer.clock`, sun elevation/azimuth via `Simon1994PlanetaryPositions`), `block2_pv_potenzial.js` (colours whole LoD2 buildings by kWh/kWp from `campus_roofs_pv.geojson` + `poa_lookup.json` via `tileset.style`, falls back to roof entities without token) and `block3_module.js` (select building, lay modules, show the Python command). Block 1 also defines the UI kit (one `<style>` with `.glas` classes plus `widget(titel, pos, breite)`, which returns the content div of a draggable, collapsible glass box; Sandcastle's own button styles need the `!important`s); blocks 2 and 3 use it. Block 1 also defines `DATA` (raw GitHub data URL) and `adresse(id)` from `campus_adressen.json` (street + number from `bldg:address`; ALKIS gives a number mostly to the main building only, e.g. Lucy-Hillebrand-Straße 2 = `DERPLP150000jVVi`, while `jVVf` has none). Blocks share top-level names (`viewer`, `DATA`, `adresse`, `widget`, `panel`, `zeige`, `tileset`, `handler`, `gebaeudeId`, `zusatzInfo`, `daecher`, `gebaeudeFarbe`…), so they only run appended in order. Test via Sandcastle share URLs (`#c=` + base64 deflate of the code), since paste can't be automated. Block 3's layout gives `jVVf` 730 modules (JS uses ENU/geographic north, Python the UTM grid), the other references match.
- New Sandcastle uses ES modules: every file needs `import * as Cesium from "cesium";` and, if it uses toolbar helpers, `import Sandcastle from "Sandcastle";`.
- `block3_module.js` re-implements `module_layout.py` in JS (same constants, same packing with 4×4 grid phases, same setback-as-true-distance test, same `poa_lookup.json` interpolation). When changing layout logic or constants in one, change the other and re-check the reference numbers above.
- The Cesium ion token is never committed; files keep the commented placeholder line `// Cesium.Ion.defaultAccessToken = "HIER_EUREN_TOKEN_EINFÜGEN";` (students are told to remove exactly those `//`). `ION_ASSET_ID = 6169981` is the author's own asset, so students need either the temporary token from the author's ion account (posted in the Zoom chat during the lecture, deleted afterwards) or their own ion account with their own upload of `campus_lod2.gml`, token and asset ID. Without a token only the grey LoD2 buildings are missing; the roof GeoJSON still loads from GitHub. Data URLs point at the `main` branch on GitHub, so data changes only take effect for students after a push (raw.githubusercontent caches ~5 min; pin a commit SHA when testing).

## Coordinates and heights (easy to get wrong)

- CityGML: ETRS89/UTM32 (EPSG:25832), heights DHHN2016 normal heights. `clip_citygml.py --epsg` rewrites `srsName` to `urn:ogc:def:crs,crs:EPSG::25832,crs:EPSG::7837` so ion recognizes it.
- GeoJSON for Cesium (`citygml_roofs.py`): WGS84 lon/lat with **ellipsoidal** height = normal height + `UNDULATION_MAINZ` (48.2 m, GCG2016) + `OVERLAY_OFFSET` (0.3 m, display-only to avoid z-fighting with the ion tiles). `tilt`/`azimuth` (0° = north, clockwise) are computed with a Newell normal; UTM grid convergence (~0.6°) is ignored.
- IFC (`citygml_to_ifc.py`): IFC4, metres, local origin at the building's SW corner at ground height, `IfcMapConversion` to EPSG:25832 + DHHN2016 with no rotation. LoD2 surfaces are extruded inward (roof 0.25 m, wall/ground 0.30 m); `ClosureSurface` is skipped.
- `ifc_roofs.py` reads roof planes generically from tessellated geometry (clusters triangles by plane, drops strips < 0.6 m wide) and converts azimuth to true north via `IfcMapConversion` X-axis or `TrueNorth` — this is what makes arbitrary Revit exports work.

## Conventions that matter

- Roofs with tilt < 10° (`FLAT_LIMIT`) are treated as flat: south-facing racks at 15°, row pitch from the 16.6° winter-solstice noon sun, module rows follow the (slightly tilted) roof plane height. ≥ 10°: modules parallel to the roof. Roof planes below 800 kWh/kWp are not populated.
- `pv_yield.py`'s `evaluate_roof` uses blanket coverage factors (70 % pitched, 45 % flat) for the `PV_Potenzial` estimate; `module_layout.py` gives the actual layout. They intentionally differ.
- Psets written: `CityGML_Herkunft`, `PV_Potenzial` (step 5), `PV_Modul` on the `IfcSolarDeviceType`, `PV_Belegung` per roof slab, `PV_Anlage` per building (step 6). Modules share one mapped type geometry.
- Data licence attribution “GeoBasis-DE / LVermGeoRP (2026), dl-de/by-2-0” must stay in README, LICENSE and the ion asset description.
- The slide deck source is a claude.ai Slides artifact (https://claude.ai/artifact/DYfrDt9EMFsAKbHNbV4po8); `docs/folien.pdf` is a manual PDF export of it for students (no speaker notes), so re-export it after slide changes. Slide text references file names in `sandcastle/mitmachen/` and `python/SCHRITT5.md`/`SCHRITT6.md`, so renames must be reflected there too.
- The official lecture title is „Ermittlung des PV-Potenzials von Gebäuden mittels Open-Source-Software“ (README, deck title, cover). Note that Cesium ion itself is a free hosted service, not open source; CesiumJS, IfcOpenShell, Bonsai and pvlib are.
- The pre-lecture info for the module lecturer (concept, schedule, student preparation) is a claude.ai Docs artifact: https://claude.ai/artifact/SKBynNfxfNKQxsAqMSRps5. Keep it consistent with `00_vorbereitung.md`.
