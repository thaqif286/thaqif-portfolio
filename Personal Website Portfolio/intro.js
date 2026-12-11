/* ==========================================================================
   intro.js  (load it at the end of <body> in Index.html)
   ========================================================================== */
(() => {
  const intro = document.getElementById("intro");
  const curtain = document.getElementById("curtain");
  const enterBtn = document.getElementById("enter");
  const fill = document.getElementById("fill");
  const pctEl = document.getElementById("pct");
  if (!intro) return; // this page has no intro

  /* SETTINGS */
  const ONCE_PER_VISIT = true; // false = show the intro every time Index.html loads
  const LOAD_TIME_MS = 3200; // how long the loading bar takes

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (ONCE_PER_VISIT) {
    try {
      if (sessionStorage.getItem("introSeen")) {
        intro.remove();
        curtain.remove();
        document.body.classList.remove("locked");
        return;
      }
    } catch (e) {}
  }

  /* ---------- split text into letters ---------- */
  function split(el) {
    const text = el.textContent.trim();
    el.setAttribute("aria-label", text);
    el.textContent = "";
    let i = 0;
    text.split(" ").forEach((w) => {
      const word = document.createElement("span");
      word.className = "word";
      word.setAttribute("aria-hidden", "true");
      [...w].forEach((c) => {
        const ch = document.createElement("span");
        ch.className = "ch";
        const inner = document.createElement("i");
        inner.textContent = c;
        inner.style.setProperty("--i", i++);
        ch.appendChild(inner);
        word.appendChild(ch);
      });
      el.appendChild(word);
      el.appendChild(document.createTextNode(" "));
    });
  }
  split(document.getElementById("welcome"));
  split(document.getElementById("title"));
  const letters = [...document.querySelectorAll("#title .ch")].map((el) => ({
    el,
    cx: 0,
    cy: 0,
  }));

  /* ---------- interactive dot background ---------- */
  const cv = document.getElementById("bg");
  const ctx = cv.getContext("2d");
  const GAP = 36;
  let W,
    H,
    dpr,
    dots = [],
    running = true;
  const mouse = { x: -9999, y: -9999 };
  const ripples = [];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = innerWidth;
    H = innerHeight;
    cv.width = W * dpr;
    cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dots = [];
    for (let y = GAP / 2; y < H + GAP; y += GAP)
      for (let x = GAP / 2; x < W + GAP; x += GAP)
        dots.push({ bx: x, by: y, x, y, vx: 0, vy: 0 });
    measure();
  }

  function addRipple(x, y, s = 4) {
    ripples.push({ x, y, r: 0, s });
  }

  function frame(now) {
    if (!running) return;
    const t = now / 1000;
    ctx.clearRect(0, 0, W, H);

    if (mouse.x > -999) {
      const g = ctx.createRadialGradient(
        mouse.x,
        mouse.y,
        0,
        mouse.x,
        mouse.y,
        280,
      );
      g.addColorStop(0, "rgba(255,210,63,.22)");
      g.addColorStop(1, "rgba(255,210,63,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }

    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      r.r += 10;
      r.s *= 0.985;
      if (r.r > Math.hypot(W, H)) ripples.splice(i, 1);
    }

    for (const d of dots) {
      // gentle ambient wave + spring back to home
      const tx = d.bx + Math.sin(t * 1.2 + d.by * 0.02) * 3;
      const ty = d.by + Math.cos(t * 1.2 + d.bx * 0.02) * 3;
      let fx = (tx - d.x) * 0.06,
        fy = (ty - d.y) * 0.06;

      // cursor pushes dots away
      const dx = d.x - mouse.x,
        dy = d.y - mouse.y,
        dist = Math.hypot(dx, dy);
      if (dist < 150 && dist > 0.1) {
        const f = Math.pow(1 - dist / 150, 2) * 4;
        fx += (dx / dist) * f;
        fy += (dy / dist) * f;
      }

      // click ripples travel outward
      for (const r of ripples) {
        const rx = d.bx - r.x,
          ry = d.by - r.y,
          rd = Math.hypot(rx, ry) || 1;
        const diff = Math.abs(rd - r.r);
        if (diff < 60) {
          const f = (1 - diff / 60) * r.s;
          fx += (rx / rd) * f;
          fy += (ry / rd) * f;
        }
      }

      d.vx = (d.vx + fx) * 0.82;
      d.vy = (d.vy + fy) * 0.82;
      d.x += d.vx;
      d.y += d.vy;

      const disp = Math.hypot(d.x - d.bx, d.y - d.by);
      const k = Math.min(disp / 24, 1);
      const size = 1.6 + k * 2.4;
      // white at rest -> yellow when pushed
      const gg = Math.round(255 - 45 * k),
        bb = Math.round(255 - 192 * k);
      ctx.fillStyle = `rgba(255,${gg},${bb},${0.28 + k * 0.7})`;
      ctx.beginPath();
      ctx.arc(d.x, d.y, size, 0, 6.2832);
      ctx.fill();
    }
    requestAnimationFrame(frame);
  }

  /* ---------- big name reacts to cursor ---------- */
  let measured = false;
  function measure() {
    letters.forEach((L) => {
      const r = L.el.getBoundingClientRect();
      L.cx = r.left + r.width / 2;
      L.cy = r.top + r.height / 2;
    });
    measured = true;
  }
  function resetLetters() {
    letters.forEach((L) => {
      L.el.style.transform = "";
      L.el.style.setProperty("--t", 0);
    });
  }

  intro.addEventListener("pointermove", (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    if (!measured || !intro.classList.contains("ready")) return;
    letters.forEach((L) => {
      const dx = L.cx - e.clientX,
        dy = L.cy - e.clientY,
        d = Math.hypot(dx, dy) || 1;
      const t = Math.max(0, 1 - d / 190);
      const push = t * 26;
      L.el.style.transform = `translate(${(dx / d) * push}px, ${(dy / d) * push}px) scale(${1 + t * 0.25}) rotate(${(dx / d) * t * 8}deg)`;
      L.el.style.setProperty("--t", t.toFixed(2));
    });
  });
  intro.addEventListener("pointerleave", () => {
    mouse.x = mouse.y = -9999;
    resetLetters();
  });
  intro.addEventListener("pointerdown", (e) => addRipple(e.clientX, e.clientY));

  /* ---------- loading sequence ---------- */
  const DURATION = reduce ? 400 : LOAD_TIME_MS;
  let loaded = document.readyState === "complete";
  addEventListener("load", () => {
    loaded = true;
  });
  const start = performance.now();
  let isReady = false;

  function tick(now) {
    let p = Math.min((now - start) / DURATION, 1);
    p = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; // ease in-out
    if (!loaded) p = Math.min(p, 0.92); // wait for the real page load
    fill.style.transform = `scaleX(${p})`;
    pctEl.textContent = Math.round(p * 100) + "%";
    if (p >= 1) return showReady();
    requestAnimationFrame(tick);
  }

  function showReady() {
    isReady = true;
    intro.classList.add("ready");
    addRipple(innerWidth / 2, innerHeight / 2, 5);
    setTimeout(
      () => {
        measure();
        enterBtn.focus({ preventScroll: true });
      },
      reduce ? 50 : 1800,
    );
  }

  /* ---------- enter the site ---------- */
  let entered = false;
  function enter() {
    if (entered || !isReady) return;
    entered = true;
    try {
      sessionStorage.setItem("introSeen", "1");
    } catch (e) {}
    curtain.classList.add("in");
    setTimeout(() => {
      running = false;
      intro.remove();
      document.body.classList.remove("locked");
      curtain.classList.add("out");
    }, 850);
    setTimeout(() => curtain.remove(), 1800);
  }
  enterBtn.addEventListener("click", enter);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter") enter();
  });

  addEventListener("resize", resize);
  resize();
  addRipple(innerWidth / 2, innerHeight / 2, 3);
  requestAnimationFrame(frame);
  requestAnimationFrame(tick);
})();
