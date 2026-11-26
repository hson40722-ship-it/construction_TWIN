import { CONFIG } from "./config.js";

const clamp = (value) => Math.min(100, Math.max(0, Number(value) || 0));
const quantityText = (value, unit) => {
  const maximumFractionDigits = unit === "units" ? 0 : 1;
  const roundedValue = unit === "units" ? Math.round(value) : value;
  const formatted = new Intl.NumberFormat(undefined, { maximumFractionDigits }).format(roundedValue);
  const displayUnit = unit === "units" && roundedValue === 1 ? "unit" : unit;
  return `${formatted} ${displayUnit}`;
};

export function mountMaterialsSection(root, initialProgress = 0, progressLabel = "Estimated use") {
  const panel = root.querySelector(".panel");
  if (!panel) throw new Error("Cannot add material quantities without a dashboard panel.");
  if (!Array.isArray(CONFIG.MATERIALS) || CONFIG.MATERIALS.length === 0) {
    throw new Error(`No material schedule is configured for ${CONFIG.PROJECT_NAME}.`);
  }

  const section = document.createElement("section");
  section.className = "materials-section";
  section.innerHTML = `<div class="materials-heading"><h2>Materials &amp; quantities</h2><span class="materials-demo">MODEL ESTIMATES</span></div>
    <p class="materials-note">Indicative project quantities; usage estimates follow progress and are not live inventory or measured site records.</p>
    <div class="materials-list"></div>`;
  const list = section.querySelector(".materials-list");

  CONFIG.MATERIALS.forEach((material, index) => {
    const row = document.createElement("article");
    row.className = "material-row";
    row.innerHTML = `<div class="material-row-heading"><strong class="material-name"></strong><span class="material-planned"></span></div>
      <div class="material-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100">
        <span class="material-bar-fill"></span>
      </div>
      <div class="material-row-footer"><span class="material-progress-label"></span><strong class="material-used"></strong></div>`;
    row.querySelector(".material-name").textContent = material.name;
    row.querySelector(".material-planned").textContent = `Plan ${quantityText(material.quantity, material.unit)}`;
    row.dataset.materialIndex = String(index);
    list.append(row);
  });
  panel.append(section);

  const update = (value) => {
    const progress = clamp(value);
    section.querySelectorAll(".material-row").forEach((row) => {
      const material = CONFIG.MATERIALS[Number(row.dataset.materialIndex)];
      const estimatedUse = material.quantity * progress / 100;
      const bar = row.querySelector(".material-bar");
      bar.setAttribute("aria-valuenow", progress.toFixed(1));
      bar.setAttribute("aria-label", `${material.name}: ${progress.toFixed(1)}% estimated`);
      row.querySelector(".material-bar-fill").style.width = `${progress}%`;
      row.querySelector(".material-progress-label").textContent = `${progressLabel} · ${progress.toFixed(1)}%`;
      row.querySelector(".material-used").textContent = quantityText(estimatedUse, material.unit);
    });
  };

  update(initialProgress);
  return update;
}
