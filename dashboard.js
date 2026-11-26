/* dashboard.js – floating glass panels for the planned (4D) and progress (4D + 5D) views */
import { CONFIG, PROJECTS } from "./config.js";
import { plannedPct, phaseState } from "./data.js";

const $ = (root, sel) => root.querySelector(sel);
const fmt = (n) => Math.round(n).toLocaleString("en-GB");
const tabs = (a) => `<nav class="tabs"><a href="index.html?project=${CONFIG.PROJECT_ID}" class="${a === "plan" ? "on" : ""}">Planned Sequencing</a><a href="progress.html?project=${CONFIG.PROJECT_ID}" class="${a === "cost" ? "on" : ""}">Progress &amp; Cost</a></nav>`;
const projectPicker = () => `<label class="project-picker">Project
  <select aria-label="Select project">${Object.entries(PROJECTS).map(([id, project]) =>
    `<option value="${id}"${id === CONFIG.PROJECT_ID ? " selected" : ""}>${project.PROJECT_NAME}</option>`).join("")}</select></label>`;
const bindProjectPicker = (root) => {
  $(root, ".project-picker select").addEventListener("change", (event) => {
    const url = new URL(window.location.href);
    url.searchParams.set("project", event.target.value);
    window.location.assign(url);
  });
};
const esriBrand = `<a class="esri-brand" href="https://www.esri.com/" target="_blank" rel="noopener noreferrer"><img src="https://www.esri.com/content/dam/esrisites/common/logos/esri-logo.jpg" alt="Esri logo"></a>`;
const cls = (v) => (v >= 0.95 ? "good" : v >= 0.85 ? "warn" : "bad");
const rowHTML = (key, color, label, right) => `<div class="row" data-key="${key}"><span><i class="dot" style="background:${color}"></i>${label}</span><b>${right}</b></div>`;

/** index.html: HUD + timeline slot + package list (click a package to isolate it) */
export function mountPlannedPanel(root, onIsolate) {
  document.title = `${CONFIG.PROJECT_NAME} · Planned Sequencing`;
  root.innerHTML = `<section class="panel glass">${tabs("plan")}${projectPicker()}
    ${esriBrand}
    <h1>${CONFIG.PROJECT_NAME}</h1><p class="sub">${CONFIG.PROJECT_DISCIPLINE} · ${CONFIG.PROJECT_LOCATION} · simulated data</p>
    <div class="hud"><div><span>Planned complete</span><b id="h-pct">–</b></div><div><span>Phase</span><b id="h-phase">–</b></div>
      <div><span>Elements on site</span><b id="h-el">–</b></div><div><span>Days elapsed / left</span><b id="h-days">–</b></div></div>
    <h2>Timeline</h2><div id="timeline-slot" class="timeline-slot"></div>
    <h2>Packages <small>(click to isolate)</small></h2><div id="pk-list"></div></section>`;
  bindProjectPicker(root);
  const list = $(root, "#pk-list");
  list.innerHTML = CONFIG.PACKAGES.map((p) => rowHTML(p.id, p.color, p.id, "")).join("");
  let active = null;
  list.addEventListener("click", (e) => {
    const r = e.target.closest(".row"); if (!r) return;
    active = active === r.dataset.key ? null : r.dataset.key;
    list.querySelectorAll(".row").forEach((x) => x.classList.toggle("on", x.dataset.key === active));
    onIsolate(active);
  });
  return { timelineSlot: $(root, "#timeline-slot"), root };
}
export function updatePlanned(ui, els, t, startMs, endMs) {
  const s = phaseState(els, t), DAY = 864e5;
  const percent = plannedPct(els, t);
  $(ui.root, "#h-pct").textContent = percent.toFixed(1) + "%";
  $(ui.root, "#h-phase").textContent = s.active.join(", ") || (t < startMs + 1 ? "Mobilising" : "Complete");
  $(ui.root, "#h-el").textContent = `${s.started} / ${s.total}`;
  $(ui.root, "#h-days").textContent = `${Math.max(0, Math.round((t - startMs) / DAY))} / ${Math.max(0, Math.round((endMs - t) / DAY))}`;
  return percent;
}

