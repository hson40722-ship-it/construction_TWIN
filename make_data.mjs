// Generates a staged high-rise structural model and its simulated 4D/5D attributes.
// Edit the project packages below, then run: node make_data.mjs
import fs from "node:fs";
import { CONFIG } from "./config.js";

const SITE = [CONFIG.SITE.latitude, CONFIG.SITE.longitude];
const DAY = 864e5;
const DATA_DATE = Date.parse("2026-11-20");
const STOREYS = 14;
const STORY_HEIGHT = 3.25;
const TOWER_BASE = 1.75;
const ky = 111320, kx = 111320 * Math.cos(SITE[0] * Math.PI / 180);
const ll = (x, y, z) => [+(SITE[1] + x / kx).toFixed(7), +(SITE[0] + y / ky).toFixed(7), z];
const clamp = (x) => Math.min(1, Math.max(0, x));
const P = (r, h, base, f0, f1, name, { visualOnly = false, renderClass } = {}) =>
  ({ r, h, base, f0, f1, name, visualOnly, renderClass });
const floorWindow = (floor, lead = 0, span = .72) => [
  Math.min(1, (floor + lead) / STOREYS),
  Math.min(1, (floor + lead + span) / STOREYS)
];
const grid = [-12, -4, 4, 12];
const packageParts = {
  foundations: [
    ...grid.flatMap((x) => grid.map((y) => P([x-.75,y-.75,x+.75,y+.75],.7,0,0,.22,`Pile cap ${x}, ${y}`))),
    P([-16,-16,16,16],.65,.7,.18,.42,"Raft foundation"),
    P([-16,-16,16,16],.3,1.35,.38,.58,"Podium slab"),
    P([-34,-30,34,30],.18,0,0,.15,"Site formation",{visualOnly:true,renderClass:"Site surface"})
  ],
  core: [],
  frame: [],
  slabs: [],
  facade: [],
  mep: [],
  crane: [],
  roof: [
    P([-15,-15,15,15],.3,TOWER_BASE+STOREYS*STORY_HEIGHT,0,.45,"Roof slab"),
    P([-5,-5,5,5],1.2,TOWER_BASE+STOREYS*STORY_HEIGHT+.3,.2,.7,"Roof plant room"),
    P([-8,6,-5,9],1.1,TOWER_BASE+STOREYS*STORY_HEIGHT+.3,.5,1,"Roof mechanical unit 1"),
    P([5,6,8,9],1.1,TOWER_BASE+STOREYS*STORY_HEIGHT+.3,.5,1,"Roof mechanical unit 2")
  ]
};

const addCranePart = (r, h, base, name, options = {}) =>
  packageParts.crane.push(P(r,h,base,0,1,name,{visualOnly:true,renderClass:"Crane",...options}));
const mast = { x0:-24.1, x1:-21.9, y0:-4.1, y1:-1.9, top:55.5 };
addCranePart([-25.1,-5.1,-20.9,-.9],.45,.1,"Tower crane base grillage");
for (const x of [mast.x0,mast.x1]) {
  for (const y of [mast.y0,mast.y1]) addCranePart([x-.12,y-.12,x+.12,y+.12],mast.top,.55,"Lattice mast leg");
}
for (let z=.65, level=1; z<mast.top; z+=2.5, level+=1) {
  addCranePart([mast.x0,mast.y0-.08,mast.x1,mast.y0+.08],.14,z,`Mast tie level ${level} front`);
  addCranePart([mast.x0,mast.y1-.08,mast.x1,mast.y1+.08],.14,z,`Mast tie level ${level} rear`);
  addCranePart([mast.x0-.08,mast.y0,mast.x0+.08,mast.y1],.14,z,`Mast tie level ${level} left`);
  addCranePart([mast.x1-.08,mast.y0,mast.x1+.08,mast.y1],.14,z,`Mast tie level ${level} right`);
}
addCranePart([-21.78,-3.48,-21.68,-3.38],mast.top-.2,.65,"Mast access ladder rail");
addCranePart([-21.78,-2.62,-21.68,-2.52],mast.top-.2,.65,"Mast access ladder rail");
for (let z=1.1, rung=1; z<mast.top; z+=1.25, rung+=1) {
  addCranePart([-21.8,-3.38,-21.66,-2.52],.08,z,`Mast ladder rung ${rung}`);
}

