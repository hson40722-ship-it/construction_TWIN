/* config.js – project data and shared display settings */
const SHARED = {
  // Optional: ArcGIS API key for other keyed ArcGIS services.

  ENVIRONMENT_REFRESH_MS: 900000,
  SWEEP_SECONDS: 30,
  BACKGROUND: "#0f172a"
};

export const PROJECTS = {
  "meridian-tower": {
    PROJECT_NAME: "Meridian Tower",
    PROJECT_KIND: "tower",
    PROJECT_DISCIPLINE: "Vertical construction · structural sequencing",
    PROJECT_LOCATION: "Dar es Salaam, TZ",
    SITE: { latitude: -6.8700, longitude: 39.2705 },
    DATA_URL: "meridian-tower.geojson",
    DATA_DATE: "2026-11-20",
    TIMELINE: { start: "2026-05-15", end: "2027-04-15", initial: 0.6 },
    CURRENCY: "TZS mn",
    PACKAGES: [
      { id: "Site preparation & foundations", color: "#64748b" },
      { id: "Reinforced concrete core", color: "#22c55e" },
      { id: "Columns & beams", color: "#16a34a" },
      { id: "Floor slabs & formwork", color: "#38bdf8" },
      { id: "Tower crane & site logistics", color: "#f59e0b" },
      { id: "Curtain wall & facade", color: "#06b6d4" },
      { id: "MEP rough-in & interiors", color: "#f97316" },
      { id: "Roof & finishes", color: "#a855f7" }],
    MATERIALS: [
      { name: "Ready-mix concrete", quantity: 2600, unit: "m³" },
      { name: "Reinforcing steel", quantity: 420, unit: "t" },
      { name: "Structural steel", quantity: 185, unit: "t" },
      { name: "Curtain-wall glazing", quantity: 3200, unit: "m²" },
      { name: "Aluminium facade framing", quantity: 95, unit: "t" },
      { name: "Formwork & plywood", quantity: 8500, unit: "m²" },
      { name: "MEP cable & piping", quantity: 36000, unit: "m" },
      { name: "Floor finishes", quantity: 9500, unit: "m²" }
    ],
    STATUS: { "Installed": "#22c55e", "In progress": "#3b82f6", "Due soon": "#fbbf24", "Overdue": "#ef4444", "Upcoming": "#64748b" }
  },
  "kijitonyama-road": {
    PROJECT_NAME: "Kijitonyama Road Upgrade",
    PROJECT_KIND: "road",
    PROJECT_DISCIPLINE: "Road rehabilitation · elevated crossing, drainage, pavement & streetscape",
    PROJECT_LOCATION: "Dar es Salaam, TZ · simulated corridor",
    SITE: { latitude: -6.8000, longitude: 39.2450 },
    DATA_URL: "kijitonyama-road.geojson",
    DATA_DATE: "2026-11-20",
    TIMELINE: { start: "2026-07-01", end: "2027-06-30", initial: 0.4 },
    CURRENCY: "TZS mn",
    PACKAGES: [
      { id: "Mobilization & traffic control", color: "#64748b" },
      { id: "Drainage & culverts", color: "#06b6d4" },
      { id: "Earthworks & subgrade", color: "#a16207" },
      { id: "Granular base course", color: "#f59e0b" },
      { id: "Asphalt surfacing", color: "#475569" },
      { id: "Bridge & retaining structures", color: "#cbd5e1" },
      { id: "Sidewalks & street lighting", color: "#a855f7" },
      { id: "Road markings & safety works", color: "#fbbf24" }],
    MATERIALS: [
      { name: "Asphalt concrete", quantity: 1600, unit: "t" },
      { name: "Granular base aggregate", quantity: 6500, unit: "m³" },
      { name: "Bridge & culvert concrete", quantity: 1200, unit: "m³" },
      { name: "Reinforcing steel", quantity: 140, unit: "t" },
      { name: "Drainage pipes & culverts", quantity: 1100, unit: "m" },
      { name: "Sidewalk paving", quantity: 3800, unit: "m²" },
      { name: "Road-marking thermoplastic", quantity: 1250, unit: "kg" },
      { name: "LED streetlights", quantity: 32, unit: "units" }
    ],
    STATUS: { "Installed": "#22c55e", "In progress": "#3b82f6", "Due soon": "#fbbf24", "Overdue": "#ef4444", "Upcoming": "#64748b" }
  }
};

const projectSearch = typeof window === "undefined" ? "" : window.location.search;
const selectedProject = new URLSearchParams(projectSearch).get("project") || "meridian-tower";
if (!Object.prototype.hasOwnProperty.call(PROJECTS, selectedProject)) {
  throw new Error(`Unknown project "${selectedProject}".`);
}

export const CONFIG = {
  ...SHARED,
  ...PROJECTS[selectedProject],
  PROJECT_ID: selectedProject
};
