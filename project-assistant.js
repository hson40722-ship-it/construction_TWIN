import { CONFIG } from "./config.js";
import { finance, phaseState, plannedPct, statusSummary } from "./data.js";

const money = (value) => `${Math.round(value).toLocaleString("en-GB")} ${CONFIG.CURRENCY}`;
const percent = (value) => `${value.toFixed(1)}%`;

function readEnvironment(panel) {
  const cards = [...panel.querySelectorAll(".environment-card")];
  if (!cards.length) return "Environmental readings are not available in this dashboard yet.";
  return cards.map((card) => {
    const name = card.querySelector("strong")?.textContent || "Sensor";
    const state = card.querySelector(".sensor-state")?.textContent || "Unknown";
    const reading = card.querySelector(".sensor-reading")?.textContent || "No reading";
    return `${name}: ${state} — ${reading}`;
  }).join("\n");
}

export function answerProjectQuestion(question, { elements, mode, timelineTime, panel }) {
  const query = question.trim().toLowerCase();
  const summary = statusSummary(elements, CONFIG.STATUS);
  const costs = finance(elements);
  const billable = elements.filter(({ p }) => !p.VisualOnly).length;
  const currentTime = timelineTime ?? Date.parse(`${CONFIG.DATA_DATE}T00:00:00`);
  const planned = plannedPct(elements, currentTime);

  if (/\b(worker|crew|vehicle|fleet|staff|crane|truck)\b/.test(query)) {
    const resources = panel.querySelector(".site-resources");
    return resources
      ? `Simulated site resources:\n${resources.innerText.replace(/\n{2,}/g, "\n")}`
      : "Site workforce and vehicle data are not available on this dashboard.";
  }
  if (/\b(environment|weather|air quality|soil|sensor|noise|vibration|aqi|temperature)\b/.test(query)) {
    return `Site-area environmental data:\n${readEnvironment(panel)}\n\nWeather, air quality, and soil are public model estimates. Noise and vibration need local sensors.`;
  }
  if (/\b(cost|budget|finance|spend|earned|eac|cpi|spi)\b/.test(query)) {
    return `Cost summary (simulated):\n• Budget: ${money(costs.bac)}\n• Actual cost: ${money(costs.ac)} (${percent(costs.expendedPct)} of budget)\n• Earned value: ${money(costs.ev)}\n• CPI ${costs.cpi.toFixed(2)} · SPI ${costs.spi.toFixed(2)}\n• Estimate at completion: ${money(costs.eac)} (${money(costs.eac - costs.bac)} vs. budget)`;
  }
  if (/\b(schedule|delay|late|overdue|progress|status|phase|timeline|install)\b/.test(query)) {
    const phase = phaseState(elements, currentTime).active;
    return `Schedule summary:\n• ${summary.counts.Installed || 0} of ${billable} elements are marked installed (${percent(summary.installedPct)})\n• ${summary.overdue} elements are overdue; average delay is ${summary.avgDaysBehind.toFixed(0)} days\n• Planned progress at ${new Date(currentTime).toISOString().slice(0, 10)}: ${percent(planned)}${mode === "plan" && phase.length ? `\n• Active planned phases: ${phase.join(", ")}` : ""}`;
  }
  if (/\b(help|what can|topics|ask)\b/.test(query)) {
    return "Ask me about project progress or delays, the selected timeline date, cost and forecast, environment readings, or simulated workers and vehicles. I answer from the data already shown in this dashboard.";
  }
  if (/\b(overview|project|tower|road|corridor|summary)\b/.test(query) || !query) {
    return `${CONFIG.PROJECT_NAME} · ${CONFIG.PROJECT_LOCATION}\n• ${billable} budgeted construction elements\n• ${percent(summary.installedPct)} marked installed; ${summary.overdue} overdue\n• Budget ${money(costs.bac)} · forecast ${money(costs.eac)}\n• ${mode === "plan" ? `Planned progress on the selected date: ${percent(planned)}` : "This is the progress and cost view"}\n\nAll project quantities, costs, and site resources are simulated.`;
  }
  return "I can help with schedule, progress, cost forecasts, environment readings, and workforce or vehicle availability. Ask “show project overview” to get started.";
}

