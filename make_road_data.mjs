import fs from "node:fs";

const DAY = 864e5;
const DATA_DATE = Date.parse("2026-11-20");
const SITE = { latitude: -6.8, longitude: 39.245 };
const xMetersPerDegree = 111320 * Math.cos(SITE.latitude * Math.PI / 180);
const yMetersPerDegree = 111320;
const roadCenter = (x) => 24 * Math.sin(x / 180);
const roadLevel = (x) => {
  if (x < -100 || x > 100) return 0;
  if (x < -45) return (x + 100) / 55 * 4.6;
  if (x <= 45) return 4.6;
  return (100 - x) / 55 * 4.6;
};
const toCoordinate = (x, y, z) => [
  +(SITE.longitude + x / xMetersPerDegree).toFixed(7),
  +(SITE.latitude + y / yMetersPerDegree).toFixed(7),
  +z.toFixed(3)
];
const basisAt = (x) => {
  const slope = 24 / 180 * Math.cos(x / 180);
  const length = Math.sqrt(1 + slope * slope);
  return { tangent: { x: 1 / length, y: slope / length }, normal: { x: -slope / length, y: 1 / length } };
};
const roadPoint = (x, along, lateral, z) => {
  const { tangent, normal } = basisAt(x);
  return toCoordinate(
    x + tangent.x * along + normal.x * lateral,
    roadCenter(x) + tangent.y * along + normal.y * lateral,
    z
  );
};

function roadPolygon(x0, x1, halfWidth, offset, base, followGrade = false) {
  const point = (x, side) => roadPoint(
    x, 0, offset + side * halfWidth, base + (followGrade ? roadLevel(x) : 0)
  );
  const ring = [point(x0, -1), point(x1, -1), point(x1, 1), point(x0, 1)];
  ring.push(ring[0]);
  return ring;
}

function crossRoadPolygon(x, alongHalf, lateralStart, lateralEnd, z) {
  const ring = [
    roadPoint(x, -alongHalf, lateralStart, z),
    roadPoint(x, alongHalf, lateralStart, z),
    roadPoint(x, alongHalf, lateralEnd, z),
    roadPoint(x, -alongHalf, lateralEnd, z)
  ];
  ring.push(ring[0]);
  return ring;
}

function orientedBox(x, alongLength, lateralCenter, lateralWidth, z) {
  return crossRoadPolygon(x, alongLength / 2, lateralCenter - lateralWidth / 2,
    lateralCenter + lateralWidth / 2, z);
}

const packages = [
  { name: "Mobilization & traffic control", phase: "Mobilization", start: "2026-07-01", duration: 45, delay: 0, budget: 650, cpi: 0.98, color: "#64748b" },
  { name: "Drainage & culverts", phase: "Drainage works", start: "2026-08-01", duration: 80, delay: 18, budget: 1180, cpi: 0.91, color: "#06b6d4" },
  { name: "Earthworks & subgrade", phase: "Earthworks", start: "2026-09-10", duration: 95, delay: 10, budget: 1320, cpi: 0.94, color: "#a16207" },
  { name: "Granular base course", phase: "Pavement base", start: "2026-11-01", duration: 115, delay: 0, budget: 1450, cpi: 0.97, color: "#f59e0b" },
  { name: "Bridge & retaining structures", phase: "Elevated crossing", start: "2026-09-01", duration: 180, delay: 5, budget: 2250, cpi: 0.92, color: "#22c55e" },
  { name: "Asphalt surfacing", phase: "Asphalt surfacing", start: "2027-02-01", duration: 85, delay: 0, budget: 1900, cpi: 1, color: "#475569" },
  { name: "Sidewalks & street lighting", phase: "Streetscape", start: "2027-01-15", duration: 100, delay: 0, budget: 920, cpi: 0.98, color: "#a855f7" },
  { name: "Road markings & safety works", phase: "Road furniture", start: "2027-04-15", duration: 70, delay: 0, budget: 780, cpi: 1, color: "#fbbf24" }
];
const packageByName = new Map(packages.map((pkg) => [pkg.name, pkg]));
const elements = [];

