
// =====================================================================
//  BLOCK 3 · Gebäude auswählen und PV-Module auf die Dächer legen
//  Unten anhängen (unter Block 2), dann "Run".
//  a) Gebäude anklicken  b) "Module legen"
// =====================================================================

// Dieselben Annahmen wie in python/module_layout.py
const MOD_L = 1.722, MOD_W = 1.134, MOD_WP = 430, GAP = 0.02; // Modul 1,72 × 1,13 m, 430 Wp
const SETBACK_PITCHED = 0.4, SETBACK_FLAT = 1.0;              // Randabstand zur Dachkante
const WINTER_SUN = 16.6;                                      // Sonnenhöhe am 21.12. mittags
const MIN_YIELD = 800;                                        // darunter keine Module
const CO2_G_PER_KWH = 380;                                    // Strommix Deutschland

// ---- a) Auswählen: Klick färbt das Gebäude weiß und merkt sich die gml:id -----------
let auswahlId = null;
let auswahlFeature = null;
const pvModule = new Cesium.CustomDataSource("PV-Module"); // hier landen die Module
viewer.dataSources.add(pvModule);
const WEISS = Cesium.Color.WHITE; // hebt sich von der Farbskala blau-rot und vom Grau ab

handler.setInputAction((click) => {
  const picked = viewer.scene.pick(click.position);
  const id = gebaeudeId(picked);
  if (!id) return;
  if (auswahlFeature) auswahlFeature.color = gebaeudeFarbe(auswahlId); // alte Auswahl zurückfärben
  auswahlId = id;
  auswahlFeature = picked instanceof Cesium.Cesium3DTileFeature ? picked : null;
  if (auswahlFeature) auswahlFeature.color = WEISS;
  pvModule.entities.removeAll();
  zeige(`<b>Ausgewählt: ${adresse(id)}</b><br>gml:id ${id}` + zusatzInfo(id) + knoepfe());
}, Cesium.ScreenSpaceEventType.LEFT_CLICK);

// Knöpfe im Info-Kasten
const knoepfe = () =>
  `<hr><button data-aktion="legen">Module legen</button> ` +
  `<button data-aktion="entfernen">Module entfernen</button> ` +
  `<button data-aktion="befehl">Befehl Schritt 5+6</button>`;
panel.addEventListener("click", (e) => {
  const aktion = e.target.dataset?.aktion;
  if (aktion === "legen") moduleLegen();
  if (aktion === "entfernen") pvModule.entities.removeAll();
  if (aktion === "befehl") pythonBefehl();
});

