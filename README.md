# First Fork

**A wrong answer is not where learning stops. It is where the useful question begins — and the usual correction skips it.**

Live: **https://hadangs516.github.io/first-fork/** · Engine tests: **/tests.html** · Demo (1:14): **https://youtu.be/Q1wYZmj4ON0**

First Fork reads a student's solution one step per line, finds the **first line where the reasoning leaves the valid path**, and returns **one diagnostic question** aimed at that step. It never shows the answer.

![First Fork](docs/screenshot-solve.png)

---

## The educational problem

Ask a student to redo a problem they got wrong and most will produce the same wrong step again, even after reading the correct solution. The correction they received answered *what the right steps are*; it never located *which of their steps was the first one that could not be right*. Reading a solution produces the feeling of understanding — the "I get it now" that does not survive the next test.

The cost is asymmetric. A misconception caught at the line where it appears costs one question. The same misconception caught by a failing grade costs a unit test, a parent conversation and a month of lost confidence. And the earlier a wrong mental model is used, the more it is practiced into place.

Teachers know this. What they lack is time: locating the first divergent step in thirty solutions is minutes of expert attention per student, which is exactly the resource a classroom does not have.

## What First Fork does

1. **The student pastes their worked solution**, one step per line — exactly what they wrote on paper.
2. **The engine holds it against a step graph** authored for that problem: the valid steps, the transitions between them, and the misconception branches that look plausible.
3. **It stops at the first fork** and returns three things: the step count held, the line where the path left the valid one, and one question about that junction.

Three outcomes, and all three are useful:

- **First fork** — the student's path diverges. They get a question, never the answer: *"You divided by −2. What happens to the direction of the inequality when you divide by a negative number?"*
- **Stops early** — every line is on the valid path but the solution is unfinished. The question is the one that extends it: *"The roots are −1 and 5. What happens to the sign of the product between them?"*
- **Path holds** — the solution reaches the last step. The app does not congratulate; it asks the student to change one line deliberately and check whether the tool catches it. Understanding is demonstrated by detecting an error, not by producing a right answer.

### For teachers

Step graphs are data, not code. The **For teachers** tab takes a graph in JSON (`id`, `text`, `match` patterns, `next`, `start`, `terminal`, `wrong`, `ask`, `extend`), validates it, and runs the same engine on a student's solution. Six worked problems ship with the app (absolute value, factoring, inequalities, exponentials, splitting the middle term, a quadratic inequality); a teacher can add a seventh without touching the engine.

## How it works

```
line → normalise → match a step → is it reachable from where we are?
                                        ├── yes, valid   → continue
                                        ├── yes, but the step is a known misconception → FORK
                                        ├── no step matches → FORK (unrecognised)
                                        └── a step out of order → FORK (out of order)
```

The whole engine is 120 lines of plain JavaScript in `js/engine.js`, with no model, no service, no network. That is a deliberate design choice: a diagnosis a student cannot inspect is another answer to take on faith, and the point of this tool is to move authority back to the learner and the teacher.

Normalisation is what makes the matching usable: spacing, unicode minus, `≤`, `²`, numbering, and `or` / `또는` / `,` between cases are all collapsed before matching, so "x = 6 or x = 1", "x=6, x=1" and "① x=6 또는 x=1" are the same step to the engine.

## Evaluation

`/tests.html` runs **38 assertions** in the browser: 18 labelled student solutions (correct, misconception, unfinished, out-of-order, unrecognised) across the 6 problems, plus unit assertions on the matcher and graph validation. The labelled set is written before the expectations, and each case states the fork index it should produce.

What this shows: the engine puts the fork on the line where a teacher would put it, consistently, including on the three misconception branches and on unfinished work.

What it does **not** show: that students learn more. That needs a classroom comparison — see *Next*.

## Honest limits

- **Six problems, hand-authored.** The engine is general, the library is not. A problem without a step graph cannot be checked. This is the main limitation and it is the reason the teacher tab exists.
- **Pattern matching, not a solver.** An unusual but correct line can fail to match; the app reports that line as a fork with "not a step I can check", which is honest but not perfect.
- **No grading, no storage.** Nothing is saved, nothing is uploaded, there is no account. A wrong step is a question to ask, not a score to record.
- **English interface.** The problem set is Korean high-school mathematics translated into English; a Korean interface is the obvious next translation.

### Known failure cases (observed, not hypothetical)

| Input | What happens |
| --- | --- |
| A line doing two operations at once (`2x − 5 = 7 → x = 6`) | matches nothing; reported as "not a step I can check" instead of being decomposed |
| Equivalent algebra in an unusual order (dividing before collecting terms) | leaves the authored path; a fork a teacher may disagree with |
| Free-form prose ("then I moved the five over") | not parsed |
| A correct line in another notation (`abs(2x − 5)` for `\|2x − 5\|`) | fails to match |

Each is fixed by adding an alias to the step's pattern list — which is why the teacher tab exposes the patterns instead of hiding them.

## Next

1. **A re-attempt log**: after the question, the student fixes the line and resubmits — the same fork should not reappear. Counting "forks resolved without revealing the answer" is a measurable outcome.
2. **Teacher authoring from an existing worksheet**: paste a problem and its worked solution, get a draft graph to correct, instead of writing JSON.
3. **A classroom comparison**, with consent: two classes, one receiving the correct solution, one receiving the first-fork question, the same follow-up test. The hypothesis is specific — fewer repeated errors on the same misconception, not higher scores overall.
4. **Korean localisation** and a set of 2022-revision Korean curriculum problems.

## Built with

Vanilla JavaScript ES modules, hand-written CSS, self-hosted fonts, a service worker for offline use, GitHub Pages. No framework, no build step, no runtime dependency, no analytics. `js/engine.js` is pure functions; `tests.html` runs the assertions in the browser so anyone can check the claims on this page.

### AI use (disclosed)

Built by **한지유 (Jiyu Han)**, a 16-year-old high-school student in Pohang, South Korea. AI coding assistants were used for parts of the CSS and the test-page scaffolding, and for editing this text. The idea, the step graphs, the decision that the tool must never reveal the answer, and the evaluation design are mine. ConstructEd 2026 states that AI use is permitted and disclosure is encouraged; this is that disclosure, also repeated on the Devpost submission.

## Run it

```bash
python3 -m http.server 8000    # any static server; ES modules need http(s)
# open http://localhost:8000
```

## License

MIT — see `LICENSE`.
