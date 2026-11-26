import { CONFIG } from "./config.js";

const workforce = CONFIG.PROJECT_KIND === "road" ? [
  ["Civil engineering crew",10], ["Drainage crew",8], ["Paving crew",12], ["Traffic & safety",6]
] : [
  ["Structure crew",18], ["MEP trades",10], ["Facade crew",12], ["Site operations & safety",8]
];
const vehicles = CONFIG.PROJECT_KIND === "road" ? [
  ["Graders","2 active"], ["Road rollers","2 active"], ["Asphalt paver","1 standby"],
  ["Dump trucks","4 available"], ["Excavator","1 active"]
] : [
  ["Tower crane","1 active"], ["Telehandlers","2 available"], ["Concrete pump","1 standby"],
  ["Site pickups","3 available"], ["Forklift","1 available"]
];

export function mountSiteResources(root) {
  const panel = root.querySelector(".panel");
  if (!panel) throw new Error("Cannot add site resources without a dashboard panel.");
  const section = document.createElement("section");
  section.className = "site-resources";
  const totals = CONFIG.PROJECT_KIND === "road"
    ? { onSite: 36, available: 6, planned: 42, vehiclesAvailable: 9, fleet: 10 }
    : { onSite: 48, available: 8, planned: 56, vehiclesAvailable: 7, fleet: 8 };
  section.innerHTML = `<div class="resource-heading"><h2>Workers &amp; vehicles</h2><span class="resource-demo">SIMULATED</span></div>
    <p class="resource-note">Example availability only; this project is not connected to workforce or fleet tracking.</p>
    <div class="resource-summary">
      <div class="resource-stat"><strong>${totals.onSite}</strong><span>workers on site</span><small>${totals.available} available · ${totals.planned} planned</small></div>
      <div class="resource-stat"><strong>${totals.vehiclesAvailable}</strong><span>vehicles available</span><small>${totals.fleet} in the simulated fleet</small></div>
    </div>
    <div class="resource-columns">
      <div><h3>Workforce</h3>${workforce.map(([label,count]) => `<div class="resource-row"><span>${label}</span><b>${count}</b></div>`).join("")}</div>
      <div><h3>Fleet</h3>${vehicles.map(([label,state]) => `<div class="resource-row"><span>${label}</span><b>${state}</b></div>`).join("")}</div>
    </div>`;
  panel.append(section);
}
