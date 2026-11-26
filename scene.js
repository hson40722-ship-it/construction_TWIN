/* scene.js – standard Esri topographic basemap in a 3D scene with terrain. */
import { CONFIG } from "./config.js";

export async function createScene(containerId) {
  const [Map, SceneView, Basemap, TileLayer, Ground, ElevationLayer] = await $arcgis.import([
    "@arcgis/core/Map.js", "@arcgis/core/views/SceneView.js", "@arcgis/core/Basemap.js",
    "@arcgis/core/layers/TileLayer.js", "@arcgis/core/Ground.js", "@arcgis/core/layers/ElevationLayer.js"]);

  const topographicMap = new TileLayer({
    url:"https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer",
    title:"World Topographic Map"
  });
  const scene = new Map({
    basemap:new Basemap({ baseLayers:[topographicMap] }),
    ground:new Ground({ layers:[] })
  });

  const elevation = new ElevationLayer({
    url:"https://elevation3d.arcgis.com/arcgis/rest/services/WorldElevation3D/Terrain3D/ImageServer",
    title:"World elevation"
  });
  try {
    await elevation.load();
    scene.ground = new Ground({ layers:[elevation] });
  } catch (error) {
    console.warn("World elevation failed to load; using the standard flat ground surface.",error);
  }

  const view = new SceneView({
    container: containerId, map: scene, qualityProfile: "medium",
    environment: { background: { type: "color", color: CONFIG.BACKGROUND }, starsEnabled: false, atmosphereEnabled: false,
                   lighting: { type: "virtual", directShadowsEnabled: true } }
  });
  view.ui.move(["zoom", "navigation-toggle", "compass"], "top-right");
  await view.when();
  return { view, scene };
}
