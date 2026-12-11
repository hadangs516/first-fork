/*
 * First Fork — the step-matching engine.
 *
 * Given a problem's step graph and a student's solution (one step per line),
 * find the FIRST step where the student's reasoning leaves the valid path.
 * The engine never returns an answer: only an index, a reason and a question.
 */

/** Normalise one line so that formatting noise does not decide the diagnosis. */
export function normalise(line) {
  let s = String(line || "").trim();
  s = s.replace(/^\s*(?:[①-⑩]|\d{1,2}[.)]\s*|[-•*]\s+)/, ""); // numbering / bullets
  s = s.replace(/[\u2212\u2013\u2014]/g, "-");                  // unicode dashes
  s = s.toLowerCase();
  s = s.replace(/\s+or\s+/g, "|").replace(/또는/g, "|");        // "or" between cases
  s = s.replace(/[×·⋅]/g, "*").replace(/÷/g, "/");
  s = s.replace(/²/g, "^2").replace(/³/g, "^3");
  s = s.replace(/[（）]/g, (m) => (m === "（" ? "(" : ")"));
  s = s.replace(/\s+/g, "");
  s = s.replace(/,/g, "|");
  s = s.replace(/≤/g, "<=").replace(/≥/g, ">=").replace(/＜/g, "<").replace(/＞/g, ">");
  return s;
}

/** Split a pasted solution into candidate steps. */
export function splitLines(text) {
  return String(text || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !/^(therefore|so|thus|따라서|그러므로)[,.]?$/i.test(l));
}

function matches(line, step) {
  const n = normalise(line);
  if (!n) return false;
  return (step.match || []).some((src) => new RegExp(src, "i").test(n));
}

function stepById(problem, id) {
  return problem.steps.find((s) => s.id === id) || null;
}

/**
 * Diagnose a submission.
 * @returns {{
 *   status: "complete"|"fork"|"incomplete"|"empty",
 *   steps: Array<{line:string, id:string|null, index:number}>,
 *   forkIndex: number|null,      // 0-based line index of the first invalid step
 *   forkStep: object|null,       // the student's line object at the fork
 *   heldStep: object|null,       // the last valid canonical step before the fork
 *   question: string|null,       // one diagnostic question, never the answer
 *   reason: string|null,
 *   reached: string[]            // canonical path the student actually walked
 * }}
 */
export function diagnose(problem, text) {
  const lines = splitLines(text);
  const walked = [];
  const steps = [];

  if (!lines.length) {
    return { status: "empty", steps: [], forkIndex: null, forkStep: null, heldStep: null, question: null, reason: null, reached: [] };
  }

  let current = null;
  let forkIndex = null;
  let reason = null;
  let heldStep = null;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const cand = problem.steps.find((s) => matches(line, s));
    steps.push({ line, id: cand ? cand.id : null, index: i });

    if (forkIndex != null) continue; // everything after the first fork is not judged

    if (!cand) {
      forkIndex = i;
      reason = "unrecognised";
      heldStep = current;
      continue;
    }

    if (current == null) {
      if (!cand.start) {
        forkIndex = i;
        reason = "not-the-start";
        heldStep = null;
        continue;
      }
      current = cand;
      walked.push(cand.id);
      continue;
    }

    if (cand.id === current.id) continue; // repeated line, harmless

    if ((current.next || []).includes(cand.id)) {
      if (cand.wrong) {
        forkIndex = i;
        reason = "misconception";
        heldStep = current;
        break;
      }
      current = cand;
      walked.push(cand.id);
      continue;
    }

    // the step exists in the graph but is not reachable from where we are
    forkIndex = i;
    reason = cand.wrong ? "misconception" : "out-of-order";
    heldStep = current;
  }

  const last = current;

  if (forkIndex == null) {
    if (!last) {
      return { status: "empty", steps, forkIndex: null, forkStep: null, heldStep: null, question: null, reason: null, reached: [] };
    }
    if (last.terminal) {
      return { status: "complete", steps, forkIndex: null, forkStep: null, heldStep: last, question: null, reason: "complete", reached: walked };
    }
    return {
      status: "incomplete",
      steps,
      forkIndex: null,
      forkStep: null,
      heldStep: last,
      question: last.extend || "Your last line is correct but the solution stops here. What else does this line allow?",
      reason: "incomplete",
      reached: walked,
    };
  }

  const forkStep = steps[forkIndex];
  const asked = forkStep.id
    ? (problem.steps.find((s) => s.id === forkStep.id).ask)
    : null;
  const question =
    asked ||
    (reason === "unrecognised"
      ? heldStep && heldStep.ask
        ? heldStep.ask
        : "This line is not a step I can check. What did you do to the previous line, in symbols?"
      : (heldStep && heldStep.ask) || "What did you assume at this line that the previous line does not allow?");

  return { status: "fork", steps, forkIndex, forkStep, heldStep, question, reason, reached: walked };
}

/** The canonical path, for drawing the map. */
export function canonicalPath(problem) {
  const out = [];
  let cur = problem.steps.find((s) => s.start);
  const seen = new Set();
  while (cur && !seen.has(cur.id)) {
    seen.add(cur.id);
    out.push(cur);
    cur = (cur.next || []).map((id) => problem.steps.find((s) => s.id === id)).find(Boolean);
  }
  return out;
}

export function validateProblem(problem) {
  const errors = [];
  const ids = new Set();
  for (const s of problem.steps || []) {
    if (!s.id) errors.push("a step has no id");
    if (ids.has(s.id)) errors.push(`duplicate step id: ${s.id}`);
    ids.add(s.id);
    if (!Array.isArray(s.match) || !s.match.length) errors.push(`step ${s.id} has no match pattern`);
  }
  const starts = (problem.steps || []).filter((s) => s.start);
  if (starts.length !== 1) errors.push(`exactly one step must be marked start (found ${starts.length})`);
  for (const s of problem.steps || []) {
    for (const n of s.next || []) if (!ids.has(n)) errors.push(`step ${s.id} points to unknown step ${n}`);
  }
  if (!(problem.steps || []).some((s) => s.terminal)) errors.push("no terminal step");
  return errors;
}