const makeJib = (x0, x1, centerY, label, bottomZ, height, bayWidth) => {
  const y0=centerY-.72, y1=centerY+.72, topZ=bottomZ+height;
  for (const y of [y0,y1]) {
    addCranePart([x0,y-.12,x1,y+.12],.22,bottomZ,`${label} lower chord`);
    addCranePart([x0,y-.1,x1,y+.1],.2,topZ,`${label} upper chord`);
  }
  let bay=1;
  for (let x=x0; x<=x1+.01; x+=bayWidth, bay+=1) {
    const cx=Math.min(x,x1);
    for (const y of [y0,y1]) {
      addCranePart([cx-.1,y-.08,cx+.1,y+.08],height,bottomZ+.22,`${label} vertical web ${bay}`);
    }
    addCranePart([cx-.14,y0,cx+.14,y1],.12,bottomZ,`${label} cross tie ${bay}`);
    addCranePart([cx-.14,y0,cx+.14,y1],.12,topZ,`${label} top cross tie ${bay}`);
  }
};
makeJib(-22.8,22,-3,"Main jib",56.2,2.1,2.5);
makeJib(-33,-24.2,-3,"Counter jib",56.2,2.1,2.2);
addCranePart([-24.7,-4.6,-21.3,-1.4],1.1,58.4,"Slewing platform");
addCranePart([-21.3,-3.85,-19.65,-2.15],1.5,56.5,"Operator cab",{renderClass:"Glass"});
addCranePart([-31.2,-3.8,-29.4,-2.2],1.45,56.45,"Counterweight block 1");
addCranePart([-28.9,-3.8,-27.1,-2.2],1.45,56.45,"Counterweight block 2");
addCranePart([-26.7,-3.8,-24.9,-2.2],1.45,56.45,"Counterweight block 3");
addCranePart([2.3,-4.05,5.1,-1.95],.55,57,"Jib trolley frame");
addCranePart([2.5,-4.15,2.9,-3.75],.22,56.75,"Trolley wheel");
addCranePart([4.5,-4.15,4.9,-3.75],.22,56.75,"Trolley wheel");
addCranePart([2.5,-2.25,2.9,-1.85],.22,56.75,"Trolley wheel");
addCranePart([4.5,-2.25,4.9,-1.85],.22,56.75,"Trolley wheel");
addCranePart([3.35,-3.55,3.5,-3.4],16,40,"Hoist cable 1");
addCranePart([3.95,-3.55,4.1,-3.4],16,40,"Hoist cable 2");
addCranePart([3.15,-3.85,4.3,-3.1],.75,39.2,"Crane hook block");
addCranePart([2.9,-4.15,4.55,-2.8],1.8,36.7,"Suspended material pallet");
for (const [level,z] of [[1,17],[2,34]]) {
  addCranePart([-22,-3.9,-14.8,-3.65],.2,z,`Crane building tie ${level} north`);
  addCranePart([-22,-2.35,-14.8,-2.1],.2,z,`Crane building tie ${level} south`);
  addCranePart([-15.2,-4,-14.7,-2],.55,z-.15,`Crane building collar ${level}`);
}
addCranePart([20,-15,28,-10],2.6,.1,"Site storage container",{renderClass:"Site facility"});
addCranePart([-32,6,-25,12],2.6,.1,"Site office container",{renderClass:"Site facility"});

for (let floor = 0; floor < STOREYS; floor += 1) {
  const z = TOWER_BASE + floor * STORY_HEIGHT;
  const coreRange = floorWindow(floor, 0, .66);
  const columnRange = floorWindow(floor, 0, .48);
  const beamRange = floorWindow(floor, .22, .52);
  const slabRange = floorWindow(floor, .45, .55);
  const facadeRange = floorWindow(floor, 0, .7);
  const mepRange = floorWindow(floor, .15, .55);
  const railRange = floorWindow(floor, .52, .45);

  const coreWalls = [
    [-4,-4,4,-3.65], [-4,3.65,4,4], [-4,-3.65,-3.65,3.65], [3.65,-3.65,4,3.65]
  ];
  coreWalls.forEach((rect, i) => packageParts.core.push(
    P(rect,3.2,z,...coreRange,`Level ${floor+1} core wall ${i+1}`)
  ));

  grid.forEach((x) => grid.forEach((y) => {
    packageParts.frame.push(P([x-.3,y-.3,x+.3,y+.3],3.05,z,...columnRange,`Level ${floor+1} column ${x}, ${y}`));
  }));
  for (let row = 0; row < grid.length; row += 1) {
    for (let span = 0; span < grid.length - 1; span += 1) {
      const a = grid[span], b = grid[span + 1], x = grid[row], y = grid[row];
      packageParts.frame.push(P([a,y-.28,b,y+.28],.55,z+2.7,...beamRange,`Level ${floor+1} beam X${row+1}-${span+1}`));
      packageParts.frame.push(P([x-.28,a,x+.28,b],.55,z+2.7,...beamRange,`Level ${floor+1} beam Y${row+1}-${span+1}`));
    }
  }
  packageParts.slabs.push(P([-15,-15,15,15],.25,z+3.05,...slabRange,`Level ${floor+1} floor slab`));

  const railBase = z + STORY_HEIGHT;
  packageParts.slabs.push(
    P([-15,-15,15,-14.8],1.05,railBase,...railRange,`Level ${floor+1} north safety rail`,{visualOnly:true,renderClass:"Safety rail"}),
    P([-15,14.8,15,15],1.05,railBase,...railRange,`Level ${floor+1} south safety rail`,{visualOnly:true,renderClass:"Safety rail"}),
    P([-15,-15,-14.8,15],1.05,railBase,...railRange,`Level ${floor+1} west safety rail`,{visualOnly:true,renderClass:"Safety rail"}),
    P([14.8,-15,15,15],1.05,railBase,...railRange,`Level ${floor+1} east safety rail`,{visualOnly:true,renderClass:"Safety rail"})
  );

  packageParts.facade.push(
    P([-15,-15.15,15,-14.85],2.25,z+.55,...facadeRange,`Level ${floor+1} south curtain wall`,{renderClass:"Glass"}),
    P([-15,14.85,15,15.15],2.25,z+.55,...facadeRange,`Level ${floor+1} north curtain wall`,{renderClass:"Glass"}),
    P([-15.15,-15,-14.85,15],2.25,z+.55,...facadeRange,`Level ${floor+1} west curtain wall`,{renderClass:"Glass"}),
    P([14.85,-15,15.15,15],2.25,z+.55,...facadeRange,`Level ${floor+1} east curtain wall`,{renderClass:"Glass"})
  );
  packageParts.mep.push(
    P([-5.1,-1.2,-4.55,1.2],2.8,z+.1,...mepRange,`Level ${floor+1} service riser A`,{renderClass:"MEP"}),
    P([4.55,-1.2,5.1,1.2],2.8,z+.1,...mepRange,`Level ${floor+1} service riser B`,{renderClass:"MEP"})
  );
}

