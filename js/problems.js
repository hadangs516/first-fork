/*
 * First Fork — problem set.
 *
 * Each problem is a small step graph. A step matches one line of a student's
 * solution (patterns run against the normalised line: no spaces, lower case,
 * "or"/"또는"/"," collapsed to "|"). `ask` is the only thing the app ever shows
 * about a fork: a question, never the answer.
 *
 * `wrong: true` marks a step that looks like a step of the solution but is the
 * place reasoning usually breaks — those are the interesting forks.
 */

export const PROBLEMS = [
  {
    id: "abs-eq", short: "|2x − 5| = 7",
    unit: "Equations",
    title: "Absolute value equation",
    prompt: "Solve  |2x − 5| = 7",
    note: "Two cases hide in one absolute value.",
    steps: [
      {
        id: "a", text: "|2x − 5| = 7", start: true, next: ["b", "w1"],
        match: ["^\\|2x-5\\|=7$"],
        ask: "How many numbers have an absolute value of 7?",
      },
      {
        id: "b", text: "2x − 5 = 7  or  2x − 5 = −7", next: ["c"],
        match: ["^2x-5=7\\|2x-5=-7$", "^2x-5=-7\\|2x-5=7$", "^2x-5=±7$", "^2x-5=7,-7$", "^2x-5=-7,7$"],
        ask: "You split the absolute value into cases. What must be true of both cases before you can stop?",
        extend: "You wrote one case. An absolute value of 7 is two numbers, not one.",
      },
      {
        id: "w1", text: "2x − 5 = 7", wrong: true,
        match: ["^2x-5=7$"],
        ask: "You kept the case 2x − 5 = 7. |A| = 7 also allows A = −7 — where did that branch go?",
      },
      {
        id: "c", text: "2x = 12  or  2x = 2", next: ["d"],
        match: ["^2x=12\\|2x=2$", "^2x=2\\|2x=12$", "^2x=12,2$", "^2x=2,12$"],
        ask: "Each case has its own equation now. Finish both, and check the sign on each side.",
        extend: "Both cases are set up. Each equation still needs finishing.",
      },
      {
        id: "d", text: "x = 6  or  x = 1", terminal: true,
        match: ["^x=6\\|x=1$", "^x=1\\|x=6$"],
        ask: "Substitute both roots back into |2x − 5| = 7. Do both survive?",
      },
    ],
    sampleWrong: "|2x - 5| = 7\n2x - 5 = 7\n2x = 12\nx = 6",
  },

  {
    id: "quad-factor", short: "x² − 5x + 6 = 0",
    unit: "Equations",
    title: "Factoring a quadratic",
    prompt: "Solve  x² − 5x + 6 = 0",
    note: "The signs in the two brackets must multiply to +6 and add to −5.",
    steps: [
      {
        id: "a", text: "x² − 5x + 6 = 0", start: true, next: ["b", "w1"],
        match: ["^x\\^2-5x\\+6=0$"],
        ask: "Which two numbers multiply to +6? Which two add to −5?",
      },
      {
        id: "b", text: "(x − 2)(x − 3) = 0", next: ["c"],
        match: ["^\\(x-2\\)\\(x-3\\)=0$", "^\\(x-3\\)\\(x-2\\)=0$"],
        ask: "Multiply your brackets back out. Do you get −5x in the middle?",
      },
      {
        id: "w1", text: "(x + 2)(x + 3) = 0", wrong: true,
        match: ["^\\(x\\+2\\)\\(x\\+3\\)=0$", "^\\(x\\+3\\)\\(x\\+2\\)=0$"],
        ask: "Expand (x + 2)(x + 3). What is the constant term, and what is the middle term?",
      },
      {
        id: "c", text: "x = 2  or  x = 3", terminal: true,
        match: ["^x=2\\|x=3$", "^x=3\\|x=2$"],
        ask: "Substitute each root back. Does either bracket become zero for the wrong reason?",
      },
    ],
    sampleWrong: "x^2 - 5x + 6 = 0\n(x + 2)(x + 3) = 0\nx = -2 or x = -3",
  },

  {
    id: "ineq-neg", short: "−2x + 3 > 7",
    unit: "Inequalities",
    title: "Dividing by a negative",
    prompt: "Solve  −2x + 3 > 7",
    note: "One operation in this line reverses the order.",
    steps: [
      {
        id: "a", text: "−2x + 3 > 7", start: true, next: ["b"],
        match: ["^-2x\\+3>7$"],
        ask: "Which operation will isolate x, and what is the sign of the number you are dividing by?",
      },
      {
        id: "b", text: "−2x > 4", next: ["c", "w1", "w2"],
        match: ["^-2x>4$"],
        ask: "You subtracted 3 from both sides. Which side is larger now?",
        extend: "x is still multiplied by −2. One more operation finishes this.",
      },
      {
        id: "w1", text: "x > −2", wrong: true,
        match: ["^x>-2$"],
        ask: "You divided by −2. What happens to the direction of the inequality when you divide by a negative number?",
      },
      {
        id: "w2", text: "x ≤ −2", wrong: true,
        match: ["^x<=-2$"],
        ask: "Your sign is now ≤, which includes −2 itself. Put x = −2 back into −2x > 4: does it hold? What does that say about ≤ at this boundary?",
      },
      {
        id: "c", text: "x < −2", terminal: true,
        match: ["^x<-2$"],
        ask: "Test x = −3 and x = −2 in the original inequality. Which one satisfies it?",
      },
    ],
    sampleWrong: "-2x + 3 > 7\n-2x > 4\nx > -2",
  },

  {
    id: "exp-eq", short: "2^(x+1) = 8",
    unit: "Exponentials",
    title: "Same base, then compare",
    prompt: "Solve  2^(x + 1) = 8",
    note: "8 is a power of 2. Until it is written as one, the exponents cannot be compared.",
    steps: [
      {
        id: "a", text: "2^(x + 1) = 8", start: true, next: ["b"],
        match: ["^2\\^\\(x\\+1\\)=8$", "^2\\^x\\+1=8$"],
        ask: "8 is 2 to which power?",
      },
      {
        id: "b", text: "2^(x + 1) = 2^3", next: ["c"],
        match: ["^2\\^\\(x\\+1\\)=2\\^3$", "^2\\^3=2\\^\\(x\\+1\\)$"],
        ask: "Both sides are now powers of the same base. What does that let you say about the exponents?",
        extend: "The bases match. What follows for the exponents themselves?",
      },
      {
        id: "c", text: "x + 1 = 3", next: ["d"],
        match: ["^x\\+1=3$"],
        ask: "You equated the exponents. Is the base allowed to be 1 or negative here?",
        extend: "One subtraction is left.",
      },
      {
        id: "d", text: "x = 2", terminal: true,
        match: ["^x=2$"],
        ask: "Check: 2^(2 + 1) = ? Does it equal 8?",
      },
    ],
    sampleWrong: "2^(x+1) = 8\n2^x + 2 = 8\n2^x = 6",
  },

  {
    id: "factor-split", short: "2x² − 7x + 3",
    unit: "Polynomials",
    title: "Splitting the middle term",
    prompt: "Factorise  2x² − 7x + 3",
    note: "The two numbers must multiply to 2 × 3 and add to −7.",
    steps: [
      {
        id: "a", text: "2x² − 7x + 3", start: true, next: ["b"],
        match: ["^2x\\^2-7x\\+3$", "^2x\\^2-7x\\+3=0$"],
        ask: "What is the product of the leading coefficient and the constant term? Which two numbers multiply to it and add to −7?",
      },
      {
        id: "b", text: "2x² − 6x − x + 3", next: ["c"],
        match: ["^2x\\^2-6x-x\\+3$", "^2x\\^2-x-6x\\+3$"],
        ask: "The middle term is split into −6x and −x. Do they still add to −7x?",
        extend: "Four terms now. What can be grouped?",
      },
      {
        id: "c", text: "2x(x − 3) − (x − 3)", next: ["d"],
        match: ["^2x\\(x-3\\)-\\(x-3\\)$", "^\\(x-3\\)2x-\\(x-3\\)$"],
        ask: "The second bracket came out as −(x − 3). Check the sign you factored out of −x + 3.",
        extend: "A common bracket appeared. Factor it out.",
      },
      {
        id: "w1", text: "2x(x − 3) − (x + 3)", wrong: true,
        match: ["^2x\\(x-3\\)-\\(x\\+3\\)$"],
        ask: "Your bracket says −(x + 3), which expands to −x − 3. The line above ends in +3 — what happens to that sign when you factor −1 out of −x + 3?",
      },
      {
        id: "d", text: "(2x − 1)(x − 3)", terminal: true,
        match: ["^\\(2x-1\\)\\(x-3\\)$", "^\\(x-3\\)\\(2x-1\\)$"],
        ask: "Expand your answer. Do you recover the original expression?",
      },
    ],
    sampleWrong: "2x^2 - 7x + 3\n2x^2 - 6x - x - 3\n2x(x - 3) - (x + 3)",
  },

  {
    id: "quad-ineq", short: "x² − 4x − 5 ≥ 0",
    unit: "Inequalities",
    title: "A quadratic inequality is not an interval by default",
    prompt: "Solve  x² − 4x − 5 ≥ 0",
    note: "Between the two roots the parabola is below the axis.",
    steps: [
      {
        id: "a", text: "x² − 4x − 5 ≥ 0", start: true, next: ["b"],
        match: ["^x\\^2-4x-5>=0$"],
        ask: "Which two numbers multiply to −5 and add to −4?",
      },
      {
        id: "b", text: "(x − 5)(x + 1) ≥ 0", next: ["c"],
        match: ["^\\(x-5\\)\\(x\\+1\\)>=0$", "^\\(x\\+1\\)\\(x-5\\)>=0$"],
        ask: "The product of two brackets is ≥ 0. When is a product of two numbers non-negative?",
        extend: "The roots are −1 and 5. What happens to the sign of the product between them?",
      },
      {
        id: "w1", text: "−1 ≤ x ≤ 5", wrong: true,
        match: ["^-1<=x<=5$", "^x>=-1andx<=5$"],
        ask: "Take x = 0, which lies between −1 and 5. What is (0 − 5)(0 + 1)? Is it ≥ 0?",
      },
      {
        id: "c", text: "x ≤ −1  or  x ≥ 5", terminal: true,
        match: ["^x<=-1\\|x>=5$", "^x>=5\\|x<=-1$"],
        ask: "Test one number in each region, and one between the roots.",
      },
    ],
    sampleWrong: "x^2 - 4x - 5 >= 0\n(x - 5)(x + 1) >= 0\n-1 <= x <= 5",
  },
];

export const byId = (id) => PROBLEMS.find((p) => p.id === id) || PROBLEMS[0];
