/* progress.js – progress.html: as-built status (4D) + earned value (5D) */
import { CONFIG } from "./config.js";
import { createScene } from "./scene.js";
import { loadElements, statusSummary, finance } from "./data.js";
import { createElementLayer, isolate, frameLayer } from "./layers.js";
import { mountProgressPanel, mountSpinControl } from "./dashboard.js";
import { mountEnvironment } from "./environment.js";
import { mountSiteResources } from "./site-resources.js";
import { mountConstructionGallery } from "./construction-gallery.js";
import { mountMaterialsSection } from "./materials.js";
import { mountSitePhoto } from "./site-photo.js";
import { mountProjectAssistant } from "./project-assistant.js";

(async () => {
  const { view, scene } = await createScene("viewDiv");
  const els = await loadElements(CONFIG.DATA_URL);
  const layer = await createElementLayer(els, { mode: "status" });
  scene.add(layer);
  await frameLayer(view, layer);
  const root = document.getElementById("panel-root");
  const summary = statusSummary(els, CONFIG.STATUS);
  mountProgressPanel(root, summary, finance(els),
    (status) => isolate(layer, "CStatus", status));
  mountSpinControl(root, view);
  mountSiteResources(root);
  mountSitePhoto(root);
  mountMaterialsSection(root, summary.installedPct, "At installed progress");
  mountConstructionGallery(root,summary.installedPct);
  await mountEnvironment(root, scene);
  mountProjectAssistant({ elements: els, mode: "progress" });
})().catch((e) => console.error("App failed to start:", e));
