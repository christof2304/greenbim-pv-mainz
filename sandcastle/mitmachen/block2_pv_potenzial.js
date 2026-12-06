
// =====================================================================
//  BLOCK 2 · PV-Potenzial berechnen und die Gebäude einfärben
//  Unten anhängen (unter Block 1), dann "Run".
// =====================================================================

const DATA = "https://raw.githubusercontent.com/christof2304/greenbim-pv-mainz/main/data/";
// Dachflächen aus dem CityGML (Python: citygml_roofs.py): Umriss, Neigung, Ausrichtung, Fläche
const dachJson = await (await fetch(DATA + "campus_roofs_pv.geojson")).json();
// Ertragstabelle aus pvlib (Python: pv_yield.py): kWh pro kWp und Jahr für Neigung × Ausrichtung
const lookup = await (await fetch(DATA + "poa_lookup.json")).json();

// Annahmen wie in python/pv_yield.py
const WP_PER_M2 = 210;        // Modulleistung je m² Modulfläche
const BELEGUNG_SCHRAEG = 0.7; // Anteil eines geneigten Dachs, der mit Modulen belegt werden kann
const BELEGUNG_FLACH = 0.45;  // Flachdach: Reihen brauchen Abstand, damit sie sich nicht verschatten
const FLAT_LIMIT = 10;        // unter 10° Neigung gilt ein Dach als flach
const RACK_TILT = 15;         // Flachdach: Module 15° nach Süden aufgeständert
const MIN_ERTRAG = 700;       // kWh/kWp: darunter lohnt sich ein Dach nicht

// Ertrag in kWh/kWp für eine Neigung und Ausrichtung (0° = Nord, 180° = Süd).
// Die Tabelle hat Stützstellen alle 5° Neigung und 10° Azimut, dazwischen wird interpoliert.
function specYield(tilt, az) {
  const v = lookup.yield_kwh_kwp, nT = lookup.tilts.length, nA = lookup.azimuths.length;
  const ti = Math.min(Math.max(tilt / 5, 0), nT - 1.0001), i0 = Math.floor(ti), ft = ti - i0;
  const aj = (((az % 360) + 360) % 360) / 10, j0 = Math.floor(aj) % nA, fa = aj - Math.floor(aj), j1 = (j0 + 1) % nA;
  return (1 - ft) * ((1 - fa) * v[i0][j0] + fa * v[i0][j1]) + ft * ((1 - fa) * v[i0 + 1][j0] + fa * v[i0 + 1][j1]);
}

// Jede Dachfläche bewerten und pro Gebäude aufsummieren
const daecher = [];              // alle Dachflächen (Block 3 legt darauf die Module)
const potenzial = new Map();     // gml:id -> { kwp, kwh, flaechen }
for (const f of dachJson.features) {
  const p = f.properties;
  const flach = p.tilt < FLAT_LIMIT;
  const spec = flach ? specYield(RACK_TILT, 180) : specYield(p.tilt, p.azimuth);
  const kwp = spec >= MIN_ERTRAG ? (p.area * (flach ? BELEGUNG_FLACH : BELEGUNG_SCHRAEG) * WP_PER_M2) / 1000 : 0;
  const ring = f.geometry.coordinates[0].slice(0, -1); // letzter Punkt = erster Punkt
  daecher.push({ id: p.building_id, tilt: p.tilt, azimuth: p.azimuth, area: p.area, spec,
    positions: Cesium.Cartesian3.fromDegreesArrayHeights(ring.flat()) });
  const g = potenzial.get(p.building_id) ?? { kwp: 0, kwh: 0, flaechen: 0 };
  g.kwp += kwp; g.kwh += kwp * spec; g.flaechen += 1;
  potenzial.set(p.building_id, g);
}

// Farbe: 850 kWh/kWp blau → 1100 kWh/kWp rot, Gebäude ohne lohnendes Dach grau
const farbe = (spec) =>
  Cesium.Color.fromHsl(0.66 * (1 - Cesium.Math.clamp((spec - 850) / 250, 0, 1)), 1.0, 0.5, 1.0);
const GRAU = Cesium.Color.fromCssColorString("#9a9a9a");
const gebaeudeFarbe = (id) => {
  const g = potenzial.get(id);
  return g && g.kwp > 0 ? farbe(g.kwh / g.kwp) : GRAU;
};

if (tileset) {
  // Jedes LoD2-Gebäude bekommt die Farbe seines mittleren Ertrags
  tileset.style = new Cesium.Cesium3DTileStyle();
  tileset.style.color = {
    evaluateColor: (feature, result) => Cesium.Color.clone(gebaeudeFarbe(gebaeudeId(feature)), result),
  };
} else {
  // Ohne Token: Dachflächen statt Gebäude einfärben
  for (const d of daecher) {
    viewer.entities.add({
      polygon: { hierarchy: d.positions, perPositionHeight: true, material: gebaeudeFarbe(d.id) },
      properties: { building_id: d.id },
    });
  }
}

// Gesamtergebnis und Legende unten rechts
let sumKwp = 0, sumKwh = 0;
for (const g of potenzial.values()) { sumKwp += g.kwp; sumKwh += g.kwh; }
// Farbskala: derselbe Verlauf wie bei den Gebäuden, Stützstellen alle 25 kWh/kWp, Beschriftung alle 50
const stufen = [];
for (let s = 850; s <= 1100; s += 25) stufen.push(farbe(s).toCssColorString());
const marken = [850, 900, 950, 1000, 1050, 1100].map((w, i, a) =>
  `<span style="position:absolute;left:${(i * 100) / (a.length - 1)}%;transform:translateX(-50%)">${w}</span>`);
const legende = widget("PV-Potenzial Campus", { bottom: 40, right: 10 }, 310);
legende.innerHTML =
  `${potenzial.size} Gebäude · ${Math.round(sumKwp).toLocaleString("de-DE")} kWp · ` +
  `${(sumKwh / 1e6).toFixed(2).replace(".", ",")} GWh/a` +
  `<div style="margin-top:6px">Mittlerer Ertrag je Gebäude in kWh/kWp</div>` +
  `<div style="margin:4px 14px 2px">` +
  `<div style="height:12px;margin-bottom:2px;border-radius:2px;background:linear-gradient(to right,${stufen.join(",")})"></div>` +
  `<div style="position:relative;height:16px">${marken.join("")}</div></div>` +
  `<span style="color:#9a9a9a">■</span> kein lohnendes Dach`;

// Beim Klick zusätzlich das Potenzial des Gebäudes zeigen
zusatzInfo = (id) => {
  const g = potenzial.get(id);
  if (!g) return "<hr>Keine Dachflächen gefunden.";
  return `<hr><b>PV-Potenzial</b><br>${g.flaechen} Dachfläche(n) · ${g.kwp.toFixed(1).replace(".", ",")} kWp<br>` +
    (g.kwp > 0
      ? `${Math.round(g.kwh).toLocaleString("de-DE")} kWh/a · ${Math.round(g.kwh / g.kwp)} kWh/kWp`
      : "kein Dach über " + MIN_ERTRAG + " kWh/kWp");
};
zeige((tileset ? "" : panel.innerHTML + "<hr>") +
  `<b>Block 2</b><br>${tileset ? "Gebäude" : "Dachflächen"} nach PV-Potenzial eingefärbt. Klickt auf ein Gebäude.`);