const PACKAGES = [
  { name:"Site preparation & foundations", phase:"Foundations", s:"2026-05-15", m:2.5, delay:8, budget:4200, cpi:.92, parts:packageParts.foundations },
  { name:"Reinforced concrete core", phase:"Vertical structure", s:"2026-06-15", m:8, delay:18, budget:5600, cpi:.90, parts:packageParts.core },
  { name:"Columns & beams", phase:"Structural frame", s:"2026-06-15", m:8, delay:14, budget:8300, cpi:.86, parts:packageParts.frame },
  { name:"Floor slabs & formwork", phase:"Floor cycles", s:"2026-06-30", m:8.5, delay:10, budget:4800, cpi:.90, parts:packageParts.slabs },
  { name:"Tower crane & site logistics", phase:"Site logistics", s:"2026-05-15", m:11, delay:0, budget:0, cpi:1, parts:packageParts.crane },
  { name:"Curtain wall & facade", phase:"Building envelope", s:"2026-08-15", m:8, delay:20, budget:6200, cpi:.88, parts:packageParts.facade },
  { name:"MEP rough-in & interiors", phase:"Building services", s:"2026-09-01", m:7.5, delay:24, budget:5800, cpi:.91, parts:packageParts.mep },
  { name:"Roof & finishes", phase:"Roof and handover", s:"2027-01-15", m:2.5, delay:0, budget:2300, cpi:1, parts:packageParts.roof }
];

const features = [];
let id = 0;
for (const pk of PACKAGES) {
  const a = Date.parse(pk.s), b = a + pk.m * 30.4 * DAY;
  const chargeable = pk.parts.filter((part) => !part.visualOnly).length;
  const share = chargeable ? +(pk.budget / chargeable).toFixed(2) : 0;
  let allocated = 0, billed = 0;
  for (const part of pk.parts) {
    const start = a + part.f0 * (b - a), end = a + part.f1 * (b - a);
    const actualStart = start + pk.delay * DAY, actualEnd = end + pk.delay * 1.5 * DAY;
    const plannedPct = clamp((DATA_DATE - start) / (end - start));
    const actualPct = clamp((DATA_DATE - actualStart) / (actualEnd - actualStart));
    let status = "Upcoming";
    if (!part.visualOnly) {
      if (actualPct >= 1) status = "Installed";
      else if (end < DATA_DATE) status = "Overdue";
      else if (end - DATA_DATE <= 14 * DAY) status = "Due soon";
      else if (actualPct > 0) status = "In progress";
    }

    const [x0,y0,x1,y1] = part.r;
    const budget = part.visualOnly ? 0 : (++billed === chargeable ? +(pk.budget - allocated).toFixed(2) : share);
    allocated += budget;
    features.push({
      type:"Feature",
      properties:{
        ElementID:`E${String(++id).padStart(4,"0")}`, Name:part.name, Package:pk.name, Sched_Phase:pk.phase,
        Sched_StartDate:Math.round(start), Sched_EndDate:Math.round(end), CStatus:status,
        Prog_DelayDays:pk.delay, Prog_OverdueDays:status === "Overdue" ? Math.round((DATA_DATE-end)/DAY) : 0,
        Height_m:part.h, VisualOnly:part.visualOnly ? 1 : 0, RenderClass:part.renderClass || pk.name,
        Fin_Budget:+budget.toFixed(2), Fin_PlannedValue:+(budget*plannedPct).toFixed(2),
        Fin_EarnedValue:+(budget*actualPct).toFixed(2), Fin_ActualCost:+(budget*actualPct/pk.cpi).toFixed(2)
      },
      geometry:{type:"Polygon",coordinates:[[ll(x0,y0,part.base),ll(x1,y0,part.base),ll(x1,y1,part.base),ll(x0,y1,part.base),ll(x0,y0,part.base)]]}
    });
  }
}

fs.writeFileSync("meridian-tower.geojson", JSON.stringify({ type:"FeatureCollection", features }));
console.log(`${features.length} tower components written to meridian-tower.geojson`);