export function mountSpinControl(root, view) {
  const panel = $(root, ".panel"), heading = $(root, "h1");
  if (!panel || !heading) throw new Error("Cannot add spin control without a dashboard panel.");
  const button = document.createElement("button");
  button.type = "button";
  button.className = "spin-control";
  const idleLabel = CONFIG.PROJECT_KIND === "tower" ? "Spin tower" : "Rotate scene";
  button.textContent = idleLabel;
  button.setAttribute("aria-pressed", "false");
  panel.insertBefore(button, heading);

  let spinning = false, frame = 0, lastTime = 0, spinTime = 0;
  let pivot, startHeading, startTilt;
  const stop = () => {
    if (!spinning) return;
    spinning = false;
    cancelAnimationFrame(frame);
    lastTime = 0; spinTime = 0;
    button.textContent = idleLabel;
    button.setAttribute("aria-pressed", "false");
  };
  const rotate = async (now) => {
    if (!spinning) return;
    if (lastTime) {
      spinTime += Math.min(now - lastTime, 100);
      const degrees = spinTime * 0.012;
      try {
        await view.goTo({ center: pivot, heading: (startHeading + degrees) % 360, tilt: startTilt }, { duration: 100 });
      } catch (error) {
        if (spinning) {
          console.error("Tower spin failed:", error);
          stop();
        }
        return;
      }
    }
    lastTime = now;
    if (spinning) frame = requestAnimationFrame(rotate);
  };
  button.addEventListener("click", () => {
    if (spinning) {
      stop();
      return;
    }
    pivot = view.center.clone();
    startHeading = view.camera.heading;
    startTilt = view.camera.tilt;
    spinTime = 0; lastTime = 0;
    spinning = true;
    button.textContent = "Stop rotating";
    button.setAttribute("aria-pressed", "true");
    frame = requestAnimationFrame(rotate);
  });
  window.addEventListener("pagehide", stop, { once: true });
  return stop;
}

/** progress.html: 4D status breakdown (click to isolate) + 5D earned-value cards */
export function mountProgressPanel(root, sum, fin, onIsolate) {
  document.title = `${CONFIG.PROJECT_NAME} · Progress & Cost`;
  const cur = CONFIG.CURRENCY, card = (l, v, h, c = "") => `<div class="card"><div class="label">${l}</div><div class="value ${c}">${v}</div><div class="hint">${h}</div></div>`;
  root.innerHTML = `<section class="panel glass">${tabs("cost")}${projectPicker()}
    ${esriBrand}
    <h1>5D Cost Dashboard</h1><p class="sub">${CONFIG.PROJECT_NAME} · ${CONFIG.PROJECT_DISCIPLINE} · as of ${CONFIG.DATA_DATE} · simulated data</p>
    <h2>Schedule (4D) <small>(click to isolate)</small></h2>
    <div class="bar"><i style="width:${sum.installedPct.toFixed(1)}%"></i></div>
    <p class="sub">${sum.installedPct.toFixed(0)}% of elements installed · ${sum.overdue} overdue, on average ${sum.avgDaysBehind.toFixed(0)} days late</p>
    <div id="st-list">${Object.entries(CONFIG.STATUS).map(([s, c]) => rowHTML(s, c, s, sum.counts[s] ?? 0)).join("")}</div>
    <h2>Financials (5D)</h2><div class="cards">
      ${card("Budget expended", fin.expendedPct.toFixed(0) + "%", `${fmt(fin.ac)} of ${fmt(fin.bac)} ${cur}`)}
      ${card("CPI · cost", fin.cpi.toFixed(2), "Earned value ÷ actual cost", cls(fin.cpi))}
      ${card("SPI · schedule", fin.spi.toFixed(2), "Earned value ÷ planned value", cls(fin.spi))}
      ${card("Estimate at completion", fmt(fin.eac), `${cur} · ${fin.eac > fin.bac ? "+" : ""}${fmt(fin.eac - fin.bac)} vs budget`, fin.eac > fin.bac ? "bad" : "good")}
    </div></section>`;
  bindProjectPicker(root);
  let active = null; const list = $(root, "#st-list");
  list.addEventListener("click", (e) => {
    const r = e.target.closest(".row"); if (!r) return;
    active = active === r.dataset.key ? null : r.dataset.key;
    list.querySelectorAll(".row").forEach((x) => x.classList.toggle("on", x.dataset.key === active));
    onIsolate(active);
  });
}
