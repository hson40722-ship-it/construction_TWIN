import { CONFIG } from "./config.js";

const sensors = CONFIG.PROJECT_KIND === "road" ? [
  { id:"WX-01", name:"Weather", kind:"weather", offset:[0,80], z:2.5, color:"#38bdf8",
    description:"Roadside sampling point · live site-area model estimate" },
  { id:"AQ-01", name:"Air quality", kind:"air", offset:[22,8], z:2.5, color:"#f97316",
    description:"Road works boundary · live site-area model estimate" },
  { id:"SO-01", name:"Soil / water", kind:"soil", offset:[-25,-18], z:.5, color:"#22c55e",
    description:"Ground sampling point · soil moisture estimate, not water level" },
  { id:"NO-01", name:"Noise", kind:"noise", offset:[35,5], z:2, color:"#a855f7",
    description:"Virtual roadside location · awaiting a local device feed" },
  { id:"VB-01", name:"Vibration", kind:"vibration", offset:[-12,-6], z:2, color:"#ef4444",
    description:"Virtual road works location · awaiting a local device feed" }
] : [
  { id:"WX-01", name:"Weather", kind:"weather", offset:[12,10], z:49.5, color:"#38bdf8",
    description:"Roof sampling point · live site-area model estimate" },
  { id:"AQ-01", name:"Air quality", kind:"air", offset:[20,11], z:2.5, color:"#f97316",
    description:"East boundary sampling point · live site-area model estimate" },
  { id:"SO-01", name:"Soil / water", kind:"soil", offset:[25,-17], z:.5, color:"#22c55e",
    description:"Ground sampling point · soil moisture estimate, not water level" },
  { id:"NO-01", name:"Noise", kind:"noise", offset:[30,8], z:2, color:"#a855f7",
    description:"Virtual sensor location · awaiting a local device feed" },
  { id:"VB-01", name:"Structural vibration", kind:"vibration", offset:[17,-7], z:18, color:"#ef4444",
    description:"Virtual sensor location · awaiting a local device feed" }
];

const number = (value, digits = 1) => {
  if (!Number.isFinite(value)) throw new Error("The live dataset returned a missing numeric reading.");
  return value.toFixed(digits);
};
const makeUrl = (base, params) => {
  const url = new URL(base);
  Object.entries(params).forEach(([key,value]) => url.searchParams.set(key, String(value)));
  return url.toString();
};
const fetchJson = async (url) => {
  const response = await fetch(url, { cache:"no-store" });
  if (!response.ok) throw new Error(`Dataset request failed (${response.status}).`);
  return response.json();
};
const timestamp = (data) => `${String(data.current.time).replace("T"," ")} ${data.timezone_abbreviation || ""}`.trim();
const coordinates = (offset,z) => {
  const [x,y] = offset, latitude = CONFIG.SITE.latitude + y / 111320;
  const longitude = CONFIG.SITE.longitude + x / (111320 * Math.cos(CONFIG.SITE.latitude * Math.PI / 180));
  return { type:"point", longitude, latitude, z, spatialReference:{ wkid:4326 } };
};
const aqiLabel = (value) => value <= 50 ? "Good" : value <= 100 ? "Moderate"
  : value <= 150 ? "Unhealthy for sensitive groups" : value <= 200 ? "Unhealthy"
  : value <= 300 ? "Very unhealthy" : "Hazardous";