// ---- Kleine 2D-Geometrie: Punkt im Polygon, Strecken-Schnitt, Abstand ---------------
function inside(pt, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function segX(a, b, c, d) {
  const cr = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return cr(a, b, c) * cr(a, b, d) < 0 && cr(c, d, a) * cr(c, d, b) < 0;
}
function distPtSeg(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}
// Passt ein Modul-Rechteck ins Dach, mit mindestens s Abstand zu jeder Dachkante?
function fits(x, y, w, h, s, poly) {
  const r = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  if (!r.every((p) => inside(p, poly))) return false;
  if (poly.some((p) => p[0] > x && p[0] < x + w && p[1] > y && p[1] < y + h)) return false;
  for (let k = 0; k < poly.length; k++) {
    const a = poly[k], b = poly[(k + 1) % poly.length];
    for (let i = 0; i < 4; i++) {
      if (segX(r[i], r[(i + 1) % 4], a, b)) return false;
      if (distPtSeg(r[i], a, b) < s) return false;
      if (distPtSeg(a, r[i], r[(i + 1) % 4]) < s) return false;
    }
  }
  return true;
}
// Modulraster in 4 × 4 Verschiebungen probieren, das Raster mit den meisten Modulen gewinnt
function pack(poly, cu, cv, pitchV, s) {
  const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
  const minx = Math.min(...xs) + s, maxx = Math.max(...xs) - s, miny = Math.min(...ys) + s, maxy = Math.max(...ys) - s;
  let best = [];
  for (let pu = 0; pu < 4; pu++)
    for (let pv = 0; pv < 4; pv++) {
      const cells = [];
      for (let y = miny + (pv * pitchV) / 4; y + cv <= maxy + 1e-9; y += pitchV)
        for (let x = minx + (pu * cu) / 4; x + cu <= maxx + 1e-9; x += cu + GAP)
          if (fits(x, y, cu, cv, s, poly)) cells.push([x, y]);
      if (cells.length > best.length) best = cells;
    }
  return best;
}

// ---- b) Module für eine Dachfläche berechnen -------------------------------------
const C3 = Cesium.Cartesian3;
const de = (x, d = 1) => x.toFixed(d).replace(".", ","); // deutsche Kommazahl
function layoutRoof(dach) {
  const pts = dach.positions;
  const enu = Cesium.Transforms.eastNorthUpToFixedFrame(pts[0]);
  const inv = Cesium.Matrix4.inverse(enu, new Cesium.Matrix4());
  const L = pts.map((p) => Cesium.Matrix4.multiplyByPoint(inv, p, new C3())); // lokal: x=Ost, y=Nord, z=Oben
  const n = new C3(); // Dachnormale (Newell), nach oben gerichtet
  for (let i = 0; i < L.length; i++) {
    const a = L[i], b = L[(i + 1) % L.length];
    n.x += (a.y - b.y) * (a.z + b.z); n.y += (a.z - b.z) * (a.x + b.x); n.z += (a.x - b.x) * (a.y + b.y);
  }
  C3.normalize(n, n); if (n.z < 0) C3.negate(n, n);
  const toWorld = (x, y, z) => Cesium.Matrix4.multiplyByPoint(enu, new C3(x, y, z), new C3());
  const quads = [];
  const flach = dach.tilt < FLAT_LIMIT;

  if (!flach) {
    // Geneigtes Dach: Module parallel zum Dach. u = waagerecht entlang der Traufe, v = hangaufwärts
    const u = C3.normalize(C3.cross(new C3(0, 0, 1), n, new C3()), new C3());
    const v = C3.cross(n, u, new C3());
    const poly = L.map((p) => [C3.dot(p, u), C3.dot(p, v)]);
    const varianten = [[MOD_L, MOD_W], [MOD_W, MOD_L]].map(([cu, cv]) => [cu, cv, pack(poly, cu, cv, cv + GAP, SETBACK_PITCHED)]);
    const [cu, cv, cells] = varianten[0][2].length >= varianten[1][2].length ? varianten[0] : varianten[1];
    const pt = (x, y) => {
      const q = C3.add(C3.multiplyByScalar(u, x, new C3()), C3.multiplyByScalar(v, y, new C3()), new C3());
      C3.add(q, C3.multiplyByScalar(n, 0.12, new C3()), q);
      return toWorld(q.x, q.y, q.z);
    };
    for (const [x, y] of cells) quads.push([pt(x, y), pt(x + cu, y), pt(x + cu, y + cv), pt(x, y + cv)]);
  } else {
    // Flachdach: 15° nach Süden aufgeständert, Reihenabstand so, dass die Wintersonne darüber scheint
    const t = Cesium.Math.toRadians(RACK_TILT);
    const depth = MOD_W * Math.cos(t);
    const pitch = depth + (MOD_W * Math.sin(t)) / Math.tan(Cesium.Math.toRadians(WINTER_SUN));
    const poly = L.map((p) => [p.x, p.y]);
    const cells = pack(poly, MOD_L, depth, pitch, SETBACK_FLAT);
    const zRoof = (x, y) => -(n.x * x + n.y * y) / n.z;
    for (const [x, y] of cells) {
      const z0 = zRoof(x, y) + 0.3, rise = MOD_W * Math.sin(t);
      quads.push([toWorld(x, y, z0), toWorld(x + MOD_L, y, z0), toWorld(x + MOD_L, y + depth, z0 + rise), toWorld(x, y + depth, z0 + rise)]);
    }
  }
  return { quads: dach.spec >= MIN_YIELD ? quads : [], possible: quads.length, flach };
}

// ---- Knöpfe ---------------------------------------------------------------------------
function moduleLegen() {
  if (!auswahlId) return zeige("Bitte zuerst ein <b>Gebäude</b> anklicken.");
  pvModule.entities.removeAll();
  let rows = "", nSum = 0, kwhSum = 0;
  daecher.filter((d) => d.id === auswahlId).forEach((d, i) => {
    const res = layoutRoof(d);
    for (const q of res.quads)
      pvModule.entities.add({ polygon: { hierarchy: q, perPositionHeight: true,
        material: Cesium.Color.fromCssColorString("#13235a"), outline: true,
        outlineColor: Cesium.Color.fromCssColorString("#9db3ff") } });
    const kwp = (res.quads.length * MOD_WP) / 1000, kwh = kwp * d.spec;
    nSum += res.quads.length; kwhSum += kwh;
    rows += `Dach ${i + 1}: ` + (res.quads.length
      ? `<b>${res.quads.length}</b> Module, ${de(kwp)} kWp, ${Math.round(d.spec)} kWh/kWp${res.flach ? " (aufgeständert)" : ""}<br>`
      : `nicht belegt (${Math.round(d.spec)} kWh/kWp${res.possible ? "" : ", zu klein"})<br>`);
  });
  const kwpSum = (nSum * MOD_WP) / 1000;
  zeige(`<b>${adresse(auswahlId)}</b><br>gml:id ${auswahlId}<hr>${rows}<hr>` +
    `<b>${nSum} Module · ${de(kwpSum)} kWp · ${Math.round(kwhSum).toLocaleString("de-DE")} kWh/a</b><br>` +
    `≈ ${de((kwhSum * CO2_G_PER_KWH) / 1e6)} t CO₂/a (${CO2_G_PER_KWH} g/kWh)<br>` +
    `<span style="opacity:.7">Ohne Verschattung. Das IFC dazu erzeugt Schritt 5+6 in Python.</span>` + knoepfe());
}

function pythonBefehl() {
  if (!auswahlId) return zeige("Bitte zuerst ein <b>Gebäude</b> anklicken.");
  // Jeder Befehl in einem eigenen Kasten: Dreifachklick markiert genau diese Zeile
  const befehl = (text) =>
    `<pre style="white-space:pre-wrap;background:rgba(0,0,0,.4);padding:6px 8px;border-radius:6px;font-size:12px;margin:4px 0 8px">${text}</pre>`;
  zeige(`<b>Schritt 5+6 für ${adresse(auswahlId)}</b><br>` +
    `1. Im heruntergeladenen Repo (<code>greenbim-pv-mainz-main</code>) den Ordner <code>python</code> im Explorer öffnen.<br>` +
    `2. Oben in die Adresszeile <code>powershell</code> tippen, Enter.<br>` +
    `3. Schritt 5, Gebäude als IFC: Zeile kopieren (Dreifachklick markiert sie), in PowerShell einfügen, Enter.` +
    befehl(`python citygml_to_ifc.py ../data/campus_lod2.gml ${auswahlId} ../data/${auswahlId}.ifc`) +
    `4. Schritt 6, Module ins IFC, genauso:` +
    befehl(`python module_layout.py ../data/${auswahlId}.ifc ../data/${auswahlId}_pv.ifc`) +
    `Das Ergebnis <code>${auswahlId}_pv.ifc</code> liegt im Ordner <code>data</code> und lässt sich in Blender + Bonsai öffnen.` +
    knoepfe());
}

zeige((tileset ? "" : panel.innerHTML + "<hr>") + "<b>Block 3</b><br>a) Ein Gebäude anklicken<br>b) <b>Module legen</b>");
