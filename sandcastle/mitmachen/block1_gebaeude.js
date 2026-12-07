
// =====================================================================
//  BLOCK 1 · LoD2-Gebäude der Hochschule aus Cesium ion
//  Unten an den Code im Editor anhängen, dann "Run" (F8).
// =====================================================================

// Eigener ion-Token (ion.cesium.com → Access Tokens): die beiden // am Zeilenanfang löschen, Token einsetzen
// Cesium.Ion.defaultAccessToken = "HIER_EUREN_TOKEN_EINFÜGEN";
// Eure Asset-ID nach dem Upload von data/campus_lod2.gml (6169981 ist das Asset aus dem Vortrag)
const ION_ASSET_ID = 6169981; // CityGML-Ausschnitt Campus HS Mainz (LoD2, als 3D Tiles)
// Weitere Daten liegen im GitHub-Repo zur Vorlesung (mit Python aus demselben CityGML erzeugt)
const DATA = "https://raw.githubusercontent.com/christof2304/greenbim-pv-mainz/main/data/";

// Gelände statt glatter Erdkugel: Die Gebäude haben echte Höhen und sollen nicht schweben
viewer.scene.setTerrain(Cesium.Terrain.fromWorldTerrain());

// Nach jedem "Run" fängt die Kamera neu an, darum fliegen wir hier direkt zum Campus
viewer.camera.flyTo({
  destination: Cesium.Cartesian3.fromDegrees(8.2335, 49.9775, 900),
  orientation: { heading: Cesium.Math.toRadians(-20), pitch: Cesium.Math.toRadians(-35) },
  duration: 0,
});

// ---- Bedienoberfläche: Kästen in Glas-Optik, an der Titelleiste verschiebbar und einklappbar ----
const stil = document.createElement("style");
stil.textContent = `
.glas { position:absolute; z-index:1; overflow:hidden; color:#f3f5f6; font:13px/1.45 system-ui, sans-serif;
  background:rgba(16,22,28,.55); backdrop-filter:blur(14px) saturate(160%); -webkit-backdrop-filter:blur(14px) saturate(160%);
  border:1px solid rgba(255,255,255,.18); border-radius:12px; box-shadow:0 8px 28px rgba(0,0,0,.35); }
.glas-kopf { display:flex; align-items:center; padding:6px 8px 6px 12px; font-weight:600; cursor:grab;
  user-select:none; touch-action:none; background:rgba(255,255,255,.07); border-bottom:1px solid rgba(255,255,255,.1); }
.glas-kopf span { flex:1; }
.glas-kopf button { all:unset; cursor:pointer; width:24px; line-height:22px; text-align:center; border-radius:6px;
  background:none !important; border:none !important; padding:0 !important; box-shadow:none !important; }
.glas-kopf button:hover { background:rgba(255,255,255,.18) !important; }
.glas-inhalt { padding:10px 12px; max-height:calc(100vh - 260px); overflow:auto; user-select:text; }
.glas.zu .glas-inhalt { display:none !important; }
.glas hr { border:none; border-top:1px solid rgba(255,255,255,.15); margin:8px 0; }
.glas-inhalt button, .glas select { font:inherit; color:inherit !important; background:rgba(255,255,255,.12) !important;
  border:1px solid rgba(255,255,255,.25) !important; border-radius:8px !important; padding:4px 10px !important;
  margin:2px 0; cursor:pointer; box-shadow:none !important; }
.glas-inhalt button:hover { background:rgba(242,169,59,.35) !important; border-color:#f2a93b !important; }
.glas option { color:#111; background:#fff; }
.glas input[type=range] { accent-color:#f2a93b; }`;
document.head.appendChild(stil);

