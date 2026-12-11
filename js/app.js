import { diagnose, canonicalPath, validateProblem, normalise, splitLines } from "./engine.js";
import { PROBLEMS, byId } from "./problems.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

let current = PROBLEMS[0];
let authorGraph = null;

/* ---------- chips & prompt ---------- */

function renderChips() {
  const box = $("#chips");
  box.innerHTML = "";
  for (const p of PROBLEMS) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = p.short || p.unit;
    b.title = p.title;
    b.setAttribute("aria-pressed", String(p.id === current.id));
    b.addEventListener("click", () => {
      current = p;
      $("#solution").value = "";
      updateGutter();
      renderChips();
      renderProblem();
      clearResult();
      renderMap(null);
    });
    box.append(b);
  }
}

function renderProblem() {
  $("#prompt").textContent = current.prompt;
  $("#note").textContent = current.note || current.title;
}

/* ---------- editor ---------- */

function updateGutter() {
  const lines = $("#solution").value.split("\n").length;
  $("#gutter").textContent = Array.from({ length: Math.max(lines, 1) }, (_, i) => i + 1).join("\n");
}

$("#solution").addEventListener("input", updateGutter);
$("#solution").addEventListener("scroll", () => { $("#gutter").scrollTop = $("#solution").scrollTop; });

$("#sample").addEventListener("click", () => {
  $("#solution").value = current.sampleWrong || "";
  updateGutter();
  run();
});
$("#clear").addEventListener("click", () => {
  $("#solution").value = "";
  updateGutter();
  clearResult();
  renderMap(null);
});
$("#diagnose").addEventListener("click", run);
document.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") { e.preventDefault(); run(); }
});

/* ---------- result ---------- */

function clearResult() {
  $("#result").innerHTML = `<div class="empty-state" id="emptyState">
    <p class="empty-title">No diagnosis yet</p>
    <p>Paste your worked solution on the left. First Fork will hold your path against the valid one and stop at the first line that leaves it.</p></div>`;
}

function badgeFor(d) {
  if (d.status === "complete") return ["complete", "PATH HOLDS"];
  if (d.status === "skipped") return ["skipped", "SHOW THE STEP"];
  if (d.status === "incomplete") return ["incomplete", "STOPS EARLY"];
  if (d.status === "unrecognised") return ["unknown", "CAN'T CHECK YET"];
  return ["fork", "FIRST FORK"];
}

function renderResult(d) {
  const box = $("#result");
  if (!d || d.status === "empty") {
    box.innerHTML = `<div class="empty-state"><p class="empty-title">Nothing to check</p>
      <p>Write at least one line — one step of your solution per line — and run the diagnosis.</p></div>`;
    return;
  }

  const [cls, label] = badgeFor(d);
  const held = d.reached.length;
  const total = canonicalPath(current).length;

  let html = `<div class="verdict"><span class="badge ${cls}">${label}</span>
     <span class="count">${held} of ${total} valid steps held · ${d.steps.length} line${d.steps.length === 1 ? "" : "s"} read</span></div>`;

  if (d.status === "fork") {
    const fs = d.forkStep;
    html += `<div class="quoted"><span class="ln">${fs.index + 1}</span>${escapeHtml(fs.line)}</div>`;
    html += `<div class="question-label">One question</div><p class="question">${escapeHtml(d.question)}</p>`;
    html += `<div class="after">The answer is not shown here on purpose. Answer the question, change this line, and run the diagnosis again — the next fork is the next thing worth knowing.</div>`;
  } else if (d.status === "unrecognised") {
    const fs = d.forkStep;
    html += `<div class="quoted"><span class="ln">${fs.index + 1}</span>${escapeHtml(fs.line)}</div>`;
    html += `<div class="question-label">Not wrong — unreadable</div><p class="question">${escapeHtml(d.question)}</p>`;
    html += `<div class="after">First Fork could not match this line to a step, so it makes no claim about it. Everything above it held. Write this step in symbols and run the diagnosis again.</div>`;
  } else if (d.status === "skipped") {
    html += `<div class="question-label">One step to show</div><p class="question">${escapeHtml(d.question)}</p>`;
    html += `<div class="after">Jumping ahead on the valid path is not an error, but the step you did not write is the one that earns the result. Add it and run again — a checker that guessed what you meant would teach you nothing.</div>`;
  } else if (d.status === "incomplete") {
    html += `<div class="quoted"><span class="ln">${d.steps.length}</span>${escapeHtml(d.steps[d.steps.length - 1].line)}</div>`;
    html += `<div class="question-label">One question</div><p class="question">${escapeHtml(d.question)}</p>`;
    html += `<div class="after">Every line you wrote is on the valid path. The solution is not finished, so the step is not yet earned.</div>`;
  } else {
    html += `<p class="question">Your path reaches the last step. The useful question now is not whether it is right, but why each line is allowed.</p>`;
    html += `<div class="after">Run it again with one line deliberately changed: if First Fork can catch the change, you understand the step.</div>`;
  }

  // what the engine read
  html += `<ul class="inline-steps">`;
  for (const s of d.steps) {
    const isFork = d.forkIndex === s.index;
    const unreadable = isFork && d.status === "unrecognised";
    const mark = isFork ? (unreadable ? "?" : "✕") : s.id ? "✓" : "·";
    const cls2 = isFork ? (unreadable ? "warn" : "bad") : s.id ? "ok" : "";
    html += `<li><span class="n">${s.index + 1}</span><span class="t ${cls2}">${mark} ${escapeHtml(s.line)}</span></li>`;
  }
  html += `</ul>`;
  box.innerHTML = html;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/* ---------- map ---------- */

function renderMap(d) {
  const box = $("#map");
  const canon = canonicalPath(current);
  const heldIds = d ? new Set(d.reached) : new Set();
  const forkAfter = d && (d.status === "fork") ? d.reached.length : (d && d.status === "incomplete" ? canon.length : -1);

  let html = "";
  let i = 0;
  for (const step of canon) {
    if (i === forkAfter && d && d.status === "fork") {
      const fs = d.forkStep;
      html += `<div class="node fork"><div class="dot">✕</div><div class="body">
        <div class="canon">${escapeHtml(fs.line)} <span class="tag">your line</span></div>
        <div class="mine">this is where the path leaves the valid one</div></div></div>`;
    }
    const mine = d ? d.steps.find((s) => s.id === step.id) : null;
    const held = heldIds.has(step.id) && (forkAfter < 0 || i < forkAfter || d.status === "complete");
    html += `<div class="node ${held ? "held" : "pending"}"><div class="dot">${i + 1}</div><div class="body">
      <div class="canon">${escapeHtml(step.text)}</div>
      <div class="mine">${mine ? escapeHtml(mine.line) : (held ? "" : "not written")}</div></div></div>`;
    i++;
  }
  if (d && d.status === "fork" && forkAfter >= canon.length) {
    const fs = d.forkStep;
    html += `<div class="node fork"><div class="dot">✕</div><div class="body">
      <div class="canon">${escapeHtml(fs.line)} <span class="tag">your line</span></div>
      <div class="mine">this is where the path leaves the valid one</div></div></div>`;
  }
  if (!d || d.status === "empty") {
    html = `<div class="node pending"><div class="dot">1</div><div class="body">
      <div class="canon">${escapeHtml(canon[0] ? canon[0].text : "—")}</div>
      <div class="mine">${canon.length} valid steps in this problem</div></div></div>`;
  }
  box.innerHTML = html;
}

/* ---------- run ---------- */

function run() {
  const text = $("#solution").value;
  if (!splitLines(text).length) {
    renderResult({ status: "empty" });
    renderMap(null);
    return;
  }
  const d = diagnose(current, text);
  renderResult(d);
  renderMap(d);
}

/* ---------- author mode ---------- */

function switchMode(mode) {
  $$(".tabs button").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.mode === mode)));
  $("#mode-solve").hidden = mode !== "solve";
  $("#mode-author").hidden = mode !== "author";
}