export function mountProjectAssistant({ elements, mode, root = document }) {
  const panelRoot = root.querySelector("#panel-root");
  if (!panelRoot) throw new Error("Cannot mount the project assistant without the dashboard.");

  const widget = document.createElement("aside");
  widget.className = "assistant-widget";
  widget.innerHTML = `<section class="assistant-panel" id="assistant-panel" aria-label="Project assistant chat" hidden>
    <header class="assistant-header"><div><strong>Project assistant</strong><span>Answers from dashboard data · stays on this device</span></div>
      <button class="assistant-close" type="button" aria-label="Close assistant">×</button></header>
    <div class="assistant-messages" role="log" aria-live="polite" aria-relevant="additions"></div>
    <div class="assistant-prompts" aria-label="Suggested questions">
      <button type="button" data-prompt="Show project overview">Project overview</button>
      <button type="button" data-prompt="What is overdue?">Schedule &amp; delays</button>
      <button type="button" data-prompt="Summarize costs">Cost forecast</button>
      <button type="button" data-prompt="Show environment readings">Environment</button>
      <button type="button" data-prompt="Show workers and vehicles">Workers &amp; vehicles</button>
    </div>
    <form class="assistant-form"><label class="sr-only" for="assistant-input">Ask about this project</label>
      <input id="assistant-input" name="question" type="text" maxlength="400" placeholder="Ask about this project…" autocomplete="off" required>
      <button type="submit">Send</button></form>
    <p class="assistant-disclaimer">Local data helper — not connected to an external AI service.</p>
  </section>
  <button class="assistant-toggle" type="button" aria-controls="assistant-panel" aria-expanded="false">
    <span aria-hidden="true">AI</span> Ask project assistant
  </button>`;
  document.body.append(widget);

  const chat = widget.querySelector(".assistant-panel");
  const messages = widget.querySelector(".assistant-messages");
  const input = widget.querySelector("#assistant-input");
  let timelineTime = null;
  const appendMessage = (text, sender) => {
    const message = document.createElement("p");
    message.className = `assistant-message assistant-message-${sender}`;
    message.textContent = text;
    messages.append(message);
    messages.scrollTop = messages.scrollHeight;
  };
  const ask = (question) => {
    appendMessage(question, "user");
    appendMessage(answerProjectQuestion(question, { elements, mode, timelineTime, panel: panelRoot }), "assistant");
  };
  const open = () => {
    chat.hidden = false;
    widget.classList.add("is-open");
    widget.querySelector(".assistant-toggle").setAttribute("aria-expanded", "true");
    input.focus();
  };
  const close = () => {
    chat.hidden = true;
    widget.classList.remove("is-open");
    widget.querySelector(".assistant-toggle").setAttribute("aria-expanded", "false");
    widget.querySelector(".assistant-toggle").focus();
  };

  appendMessage(`Hi! I can help with ${CONFIG.PROJECT_NAME}. Ask about progress, delays, cost, environment, or site resources.`, "assistant");
  widget.querySelector(".assistant-toggle").addEventListener("click", open);
  widget.querySelector(".assistant-close").addEventListener("click", close);
  widget.querySelector(".assistant-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const question = input.value.trim();
    if (!question) return;
    ask(question);
    input.value = "";
  });
  widget.querySelector(".assistant-prompts").addEventListener("click", (event) => {
    const button = event.target.closest("[data-prompt]");
    if (button) ask(button.dataset.prompt);
  });
  widget.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !chat.hidden) close();
  });

  return {
    setTimelineTime(time) {
      if (!Number.isFinite(time)) throw new TypeError("Assistant timeline time must be a finite timestamp.");
      timelineTime = time;
    }
  };
}