// Neuer Kasten mit Titelleiste; pos z. B. { top: 10, left: 10 } oder { bottom: 40, right: 10 }.
// Gibt den Inhaltsbereich zurück, in den die Blöcke schreiben.
function widget(titel, pos, breite = 350) {
  const box = document.createElement("div");
  box.className = "glas";
  box.style.width = breite + "px";
  for (const [seite, px] of Object.entries(pos)) box.style[seite] = px + "px";
  box.innerHTML = `<div class="glas-kopf"><span>${titel}</span><button title="Ein-/Ausklappen">–</button></div>` +
    `<div class="glas-inhalt"></div>`;
  document.getElementById("cesiumContainer").appendChild(box);
  const [kopf, inhalt] = box.children;
  const knopf = kopf.querySelector("button");
  knopf.onclick = () => { knopf.textContent = box.classList.toggle("zu") ? "+" : "–"; };
  // Ziehen an der Titelleiste: Kasten folgt der Maus (oder dem Finger), bleibt im Bild
  kopf.addEventListener("pointerdown", (e) => {
    if (e.target === knopf) return;
    for (const b of document.querySelectorAll(".glas")) b.style.zIndex = 1;
    box.style.zIndex = 2;                                // gezogener Kasten liegt oben
    const r = box.getBoundingClientRect(), rahmen = box.parentElement.getBoundingClientRect();
    const dx = e.clientX - r.left, dy = e.clientY - r.top;
    kopf.setPointerCapture(e.pointerId);
    kopf.onpointermove = (m) => {
      box.style.left = Math.min(Math.max(m.clientX - rahmen.left - dx, 0), rahmen.width - r.width) + "px";
      box.style.top = Math.min(Math.max(m.clientY - rahmen.top - dy, 0), rahmen.height - kopf.offsetHeight) + "px";
      box.style.right = box.style.bottom = "auto";
    };
    kopf.onpointerup = () => { kopf.onpointermove = null; };
  });
  return inhalt;
}

// Info-Kasten oben links (die späteren Blöcke schreiben auch hinein).
// Cesiums eigene Infobox blenden wir aus, unser Kasten zeigt dasselbe.
const panel = widget("Info", { top: 10, left: 10 });
if (viewer.infoBox) viewer.infoBox.container.style.display = "none";
const zeige = (html) => { panel.innerHTML = html; };

let tileset = null;
try {
  tileset = await Cesium.Cesium3DTileset.fromIonAssetId(ION_ASSET_ID);
  viewer.scene.primitives.add(tileset);
  zeige("<b>Block 1</b><br>LoD2-Gebäude geladen. Klickt auf ein Gebäude.");
} catch (e) {
  zeige("<b>Keine LoD2-Gebäude</b><br>Token fehlt oder ist abgelaufen (Zeile " +
    "<code>Cesium.Ion.defaultAccessToken</code>). Die nächsten Blöcke funktionieren trotzdem: " +
    "Sie zeigen dann die Dachflächen statt der Gebäude.");
  console.log("Tileset nicht geladen:", e);
}

// ---- Schattenwurf je Tages- und Jahreszeit ------------------------------------------
// Cesium berechnet den Sonnenstand aus Datum und Uhrzeit der Zeitleiste
viewer.shadows = true;                                   // Gebäude werfen Schatten
viewer.terrainShadows = Cesium.ShadowMode.RECEIVE_ONLY;  // Gelände empfängt Schatten
viewer.shadowMap.softShadows = true;
viewer.shadowMap.maximumDistance = 3000;
viewer.scene.globe.enableLighting = true;                // Tag und Nacht auf dem Gelände

// Vier Stichtage, Ortszeit Mainz (MEZ = UTC+1, Sommerzeit MESZ = UTC+2)
const STICHTAGE = {
  "21.03. Frühling": "2026-03-21T{t}+01:00",
  "21.06. Sommer": "2026-06-21T{t}+02:00",
  "23.09. Herbst": "2026-09-23T{t}+02:00",
  "21.12. Winter": "2026-12-21T{t}+01:00",
};
const sonnenBox = widget("Sonne und Schatten", { bottom: 140, left: 10 }); // unten links, über der Uhr
sonnenBox.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;align-items:center";
sonnenBox.innerHTML =
  `<select>${Object.keys(STICHTAGE).map((t) => `<option>${t}</option>`).join("")}</select>` +
  `<input type="range" min="300" max="1320" step="10" value="840" style="flex:1">` +
  `<span style="width:100%"></span>`;
const [tagWahl, zeitRegler, sonnenInfo] = sonnenBox.children;
tagWahl.value = "21.06. Sommer";

// Sonnenhöhe und -richtung über dem Campus (wie im Abschnitt "Sonnenstand" der Folien)
const CAMPUS = Cesium.Cartesian3.fromDegrees(8.2335, 49.986);
const campusInv = Cesium.Matrix4.inverse(
  Cesium.Transforms.eastNorthUpToFixedFrame(CAMPUS), new Cesium.Matrix4());
