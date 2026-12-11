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

/** The step a solution starts from, or null. */
export function startStep(problem) {
  return (problem.steps || []).find((s) => s.start) || null;
}

/**
 * Is `toId` ahead of `fromId` along valid edges (never through a misconception)?
 * @returns {{skipped:number}|null} skipped = valid steps left out on the way
 */
export function validPath(problem, fromId, toId) {
  if (!fromId || !toId || fromId === toId) return null;
  if (!stepById(problem, fromId) || !stepById(problem, toId)) return null;
  const queue = [[fromId, 0]];
  const seen = new Set([fromId]);
  while (queue.length) {
    const [id, depth] = queue.shift();
    const step = stepById(problem, id);
    for (const nid of step.next || []) {
      const next = stepById(problem, nid);
      if (!next || next.wrong || seen.has(nid)) continue;
      if (nid === toId) return { skipped: depth };
      seen.add(nid);
      queue.push([nid, depth + 1]);
    }
  }
  return null;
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
  const skips = [];
  const start = startStep(problem);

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
      if (cand.start) {
        current = cand;
        walked.push(cand.id);
        continue;
      }
      if (cand.wrong) {
        forkIndex = i;
        reason = "misconception";
        heldStep = null;
        continue;
      }
      // A worked solution often starts below the problem statement: a first
      // line that sits ahead on the valid path is a starting point, not a fork.
      if (start && validPath(problem, start.id, cand.id)) {
        current = cand;
        walked.push(cand.id);
        continue;
      }
      forkIndex = i;
      reason = "not-the-start";
      heldStep = null;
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

    // A jump forward along the valid path leaves a step out: that is a skipped
    // step, and the app asks to see it instead of calling it wrong.
    const ahead = cand.wrong ? null : validPath(problem, current.id, cand.id);
    if (ahead) {
      skips.push({ index: i, from: current.id, to: cand.id, skipped: ahead.skipped });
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
    const skip = skips[0] || null;
    const showStep = skip
      ? `You went from line ${skip.index} to line ${skip.index + 1} without showing ${skip.skipped === 1 ? "the step" : `the ${skip.skipped} steps`} in between. Write ${skip.skipped === 1 ? "that step" : "those steps"} out, one line each, in symbols.`
      : null;
    if (last.terminal) {
      return {
        status: skip ? "skipped" : "complete",
        steps,
        forkIndex: null,
        forkStep: null,
        heldStep: last,
        question: showStep,
        reason: skip ? "skipped" : "complete",
        reached: walked,
        skips,
      };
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
      skips,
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

  return {
    status: reason === "unrecognised" ? "unrecognised" : "fork",
    steps,
    forkIndex,
    forkStep,
    heldStep,
    question,
    reason,
    reached: walked,
    skips,
  };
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