function addElement(packageName, name, section, ring, height, visualOnly = false) {
  elements.push({ pkg: packageByName.get(packageName), name, section, ring, height, visualOnly });
}

function addStrip(packageName, name, section, x0, x1, halfWidth, offset, base, height, {
  followGrade = false, visualOnly = false
} = {}) {
  addElement(packageName, name, section,
    roadPolygon(x0, x1, halfWidth, offset, base, followGrade), height, visualOnly);
}

function addBox(packageName, name, section, x, alongLength, lateralCenter, lateralWidth, base, height, {
  followGrade = false, visualOnly = false
} = {}) {
  const z = base + (followGrade ? roadLevel(x) : 0);
  addElement(packageName, name, section,
    orientedBox(x, alongLength, lateralCenter, lateralWidth, z), height, visualOnly);
}

const sectionForX = (x) => Math.min(5, Math.max(0, Math.floor((x + 450) / 150)));

for (let section = 0; section < 6; section += 1) {
  const x0 = -450 + section * 150;
  const x1 = x0 + 150;
  addStrip("Mobilization & traffic control", `Traffic-control zone ${section + 1}`,
    section, x0, x1, 9, 0, 0, 0.18);
  addStrip("Drainage & culverts", `West storm drain ${section + 1}`,
    section, x0, x1, 0.42, -7.5, 0, 0.58);
  addStrip("Drainage & culverts", `East storm drain ${section + 1}`,
    section, x0, x1, 0.42, 7.5, 0, 0.58);
}

for (let segment = 0; segment < 18; segment += 1) {
  const x0 = -450 + segment * 50;
  const x1 = x0 + 50;
  const section = Math.floor(segment / 3);
  addStrip("Earthworks & subgrade", `Subgrade cell ${segment + 1}`,
    section, x0, x1, 6.8, 0, 0.02, 0.28, { followGrade: true });
  addStrip("Granular base course", `Granular base cell ${segment + 1}`,
    section, x0, x1, 6, 0, 0.30, 0.22, { followGrade: true });
  addStrip("Asphalt surfacing", `Asphalt pavement cell ${segment + 1}`,
    section, x0, x1, 5.5, 0, 0.52, 0.12, { followGrade: true });

  addStrip("Sidewalks & street lighting", `North sidewalk cell ${segment + 1}`,
    section, x0, x1, 0.95, -7.5, 0.65, 0.18, { followGrade: true });
  addStrip("Sidewalks & street lighting", `South sidewalk cell ${segment + 1}`,
    section, x0, x1, 0.95, 7.5, 0.65, 0.18, { followGrade: true });

  addStrip("Road markings & safety works", `West edge line ${segment + 1}`,
    section, x0, x1, 0.12, -5.25, 0.65, 0.025, { followGrade: true });
  addStrip("Road markings & safety works", `East edge line ${segment + 1}`,
    section, x0, x1, 0.12, 5.25, 0.65, 0.025, { followGrade: true });
  for (let dash = 0; dash < 3; dash += 1) {
    const dashStart = x0 + 5 + dash * 16;
    addStrip("Road markings & safety works", `Lane dash ${segment + 1}.${dash + 1}`,
      section, dashStart, dashStart + 8, 0.09, 0, 0.65, 0.025,
      { followGrade: true, visualOnly: true });
  }
}

const bridgePackage = "Bridge & retaining structures";
const bridgeSection = 3;
addStrip(bridgePackage, "Prestressed concrete bridge deck", bridgeSection,
  -45, 45, 10, 0, 4.55, 0.65);
