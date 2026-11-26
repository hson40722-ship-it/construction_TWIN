/* data.js – loads the elements and derives 4D / 5D numbers (the original sums these fields from layer statistics) */
const DAY = 86400000, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

export async function loadElements(url) {
  const gj = await (await fetch(url)).json();
  return gj.features.map((f, i) => ({ id: i + 1, geometry: f.geometry, p: f.properties }));
}
export const plannedFrac = (p, t) => clamp((t - p.Sched_StartDate) / (p.Sched_EndDate - p.Sched_StartDate));
const projectElements = (els) => els.filter(({ p }) => !p.VisualOnly);

/** Budget-weighted planned % complete at time t */
export function plannedPct(els, t) {
  let bac = 0, pv = 0;
  projectElements(els).forEach(({ p }) => { bac += p.Fin_Budget; pv += p.Fin_Budget * plannedFrac(p, t); });
  return bac ? pv / bac * 100 : 0;
}
/** Elements started by t, and the phases currently being built */
export function phaseState(els, t) {
  const project = projectElements(els);
  const started = project.filter(({ p }) => p.Sched_StartDate <= t).length;
  const active = [...new Set(project.filter(({ p }) => p.Sched_StartDate <= t && t < p.Sched_EndDate).map(({ p }) => p.Sched_Phase))];
  return { started, active, total: project.length };
}
/** 4D status counts from the CStatus field */
export function statusSummary(els, statuses) {
  const counts = Object.fromEntries(Object.keys(statuses).map((s) => [s, 0]));
  let overdueDays = 0;
  const project = projectElements(els);
  project.forEach(({ p }) => { counts[p.CStatus] = (counts[p.CStatus] ?? 0) + 1; overdueDays += p.Prog_OverdueDays || 0; });
  const total = project.length, overdue = counts.Overdue || 0;
  return { counts, total, installedPct: total ? (counts.Installed || 0) / total * 100 : 0, overdue, avgDaysBehind: overdue ? overdueDays / overdue : 0 };
}
/** 5D earned-value figures from the Fin_* fields: CPI = EV/AC, SPI = EV/PV */
export function finance(els) {
  const project = projectElements(els);
  const sum = (k) => project.reduce((a, { p }) => a + (p[k] || 0), 0);
  const bac = sum("Fin_Budget"), pv = sum("Fin_PlannedValue"), ev = sum("Fin_EarnedValue"), ac = sum("Fin_ActualCost");
  const cpi = ac ? ev / ac : 0, spi = pv ? ev / pv : 0;
  return { bac, pv, ev, ac, cpi, spi, eac: cpi ? bac / cpi : 0, expendedPct: bac ? ac / bac * 100 : 0 };
}
export { DAY };