function sonnenstand(zeit) {
  const s = Cesium.Simon1994PlanetaryPositions.computeSunPositionInEarthInertialFrame(zeit);
  const m = Cesium.Transforms.computeIcrfToFixedMatrix(zeit) ??
    Cesium.Transforms.computeTemeToPseudoFixedMatrix(zeit);
  Cesium.Matrix3.multiplyByVector(m, s, s);              // Sonne in Erd-Koordinaten
  const d = Cesium.Matrix4.multiplyByPointAsVector(campusInv, s, new Cesium.Cartesian3());
  Cesium.Cartesian3.normalize(d, d);                     // lokal: x = Ost, y = Nord, z = Oben
  return {
    hoehe: Cesium.Math.toDegrees(Math.asin(d.z)),
    azimut: (Cesium.Math.toDegrees(Math.atan2(d.x, d.y)) + 360) % 360,
  };
}

// Regler und Auswahl stellen die Uhr von Cesium; Play in der Zeitleiste lässt den Tag ablaufen
function setzeZeit() {
  const min = Number(zeitRegler.value);
  const uhr = String(Math.floor(min / 60)).padStart(2, "0") + ":" + String(min % 60).padStart(2, "0");
  const tag = STICHTAGE[tagWahl.value];
  const start = Cesium.JulianDate.fromIso8601(tag.replace("{t}", "00:00:00"));
  const ende = Cesium.JulianDate.addDays(start, 1, new Cesium.JulianDate());
  viewer.clock.startTime = start;
  viewer.clock.stopTime = ende;
  viewer.clock.currentTime = Cesium.JulianDate.fromIso8601(tag.replace("{t}", uhr + ":00"));
  viewer.clock.multiplier = 600;                         // Play: 10 Minuten pro Sekunde
  viewer.timeline?.zoomTo(start, ende);
}
tagWahl.addEventListener("change", setzeZeit);
zeitRegler.addEventListener("input", setzeZeit);
viewer.clock.shouldAnimate = false;
setzeZeit();

// Anzeige folgt der Uhr, auch wenn ihr die Zeitleiste zieht oder Play drückt
let letzteZeit = null;
viewer.clock.onTick.addEventListener((uhr) => {
  if (letzteZeit && Cesium.JulianDate.equals(uhr.currentTime, letzteZeit)) return;
  letzteZeit = Cesium.JulianDate.clone(uhr.currentTime);
  const ortszeit = Cesium.JulianDate.toDate(uhr.currentTime)
    .toLocaleTimeString("de-DE", { timeZone: "Europe/Berlin", hour: "2-digit", minute: "2-digit" });
  const s = sonnenstand(uhr.currentTime);
  sonnenInfo.textContent = `${ortszeit} Uhr · ` + (s.hoehe > 0
    ? `Sonne ${s.hoehe.toFixed(1).replace(".", ",")}° hoch, Azimut ${Math.round(s.azimut)}°`
    : "Sonne unter dem Horizont");
});

// Gebäude-ID (gml:id aus dem CityGML) für ein angeklicktes Objekt
function gebaeudeId(picked) {
  if (picked instanceof Cesium.Cesium3DTileFeature) {
    return picked.getProperty("gml:id") ?? picked.getProperty("id") ?? picked.getProperty("gml_id");
  }
  // Ohne Token: angeklickte Dachfläche aus Block 2
  return picked?.id?.properties?.building_id?.getValue();
}

// Adressen aus dem CityGML (bldg:address, Python: citygml_roofs.py --adressen): gml:id -> "Straße Nr."
// Eine Hausnummer hat meist nur das Hauptgebäude, Neben- und Anbauten stehen ohne eigene Adresse da.
const adressen = await fetch(DATA + "campus_adressen.json").then((r) => r.json()).catch(() => ({}));
const adresse = (id) => adressen[id] ?? "Gebäude ohne eigene Adresse";

// Klick auf ein Gebäude: Adresse und alle Attribute aus dem CityGML anzeigen
let zusatzInfo = (id) => ""; // Block 2 hängt hier das PV-Potenzial an
const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
handler.setInputAction((click) => {
  const picked = viewer.scene.pick(click.position);
  const id = gebaeudeId(picked);
  if (!id) return;
  let html = `<b>${adresse(id)}</b><br>gml:id ${id}<br>`;
  if (picked instanceof Cesium.Cesium3DTileFeature) {
    html += "<hr>";
    for (const name of picked.getPropertyIds()) html += `${name}: ${picked.getProperty(name)}<br>`;
  }
  zeige(html + zusatzInfo(id));
}, Cesium.ScreenSpaceEventType.LEFT_CLICK);
