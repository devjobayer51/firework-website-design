/* main.js — name reveal, stats count-up, color themes, interactions. */
(function () {
  "use strict";

  var THEMES = [
    { id: "golden-ember",  name: "Golden Ember",  hues: [16, 30, 44, 54] },
    { id: "royal-violet",  name: "Royal Violet",  hues: [262, 282, 310, 335] },
    { id: "ocean-aurora",  name: "Ocean Aurora",  hues: [158, 182, 200, 220] },
    { id: "crimson-rose",  name: "Crimson Rose",  hues: [332, 348, 358, 8] },
    { id: "emerald-night", name: "Emerald Night", hues: [128, 150, 84, 52] }
  ];
  var themeIndex = 0;

  var stage = document.getElementById("stage");
  var canvas = document.getElementById("fireworksCanvas");
  var nameEl = document.getElementById("personName");
  var themeNameEl = document.getElementById("themeName");
  var changeColorBtn = document.getElementById("changeColorBtn");
  var celebrateBtn = document.getElementById("celebrateBtn");

  var engine = new window.FireworksEngine(canvas, { hues: THEMES[0].hues });

  /* Split the name into letters for the fiery reveal. Words stay
     intact so the full name wraps cleanly on small phones. */
  function buildName() {
    var text = nameEl.getAttribute("aria-label");
    nameEl.textContent = "";
    var letterIndex = 0;
    text.split(" ").forEach(function (word, wordPos, words) {
      var wordSpan = document.createElement("span");
      wordSpan.className = "word";
      wordSpan.style.whiteSpace = "nowrap";
      word.split("").forEach(function (ch) {
        var span = document.createElement("span");
        span.className = "letter";
        span.textContent = ch;
        span.style.setProperty("--i", letterIndex++);
        wordSpan.appendChild(span);
      });
      nameEl.appendChild(wordSpan);
      if (wordPos < words.length - 1) {
        nameEl.appendChild(document.createTextNode(" "));
      }
    });
  }

  function countUp(el, target, duration) {
    var start = null;
    function step(now) {
      if (!start) start = now;
      var progress = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = String(Math.round(target * eased));
      if (progress < 1) requestAnimationFrame(step);
      else el.textContent = String(target);
    }
    requestAnimationFrame(step);
  }

  function runStats() {
    document.querySelectorAll(".count").forEach(function (el) {
      countUp(el, parseInt(el.getAttribute("data-count"), 10), 1800);
    });
  }

  function celebrate() {
    buildName();
    runStats();
    var w = engine.width, h = engine.height;
    /* Opening burst behind the name, then rockets rise and spread. */
    setTimeout(function () { engine.burstAt(w * 0.5, h * 0.26); }, 350);
    setTimeout(function () { engine.burstAt(w * 0.22, h * 0.2); }, 650);
    setTimeout(function () { engine.burstAt(w * 0.78, h * 0.2); }, 850);
    engine.volley(6, 0.85);
  }

  function applyTheme(index, announceWithFireworks) {
    themeIndex = ((index % THEMES.length) + THEMES.length) % THEMES.length;
    var theme = THEMES[themeIndex];
    document.body.setAttribute("data-theme", theme.id);
    themeNameEl.textContent = theme.name;
    engine.setHues(theme.hues);
    if (announceWithFireworks) {
      engine.burstAt(engine.width * 0.5, engine.height * 0.24);
      engine.volley(5, 0.9);
    }
  }

  changeColorBtn.addEventListener("click", function () {
    applyTheme(themeIndex + 1, true);
  });

  celebrateBtn.addEventListener("click", celebrate);

  /* Click / tap anywhere in the sky: a rocket rises from below and
     bursts at that exact point. Buttons keep their own behavior. */
  stage.addEventListener("pointerdown", function (event) {
    if (event.target.closest("button, .card")) return;
    var rect = canvas.getBoundingClientRect();
    engine.launch(event.clientX - rect.left, event.clientY - rect.top);
  });

  document.addEventListener("keydown", function (event) {
    if (event.target.closest && event.target.closest("button")) return;
    if (event.key === "c" || event.key === "C") applyTheme(themeIndex + 1, true);
    if (event.key === " ") { event.preventDefault(); engine.launch(); }
  });

  engine.start(1150); /* a gentle automatic launch keeps the sky alive */
  celebrate();
})();