$$(".tabs button").forEach((b) => b.addEventListener("click", () => switchMode(b.dataset.mode)));

$("#loadTemplate").addEventListener("click", () => {
  $("#graphJson").value = JSON.stringify(current, null, 2);
  $("#graphStatus").textContent = "Template = the problem you are currently solving.";
  $("#authorText").value = current.sampleWrong || "";
});

$("#applyGraph").addEventListener("click", () => {
  let g;
  try {
    g = JSON.parse($("#graphJson").value);
  } catch (e) {
    $("#graphStatus").textContent = "That is not valid JSON: " + e.message;
    $("#graphStatus").className = "status bad";
    return;
  }
  const errs = validateProblem(g);
  if (errs.length) {
    $("#graphStatus").textContent = errs.slice(0, 3).join(" · ");
    $("#graphStatus").className = "status bad";
    return;
  }
  authorGraph = g;
  $("#graphStatus").textContent = `Valid graph: ${g.steps.length} steps, ${g.steps.filter((s) => s.wrong).length} misconception branches.`;
  $("#graphStatus").className = "status";
});

$("#authorRun").addEventListener("click", () => {
  const g = authorGraph || safeParse($("#graphJson").value);
  if (!g) { $("#authorResult").innerHTML = `<p class="small">Load or paste a valid graph first.</p>`; return; }
  const d = diagnose(g, $("#authorText").value);
  const box = $("#authorResult");
  if (d.status === "empty") { box.innerHTML = `<p class="small">Nothing to read.</p>`; return; }
  const [cls, label] = badgeFor(d);
  let html = `<div class="verdict"><span class="badge ${cls}">${label}</span>
    <span class="count">${d.reached.length} valid steps held</span></div>`;
  if (d.forkStep) html += `<div class="quoted"><span class="ln">${d.forkStep.index + 1}</span>${escapeHtml(d.forkStep.line)}</div>`;
  if (d.question) html += `<p class="question">${escapeHtml(d.question)}</p>`;
  box.innerHTML = html;
});

function safeParse(s) {
  try {
    const g = JSON.parse(s);
    return validateProblem(g).length ? null : g;
  } catch { return null; }
}

$("#downloadGraph").addEventListener("click", () => {
  const g = safeParse($("#graphJson").value);
  if (!g) { $("#graphStatus").textContent = "Fix the JSON first."; $("#graphStatus").className = "status bad"; return; }
  const blob = new Blob([JSON.stringify(g, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = (g.id || "problem") + ".json";
  a.click();
  URL.revokeObjectURL(a.href);
});

/* ---------- boot ---------- */

renderChips();
renderProblem();
updateGutter();
renderMap(null);
$("#authorText").value = current.sampleWrong || "";

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
