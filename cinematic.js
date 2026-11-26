/* cinematic.js – timeline slider + playback. Each step sets view.timeExtent with a null start (cumulative),
   so every element whose Sched_StartDate <= the current date is shown. Logs "Current Date: YYYY-MM-DD". */
export async function createCinematic({ view, slot, start, end, sweepSeconds = 30, initial = 0.35, onTick }) {
  const [TimeExtent] = await $arcgis.import(["@arcgis/core/time/TimeExtent.js"]);
  const t0 = Date.parse(start), span = Date.parse(end) - t0;
  slot.innerHTML = `<div class="tl-date" id="tl-date">–</div>
    <input id="tl-range" class="tl-range" type="range" min="0" max="1000" value="${Math.round(initial * 1000)}">
    <div class="tl-row"><span>${start}</span><button id="tl-play" class="btn" type="button">▶ Play</button><span>${end}</span></div>`;
  const range = slot.querySelector("#tl-range"), label = slot.querySelector("#tl-date"), play = slot.querySelector("#tl-play");
  let frac = initial, raf = null, last = 0;

  function setFrac(f, log) {
    frac = Math.min(1, Math.max(0, f));
    const t = t0 + frac * span, iso = new Date(t).toISOString().slice(0, 10);
    view.timeExtent = new TimeExtent({ start: null, end: new Date(t) });   // filters the time-aware layer
    range.value = Math.round(frac * 1000); label.textContent = iso;
    if (log) console.log(`Current Date: ${iso}`);
    onTick?.(t);
  }
  function stop() { if (raf) cancelAnimationFrame(raf); raf = null; play.textContent = "▶ Play"; }
  function loop(ts) {                       // framerate-independent: advance by elapsed time
    frac += (ts - last) / (sweepSeconds * 1000); last = ts;
    setFrac(frac);
    if (frac >= 1) return stop();
    raf = requestAnimationFrame(loop);
  }
  play.addEventListener("click", () => {
    if (raf) return stop();
    if (frac >= 1) frac = 0;
    play.textContent = "❚❚ Pause"; last = performance.now(); raf = requestAnimationFrame(loop);
  });
  range.addEventListener("input", () => { stop(); setFrac(range.value / 1000, true); });
  setFrac(initial);
}
