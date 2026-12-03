
// =====================================================================
//  BLOCK 1 · LoD2-Gebäude der Hochschule aus Cesium ion
//  Unten an den Code im Editor anhängen, dann "Run" (F8).
// =====================================================================

// Token aus dem Zoom-Chat: die beiden // am Zeilenanfang löschen, Token einsetzen
// Cesium.Ion.defaultAccessToken = "HIER_EUREN_TOKEN_EINFÜGEN";
const ION_ASSET_ID = 6169981; // CityGML-Ausschnitt Campus HS Mainz (LoD2, als 3D Tiles)

// Gelände statt glatter Erdkugel: Die Gebäude haben echte Höhen und sollen nicht schweben
viewer.scene.setTerrain(Cesium.Terrain.fromWorldTerrain());

// Nach jedem "Run" fängt die Kamera neu an, darum fliegen wir hier direkt zum Campus
viewer.camera.flyTo({
  destination: Cesium.Cartesian3.fromDegrees(8.2335, 49.9775, 900),
  orientation: { heading: Cesium.Math.toRadians(-20), pitch: Cesium.Math.toRadians(-35) },
  duration: 0,
});

// Info-Kasten oben links (die späteren Blöcke schreiben auch hinein)
const panel = document.createElement("div");
panel.style.cssText =
  "position:absolute;top:10px;left:10px;width:330px;max-height:calc(100% - 260px);overflow:auto;" +
  "background:rgba(40,40,40,.9);color:#fff;padding:10px 12px;font:13px sans-serif;" +
  "border-radius:6px;user-select:text";
document.getElementById("cesiumContainer").appendChild(panel);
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
const sonnenBox = document.createElement("div");
sonnenBox.style.cssText =
  "position:absolute;bottom:140px;left:10px;width:330px;display:flex;flex-wrap:wrap;gap:6px;" +
  "align-items:center;background:rgba(40,40,40,.9);color:#fff;padding:6px 10px;" +
  "font:13px sans-serif;border-radius:6px"; // unten links, über der Uhr
sonnenBox.innerHTML =
  `<select>${Object.keys(STICHTAGE).map((t) => `<option>${t}</option>`).join("")}</select>` +
  `<input type="range" min="300" max="1320" step="10" value="840" style="flex:1">` +
  `<span style="width:100%"></span>`;
document.getElementById("cesiumContainer").appendChild(sonnenBox);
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

// Klick auf ein Gebäude: alle Attribute aus dem CityGML anzeigen
let zusatzInfo = (id) => ""; // Block 2 hängt hier das PV-Potenzial an
const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
handler.setInputAction((click) => {
  const picked = viewer.scene.pick(click.position);
  const id = gebaeudeId(picked);
  if (!id) return;
  let html = `<b>${id}</b><br>`;
  if (picked instanceof Cesium.Cesium3DTileFeature) {
    for (const name of picked.getPropertyIds()) html += `${name}: ${picked.getProperty(name)}<br>`;
  }
  zeige(html + zusatzInfo(id));
}, Cesium.ScreenSpaceEventType.LEFT_CLICK);
