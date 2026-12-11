/* skills.js: reactions and likes for the Skills page.

   Everything is saved in the visitor's own browser (localStorage), so the
   numbers on the dock show what THIS visitor has sent. To collect reactions
   from everyone, the counts would need a small backend or a service such as
   Firebase or Supabase. */
(function () {
  var STORAGE_KEY = "thaqif-praise";
  var MAX_PARTICLES = 60;
  var reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  /* ---------- Saved state ---------- */
  var state = { counts: {}, liked: {} };

  try {
    var saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && typeof saved === "object") {
      state.counts = saved.counts || {};
      state.liked = saved.liked || {};
    }
  } catch (e) {}

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {}
  }

  function total() {
    var sum = 0;
    for (var key in state.counts) sum += Number(state.counts[key]) || 0;
    return sum;
  }

  /* ---------- Flying emoji ---------- */
  var live = 0;

  function burst(x, y, emoji, amount) {
    if (reduceMotion) amount = 1;

    for (var i = 0; i < amount; i++) {
      if (live >= MAX_PARTICLES) return;
      live++;

      var el = document.createElement("span");
      el.className = "sk-particle";
      el.textContent = emoji;
      el.setAttribute("aria-hidden", "true");
      el.style.left = x + "px";
      el.style.top = y + "px";
      el.style.fontSize = 20 + Math.random() * 16 + "px";
      document.body.appendChild(el);

      var drift = (Math.random() - 0.5) * 160;
      var rise = reduceMotion ? 0 : 140 + Math.random() * 140;
      var spin = (Math.random() - 0.5) * 90;
      var anim = el.animate(
        [
          {
            transform: "translate(-50%, -50%) scale(0.4) rotate(0deg)",
            opacity: 1,
          },
          {
            transform:
              "translate(calc(-50% + " +
              drift * 0.6 +
              "px), calc(-50% - " +
              rise * 0.6 +
              "px)) scale(1.15) rotate(" +
              spin * 0.6 +
              "deg)",
            opacity: 1,
            offset: 0.6,
          },
          {
            transform:
              "translate(calc(-50% + " +
              drift +
              "px), calc(-50% - " +
              rise +
              "px)) scale(0.9) rotate(" +
              spin +
              "deg)",
            opacity: 0,
          },
        ],
        {
          duration: reduceMotion ? 600 : 900 + Math.random() * 500,
          delay: i * 40,
          easing: "cubic-bezier(0.2, 0.7, 0.3, 1)",
          fill: "backwards",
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

  function centreOf(element) {
    var r = element.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  /* ---------- Thank-you message ---------- */
  var toast = document.querySelector(".sk-toast");
  var toastTimer;

  var messages = {
    1: "Thank you!",
    5: "You're too kind.",
    10: "Okay, now I'm blushing.",
    25: "You're officially my biggest fan.",
    50: "Please go and treat yourself to a drink.",
  };

  function say(text) {
    if (!toast) return;
    toast.textContent = text;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove("is-visible");
    }, 2600);
  }

  /* ---------- The dock ---------- */
  var tip = document.getElementById("sk-tip");
  var reactButtons = document.querySelectorAll(".sk-react");

  function hideTip() {
    if (tip) tip.hidden = true;
  }

  // The hint goes away by itself after a while
  setTimeout(hideTip, 9000);

  function showCount(button) {
    var emoji = button.getAttribute("data-emoji");
    var n = state.counts[emoji] || 0;
    button.setAttribute("data-count", String(n));
    button.querySelector(".sk-count").textContent = n;
  }

  Array.prototype.forEach.call(reactButtons, function (button) {
    var emoji = button.getAttribute("data-emoji");
    showCount(button);

    button.addEventListener("click", function () {
      hideTip();

      state.counts[emoji] = (state.counts[emoji] || 0) + 1;
      save();
      showCount(button);

      var countEl = button.querySelector(".sk-count");
      countEl.classList.remove("is-popping");
      void countEl.offsetWidth;
      countEl.classList.add("is-popping");

      var c = centreOf(button);
      burst(c.x, c.y, emoji, 6);

      var line = messages[total()];
      if (line) say(line);
    });
  });

  /* ---------- Like buttons on the cards ---------- */
  var likeButtons = document.querySelectorAll(".sk-like");

  function paintLike(button, liked) {
    button.setAttribute("aria-pressed", liked ? "true" : "false");
    button.querySelector(".sk-like-icon").textContent = liked ? "❤️" : "🤍";
    button.querySelector(".sk-like-text").textContent = liked
      ? "Thank you!"
      : "Nice one";
  }

  Array.prototype.forEach.call(likeButtons, function (button) {
    var skill = button.getAttribute("data-skill");
    paintLike(button, !!state.liked[skill]);

    button.addEventListener("click", function () {
      var liked = !state.liked[skill];
      state.liked[skill] = liked;
      save();
      paintLike(button, liked);

      if (liked) {
        var c = centreOf(button.querySelector(".sk-like-icon"));
        burst(c.x, c.y, "❤️", 7);
      }
    });
  });
})();
