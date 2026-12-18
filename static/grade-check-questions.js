/* MathMind grade check: question bank.
   Original questions written in the style of AQA, Edexcel and OCR GCSE maths
   papers. They are not copied from real past papers.

   Each question:
     g      grade it's aimed at
     topic  shown in the review at the end, not while answering
     marks  how many marks it would carry on a real paper
     calc   true = calculator allowed, false = non-calculator
     q      the question (HTML, may include a table or diagram)
   Then either a typed number answer:
     type "num", a (the answer), tol (how far off still counts),
     pre / unit (shown either side of the answer box), show (answer as text)
   or multiple choice:
     type "mc", a (right option), w (three wrong options)
   And why: the working shown at the end. */
(function () {
  "use strict";

  var NOTE = '<p class="gc-nad">Diagram NOT accurately drawn</p>';

  var PYTH_FIG =
    '<svg class="gc-fig" viewBox="0 0 280 175" role="img" aria-label="Right-angled triangle ABC. AB is 7 cm, BC is 9 cm, the right angle is at B.">' +
    '<polygon points="50,145 50,35 240,145" fill="none" stroke="#14213D" stroke-width="2"/>' +
    '<polyline points="50,130 65,130 65,145" fill="none" stroke="#14213D" stroke-width="1.5"/>' +
    '<text x="44" y="26">A</text><text x="34" y="162">B</text><text x="244" y="162">C</text>' +
    '<text x="4" y="95">7 cm</text><text x="128" y="166">9 cm</text></svg>' + NOTE;

  var TRIG_FIG =
    '<svg class="gc-fig" viewBox="0 0 280 175" role="img" aria-label="Right-angled triangle. The hypotenuse is 15 cm. The angle at the bottom right is 38 degrees. The vertical side, opposite the 38 degree angle, is x cm.">' +
    '<polygon points="50,145 50,35 240,145" fill="none" stroke="#14213D" stroke-width="2"/>' +
    '<polyline points="50,130 65,130 65,145" fill="none" stroke="#14213D" stroke-width="1.5"/>' +
    '<path d="M205,145 A35,35 0 0 0 210,128" fill="none" stroke="#14213D" stroke-width="1.5"/>' +
    '<text x="170" y="138">38°</text><text x="150" y="80">15 cm</text><text x="14" y="95">x cm</text></svg>' + NOTE;

  var GOALS_TABLE =
    '<table class="gc-table"><thead><tr><th>Goals scored</th><th>Frequency</th></tr></thead><tbody>' +
    "<tr><td>0</td><td>4</td></tr><tr><td>1</td><td>7</td></tr><tr><td>2</td><td>5</td></tr>" +
    "<tr><td>3</td><td>3</td></tr><tr><td>4</td><td>1</td></tr></tbody></table>";

  /* ---------- diagram helpers ---------- */
  var INK = 'fill="none" stroke="#14213D" stroke-width="2"';
  var THIN = 'fill="none" stroke="#14213D" stroke-width="1.5"';

  function fig(viewBox, label, inner, accurate) {
    return '<svg class="gc-fig" viewBox="' + viewBox + '" role="img" aria-label="' + label + '">' + inner + "</svg>" +
      (accurate ? "" : NOTE);
  }
  function t(x, y, text, cls) {
    return '<text x="' + x + '" y="' + y + '"' + (cls ? ' class="' + cls + '"' : "") + ">" + text + "</text>";
  }
  // Small arc marking an angle at (cx, cy) between two directions (degrees, y downwards).
  function angleArc(cx, cy, r, from, to) {
    var rad = Math.PI / 180;
    var x1 = cx + r * Math.cos(from * rad), y1 = cy + r * Math.sin(from * rad);
    var x2 = cx + r * Math.cos(to * rad), y2 = cy + r * Math.sin(to * rad);
    return '<path d="M' + x1.toFixed(1) + "," + y1.toFixed(1) + " A" + r + "," + r + " 0 0 1 " +
      x2.toFixed(1) + "," + y2.toFixed(1) + '" ' + THIN + "/>";
  }
  // Cylinder with its top ellipse centred on (cx, top).
  function cylinder(cx, top, rx, h) {
    var ry = Math.round(rx / 4), l = cx - rx, r = cx + rx, b = top + h;
    return '<ellipse cx="' + cx + '" cy="' + top + '" rx="' + rx + '" ry="' + ry + '" ' + INK + "/>" +
      '<line x1="' + l + '" y1="' + top + '" x2="' + l + '" y2="' + b + '" ' + INK + "/>" +
      '<line x1="' + r + '" y1="' + top + '" x2="' + r + '" y2="' + b + '" ' + INK + "/>" +
      '<path d="M' + l + "," + b + " A" + rx + "," + ry + " 0 0 0 " + r + "," + b + '" ' + INK + "/>" +
      '<path d="M' + l + "," + b + " A" + rx + "," + ry + " 0 0 1 " + r + "," + b + '" ' + THIN + ' stroke-dasharray="5 4"/>';
  }
  // Probability tree: two stages, labels for each branch and each end.
  function tree(stage1, stage2, p1, p2top, p2bottom, ends1, ends2) {
    var root = [20, 105], mid = [[120, 55], [120, 155]], s = "";
    var leaves = [[290, 30], [290, 80], [290, 130], [290, 180]];
    s += t(85, 16, stage1, "gc-head") + t(240, 16, stage2, "gc-head");
    mid.forEach(function (m, i) {
      s += '<line x1="' + root[0] + '" y1="' + root[1] + '" x2="' + m[0] + '" y2="' + m[1] + '" ' + INK + "/>";
      s += t(m[0] + 6, m[1] + 5, ends1[i]);
      s += t(58, i === 0 ? 72 : 148, p1[i]);
    });
    leaves.forEach(function (lf, i) {
      var m = mid[i < 2 ? 0 : 1], pr = (i < 2 ? p2top : p2bottom)[i % 2];
      s += '<line x1="' + (m[0] + 62) + '" y1="' + m[1] + '" x2="' + lf[0] + '" y2="' + lf[1] + '" ' + INK + "/>";
      s += t(lf[0] + 6, lf[1] + 5, ends2[i % 2]);
      s += t(226, (m[1] + lf[1]) / 2 + (i % 2 === 0 ? -6 : 16), pr);
    });
    return s;
  }
  // Triangle with two given sides and the angle between them at the bottom left.
  function sasTriangle(sideA, sideB, angle, third, label) {
    return fig("0 0 300 180", label,
      '<polygon points="40,150 270,150 165,50" ' + INK + "/>" + angleArc(40, 150, 30, -38, 0) +
      t(75, 144, angle) + t(140, 170, sideA) + t(62, 92, sideB) + (third ? t(222, 95, third) : ""));
  }

  var AREA_TRI_FIG = fig("0 0 280 180", "Triangle with a base of 10 cm and a perpendicular height of 6 cm shown by a dashed line.",
    '<polygon points="30,150 250,150 170,40" ' + INK + "/>" +
    '<line x1="170" y1="40" x2="170" y2="150" ' + THIN + ' stroke-dasharray="5 4"/>' +
    '<polyline points="170,138 182,138 182,150" ' + THIN + "/>" +
    t(126, 100, "6 cm") + t(118, 170, "10 cm"));

  var ANGLES_TRI_FIG = fig("0 0 280 175", "Triangle with angles marked x, 2x and 3x.",
    '<polygon points="30,150 250,150 115,35" ' + INK + "/>" +
    t(52, 143, "x") + t(212, 143, "2x") + t(106, 70, "3x"));

  var POND_FIG = fig("0 0 280 170", "Circle with a diameter of 6 m drawn across the middle.",
    '<circle cx="140" cy="85" r="68" ' + INK + "/>" +
    '<line x1="72" y1="85" x2="208" y2="85" ' + THIN + "/>" +
    '<circle cx="140" cy="85" r="3" fill="#14213D"/>' + t(124, 76, "6 m"));

  var CYLINDER_FIG = fig("0 0 280 180", "Cylinder with a radius of 4 cm and a height of 10 cm.",
    cylinder(130, 40, 60, 110) +
    '<line x1="130" y1="40" x2="190" y2="40" ' + THIN + "/>" +
    '<circle cx="130" cy="40" r="2.5" fill="#14213D"/>' +
    t(142, 14, "4 cm") + '<line x1="160" y1="19" x2="160" y2="38" ' + THIN + "/>" + t(200, 102, "10 cm"));

  var RAIN_TREE_FIG = fig("0 0 370 200", "Probability tree. Monday: rain 0.3, no rain 0.7. Tuesday, on each branch: rain 0.4, no rain 0.6.",
    tree("Monday", "Tuesday", ["0.3", "0.7"], ["0.4", "0.6"], ["0.4", "0.6"], ["Rain", "No rain"], ["Rain", "No rain"]), true);

  var COUNTERS_TREE_FIG = fig("0 0 370 200", "Probability tree for two counters taken without replacement. First counter: red 5/8, green 3/8. The second counter branches are left for you to fill in.",
    tree("1st counter", "2nd counter", ["5/8", "3/8"], ["…", "…"], ["…", "…"], ["Red", "Green"], ["Red", "Green"]), true);

  var SIMILAR_CYL_FIG = fig("0 0 320 190", "Two similar cylinders. Cylinder A has a height of 6 cm and a volume of 160 cubic centimetres. Cylinder B has a height of 9 cm.",
    cylinder(75, 70, 32, 70) + cylinder(225, 30, 48, 110) +
    t(68, 50, "A") + t(218, 12, "B") +
    t(112, 110, "6 cm") + t(278, 90, "9 cm") +
    t(40, 182, "160 cm³") + t(198, 182, "? cm³"));

  var SINE_TRI_FIG = fig("0 0 300 180", "Triangle PQR. PQ is 9 cm along the bottom. Angle QPR is 71 degrees and angle PRQ is 52 degrees.",
    '<polygon points="40,150 260,150 100,35" ' + INK + "/>" +
    angleArc(40, 150, 26, -62, 0) + angleArc(100, 35, 26, 62, 120) +
    t(24, 166, "P") + t(264, 166, "Q") + t(94, 26, "R") +
    t(72, 140, "71°") + t(92, 82, "52°") + t(140, 170, "9 cm"));

  var COS_TRI_FIG = sasTriangle("11 cm", "8 cm", "40°", "x cm",
    "Triangle with sides of 8 cm and 11 cm and an angle of 40 degrees between them. The third side is x cm.");

  var AREA_SIN_FIG = sasTriangle("10 cm", "7 cm", "35°", "",
    "Triangle with sides of 7 cm and 10 cm and an angle of 35 degrees between them.");

  var CIRCLE_THEOREM_FIG = fig("0 0 280 190", "Circle with centre O. A and C are on the circle below O, and angle AOC is 130 degrees. B is on the circle at the top, joined to A and C.",
    '<circle cx="140" cy="95" r="70" ' + INK + "/>" +
    '<polyline points="76.6,124.6 140,95 203.4,124.6" ' + INK + "/>" +
    '<polyline points="76.6,124.6 140,25 203.4,124.6" ' + INK + "/>" +
    '<circle cx="140" cy="95" r="2.5" fill="#14213D"/>' +
    angleArc(140, 95, 18, 25, 155) +
    t(58, 138, "A") + t(208, 138, "C") + t(134, 17, "B") + t(146, 92, "O") + t(124, 132, "130°"));

  var TANGENT_FIG = fig("0 0 300 225", "Graph of the circle x squared plus y squared equals 20, centred on the origin, with the point (4, 2) marked on it.",
    '<line x1="20" y1="112" x2="285" y2="112" ' + THIN + "/>" +
    '<line x1="150" y1="215" x2="150" y2="10" ' + THIN + "/>" +
    '<circle cx="150" cy="112" r="80.5" ' + INK + "/>" +
    '<circle cx="222" cy="76" r="4" fill="#14213D"/>' +
    t(278, 128, "x") + t(156, 18, "y") + t(136, 128, "O") + t(228, 68, "(4, 2)"), true);

  var TURNING_FIG = (function () {
    var pts = [];
    for (var x = 0; x <= 8.001; x += 0.25) pts.push((40 + 25 * x).toFixed(1) + "," + (200 - 7 * (x * x - 8 * x + 21)).toFixed(1));
    return fig("0 0 290 220", "Sketch of the curve y equals x squared minus 8x plus 21. It is a U-shaped curve with its lowest point, the turning point T, above the x-axis.",
      '<line x1="40" y1="200" x2="275" y2="200" ' + THIN + "/>" +
      '<line x1="40" y1="212" x2="40" y2="30" ' + THIN + "/>" +
      '<polyline points="' + pts.join(" ") + '" ' + INK + "/>" +
      '<circle cx="140" cy="165" r="4" fill="#14213D"/>' +
      t(268, 216, "x") + t(26, 38, "y") + t(26, 216, "O") + t(133, 186, "T") + t(95, 40, "y = x² − 8x + 21"), true);
  })();

  var FOUNDATION_ONLY = [
    // Grade 1
    { g: 1, topic: "Place value", marks: 1, calc: false, type: "mc",
      q: "Write down the value of the 7 in the number 4.75",
      a: "7 tenths (0.7)", w: ["7 units (7)", "7 hundredths (0.07)", "7 tens (70)"],
      why: "The first digit after the decimal point is tenths, so the 7 is worth 0.7." },
    { g: 1, topic: "Averages", marks: 1, calc: false, type: "num",
      q: "Here are the ages of six people.<br><b>12 &nbsp; 7 &nbsp; 9 &nbsp; 12 &nbsp; 5 &nbsp; 8</b><br>Write down the mode.",
      a: 12, tol: 0, show: "12",
      why: "The mode is the value that appears most often. 12 appears twice." },
    { g: 1, topic: "Money", marks: 2, calc: false, type: "num",
      q: "Simon buys 3 pens. Each pen costs 45p.<br>He pays with a £5 note.<br>How much change should he get?",
      a: 3.65, tol: 0.001, pre: "£", show: "£3.65",
      why: "3 × 45p = £1.35. £5.00 − £1.35 = £3.65." },
    { g: 1, topic: "Time", marks: 1, calc: false, type: "mc",
      q: "A film starts at 18:45. It lasts 1 hour 50 minutes.<br>At what time does the film finish?",
      a: "20:35", w: ["19:35", "20:25", "20:95"],
      why: "18:45 + 1 hour = 19:45. Then 50 more minutes takes you to 20:35." },
    { g: 1, topic: "Rounding", marks: 1, calc: false, type: "num",
      q: "Round 7.846 to 1 decimal place.",
      a: 7.8, tol: 0.001, show: "7.8",
      why: "Look at the second decimal place: 4 is less than 5, so round down to 7.8." },
    { g: 1, topic: "Percentages", marks: 2, calc: false, type: "num",
      q: "Work out 30% of £60.",
      a: 18, tol: 0.001, pre: "£", show: "£18",
      why: "10% of £60 is £6. 30% is 3 × £6 = £18." },
    // Grade 2
    { g: 2, topic: "Fractions of amounts", marks: 2, calc: false, type: "num",
      q: "Work out 2/5 of 45.",
      a: 18, tol: 0.001, show: "18",
      why: "45 ÷ 5 = 9, then 9 × 2 = 18." },
    { g: 2, topic: "Solving equations", marks: 2, calc: false, type: "num",
      q: "Solve 4x + 3 = 23",
      a: 5, tol: 0.001, pre: "x =", show: "x = 5",
      why: "Subtract 3: 4x = 20. Divide by 4: x = 5." },
    { g: 2, topic: "Probability", marks: 1, calc: false, type: "num",
      q: "The probability that a spinner lands on red is 0.35<br>Work out the probability that it does <b>not</b> land on red.",
      a: 0.65, tol: 0.001, show: "0.65",
      why: "Probabilities add up to 1. 1 − 0.35 = 0.65." },
    { g: 2, topic: "Ordering numbers", marks: 2, calc: false, type: "mc",
      q: "Write these numbers in order of size. Start with the smallest.<br><b>0.6 &nbsp;&nbsp; 5/8 &nbsp;&nbsp; 62% &nbsp;&nbsp; 0.06</b>",
      a: "0.06, 0.6, 62%, 5/8", w: ["0.06, 0.6, 5/8, 62%", "0.6, 0.06, 62%, 5/8", "5/8, 62%, 0.6, 0.06"],
      why: "As decimals: 0.6, 0.625, 0.62 and 0.06. In order: 0.06, 0.6, 0.62, 0.625." },
    { g: 2, topic: "Area", marks: 2, calc: false, type: "num",
      q: "Here is a triangle." + AREA_TRI_FIG + "Work out the area of the triangle.",
      a: 30, tol: 0.001, unit: "cm²", show: "30 cm²",
      why: "Area = ½ × base × height = ½ × 10 × 6 = 30 cm²." },
    // Grade 3
    { g: 3, topic: "Ratio", marks: 2, calc: false, type: "num",
      q: "Amir and Beth share £72 in the ratio 5 : 3<br>How much does Amir get?",
      a: 45, tol: 0.001, pre: "£", show: "£45",
      why: "5 + 3 = 8 parts. £72 ÷ 8 = £9 a part. Amir gets 5 × £9 = £45." },
    { g: 3, topic: "Best buy", marks: 3, calc: true, type: "mc",
      q: "A 400 g jar of coffee costs £3.60<br>A 250 g jar of the same coffee costs £2.40<br>Which jar is better value for money?",
      a: "The 400 g jar", w: ["The 250 g jar", "They are the same value", "You can't tell from this information"],
      why: "Cost per 100 g: 400 g jar is £3.60 ÷ 4 = 90p. 250 g jar is £2.40 ÷ 2.5 = 96p. The 400 g jar is cheaper per gram." },
    { g: 3, topic: "Angles", marks: 3, calc: false, type: "num",
      q: "The diagram shows a triangle." + ANGLES_TRI_FIG + "Work out the value of x.",
      a: 30, tol: 0.001, pre: "x =", unit: "°", show: "x = 30°",
      why: "Angles in a triangle add up to 180°. 6x = 180, so x = 30." },
    { g: 3, topic: "Expanding brackets", marks: 2, calc: false, type: "mc",
      q: "Expand and simplify 3(x + 4) − 2(x − 1)",
      a: "x + 14", w: ["x + 10", "5x + 14", "x + 11"],
      why: "3x + 12 − 2x + 2 = x + 14. Careful: −2 × −1 = +2." },
    { g: 3, topic: "Fractions", marks: 3, calc: false, type: "mc",
      q: "Work out 2⅓ + 1¾<br>Give your answer as a mixed number.",
      a: "4 1/12", w: ["3 4/7", "4 4/7", "3 1/12"],
      why: "7/3 + 7/4 = 28/12 + 21/12 = 49/12 = 4 1/12." },
    // Grade 4 (Foundation only)
    { g: 4, topic: "Speed", marks: 3, calc: true, type: "num",
      q: "A train travels 168 miles in 2 hours 20 minutes.<br>Work out the average speed of the train in miles per hour.",
      a: 72, tol: 0.05, unit: "mph", show: "72 mph",
      why: "2 hours 20 minutes = 2⅓ hours. 168 ÷ 2⅓ = 72 mph. (Watch out: it isn't 2.2 hours.)" }
  ];

  var SHARED = [
    // Grade 4
    { g: 4, topic: "Pythagoras", marks: 3, calc: true, type: "num",
      q: "ABC is a right-angled triangle." + PYTH_FIG + "Work out the length of AC.<br>Give your answer correct to 1 decimal place.",
      a: 11.4, tol: 0.05, unit: "cm", show: "11.4 cm",
      why: "AC² = 7² + 9² = 49 + 81 = 130. AC = √130 = 11.40… = 11.4 cm." },
    { g: 4, topic: "Mean from a frequency table", marks: 3, calc: true, type: "num",
      q: "The table shows the number of goals a team scored in each of 20 matches." + GOALS_TABLE + "Work out the mean number of goals per match.",
      a: 1.5, tol: 0.001, show: "1.5",
      why: "Multiply each row: 0 + 7 + 10 + 9 + 4 = 30 goals. 30 ÷ 20 matches = 1.5." },
    { g: 4, topic: "Percentage change", marks: 3, calc: true, type: "num",
      q: "Kerry bought a house for £180 000<br>Five years later she sold it for £207 000<br>Work out her percentage profit.",
      a: 15, tol: 0.01, unit: "%", show: "15%",
      why: "Profit = £27 000. 27 000 ÷ 180 000 × 100 = 15%." },
    { g: 4, topic: "Sequences", marks: 2, calc: false, type: "mc",
      q: "Here are the first four terms of an arithmetic sequence.<br><b>7 &nbsp; 11 &nbsp; 15 &nbsp; 19</b><br>Write down an expression, in terms of n, for the nth term.",
      a: "4n + 3", w: ["n + 4", "4n + 7", "7n + 4"],
      why: "It goes up by 4, so 4n. When n = 1, 4n = 4, and you need 7, so add 3." },
    { g: 4, topic: "Factorising", marks: 2, calc: false, type: "mc",
      q: "Factorise fully 6x² + 9x",
      a: "3x(2x + 3)", w: ["3(2x² + 3x)", "x(6x + 9)", "6x(x + 9)"],
      why: "The highest common factor of 6x² and 9x is 3x. Fully means take it all out." },
    { g: 4, topic: "Area of a circle", marks: 2, calc: true, type: "num",
      q: "A circular pond has a diameter of 6 m." + POND_FIG + "Work out the area of the pond.<br>Give your answer correct to 1 decimal place.",
      a: 28.3, tol: 0.05, unit: "m²", show: "28.3 m²",
      why: "Radius = 3 m. Area = π × 3² = 28.27… = 28.3 m². Use the radius, not the diameter." },
    // Grade 5
    { g: 5, topic: "Trigonometry", marks: 3, calc: true, type: "num",
      q: TRIG_FIG + "Work out the value of x.<br>Give your answer correct to 3 significant figures.",
      a: 9.23, tol: 0.01, pre: "x =", show: "x = 9.23",
      why: "x is opposite the angle and 15 is the hypotenuse, so use sin. x = 15 × sin 38° = 9.23." },
    { g: 5, topic: "Compound interest", marks: 3, calc: true, type: "num",
      q: "Sam invests £3500 for 3 years.<br>The account pays 2.5% per annum compound interest.<br>Work out the value of the investment at the end of 3 years.",
      a: 3769.12, tol: 0.01, pre: "£", show: "£3769.12",
      why: "£3500 × 1.025³ = £3769.12. The multiplier for a 2.5% increase is 1.025." },
    { g: 5, topic: "Simultaneous equations", marks: 3, calc: false, type: "mc",
      q: "Solve the simultaneous equations<br><b>3x + 2y = 16<br>5x − 2y = 8</b>",
      a: "x = 3, y = 3.5", w: ["x = 2, y = 5", "x = 4, y = 2", "x = 3, y = 2.5"],
      why: "Add the equations: 8x = 24, so x = 3. Then 9 + 2y = 16, so y = 3.5." },
    { g: 5, topic: "Volume of a cylinder", marks: 2, calc: true, type: "num",
      q: "Here is a cylinder." + CYLINDER_FIG + "Work out the volume of the cylinder.<br>Give your answer correct to 1 decimal place.",
      a: 502.7, tol: 0.05, unit: "cm³", show: "502.7 cm³",
      why: "Volume = π r² h = π × 16 × 10 = 502.65… = 502.7 cm³." },
    { g: 5, topic: "Probability trees", marks: 3, calc: true, type: "num",
      q: "The probability that it rains on Monday is 0.3<br>The probability that it rains on Tuesday is 0.4<br>The events are independent." + RAIN_TREE_FIG + "Work out the probability that it rains on exactly one of the two days.",
      a: 0.46, tol: 0.001, show: "0.46",
      why: "Rain Monday only: 0.3 × 0.6 = 0.18. Rain Tuesday only: 0.7 × 0.4 = 0.28. Add them: 0.46." },
    { g: 5, topic: "Inequalities", marks: 2, calc: false, type: "mc",
      q: "Solve 7x − 5 &gt; 3x + 11",
      a: "x &gt; 4", w: ["x &gt; 1.6", "x &lt; 4", "x &gt; 16"],
      why: "Subtract 3x: 4x − 5 &gt; 11. Add 5: 4x &gt; 16. Divide by 4: x &gt; 4." },
    { g: 5, topic: "Standard form", marks: 2, calc: false, type: "mc",
      q: "Work out (3 × 10<sup>4</sup>) × (6 × 10<sup>5</sup>)<br>Give your answer in standard form.",
      a: "1.8 × 10<sup>10</sup>", w: ["18 × 10<sup>9</sup>", "1.8 × 10<sup>9</sup>", "18 × 10<sup>20</sup>"],
      why: "3 × 6 = 18 and 10⁴ × 10⁵ = 10⁹. 18 × 10⁹ isn't standard form, so write 1.8 × 10¹⁰." }
  ];

  var HIGHER_ONLY = [
    // Grade 6
    { g: 6, topic: "Reverse percentages", marks: 3, calc: true, type: "num",
      q: "In a sale, all prices are reduced by 15%.<br>The sale price of a jacket is £51<br>Work out the price of the jacket before the sale.",
      a: 60, tol: 0.001, pre: "£", show: "£60",
      why: "£51 is 85% of the original. £51 ÷ 0.85 = £60. (Adding 15% of £51 gives the wrong answer.)" },
    { g: 6, topic: "Solving quadratics", marks: 3, calc: false, type: "mc",
      q: "Solve x² + 2x − 15 = 0",
      a: "x = 3 or x = −5", w: ["x = −3 or x = 5", "x = 15 or x = −1", "x = 5 or x = −5"],
      why: "Factorise: (x + 5)(x − 3) = 0, so x = −5 or x = 3." },
    { g: 6, topic: "Direct proportion", marks: 3, calc: false, type: "num",
      q: "y is directly proportional to x².<br>When x = 3, y = 36<br>Find the value of y when x = 5",
      a: 100, tol: 0.001, pre: "y =", show: "y = 100",
      why: "y = kx². 36 = 9k, so k = 4. When x = 5, y = 4 × 25 = 100." },
    { g: 6, topic: "Probability without replacement", marks: 3, calc: false, type: "mc",
      q: "A bag contains 5 red counters and 3 green counters.<br>Two counters are taken at random, without replacement.<br>You can use the probability tree to help you." + COUNTERS_TREE_FIG + "Work out the probability that both counters are the same colour.",
      a: "13/28", w: ["17/32", "15/56", "1/2"],
      why: "Both red: 5/8 × 4/7 = 20/56. Both green: 3/8 × 2/7 = 6/56. Total 26/56 = 13/28." },
    { g: 6, topic: "Similar shapes", marks: 3, calc: true, type: "num",
      q: "Two cylinders, A and B, are mathematically similar.<br>Cylinder A has a height of 6 cm and a volume of 160 cm³<br>Cylinder B has a height of 9 cm." + SIMILAR_CYL_FIG + "Work out the volume of cylinder B.",
      a: 540, tol: 0.5, unit: "cm³", show: "540 cm³",
      why: "Length scale factor = 9 ÷ 6 = 1.5. Volume scale factor = 1.5³ = 3.375. 160 × 3.375 = 540 cm³." },
    // Grade 7
    { g: 7, topic: "Sine rule", marks: 3, calc: true, type: "num",
      q: "Here is triangle PQR." + SINE_TRI_FIG + "Work out the length of QR.<br>Give your answer correct to 1 decimal place.",
      a: 10.8, tol: 0.05, unit: "cm", show: "10.8 cm",
      why: "QR is opposite angle P and PQ is opposite angle R. QR = 9 × sin 71° ÷ sin 52° = 10.8 cm." },
    { g: 7, topic: "Cosine rule", marks: 3, calc: true, type: "num",
      q: "Here is a triangle." + COS_TRI_FIG + "Work out the value of x.<br>Give your answer correct to 3 significant figures.",
      a: 7.08, tol: 0.01, pre: "x =", unit: "cm", show: "x = 7.08 cm",
      why: "x² = 8² + 11² − 2 × 8 × 11 × cos 40° = 50.18. x = √50.18 = 7.08 cm." },
    { g: 7, topic: "Indices", marks: 2, calc: false, type: "mc",
      q: "Work out the value of (27/8)<sup>−2/3</sup><br>Give your answer as a fraction.",
      a: "4/9", w: ["9/4", "2/3", "−9/4"],
      why: "The negative power flips it: (8/27)^(2/3). Cube root gives 2/3, then square it: 4/9." },
    { g: 7, topic: "Quadratic formula", marks: 3, calc: true, type: "mc",
      q: "Solve 2x² − 5x − 4 = 0<br>Give your solutions correct to 2 decimal places.",
      a: "x = 3.14 or x = −0.64", w: ["x = 0.64 or x = −3.14", "x = 6.27 or x = −1.27", "x = 3.14 or x = 0.64"],
      why: "x = (5 ± √(25 + 32)) ÷ 4 = (5 ± √57) ÷ 4, which gives 3.14 and −0.64." },
    { g: 7, topic: "Area of a triangle (½ab sin C)", marks: 2, calc: true, type: "num",
      q: "Here is a triangle." + AREA_SIN_FIG + "Work out the area of the triangle.<br>Give your answer correct to 1 decimal place.",
      a: 20.1, tol: 0.05, unit: "cm²", show: "20.1 cm²",
      why: "Area = ½ × 7 × 10 × sin 35° = 20.1 cm²." },
    // Grade 8
    { g: 8, topic: "Algebraic fractions", marks: 3, calc: false, type: "mc",
      q: "Simplify fully<br><b>(x² − 16) ÷ (x² + x − 12)</b>",
      a: "(x − 4)/(x − 3)", w: ["(x + 4)/(x − 3)", "(x − 4)/(x + 3)", "16/(x − 12)"],
      why: "Top: (x + 4)(x − 4). Bottom: (x + 4)(x − 3). Cancel (x + 4) to get (x − 4)/(x − 3)." },
    { g: 8, topic: "Surds", marks: 2, calc: false, type: "mc",
      q: "Write (2 + √3)² in the form a + b√3, where a and b are integers.",
      a: "7 + 4√3", w: ["7 + 2√3", "4 + 3√3", "5 + 4√3"],
      why: "(2 + √3)(2 + √3) = 4 + 2√3 + 2√3 + 3 = 7 + 4√3." },
    { g: 8, topic: "Completing the square", marks: 3, calc: false, type: "mc",
      q: "By writing x² − 8x + 21 in the form (x − a)² + b, find the coordinates of the turning point T of the graph y = x² − 8x + 21" + TURNING_FIG,
      a: "(4, 5)", w: ["(−4, 5)", "(4, 21)", "(8, 21)"],
      why: "(x − 4)² = x² − 8x + 16, so x² − 8x + 21 = (x − 4)² + 5. The turning point is (4, 5)." },
    { g: 8, topic: "Composite functions", marks: 2, calc: false, type: "num",
      q: "f(x) = 3x − 2 &nbsp;&nbsp;and&nbsp;&nbsp; g(x) = x² + 1<br>Work out gf(2)",
      a: 17, tol: 0.001, show: "17",
      why: "Do f first: f(2) = 4. Then g(4) = 16 + 1 = 17." },
    { g: 8, topic: "Circle theorems", marks: 2, calc: false, type: "num",
      q: "A, B and C are points on a circle with centre O.<br>B is on the major arc AC.<br>Angle AOC = 130°" + CIRCLE_THEOREM_FIG + "Work out the size of angle ABC.",
      a: 65, tol: 0.001, unit: "°", show: "65°",
      why: "The angle at the centre is twice the angle at the circumference. 130° ÷ 2 = 65°." },
    { g: 8, topic: "Bounds", marks: 3, calc: true, type: "num",
      q: "a = 6.3 correct to 1 decimal place.<br>b = 2.4 correct to 1 decimal place.<br>Work out the upper bound of a ÷ b.<br>Give your answer correct to 3 decimal places.",
      a: 2.702, tol: 0.0006, show: "2.702",
      why: "For the biggest answer, divide the biggest a by the smallest b: 6.35 ÷ 2.35 = 2.702." },
    // Grade 9
    { g: 9, topic: "Recurring decimals", marks: 3, calc: false, type: "mc",
      q: "Write 0.1363636… (the 36 recurs) as a fraction in its simplest form.",
      a: "3/22", w: ["34/250", "15/110", "136/999"],
      why: "Let x = 0.13636… Then 100x = 13.636… Subtract: 99x = 13.5, so x = 13.5/99 = 27/198 = 3/22." },
    { g: 9, topic: "Equation of a tangent", marks: 3, calc: false, type: "mc",
      q: "The diagram shows the circle x² + y² = 20<br>The point (4, 2) lies on the circle." + TANGENT_FIG + "Find the equation of the tangent to the circle at (4, 2).",
      a: "y = −2x + 10", w: ["y = ½x", "y = 2x − 6", "y = −½x + 4"],
      why: "The radius to (4, 2) has gradient ½, so the tangent has gradient −2. y − 2 = −2(x − 4), so y = −2x + 10." },
    { g: 9, topic: "Non-linear simultaneous equations", marks: 5, calc: false, type: "mc",
      q: "Solve algebraically the simultaneous equations<br><b>y = 2x − 1<br>x² + y² = 10</b>",
      a: "x = −1, y = −3 and x = 1.8, y = 2.6", w: ["x = 1, y = 1 and x = −1.8, y = −4.6", "x = 1, y = 3 and x = 3, y = 1", "x = −1, y = −3 only"],
      why: "Substitute: x² + (2x − 1)² = 10 gives 5x² − 4x − 9 = 0, so (5x − 9)(x + 1) = 0. x = −1 or 1.8, then y = −3 or 2.6." },
    { g: 9, topic: "Algebraic proof", marks: 3, calc: false, type: "mc",
      q: "Show that (n + 3)² − (n − 1)² is always a multiple of 8 for any positive integer n.<br>Which line of working proves it?",
      a: "It simplifies to 8n + 8 = 8(n + 1)", w: ["It simplifies to 8n, which is 8 × n", "It simplifies to 2n² + 4n + 10 = 2(n² + 2n + 5)", "Try n = 1: 16 − 0 = 16, which is a multiple of 8"],
      why: "n² + 6n + 9 − (n² − 2n + 1) = 8n + 8 = 8(n + 1). Trying one value of n isn't a proof." }
  ];

  window.GRADE_CHECK_BANK = {
    Foundation: FOUNDATION_ONLY.concat(SHARED),
    Higher: SHARED.concat(HIGHER_ONLY)
  };
})();