for (const offset of [-7, -2.35, 2.35, 7]) {
  addStrip(bridgePackage, `Longitudinal bridge girder ${offset}`, bridgeSection,
    -45, 45, 0.5, offset, 3.55, 1.05);
}
for (let x = -36, girder = 1; x <= 36; x += 12, girder += 1) {
  const section = sectionForX(x);
  addElement(bridgePackage, `Bridge cross girder ${girder}`, section,
    crossRoadPolygon(x, 0.55, -9.5, 9.5, 3.55), 0.95);
}
for (const x of [-24, 0, 24]) {
  const section = sectionForX(x);
  for (const offset of [-6.4, 6.4]) {
    addBox(bridgePackage, `Pier footing ${x} ${offset}`, section,
      x, 3, offset, 2.8, 0, 0.55);
    addBox(bridgePackage, `Bridge pier ${x} ${offset}`, section,
      x, 1.5, offset, 1.5, 0.55, 3.85);
  }
  addElement(bridgePackage, `Pier cap beam ${x}`, section,
    crossRoadPolygon(x, 1.1, -8.2, 8.2, 4.15), 0.55);
}
for (const side of [-1, 1]) {
  addStrip(bridgePackage, `Bridge parapet ${side}`, bridgeSection,
    -45, 45, 0.28, side * 9.55, 5.2, 1.05);
  for (const [x0, x1] of [[-95, -80], [-80, -65], [-65, -50], [50, 65], [65, 80], [80, 95]]) {
    const midpoint = (x0 + x1) / 2;
    addStrip(bridgePackage, `Ramp retaining wall ${side} ${x0}`, sectionForX(midpoint),
      x0, x1, 0.42, side * 9.85, 0, Math.max(0.55, roadLevel(midpoint) + 0.25));
  }
}
for (const x of [-45, 45]) {
  addElement(bridgePackage, `Bridge expansion joint ${x}`, sectionForX(x),
    crossRoadPolygon(x, 0.18, -9.3, 9.3, 5.2), 0.035);
}

const drainagePackage = "Drainage & culverts";
addElement(drainagePackage, "Watercourse beneath elevated crossing", 3,
  crossRoadPolygon(0, 2.2, -15, 15, 0.05), 0.08, true);
for (const x of [-300, -150, 150, 300]) {
  const section = sectionForX(x);
  addElement(drainagePackage, `Box culvert barrel ${x}`, section,
    crossRoadPolygon(x, 1.4, -8, 8, 0.05), 0.45);
  for (const side of [-1, 1]) {
    addBox(drainagePackage, `Culvert headwall ${x} ${side}`, section,
      x, 1.0, side * 7.8, 0.65, 0.5, 0.8);
  }
}

const streetscapePackage = "Sidewalks & street lighting";
for (const x of [-390, -270, -150, -30, 90, 210, 330, 420]) {
  const section = sectionForX(x);
  const base = roadLevel(x) + 0.83;
  for (const side of [-1, 1]) {
    const offset = side * 9.1;
    addBox(streetscapePackage, `Streetlight pole ${x} ${side}`, section,
      x, 0.32, offset, 0.32, base, 7.6);
    const armStart = side < 0 ? -9.1 : 6.0;
    const armEnd = side < 0 ? -6.0 : 9.1;
    addElement(streetscapePackage, `Streetlight arm ${x} ${side}`, section,
      crossRoadPolygon(x, 0.18, armStart, armEnd, base + 7.25), 0.16);
    addBox(streetscapePackage, `LED luminaire ${x} ${side}`, section,
      x, 0.65, side * 6.1, 0.42, base + 7.25, 0.18);
  }
}
for (const x of [330, 350]) {
  const section = sectionForX(x);
  addBox(streetscapePackage, `Bus shelter platform ${x}`, section,
    x, 9, 11.6, 2.6, roadLevel(x) + 0.65, 0.18);
  for (const along of [-3.5, 3.5]) {
    for (const lateral of [10.6, 12.6]) {
      addBox(streetscapePackage, `Bus shelter post ${x} ${along} ${lateral}`, section,
        x + along, 0.18, lateral, 0.18, roadLevel(x) + 0.83, 2.25);
    }
  }
  addBox(streetscapePackage, `Bus shelter roof ${x}`, section,
    x, 9, 11.6, 2.6, roadLevel(x) + 3.08, 0.2);
}

