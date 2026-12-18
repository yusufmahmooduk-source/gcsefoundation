/* MathMind grade check.
   The student picks a tier and the grade they think they're at. We start at that
   grade and move one grade up after a right answer, one grade down after a wrong one.
   The estimate comes from the last 6 questions: a right answer counts as the
   grade the student had reached, a wrong one counts as one grade below it.
   (We score the level reached, not the question's own grade, because a student
   who keeps getting the top questions right can run out of them.) */
(function () {
  "use strict";

  var TOTAL = 10;
  var COUNTED = 6;
  var TIERS = {
    Foundation: { min: 1, max: 5, notSure: 3 },
    Higher: { min: 4, max: 9, notSure: 6 }
  };

  // g = grade, q = question, a = right answer, w = wrong answers, why = short working.
  // Question text and options are fixed strings written here, so innerHTML is safe.
  var FOUNDATION_ONLY = [
    { g: 1, q: "Work out 7 × 8", a: "56", w: ["54", "58", "63"], why: "7 × 8 = 56." },
    { g: 1, q: "Round 3,682 to the nearest hundred.", a: "3,700", w: ["3,600", "3,680", "4,000"], why: "82 is more than 50, so 3,682 rounds up to 3,700." },
    { g: 1, q: "What is 25% of 80?", a: "20", w: ["25", "40", "16"], why: "25% is a quarter. 80 ÷ 4 = 20." },
    { g: 1, q: "What is the next number in the sequence 3, 7, 11, 15, …?", a: "19", w: ["18", "20", "21"], why: "It goes up by 4 each time. 15 + 4 = 19." },
    { g: 1, q: "Write 0.5 as a fraction.", a: "1/2", w: ["1/5", "5/1", "1/50"], why: "0.5 is five tenths, which is the same as one half." },
    { g: 2, q: "Simplify 3a + 5a − 2a", a: "6a", w: ["10a", "8a", "6a<sup>2</sup>"], why: "3 + 5 − 2 = 6, so it's 6a." },
    { g: 2, q: "Work out 15% of 60.", a: "9", w: ["6", "15", "10"], why: "10% of 60 is 6 and 5% is 3. 6 + 3 = 9." },
    { g: 2, q: "A rectangle is 8 cm long and 5 cm wide. What is its area?", a: "40 cm<sup>2</sup>", w: ["26 cm<sup>2</sup>", "13 cm<sup>2</sup>", "45 cm<sup>2</sup>"], why: "Area = length × width = 8 × 5 = 40 cm²." },
    { g: 2, q: "Find the mean of 4, 7, 9, 12 and 8.", a: "8", w: ["9", "7", "40"], why: "Add them: 40. There are 5 numbers. 40 ÷ 5 = 8." },
    { g: 3, q: "Solve 3x + 7 = 22", a: "x = 5", w: ["x = 15", "x = 7", "x = 29/3"], why: "Take 7 from both sides: 3x = 15. Divide by 3: x = 5." },
    { g: 3, q: "Share £45 in the ratio 2 : 3.", a: "£18 and £27", w: ["£20 and £25", "£15 and £30", "£9 and £36"], why: "5 parts in total. £45 ÷ 5 = £9 a part. 2 × 9 = £18 and 3 × 9 = £27." },
    { g: 3, q: "Expand 4(2x − 3)", a: "8x − 12", w: ["8x − 3", "6x − 7", "8x + 12"], why: "Multiply both terms by 4: 4 × 2x = 8x and 4 × −3 = −12." },
    { g: 3, q: "Write 3/8 as a decimal.", a: "0.375", w: ["0.38", "3.8", "0.83"], why: "3 ÷ 8 = 0.375." },
    { g: 3, q: "A bag has 3 red and 5 blue counters. One is picked at random. What is the probability it is blue?", a: "5/8", w: ["5/3", "3/8", "1/5"], why: "5 blue out of 8 counters in total, so 5/8." }
  ];

  var SHARED = [
    { g: 4, q: "Increase £240 by 15%.", a: "£276", w: ["£255", "£36", "£360"], why: "15% of £240 is £36. £240 + £36 = £276 (or £240 × 1.15)." },
    { g: 4, q: "A right-angled triangle has shorter sides 6 cm and 8 cm. How long is the longest side?", a: "10 cm", w: ["14 cm", "48 cm", "100 cm"], why: "Pythagoras: 6² + 8² = 36 + 64 = 100, and √100 = 10." },
    { g: 4, q: "Factorise x<sup>2</sup> + 7x + 12", a: "(x + 3)(x + 4)", w: ["(x + 2)(x + 6)", "(x + 12)(x + 1)", "(x − 3)(x − 4)"], why: "You need two numbers that multiply to 12 and add to 7: 3 and 4." },
    { g: 4, q: "What is the nth term of 5, 8, 11, 14, …?", a: "3n + 2", w: ["n + 3", "3n + 5", "5n + 3"], why: "It goes up by 3, so 3n. The first term is 5 and 3 × 1 = 3, so add 2." },
    { g: 5, q: "Solve the simultaneous equations 2x + y = 11 and x − y = 1", a: "x = 4, y = 3", w: ["x = 5, y = 1", "x = 3, y = 5", "x = 6, y = −1"], why: "Add the equations: 3x = 12, so x = 4. Then 4 − y = 1, so y = 3." },
    { g: 5, q: "A right-angled triangle has a hypotenuse of 10 cm and an angle of 30°. How long is the side opposite the 30° angle?", a: "5 cm", w: ["8.66 cm", "20 cm", "5.77 cm"], why: "SOH: opposite = hypotenuse × sin 30° = 10 × 0.5 = 5 cm." },
    { g: 5, q: "£2,000 is invested at 3% compound interest per year. How much is there after 2 years?", a: "£2,121.80", w: ["£2,120.00", "£2,060.00", "£2,180.00"], why: "£2,000 × 1.03² = £2,121.80. Compound means you earn interest on the interest too." },
    { g: 5, q: "Solve 5x − 3 &lt; 17", a: "x &lt; 4", w: ["x &lt; 2.8", "x &gt; 4", "x &lt; 20"], why: "Add 3: 5x &lt; 20. Divide by 5: x &lt; 4." }
  ];

  var HIGHER_ONLY = [
    { g: 5, q: "Expand and simplify (x + 5)(x − 3)", a: "x<sup>2</sup> + 2x − 15", w: ["x<sup>2</sup> − 15", "x<sup>2</sup> + 8x − 15", "x<sup>2</sup> − 2x − 15"], why: "x² − 3x + 5x − 15 = x² + 2x − 15." },
    { g: 6, q: "Write 0.00034 in standard form.", a: "3.4 × 10<sup>−4</sup>", w: ["3.4 × 10<sup>4</sup>", "34 × 10<sup>−5</sup>", "3.4 × 10<sup>−3</sup>"], why: "Move the decimal point 4 places right to get 3.4, so the power is −4." },
    { g: 6, q: "After a 20% reduction, a coat costs £64. What was the original price?", a: "£80", w: ["£76.80", "£84", "£51.20"], why: "£64 is 80% of the original. £64 ÷ 0.8 = £80." },
    { g: 6, q: "Solve x<sup>2</sup> − 5x + 6 = 0", a: "x = 2 or x = 3", w: ["x = −2 or x = −3", "x = 1 or x = 6", "x = −1 or x = 6"], why: "It factorises to (x − 2)(x − 3) = 0, so x = 2 or 3." },
    { g: 6, q: "Two triangles are similar. The bigger one's sides are 3 times as long. The smaller one has an area of 5 cm². What is the area of the bigger one?", a: "45 cm<sup>2</sup>", w: ["15 cm<sup>2</sup>", "135 cm<sup>2</sup>", "8 cm<sup>2</sup>"], why: "Area scale factor is 3² = 9. 5 × 9 = 45 cm²." },
    { g: 6, q: "A bag has 4 red and 6 blue sweets. Two are taken out without replacing them. What is the probability both are red?", a: "2/15", w: ["4/25", "1/5", "7/45"], why: "4/10 × 3/9 = 12/90 = 2/15. The second fraction changes because one sweet is gone." },
    { g: 7, q: "Simplify (x<sup>2</sup> − 9) ÷ (x + 3)", a: "x − 3", w: ["x + 3", "x − 9", "x<sup>2</sup> − 3"], why: "x² − 9 = (x + 3)(x − 3), so dividing by (x + 3) leaves x − 3." },
    { g: 7, q: "Work out 16<sup>3/4</sup>", a: "8", w: ["12", "2", "6"], why: "The fourth root of 16 is 2, then 2³ = 8." },
    { g: 7, q: "Solve x<sup>2</sup> + 4x − 1 = 0. Give your answers to 2 decimal places.", a: "x = 0.24 or x = −4.24", w: ["x = 4.24 or x = −0.24", "x = 0.45 or x = −4.45", "x = 2.00 or x = −2.00"], why: "Quadratic formula: x = (−4 ± √20) ÷ 2, which gives 0.24 and −4.24." },
    { g: 7, q: "In triangle ABC, angle A = 30°, angle B = 45° and side a (opposite A) = 8 cm. Find side b to 1 decimal place.", a: "11.3 cm", w: ["5.7 cm", "16.0 cm", "6.9 cm"], why: "Sine rule: b = 8 × sin 45° ÷ sin 30° = 11.3 cm." },
    { g: 7, q: "In a triangle, two sides are 5 cm and 7 cm and the angle between them is 60°. How long is the third side, to 2 decimal places?", a: "6.24 cm", w: ["8.89 cm", "12.00 cm", "6.08 cm"], why: "Cosine rule: a² = 25 + 49 − 2 × 5 × 7 × cos 60° = 39, so a = √39 = 6.24 cm." },
    { g: 8, q: "Rationalise the denominator of 6/√3", a: "2√3", w: ["√3", "6√3", "3√2"], why: "Multiply top and bottom by √3: 6√3 ÷ 3 = 2√3." },
    { g: 8, q: "f(x) = (x + 4) ÷ 3. What is the inverse function f<sup>−1</sup>(x)?", a: "3x − 4", w: ["3x + 4", "(x − 4) ÷ 3", "3 ÷ (x + 4)"], why: "Undo it backwards: multiply by 3, then take away 4." },
    { g: 8, q: "Write x<sup>2</sup> + 6x + 1 in the form (x + a)<sup>2</sup> + b", a: "(x + 3)<sup>2</sup> − 8", w: ["(x + 3)<sup>2</sup> + 1", "(x + 6)<sup>2</sup> − 35", "(x + 3)<sup>2</sup> − 10"], why: "(x + 3)² = x² + 6x + 9. You need +1, so take away 8." },
    { g: 8, q: "Simplify √50 + √18", a: "8√2", w: ["√68", "2√17", "15√2"], why: "√50 = 5√2 and √18 = 3√2. 5√2 + 3√2 = 8√2." },
    { g: 8, q: "f(x) = 2x + 1 and g(x) = x<sup>2</sup>. Work out fg(3).", a: "19", w: ["49", "13", "7"], why: "Do g first: g(3) = 9. Then f(9) = 2 × 9 + 1 = 19." },
    { g: 9, q: "Write 0.454545… (recurring) as a fraction in its simplest form.", a: "5/11", w: ["45/100", "9/20", "4/9"], why: "0.4545… = 45/99, which simplifies to 5/11." },
    { g: 9, q: "What is the equation of the tangent to the circle x<sup>2</sup> + y<sup>2</sup> = 25 at the point (3, 4)?", a: "3x + 4y = 25", w: ["4x + 3y = 24", "3x − 4y = −7", "y = 4x/3"], why: "The radius has gradient 4/3, so the tangent has gradient −3/4. y − 4 = −3/4(x − 3) gives 3x + 4y = 25." },
    { g: 9, q: "Simplify (2n + 1)<sup>2</sup> − (2n − 1)<sup>2</sup>", a: "8n", w: ["2", "4n", "8n + 2"], why: "(4n² + 4n + 1) − (4n² − 4n + 1) = 8n." },
    { g: 9, q: "Solve y = x + 1 and x<sup>2</sup> + y<sup>2</sup> = 13 together.", a: "(2, 3) and (−3, −2)", w: ["(3, 2) and (−2, −3)", "(2, 3) and (3, −2)", "(−2, 3) and (3, 2)"], why: "Substitute: x² + (x + 1)² = 13 gives x² + x − 6 = 0, so x = 2 or −3, then y = 3 or −2." }
  ];

  var BANK = {
    Foundation: FOUNDATION_ONLY.concat(SHARED),
    Higher: SHARED.concat(HIGHER_ONLY)
  };

  var $ = function (id) { return document.getElementById(id); };
  var state;

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function clamp(n, lo, hi) { return Math.max(lo, Math.min(hi, n)); }

  function show(id) {
    ["setup", "quiz", "result"].forEach(function (s) { $(s).hidden = s !== id; });
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  /* ---------- screen 1 ---------- */

  function buildGrades(tier) {
    var t = TIERS[tier];
    var box = $("grade-choices");
    box.innerHTML = "";
    for (var g = t.min; g <= t.max; g++) box.appendChild(gradePill(String(g), "Grade " + g));
    box.appendChild(gradePill("unsure", "Not sure", true));
    $("grade-field").disabled = false;
    $("grade-hint").textContent = "Your last mock or test result is a good guide. If you don't know, pick Not sure.";
  }

  function gradePill(value, label, wide) {
    var l = document.createElement("label");
    l.className = "gc-pill" + (wide ? " wide" : "");
    var i = document.createElement("input");
    i.type = "radio"; i.name = "grade"; i.value = value;
    var s = document.createElement("span");
    s.textContent = wide ? label : value;
    if (!wide) s.setAttribute("aria-label", label);
    l.appendChild(i); l.appendChild(s);
    return l;
  }

  function start(e) {
    e.preventDefault();
    var tierEl = document.querySelector("input[name=tier]:checked");
    var gradeEl = document.querySelector("input[name=grade]:checked");
    var err = $("setup-err");
    if (!tierEl || !gradeEl) {
      err.textContent = !tierEl ? "Pick Foundation or Higher first." : "Pick the grade you're working at, or Not sure.";
      err.hidden = false;
      return;
    }
    err.hidden = true;
    var tier = tierEl.value, t = TIERS[tier];
    var stated = gradeEl.value === "unsure" ? null : Number(gradeEl.value);
    state = {
      tier: tier,
      stated: stated,
      level: stated === null ? t.notSure : clamp(stated, t.min, t.max),
      used: [],
      answers: []
    };
    $("q-tier").textContent = tier + " tier";
    show("quiz");
    nextQuestion();
  }

  /* ---------- screen 2 ---------- */

  function pickQuestion(level) {
    var pool = BANK[state.tier].filter(function (q) { return state.used.indexOf(q) === -1; });
    var best = Infinity;
    pool.forEach(function (q) { best = Math.min(best, Math.abs(q.g - level)); });
    var near = pool.filter(function (q) { return Math.abs(q.g - level) === best; });
    return near[Math.floor(Math.random() * near.length)];
  }

  function nextQuestion() {
    var n = state.answers.length;
    if (n >= TOTAL) return finish();
    var q = pickQuestion(state.level);
    state.used.push(q);
    state.current = q;

    $("q-count").textContent = "Question " + (n + 1) + " of " + TOTAL;
    $("q-bar").style.width = (n / TOTAL * 100) + "%";
    $("q-text").innerHTML = q.q;

    var box = $("q-options");
    box.innerHTML = "";
    shuffle([q.a].concat(q.w)).forEach(function (opt) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "gc-opt";
      b.innerHTML = opt;
      b.addEventListener("click", function () { answer(opt); });
      box.appendChild(b);
    });
    $("q-text").focus({ preventScroll: true });
  }

  function answer(choice) {
    var q = state.current, t = TIERS[state.tier];
    var right = choice === q.a;
    state.answers.push({ q: q, choice: choice, right: right, level: state.level });
    state.level = clamp(state.level + (right ? 1 : -1), t.min, t.max);
    nextQuestion();
  }

  /* ---------- screen 3 ---------- */

  function estimate() {
    var last = state.answers.slice(-COUNTED);
    var sum = 0;
    last.forEach(function (a) { sum += a.right ? a.level : a.level - 1; });
    return Math.round(sum / last.length);
  }

  function message(est, raw) {
    var t = TIERS[state.tier], s = state.stated, parts = [];
    if (raw < 1) parts.push("You're working towards a grade 1. Start with times tables, place value and simple fractions, and it'll climb quickly.");
    else if (s === null) parts.push("Now you've got a starting point. Aim for one grade higher next" +
      (state.answers.some(function (x) { return !x.right; }) ? ", starting with the questions you missed below." : "."));
    else if (est > s) parts.push("You said grade " + s + ", but you did better than that. Nice work. You might be underselling yourself.");
    else if (est < s) parts.push("You said grade " + s + ". This check put you a little lower, which usually means a few topics need going over. Look at the ones you missed below.");
    else parts.push("That matches the grade you told us, so you know where you stand. Aim for grade " + Math.min(est + 1, 9) + " next.");

    if (state.tier === "Foundation" && est >= t.max) parts.push("You're at the top of Foundation. Ask your teacher whether Higher could suit you.");
    if (state.tier === "Higher" && raw < t.min) parts.push("Higher tier questions start at grade 4. Foundation might suit you better for now, so it's worth talking to your teacher.");
    return parts.join(" ");
  }

  function finish() {
    $("q-bar").style.width = "100%";
    var raw = estimate();
    var t = TIERS[state.tier];
    var shown = Math.max(1, raw);
    var score = state.answers.filter(function (a) { return a.right; }).length;

    $("r-grade").textContent = raw < 1 ? "1" : String(shown);
    $("r-score").textContent = score + "/" + TOTAL;
    $("r-title").textContent = raw < 1 ? "You're working towards a grade 1" :
      "You're working at around grade " + shown;
    if (state.tier === "Higher" && raw < t.min) $("r-title").textContent = "You're working at around grade " + shown + " on Higher questions";
    $("r-msg").textContent = message(shown, raw);

    var list = $("r-review");
    list.innerHTML = "";
    state.answers.forEach(function (a, i) {
      var li = document.createElement("li");
      li.className = a.right ? "is-right" : "";
      li.innerHTML =
        '<span class="rmeta">Q' + (i + 1) + " · Grade " + a.q.g + " · " + (a.right ? "Right" : "Not quite") + "</span>" +
        '<span class="rq">' + a.q.q + "</span>" +
        '<span class="rans">' + (a.right ? "You said " + a.choice :
          (a.choice ? "You said " + a.choice + ". " : "Skipped. ") + "The answer is " + a.q.a) + "</span>" +
        '<span class="rwhy">' + a.q.why + "</span>";
      list.appendChild(li);
    });

    show("result");
    $("r-title").focus({ preventScroll: true });
  }

  /* ---------- wiring ---------- */

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("input[name=tier]").forEach(function (r) {
      r.addEventListener("change", function () { buildGrades(r.value); });
    });
    $("setup-form").addEventListener("submit", start);
    $("q-skip").addEventListener("click", function () { answer(null); });
    $("r-again").addEventListener("click", function () {
      $("setup-form").reset();
      $("grade-choices").innerHTML = "";
      $("grade-field").disabled = true;
      $("grade-hint").textContent = "Pick your paper first.";
      show("setup");
    });
  });

  // Exposed for the automated check in tests; not used by the page.
  window.__gradeCheckBank = BANK;
})();
