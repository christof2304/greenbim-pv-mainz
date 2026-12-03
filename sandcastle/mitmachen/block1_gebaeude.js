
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
  "position:absolute;top:10px;left:10px;width:330px;max-height:70%;overflow:auto;" +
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