const safetyPackage = "Road markings & safety works";
for (const x of [-225, 225]) {
  const section = sectionForX(x);
  for (let stripe = -3; stripe <= 3; stripe += 1) {
    addElement(safetyPackage, `Crosswalk ${x} stripe ${stripe + 4}`, section,
      crossRoadPolygon(x + stripe * 1.25, 0.35, -5, 5, roadLevel(x) + 0.65), 0.025, true);
  }
  for (const side of [-1, 1]) {
    addBox(safetyPackage, `Traffic signal pole ${x} ${side}`, section,
      x, 0.28, side * 7.1, 0.28, roadLevel(x) + 0.65, 4.4);
    addBox(safetyPackage, `Traffic signal head ${x} ${side}`, section,
      x, 0.65, side * 7.1, 0.45, roadLevel(x) + 4.35, 0.75);
  }
}
for (const x of [-300, 270]) {
  const section = sectionForX(x);
  for (const side of [-1, 1]) {
    addBox(safetyPackage, `Road sign post ${x} ${side}`, section,
      x, 0.18, side * 8.3, 0.18, roadLevel(x) + 0.65, 3.2);
    addBox(safetyPackage, `Road sign panel ${x} ${side}`, section,
      x, 1.5, side * 8.3, 0.18, roadLevel(x) + 2.7, 1.15);
  }
}

const billableCounts = new Map();
for (const element of elements) {
  if (!element.visualOnly) {
    billableCounts.set(element.pkg.name, (billableCounts.get(element.pkg.name) || 0) + 1);
  }
}

const features = elements.map((element, index) => {
  const { pkg, section, visualOnly } = element;
  const start = Date.parse(pkg.start) + section * 7 * DAY;
  const end = start + pkg.duration * DAY;
  const actualStart = start + pkg.delay * DAY;
  const actualEnd = end + pkg.delay * 1.35 * DAY;
  const planned = Math.min(1, Math.max(0, (DATA_DATE - start) / (end - start)));
  const actual = Math.min(1, Math.max(0, (DATA_DATE - actualStart) / (actualEnd - actualStart)));
  let status = "Upcoming";
  if (actual >= 1) status = "Installed";
  else if (end < DATA_DATE) status = "Overdue";
  else if (end - DATA_DATE <= 14 * DAY) status = "Due soon";
  else if (actual > 0) status = "In progress";

  const budget = visualOnly ? 0 : pkg.budget / billableCounts.get(pkg.name);
  return {
    type: "Feature",
    properties: {
      ElementID: `R${String(index + 1).padStart(4, "0")}`,
      Name: element.name,
      Package: pkg.name,
      Sched_Phase: pkg.phase,
      Sched_StartDate: start,
      Sched_EndDate: end,
      CStatus: visualOnly ? "Upcoming" : status,
      Prog_DelayDays: pkg.delay,
      Prog_OverdueDays: !visualOnly && status === "Overdue" ? Math.round((DATA_DATE - end) / DAY) : 0,
      Height_m: element.height,
      VisualOnly: visualOnly ? 1 : 0,
      RenderClass: pkg.name,
      Fin_Budget: +budget.toFixed(2),
      Fin_PlannedValue: +(budget * planned).toFixed(2),
      Fin_EarnedValue: +(budget * actual).toFixed(2),
      Fin_ActualCost: +(pkg.cpi ? budget * actual / pkg.cpi : 0).toFixed(2)
    },
    geometry: { type: "Polygon", coordinates: [element.ring] }
  };
});

fs.writeFileSync("kijitonyama-road.geojson", JSON.stringify({ type: "FeatureCollection", features }));
console.log(`${features.length} detailed road components written to kijitonyama-road.geojson`);
