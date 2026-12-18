/* MathMind grade check.
   The questions live in grade-check-questions.js.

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
  var BANK = window.GRADE_CHECK_BANK;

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

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function show(id) {
    ["setup", "quiz", "result"].forEach(function (s) { $(s).hidden = s !== id; });
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  /* Turn what the student typed into a number. Copes with £, commas, units,
     "x = 5", a minus sign typed as − and simple fractions like 3/4. */
  function parseNumber(text) {
    var s = String(text).replace(/[£,\s]/g, "").replace(/[−–]/g, "-");
    var frac = s.match(/(-?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)/);
    if (frac && Number(frac[2]) !== 0) return Number(frac[1]) / Number(frac[2]);
    var m = s.match(/-?\d*\.?\d+/);
    return m ? Number(m[0]) : NaN;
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
    $("q-paper").textContent = q.calc ? "Calculator allowed" : "Non-calculator";
    $("q-paper").className = "gc-paper " + (q.calc ? "calc" : "nocalc");
    $("q-marks").textContent = "[" + q.marks + (q.marks === 1 ? " mark]" : " marks]");
    $("q-text").innerHTML = q.q;
    $("q-err").hidden = true;

    var box = $("q-options"), form = $("q-form");
    box.innerHTML = "";
    if (q.type === "mc") {
      form.hidden = true;
      box.hidden = false;
      shuffle([q.a].concat(q.w)).forEach(function (opt) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "gc-opt";
        b.innerHTML = opt;
        b.addEventListener("click", function () { answer(opt, opt === q.a); });
        box.appendChild(b);
      });
    } else {
      box.hidden = true;
      form.hidden = false;
      $("q-pre").textContent = q.pre || "";
      $("q-pre").hidden = !q.pre;
      $("q-unit").textContent = q.unit || "";
      $("q-unit").hidden = !q.unit;
      $("q-input").value = "";
    }
    $("q-text").focus({ preventScroll: true });
  }

  function submitTyped(e) {
    e.preventDefault();
    var q = state.current, raw = $("q-input").value.trim();
    var value = parseNumber(raw);
    if (!raw || isNaN(value)) {
      $("q-err").textContent = raw ? "Type your answer as a number, like 12.5" : "Type an answer, or press skip if you're not sure.";
      $("q-err").hidden = false;
      $("q-input").focus();
      return;
    }
    // Rebuild what they wrote neatly, without doubling a £, "x =" or unit they typed themselves.
    var core = raw.replace(/^£\s*/, "").replace(/^[a-z]\s*=\s*/i, "");
    if (q.unit && core.slice(-q.unit.length) === q.unit) core = core.slice(0, -q.unit.length).trim();
    var tight = q.unit === "°" || q.unit === "%";
    var shown = (q.pre ? q.pre + (q.pre === "£" ? "" : " ") : "") + core + (q.unit ? (tight ? "" : " ") + q.unit : "");
    answer(esc(shown), Math.abs(value - q.a) <= q.tol + 1e-9);
  }

  function answer(choiceHtml, right) {
    var q = state.current, t = TIERS[state.tier];
    state.answers.push({ q: q, choice: choiceHtml, right: right, level: state.level });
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
    var score = 0, got = 0, avail = 0;
    state.answers.forEach(function (a) {
      avail += a.q.marks;
      if (a.right) { score++; got += a.q.marks; }
    });

    $("r-grade").textContent = String(shown);
    $("r-score").textContent = got + "/" + avail;
    $("r-right").textContent = score + " of " + TOTAL + " questions right";
    $("r-title").textContent = raw < 1 ? "You're working towards a grade 1" :
      "You're working at around grade " + shown;
    if (state.tier === "Higher" && raw < t.min) $("r-title").textContent = "You're working at around grade " + shown + " on Higher questions";
    $("r-msg").textContent = message(shown, raw);

    var list = $("r-review");
    list.innerHTML = "";
    state.answers.forEach(function (a, i) {
      var li = document.createElement("li");
      li.className = a.right ? "is-right" : "";
      var answerText = a.q.type === "num" ? esc(a.q.show) : a.q.a;
      li.innerHTML =
        '<span class="rmeta">Q' + (i + 1) + " · Grade " + a.q.g + " · " + esc(a.q.topic) + " · " +
          (a.right ? a.q.marks + "/" + a.q.marks + " marks" : "0/" + a.q.marks + " marks") + "</span>" +
        '<div class="rq">' + a.q.q + "</div>" +
        '<span class="rans">' + (a.right ? "You answered " + a.choice + ". Correct." :
          (a.choice ? "You answered " + a.choice + ". " : "Skipped. ") + "The answer is " + answerText + ".") + "</span>" +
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
    $("q-form").addEventListener("submit", submitTyped);
    $("q-skip").addEventListener("click", function () { answer(null, false); });
    $("r-again").addEventListener("click", function () {
      $("setup-form").reset();
      $("grade-choices").innerHTML = "";
      $("grade-field").disabled = true;
      $("grade-hint").textContent = "Pick your paper first.";
      show("setup");
    });
  });
})();
