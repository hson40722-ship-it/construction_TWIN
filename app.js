/* app.js – index.html: planned 4D sequencing */
import { CONFIG } from "./config.js";
import { createScene } from "./scene.js";
import { loadElements } from "./data.js";
import { createElementLayer, isolate, frameLayer } from "./layers.js";
import { mountPlannedPanel, mountSpinControl, updatePlanned } from "./dashboard.js";
import { createCinematic } from "./cinematic.js";
import { mountEnvironment } from "./environment.js";
import { mountSiteResources } from "./site-resources.js";
import { mountConstructionGallery } from "./construction-gallery.js";
import { mountMaterialsSection } from "./materials.js";
import { mountSitePhoto } from "./site-photo.js";
import { mountProjectAssistant } from "./project-assistant.js";

(async () => {
  const { view, scene } = await createScene("viewDiv");
  const els = await loadElements(CONFIG.DATA_URL);
  const layer = await createElementLayer(els, { mode: "plan" });
  scene.add(layer);
  await frameLayer(view, layer);

  const ui = mountPlannedPanel(document.getElementById("panel-root"), (pkg) => isolate(layer, "Package", pkg));
  mountSpinControl(ui.root, view);
  mountSiteResources(ui.root);
  mountSitePhoto(ui.root);
  const updateMaterials = mountMaterialsSection(ui.root, 0, "At planned progress");
  const updateGallery = mountConstructionGallery(ui.root);
  await mountEnvironment(ui.root, scene);
  const assistant = mountProjectAssistant({ elements: els, mode: "plan" });
  const t0 = Date.parse(CONFIG.TIMELINE.start), t1 = Date.parse(CONFIG.TIMELINE.end);
  await createCinematic({ view, slot: ui.timelineSlot, ...CONFIG.TIMELINE, sweepSeconds: CONFIG.SWEEP_SECONDS,
    onTick: (t) => {
      assistant.setTimelineTime(t);
      const progress = updatePlanned(ui, els, t, t0, t1);
      updateGallery(progress);
      updateMaterials(progress);
    } });
})().catch((e) => console.error("App failed to start:", e));