export async function mountEnvironment(root, scene) {
  const panel = root.querySelector(".panel");
  if (!panel) throw new Error("Cannot add environmental monitoring without a dashboard panel.");

  const section = document.createElement("section");
  section.className = "environment-section";
  section.innerHTML = `<div class="environment-heading"><h2>Live environment</h2><span class="environment-live">MODEL DATA</span></div>
    <p class="environment-note">Virtual site sampling points; public grid estimates, not physical on-site sensor readings.</p>
    <div class="environment-sensors">${sensors.map((sensor) => `<article class="environment-card" data-sensor="${sensor.id}">
      <div class="environment-card-heading"><strong>${sensor.id} · ${sensor.name}</strong><span class="sensor-state">Loading</span></div>
      <p class="sensor-reading">Fetching public dataset…</p><p class="sensor-description">${sensor.description}</p>
      <p class="sensor-updated"></p></article>`).join("")}</div>
    <p class="environment-attribution">Weather, air quality and soil estimates by <a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo</a>.
      Refreshes every ${Math.round(CONFIG.ENVIRONMENT_REFRESH_MS / 60000)} minutes. Noise and vibration need a local sensor feed.</p>`;
  panel.append(section);

  const [GraphicsLayer, Graphic] = await $arcgis.import([
    "@arcgis/core/layers/GraphicsLayer.js", "@arcgis/core/Graphic.js"
  ]);
  const graphics = new Map();
  const layer = new GraphicsLayer({
    title:"Environmental sensor locations",
    elevationInfo:{ mode:"relative-to-ground" }
  });
  const popupTemplate = {
    title:"{SensorID} · {SensorName}",
    content:[{ type:"fields", fieldInfos:[
      { fieldName:"Status" }, { fieldName:"Reading" }, { fieldName:"Source" }, { fieldName:"Updated" }
    ] }]
  };
  layer.addMany(sensors.map((sensor,index) => {
    const graphic = new Graphic({
      geometry:coordinates(sensor.offset,sensor.z),
      symbol:{ type:"simple-marker", style:"circle", size:CONFIG.PROJECT_KIND === "road" ? 9 : 14, color:sensor.color,
        outline:{ color:"#ffffff", width:2 } },
      attributes:{ OBJECTID:index+1, SensorID:sensor.id, SensorName:sensor.name, Status:"Loading",
        Reading:"Fetching public dataset…", Source:sensor.kind === "noise" || sensor.kind === "vibration"
          ? "No public local live feed" : "Open-Meteo model estimate", Updated:"—" },
      popupTemplate
    });
    graphics.set(sensor.id, graphic);
    return graphic;
  }));
  scene.add(layer);

  const update = (id, status, reading, updated, source) => {
    const card = section.querySelector(`[data-sensor="${id}"]`);
    const badge = card.querySelector(".sensor-state");
    badge.textContent = status;
    badge.className = `sensor-state ${status === "Live estimate" ? "sensor-live" : status === "Unavailable" ? "sensor-error" : "sensor-pending"}`;
    card.querySelector(".sensor-reading").textContent = reading;
    card.querySelector(".sensor-updated").textContent = updated ? `Dataset time: ${updated}` : "";
    const graphic = graphics.get(id);
    graphic.attributes = { ...graphic.attributes, Status:status, Reading:reading,
      Source:source, Updated:updated || "—" };
  };
  const weatherUrl = makeUrl("https://api.open-meteo.com/v1/forecast", {
    latitude:CONFIG.SITE.latitude, longitude:CONFIG.SITE.longitude,
    current:"temperature_2m,relative_humidity_2m,wind_speed_10m,precipitation",
    hourly:"soil_temperature_0_to_7cm,soil_moisture_0_to_7cm", forecast_days:1, timezone:"auto"
  });
  const airUrl = makeUrl("https://air-quality-api.open-meteo.com/v1/air-quality", {
    latitude:CONFIG.SITE.latitude, longitude:CONFIG.SITE.longitude,
    current:"pm10,pm2_5,ozone,nitrogen_dioxide,us_aqi", timezone:"auto"
  });

  const updateWeather = async () => {
    let data;
    try {
      data = await fetchJson(weatherUrl);
      const current = data.current;
      const units = data.current_units, updated = timestamp(data);
      const reading = `${number(current.temperature_2m)} ${units.temperature_2m} · RH ${number(current.relative_humidity_2m,0)}% · Wind ${number(current.wind_speed_10m)} ${units.wind_speed_10m} · Rain ${number(current.precipitation)} ${units.precipitation}`;
      update("WX-01","Live estimate",reading,updated,"Open-Meteo weather forecast model");
    } catch (error) {
      console.error("Weather dataset unavailable:",error);
      update("WX-01","Unavailable",error.message,"","Open-Meteo weather forecast model");
      update("SO-01","Unavailable",error.message,"","Open-Meteo soil model estimate");
      return;
    }
    try {
      const hourly = data.hourly, hour = String(data.current.time).slice(0,13);
      const index = hourly.time.findIndex((time) => time.slice(0,13) === hour);
      if (index < 0) throw new Error("The soil estimate is not available for the current hour.");
      const soilTemp = hourly.soil_temperature_0_to_7cm[index];
      const soilMoisture = hourly.soil_moisture_0_to_7cm[index];
      update("SO-01","Live estimate",
        `Soil temperature ${number(soilTemp)} ${data.hourly_units.soil_temperature_0_to_7cm} · Moisture ${number(soilMoisture*100)}% vol.`,
        timestamp(data),"Open-Meteo soil model estimate");
    } catch (error) {
      console.error("Soil dataset unavailable:",error);
      update("SO-01","Unavailable",error.message,"","Open-Meteo soil model estimate");
    }
  };
  const updateAir = async () => {
    try {
      const data = await fetchJson(airUrl), current = data.current, units = data.current_units;
      const aqi = current.us_aqi;
      const reading = `PM2.5 ${number(current.pm2_5)} ${units.pm2_5} · PM10 ${number(current.pm10)} ${units.pm10} · O₃ ${number(current.ozone)} ${units.ozone} · NO₂ ${number(current.nitrogen_dioxide)} ${units.nitrogen_dioxide} · US AQI ${number(aqi,0)} (${aqiLabel(aqi)})`;
      update("AQ-01","Live estimate",reading,timestamp(data),"Open-Meteo air-quality model");
    } catch (error) {
      console.error("Air-quality dataset unavailable:",error);
      update("AQ-01","Unavailable",error.message,"","Open-Meteo air-quality model");
    }
  };
  let refreshing = false;
  const refresh = async () => {
    if (refreshing) return;
    refreshing = true;
    try {
      await Promise.all([updateWeather(),updateAir()]);
    } finally {
      refreshing = false;
    }
  };
  void refresh();
  const timer = window.setInterval(() => { void refresh(); },CONFIG.ENVIRONMENT_REFRESH_MS);
  window.addEventListener("pagehide",() => window.clearInterval(timer),{ once:true });
  update("NO-01","No public feed","No public local real-time noise data. Connect a site sensor feed to show readings.","","Awaiting a local sensor/API feed");
  update("VB-01","No public feed","No public local real-time vibration data. Connect a structural sensor feed to show readings.","","Awaiting a local sensor/API feed");
  return layer;
}
