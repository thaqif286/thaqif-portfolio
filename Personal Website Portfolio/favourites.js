/* favourites.js: the interactive Arsenal section.
   1. "Goal!" button (confetti, chant and a goals-cheered counter)
   2. Tabs (the club, my player, best night)
   3. "Replay the goals" for Arsenal 3-0 Real Madrid
   Without this script the page still works: the panels are all visible
   and the score shows the final result. */
(function () {
  var reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  /* ---------- 1. Goal button ---------- */
  var scarf = document.querySelector(".fv-scarf");
  var goalBtn = document.querySelector(".fv-goal");
  var countEl = document.querySelector(".fv-cheer-count");
  var chantEl = document.querySelector(".fv-chant");
  var KEY = "thaqif-goals-cheered";
  var cheered = 0;

  try {
    cheered = parseInt(localStorage.getItem(KEY), 10) || 0;
  } catch (e) {}
  if (countEl) countEl.textContent = cheered;

  var chants = [
    "Come on you Gunners!",
    "Goal!",
    "North London is red!",
    "Rice from a free-kick!",
    "Victoria Concordia Crescit!",
  ];

  var COLOURS = ["#ef0107", "#ffffff", "#9c824a", "#063672"];
  var live = 0;
  var MAX = 70;

  function confetti(x, y, amount) {
    if (reduceMotion) amount = 0;

    for (var i = 0; i < amount; i++) {
      if (live >= MAX) return;
      live++;

      var el = document.createElement("span");
      el.className = "fv-particle";
      el.setAttribute("aria-hidden", "true");
      el.style.left = x + "px";
      el.style.top = y + "px";

      if (i % 7 === 0) {
        el.textContent = "\u26BD";
        el.style.fontSize = "24px";
      } else {
        var size = 7 + Math.random() * 7;
        el.className += " is-bit";
        el.style.width = size + "px";
        el.style.height = size * 1.5 + "px";
        el.style.backgroundColor = COLOURS[i % COLOURS.length];
      }

      document.body.appendChild(el);

      var dx = (Math.random() - 0.5) * 360;
      var up = 120 + Math.random() * 180;
      var down = 60 + Math.random() * 120;
      var spin = (Math.random() - 0.5) * 900;

      var anim = el.animate(
        [
          { transform: "translate(0, 0) rotate(0deg)", opacity: 1 },
          {
            transform:
              "translate(" +
              dx * 0.6 +
              "px, -" +
              up +
              "px) rotate(" +
              spin * 0.5 +
              "deg)",
            opacity: 1,
            offset: 0.45,
          },
          {
            transform:
              "translate(" + dx + "px, " + down + "px) rotate(" + spin + "deg)",
            opacity: 0,
          },
        ],
        {
          duration: 1300 + Math.random() * 700,
          easing: "cubic-bezier(0.2, 0.6, 0.4, 1)",
        },
      );

      anim.onfinish = (function (node) {
        return function () {
          node.remove();
          live--;
        };
      })(el);
    }
  }

  var cheerTimer;
  if (goalBtn) {
    goalBtn.addEventListener("click", function () {
      cheered++;
      countEl.textContent = cheered;
      try {
        localStorage.setItem(KEY, String(cheered));
      } catch (e) {}

      chantEl.textContent = chants[Math.floor(Math.random() * chants.length)];

      scarf.classList.add("is-cheering");
      clearTimeout(cheerTimer);
      cheerTimer = setTimeout(function () {
        scarf.classList.remove("is-cheering");
      }, 2400);

      var r = goalBtn.getBoundingClientRect();
      confetti(r.left + r.width / 2, r.top + r.height / 2, 34);
    });
  }

  /* ---------- 3. Replay the goals ---------- */
  var night = document.getElementById("fvp-night");
  var raf = null;
  var played = false;

  var homeScore, fill, clock, goals, replayBtn;

  if (night) {
    homeScore = night.querySelector("[data-score='home']");
    fill = night.querySelector(".fv-fill");
    clock = night.querySelector(".fv-clock");
    goals = Array.prototype.slice.call(night.querySelectorAll(".fv-goals li"));
    replayBtn = night.querySelector(".fv-replay");
    if (replayBtn) replayBtn.hidden = false;
  }

  function showFinal() {
    cancelAnimationFrame(raf);
    homeScore.textContent = String(goals.length);
    fill.style.width = "100%";
    clock.textContent = "Full time";
    goals.forEach(function (li) {
      li.classList.remove("is-pending");
    });
  }

  function replay() {
    if (!night) return;
    played = true;

    if (reduceMotion) {
      showFinal();
      return;
    }

    cancelAnimationFrame(raf);
    var DURATION = 6500;
    var start = null;
    var scored = 0;

    homeScore.textContent = "0";
    fill.style.width = "0%";
    clock.textContent = "0'";
    goals.forEach(function (li) {
      li.classList.add("is-pending");
    });

    function tick(now) {
      if (start === null) start = now;
      var p = Math.min((now - start) / DURATION, 1);
      var minute = p * 90;

      fill.style.width = p * 100 + "%";
      clock.textContent = Math.floor(minute) + "'";

      while (
        scored < goals.length &&
        minute >= Number(goals[scored].getAttribute("data-min"))
      ) {
        goals[scored].classList.remove("is-pending");
        scored++;
        homeScore.textContent = String(scored);
        homeScore.classList.remove("is-flash");
        void homeScore.offsetWidth;
        homeScore.classList.add("is-flash");
      }

      if (p < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        clock.textContent = "Full time";
      }
    }

    raf = requestAnimationFrame(tick);
  }

  if (replayBtn) replayBtn.addEventListener("click", replay);

  /* ---------- 2. Tabs ---------- */
  var tablist = document.querySelector(".fv-tabs");
  if (!tablist) return;

  var tabs = Array.prototype.slice.call(tablist.querySelectorAll(".fv-tab"));
  var panels = tabs.map(function (tab) {
    return document.getElementById(tab.getAttribute("aria-controls"));
  });

  tablist.hidden = false;

  function select(index, moveFocus) {
    tabs.forEach(function (tab, i) {
      var active = i === index;
      tab.setAttribute("aria-selected", active ? "true" : "false");
      tab.tabIndex = active ? 0 : -1;
      panels[i].hidden = !active;
      panels[i].classList.remove("is-opening");
    });

    void panels[index].offsetWidth;
    panels[index].classList.add("is-opening");

    if (moveFocus) tabs[index].focus();

    // The first time the "best night" tab opens, the match plays by itself
    if (panels[index] === night && !played) replay();
  }

  tabs.forEach(function (tab, i) {
    tab.addEventListener("click", function () {
      select(i, false);
    });

    tab.addEventListener("keydown", function (e) {
      var next = null;
      if (e.key === "ArrowRight") next = (i + 1) % tabs.length;
      if (e.key === "ArrowLeft") next = (i - 1 + tabs.length) % tabs.length;
      if (e.key === "Home") next = 0;
      if (e.key === "End") next = tabs.length - 1;
      if (next !== null) {
        e.preventDefault();
        select(next, true);
      }
    });
  });

  select(0, false);
})();
