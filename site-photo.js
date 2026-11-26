import { CONFIG } from "./config.js";

function towerViewSvg() {
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">`,
    `<defs>
      <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#7dd3fc"/><stop offset="1" stop-color="#dbeafe"/></linearGradient>
      <linearGradient id="glass" x2="1" y2="1"><stop stop-color="#0e7490"/><stop offset="1" stop-color="#164e63"/></linearGradient>
      <linearGradient id="ground" x2="0" y2="1"><stop stop-color="#64748b"/><stop offset="1" stop-color="#334155"/></linearGradient>
      <filter id="shadow" x="-30%" y="-30%" width="160%" height="180%"><feGaussianBlur stdDeviation="7"/></filter>
    </defs>`,
    `<rect width="640" height="360" fill="url(#sky)"/>`,
    `<circle cx="542" cy="67" r="28" fill="#fde68a" opacity=".8"/>`,
    `<path d="M0 221h640v139H0z" fill="#94a3b8"/>`,
    `<path d="M0 216l32-44h39l26 44m2 0 22-65h56l18 65m293 0 17-52h50l22 52m1 0 24-76h43l22 76" fill="#64748b" opacity=".55"/>`,
    `<path d="M30 360l221-103h211l178 103z" fill="url(#ground)"/>`,
    `<path d="M213 277l55-16h186l90 41-56 17H300z" fill="#0f172a" opacity=".35" filter="url(#shadow)"/>`,
    `<path d="M274 242V87l119-26v181z" fill="url(#glass)" stroke="#cbd5e1" stroke-width="3"/>`,
    `<path d="M393 61l62 32v149l-62 0z" fill="#155e75" stroke="#cbd5e1" stroke-width="3"/>`,
    `<path d="M274 87l119-26 62 32-121 28z" fill="#334155" stroke="#cbd5e1" stroke-width="3"/>`
  ];
  for (let floor = 1; floor < 11; floor += 1) {
    const y = 87 + floor * 15.3;
    parts.push(`<path d="M274 ${y}h119m0 0 62 31" fill="none" stroke="#bae6fd" stroke-opacity=".65" stroke-width="2"/>`);
  }
  for (let column = 1; column < 6; column += 1) {
    const x = 274 + column * 19;
    parts.push(`<path d="M${x} 87v155" stroke="#bae6fd" stroke-opacity=".55" stroke-width="2"/>`);
  }
  parts.push(
    `<path d="M273 87V56m-8 0h143m-14-6v15m-27-15v15m-27-15v15m-27-15v15m-27-15v15" fill="none" stroke="#f59e0b" stroke-width="5"/>`,
    `<path d="M291 56V29m-8 0h109m-12-9v18m-24-18v18m-24-18v18m-24-18v18" fill="none" stroke="#fbbf24" stroke-width="3"/>`,
    `<path d="M293 242v28m58-28v28m61-28v28" stroke="#cbd5e1" stroke-width="5"/>`,
    `<path d="M42 291h526m-473 16h392" stroke="#94a3b8" stroke-width="2" opacity=".7"/>`,
    `<path d="M90 274v39m18-42v42m17-45v45m398-26v33m18-36v36m18-32v32" stroke="#fbbf24" stroke-width="3"/>`,
    `<path d="M83 325h82l-13 22H70z" fill="#0f172a"/><path d="M100 306h43v19h-43z" fill="#f97316"/><circle cx="103" cy="328" r="7" fill="#111827"/><circle cx="149" cy="328" r="7" fill="#111827"/>`,
    `<path d="M506 307h56l-10 19h-54z" fill="#0f172a"/><path d="M518 290h29v17h-29z" fill="#38bdf8"/><circle cx="515" cy="325" r="6" fill="#111827"/><circle cx="550" cy="325" r="6" fill="#111827"/>`,
    `</svg>`
  );
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(parts.join(""))}`;
}

function roadViewSvg() {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 360">
    <defs>
      <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#93c5fd"/><stop offset="1" stop-color="#e0f2fe"/></linearGradient>
      <linearGradient id="ground" x2="0" y2="1"><stop stop-color="#a8a29e"/><stop offset="1" stop-color="#57534e"/></linearGradient>
      <linearGradient id="deck" x2="0" y2="1"><stop stop-color="#e2e8f0"/><stop offset="1" stop-color="#64748b"/></linearGradient>
    </defs>
    <rect width="640" height="360" fill="url(#sky)"/>
    <path d="M0 190h640v170H0z" fill="url(#ground)"/>
    <path d="M0 192l25-48h46l26 48m3 0 18-61h54l17 61m328 0 22-54h50l23 54m3 0 14-69h49l25 69" fill="#64748b" opacity=".45"/>
    <path d="M0 205q135-42 252 3t388-9v42q-155 44-323 6T0 282z" fill="#78716c"/>
    <path d="M0 253q126-37 244 2t396-8v113H0z" fill="#44403c"/>
    <path d="M95 185l359 6 94 32-364-3z" fill="url(#deck)" stroke="#334155" stroke-width="3"/>
    <path d="M184 220l-3 100h27l4-100m83 1-2 99h28l1-99m84 1v98h28v-98" fill="#a8a29e" stroke="#475569" stroke-width="3"/>
    <path d="M95 185v-12l359 6 94 32v12l-94-31z" fill="#f8fafc" stroke="#64748b" stroke-width="2"/>
    <path d="M97 191l359 7 92 31" fill="none" stroke="#fbbf24" stroke-width="3"/>
    <path d="M174 201l362 6 53 24" fill="none" stroke="#1e293b" stroke-width="6"/>
    <path d="M192 202l362 6 31 14" fill="none" stroke="#e2e8f0" stroke-width="2" stroke-dasharray="14 12"/>
    <path d="M176 179v-56m0 8-24 0m24 0 27 1m-27-1v-12m260 64v-67m0 12-27 0m27 0 27 1m-27-1v-12" fill="none" stroke="#334155" stroke-width="4"/>
    <path d="M177 118l-6-12m266 10-6-12" stroke="#fbbf24" stroke-width="5"/>
    <path d="M107 202l-29 92m391-81 67 72" fill="none" stroke="#d6d3d1" stroke-width="8"/>
    <path d="M68 291h53m377-12h67" stroke="#fbbf24" stroke-width="5"/>
    <path d="M36 320l9-18 9 18m23 8 8-16 8 16m472-22 8-16 8 16m25 14 8-16 8 16" fill="#f97316" stroke="#fff7ed" stroke-width="2"/>
    <path d="M255 327h135" stroke="#94a3b8" stroke-width="2" opacity=".6"/>
  </svg>`)}`;
}

export function mountSitePhoto(root) {
  const panel = root.querySelector(".panel");
  if (!panel) throw new Error("Cannot add a site view without a dashboard panel.");

  const isRoad = CONFIG.PROJECT_KIND === "road";
  const section = document.createElement("section");
  section.className = "site-photo-section";
  section.innerHTML = `<div class="site-photo-heading"><h2>Site view</h2><span class="site-photo-demo">SIMULATED · NOT LIVE</span></div>
    <p class="site-photo-note">Project-specific illustration only; no real site photo or camera feed is connected.</p>
    <figure class="site-photo-figure"><div class="site-photo-frame">
      <img class="site-photo-image" alt="">
      <span class="site-photo-stamp">MODEL VISUAL</span>
    </div><figcaption class="site-photo-caption"></figcaption></figure>`;
  const image = section.querySelector(".site-photo-image");
  image.src = isRoad ? roadViewSvg() : towerViewSvg();
  image.alt = `Illustrative simulated site view for ${CONFIG.PROJECT_NAME}`;
  section.querySelector(".site-photo-caption").textContent =
    isRoad ? "Elevated crossing, retaining structures and active road works" : "Tower structure, crane and facade work";
  panel.append(section);
}
