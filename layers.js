/* layers.js – builds the 3D element layer from the data. mode "plan": coloured by package/detail + time-aware;
   mode "status": coloured by CStatus (as-built view). */
import { CONFIG } from "./config.js";

const FIELDS = [["OBJECTID","oid"],["ElementID","string"],["Name","string"],["Package","string"],["Sched_Phase","string"],["Sched_StartDate","date"],
  ["Sched_EndDate","date"],["CStatus","string"],["Prog_DelayDays","integer"],["Prog_OverdueDays","integer"],["Height_m","double"],["Fin_Budget","double"],
  ["Fin_PlannedValue","double"],["Fin_EarnedValue","double"],["Fin_ActualCost","double"],["VisualOnly","integer"],["RenderClass","string"]]
  .map(([name, type]) => ({ name, type }));
const DETAIL_COLORS = {
  "Crane": "#f59e0b", "Glass": "#7dd3fc", "MEP": "#f97316", "Safety rail": "#facc15",
  "Site facility": "#64748b", "Site surface": "#334155"
};
const ROAD_DETAIL_COLORS = {
  "Road · Asphalt": "#374151",
  "Road · Base course": "#c0841a",
  "Road · Earthworks": "#8b5e3c",
  "Road · Markings": "#f8fafc",
  "Road · Drainage": "#0891b2",
  "Road · Sidewalk": "#d6d3d1",
  "Road · Bridge deck": "#cbd5e1",
  "Road · Bridge structure": "#64748b",
  "Road · Retaining walls": "#a8a29e",
  "Road · Street furniture": "#f59e0b",
  "Road · Work zone": "#f97316"
};
const roadRenderClass = (name, packageName) => {
  const label = String(name || "").toLowerCase();
  if (label.includes("asphalt pavement")) return "Road · Asphalt";
  if (label.includes("granular base")) return "Road · Base course";
  if (label.includes("subgrade")) return "Road · Earthworks";
  if (/edge line|lane dash|crosswalk|road marking/.test(label)) return "Road · Markings";
  if (/storm drain|culvert|watercourse/.test(label)) return "Road · Drainage";
  if (/sidewalk|bus shelter platform/.test(label)) return "Road · Sidewalk";
  if (/retaining wall|headwall/.test(label)) return "Road · Retaining walls";
  if (/bridge deck|bridge parapet/.test(label)) return "Road · Bridge deck";
  if (/girder|pier|footing|cap beam|expansion joint/.test(label)) return "Road · Bridge structure";
  if (/streetlight|luminaire|bus shelter|traffic signal|road sign/.test(label)) return "Road · Street furniture";
  if (label.includes("traffic-control")) return "Road · Work zone";
  return packageName;
};
const dateFmt = { dateFormat: "short-date" };
const POPUP = { title: "{Name}", content: [{ type: "fields", fieldInfos: [
  { fieldName: "Package" }, { fieldName: "Sched_Phase", label: "Phase" }, { fieldName: "CStatus", label: "Status" },
  { fieldName: "Sched_StartDate", label: "Planned start", format: dateFmt }, { fieldName: "Sched_EndDate", label: "Planned finish", format: dateFmt },
  { fieldName: "Prog_DelayDays", label: "Delay (days)" }, { fieldName: "Fin_Budget", label: `Budget (${CONFIG.CURRENCY})` }] }] };

export async function createElementLayer(elements, { mode = "plan" } = {}) {
  const [FeatureLayer, Graphic] = await $arcgis.import(["@arcgis/core/layers/FeatureLayer.js", "@arcgis/core/Graphic.js"]);
  const sr = { wkid: 4326 };
  const source = elements.map((e) => new Graphic({
    // GeoJSON rings are counter-clockwise; ArcGIS wants clockwise exterior rings, so reverse
    geometry: { type: "polygon", hasZ: true, spatialReference: sr, rings: [[...e.geometry.coordinates[0]].reverse()] },
    attributes: { OBJECTID: e.id, ...e.p, VisualOnly: e.p.VisualOnly || 0,
      RenderClass: CONFIG.PROJECT_KIND === "road"
        ? roadRenderClass(e.p.Name, e.p.Package)
        : e.p.RenderClass || e.p.Package } }));

  const byStatus = mode === "status";
  const colors = byStatus ? CONFIG.STATUS : {
    ...Object.fromEntries(CONFIG.PACKAGES.map((p) => [p.id, p.color])),
    ...(CONFIG.PROJECT_KIND === "road" ? ROAD_DETAIL_COLORS : DETAIL_COLORS)
  };
  const renderer = { type: "unique-value", field: byStatus ? "CStatus" : "RenderClass",
    uniqueValueInfos: Object.entries(colors).map(([value, color]) => ({ value,
      symbol: { type: "polygon-3d", symbolLayers: [{ type: "extrude", size: 1, material: { color }, edges: { type: "solid", color: [15, 23, 42, 0.72], size: 0.9 } }] } })),
    visualVariables: [{ type: "size", field: "Height_m", valueUnit: "meters" }] };   // extrusion height from the data

  return new FeatureLayer({ title: byStatus ? "Elements by status" : "Elements by package", source, objectIdField: "OBJECTID", fields: FIELDS,
    geometryType: "polygon", hasZ: true, spatialReference: sr, elevationInfo: { mode: "relative-to-ground" }, renderer, popupTemplate: POPUP,
    ...(byStatus ? {} : { timeInfo: { startField: "Sched_StartDate" } }) });   // time-aware: element appears at its start date
}

/** Show only one value of a field (e.g. one package or status); call with null to show all */
export function isolate(layer, field, value) {
  layer.definitionExpression = value ? `${field} = '${String(value).replace(/'/g, "''")}'` : null;
}
export async function frameLayer(view, layer) {
  await layer.when();
  const roadProject = CONFIG.PROJECT_KIND === "road";
  const extent = roadProject
    ? (await layer.queryExtent({ where: "Name = 'Prestressed concrete bridge deck'" })).extent
    : layer.fullExtent || (await layer.queryExtent()).extent;
  if (!extent) throw new Error(`Could not determine extent for ${layer.title}.`);
  await view.goTo({
    target: extent.clone().expand(roadProject ? 2.4 : 2.2),
    tilt: roadProject ? 67 : 55,
    heading: roadProject ? -35 : -25
  }, { duration: 800 });
}
