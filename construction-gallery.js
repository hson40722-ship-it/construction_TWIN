import { CONFIG } from "./config.js";

const STOREYS = 14;
const clamp = (value) => Math.min(100,Math.max(0,Number(value) || 0));

function snapshotSvg(progress) {
  const pct=clamp(progress), floorProgress=pct/100*STOREYS, ground=205, story=8;
  const frontX=175, frontRight=275, sideRight=310, top=ground-STOREYS*story;
  const parts=[`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 250">`,
    `<rect width="420" height="250" fill="#0b1220"/>`,
    `<path d="M25 218h370" stroke="#334155" stroke-width="2"/>`,
    `<path d="M137 218V43m-7 0h210M130 48l210 0" fill="none" stroke="#f59e0b" stroke-width="4"/>`,
    `<path d="M140 47h190M155 42v8m28-8v8m28-8v8m28-8v8m28-8v8m28-8v8" stroke="#fbbf24" stroke-width="2"/>`,
    `<path d="M180 217v-9m88 9v-9m0 9 32-18" fill="none" stroke="#f59e0b" stroke-width="3"/>`,
    `<path d="M${frontX} ${ground} ${frontRight} ${ground} ${frontRight} ${top} ${frontX} ${top}Z" fill="#111827" stroke="#64748b"/>`,
    `<path d="M${frontRight} ${ground} 310 187 310 ${top-18} ${frontRight} ${top}Z" fill="#172554" stroke="#64748b"/>`,
    `<path d="M${frontX} ${top} ${frontRight} ${top} 310 ${top-18} 210 ${top-18}Z" fill="#334155" stroke="#64748b"/>`,
    `<path d="M45 218l115-26 52 26-115 26z" fill="#1e293b" stroke="#475569"/>`];

  for (let floor=0; floor<STOREYS; floor+=1) {
    const y=ground-(floor+1)*story, facade=pct>=99 || floor<floorProgress-2;
    const framed=floor<floorProgress;
    const frontColor=facade?"#0e7490":framed?"#14532d":"#111827";
    const sideColor=facade?"#164e63":framed?"#166534":"#172033";
    parts.push(`<rect x="${frontX}" y="${y}" width="${frontRight-frontX}" height="${story}" fill="${frontColor}" stroke="#38bdf8" stroke-opacity=".65"/>`,
      `<path d="M${frontRight} ${y}l35-18v${story}l-35 18z" fill="${sideColor}" stroke="#38bdf8" stroke-opacity=".55"/>`);
    if (framed && !facade) {
      parts.push(`<path d="M${frontX+7} ${y+story}v-${story}m43 ${story}v-${story}m43 ${story}v-${story}m43 ${story}v-${story}M${frontX} ${y+1}h100" stroke="#22c55e" stroke-width="2" fill="none"/>`);
    } else if (facade) {
      parts.push(`<path d="M${frontX+25} ${y+1}v${story-2}M${frontX+50} ${y+1}v${story-2}M${frontX+75} ${y+1}v${story-2}" stroke="#7dd3fc" stroke-opacity=".8" fill="none"/>`);
    }
  }
  const active=Math.min(STOREYS-1,Math.floor(floorProgress));
  const activeY=ground-(active+1)*story;
  if (pct>0 && pct<99) {
    parts.push(`<path d="M${frontX} ${activeY}h100" stroke="#fbbf24" stroke-width="3"/>`);
  }
  parts.push(`<text x="24" y="28" fill="#e2e8f0" font-family="Arial,sans-serif" font-size="15" font-weight="700">MODEL PREVIEW · ${Math.round(pct)}%</text>`,
    `<text x="24" y="242" fill="#94a3b8" font-family="Arial,sans-serif" font-size="10">Illustrative progress model · not a camera photo</text>`,
    `</svg>`);
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(parts.join(""))}`;
}

function roadSnapshotSvg(progress) {
  const pct = clamp(progress);
  const builtLength = pct * 10;
  const parts = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 250">`,
    `<rect width="420" height="250" fill="#0b1220"/>`,
    `<path d="M20 210h380" stroke="#334155" stroke-width="3"/>`,
    `<path d="M28 183h86l42-55h108l42 55h86" fill="none" stroke="#a16207" stroke-width="42" stroke-linejoin="round"/>`,
    `<path d="M28 183h86l42-55h108l42 55h86" fill="none" stroke="#475569" stroke-width="34" stroke-linejoin="round"/>`,
    `<path d="M28 183h86l42-55h108l42 55h86" fill="none" stroke="#1f2937" stroke-width="27" stroke-linejoin="round" pathLength="1000" stroke-dasharray="${builtLength} 1000"/>`,
    `<path d="M162 128h108" stroke="#94a3b8" stroke-width="7"/>`,
    `<path d="M162 136h108" stroke="#22c55e" stroke-width="4"/>`,
    `<path d="M178 140v61m38-61v61m38-61v61" stroke="#22c55e" stroke-width="7"/>`,
    `<path d="M154 153l-20 39m144-39 20 39" stroke="#64748b" stroke-width="5"/>`,
    `<path d="M165 203h112" stroke="#38bdf8" stroke-width="8" opacity=".8"/>`,
    `<path d="M34 183h77m200 0h75" stroke="#f8fafc" stroke-width="2" stroke-dasharray="9 9"/>`,
    `<path d="M184 128v-19m48 19v-19m-55 0h62" stroke="#f59e0b" stroke-width="2"/>`,
    `<path d="M190 109h12m24 0h12" stroke="#fbbf24" stroke-width="4"/>`,
    `<text x="24" y="28" fill="#e2e8f0" font-family="Arial,sans-serif" font-size="15" font-weight="700">ROAD MODEL · ${Math.round(pct)}%</text>`,
    `<text x="24" y="236" fill="#94a3b8" font-family="Arial,sans-serif" font-size="10">Elevated crossing · drainage · sidewalks · simulated data</text>`,
    `</svg>`
  ];
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(parts.join(""))}`;
}

export function mountConstructionGallery(root, initialProgress=0) {
  const panel=root.querySelector(".panel");
  if (!panel) throw new Error("Cannot add construction previews without a dashboard panel.");
  const section=document.createElement("section");
  section.className="construction-gallery";
  section.innerHTML=`<div class="gallery-heading"><h2>Construction progress images</h2><span class="gallery-demo">MODEL PREVIEWS</span></div>
    <p class="gallery-note">Stage-by-stage illustrations generated from the project model; no live camera feed is connected.</p>
    <figure class="gallery-figure"><img class="gallery-image" alt="Construction model preview"><figcaption class="gallery-caption"></figcaption></figure>
    <div class="gallery-stages" aria-label="Select a progress stage">
      ${[0,25,50,75,100].map((stage)=>`<button type="button" class="gallery-stage" data-progress="${stage}">${stage}%</button>`).join("")}
    </div>`;
  panel.append(section);

  const image=section.querySelector(".gallery-image"), caption=section.querySelector(".gallery-caption");
  const buttons=[...section.querySelectorAll(".gallery-stage")];
  const render=(value)=>{
    const pct=clamp(value);
    image.src=CONFIG.PROJECT_KIND === "road" ? roadSnapshotSvg(pct) : snapshotSvg(pct);
    image.alt=`Illustrative ${CONFIG.PROJECT_KIND === "road" ? "road construction" : "tower"} model at ${Math.round(pct)} percent construction progress`;
    caption.textContent=`Model snapshot · ${Math.round(pct)}% progress`;
    buttons.forEach((button)=>button.setAttribute("aria-pressed",Number(button.dataset.progress)===Math.round(pct)?"true":"false"));
  };
  buttons.forEach((button)=>button.addEventListener("click",()=>render(button.dataset.progress)));
  render(initialProgress);
  return render;
}
