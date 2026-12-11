/* Hero motion: floating catalogue cards, divider tabs and punch holes
   drift up behind the hero. They move away from the cursor, and a click
   scatters them. */
(() => {
  const hero = document.querySelector(".hero");
  if (!hero) return;

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  // ---------- Canvas ----------
  const canvas = document.createElement("canvas");
  canvas.className = "hero-canvas";
  canvas.setAttribute("aria-hidden", "true");
  hero.prepend(canvas);
  const ctx = canvas.getContext("2d");

  const css = getComputedStyle(document.documentElement);
  const tabColors = [
    "--tab-sun",
    "--tab-coral",
    "--tab-mint",
    "--tab-lilac",
  ].map((name) => css.getPropertyValue(name).trim() || "#ffd23f");

  const rand = (min, max) => min + Math.random() * (max - min);
  let width = 0;
  let height = 0;
  let items = [];

  const pointer = { x: 0, y: 0, active: false };
  const parallax = { x: 0, y: 0 }; // smoothed

  function makeItem() {
    const roll = Math.random();
    const kind = roll < 0.45 ? "card" : roll < 0.8 ? "tab" : "hole";
    const size =
      kind === "card"
        ? rand(60, 120)
        : kind === "tab"
          ? rand(22, 40)
          : rand(8, 14);
    return {
      kind,
      size,
      x: rand(0, width),
      y: rand(0, height),
      vx: rand(-0.15, 0.15),
      vy: rand(-0.3, -0.06), // slow upward drift
      angle: rand(-0.4, 0.4),
      spin: 0,
      baseSpin: rand(-0.002, 0.002),
      depth: rand(0.4, 1), // closer items move more
      ox: 0, // offset from being pushed
      oy: 0,
      pvx: 0,
      pvy: 0,
      color: tabColors[Math.floor(Math.random() * tabColors.length)],
    };
  }

  function resize() {
    const rect = hero.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = Math.min(42, Math.round((width * height) / 24000));
    items = Array.from({ length: count }, makeItem);
    if (reduceMotion) draw(); // one still frame
  }

  function roundedRect(x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
    else ctx.rect(x, y, w, h);
  }

  function update() {
    // Ease the parallax toward the pointer
    const targetX = pointer.active ? (pointer.x - width / 2) * -0.03 : 0;
    const targetY = pointer.active ? (pointer.y - height / 2) * -0.03 : 0;
    parallax.x += (targetX - parallax.x) * 0.05;
    parallax.y += (targetY - parallax.y) * 0.05;

    for (const it of items) {
      it.x += it.vx * it.depth;
      it.y += it.vy * it.depth;
      it.spin += (it.baseSpin - it.spin) * 0.03; // settle after a scatter
      it.angle += it.spin;

      // Wrap around the edges
      const margin = it.size * 1.5;
      if (it.y < -margin) {
        it.y = height + margin;
        it.x = rand(0, width);
      }
      if (it.x < -margin) it.x = width + margin;
      if (it.x > width + margin) it.x = -margin;

      // Move away from the cursor
      if (pointer.active) {
        const dx = it.x + it.ox - pointer.x;
        const dy = it.y + it.oy - pointer.y;
        const dist = Math.hypot(dx, dy);
        const radius = 160;
        if (dist < radius && dist > 0.01) {
          const force = (1 - dist / radius) * 1.1 * it.depth;
          it.pvx += (dx / dist) * force;
          it.pvy += (dy / dist) * force;
        }
      }

      // Spring back to the drift path
      it.pvx = (it.pvx - it.ox * 0.02) * 0.88;
      it.pvy = (it.pvy - it.oy * 0.02) * 0.88;
      it.ox += it.pvx;
      it.oy += it.pvy;
    }
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);

    for (const it of items) {
      ctx.save();
      ctx.translate(
        it.x + it.ox + parallax.x * it.depth,
        it.y + it.oy + parallax.y * it.depth,
      );
      ctx.rotate(it.angle);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "#ffffff";

      if (it.kind === "card") {
        const w = it.size;
        const h = it.size * 0.62;

        // Card outline, ruled lines and punch hole
        ctx.globalAlpha = 0.05 + 0.15 * it.depth;
        roundedRect(-w / 2, -h / 2, w, h, 4);
        ctx.stroke();

        ctx.beginPath();
        for (let i = 1; i <= 3; i++) {
          const ly = -h / 2 + (h * i) / 4.5;
          ctx.moveTo(-w / 2 + 8, ly);
          ctx.lineTo(w / 2 - 8 - (i === 1 ? w * 0.3 : 0), ly);
        }
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, h / 2 - 7, 3, 0, Math.PI * 2);
        ctx.stroke();

        // Coloured divider tab on top
        ctx.globalAlpha = 0.35 * it.depth;
        ctx.fillStyle = it.color;
        roundedRect(-w / 2, -h / 2 - 7, w * 0.35, 7, [3, 3, 0, 0]);
        ctx.fill();
      } else if (it.kind === "tab") {
        ctx.globalAlpha = 0.28 * it.depth;
        ctx.fillStyle = it.color;
        roundedRect(-it.size / 2, -it.size / 4, it.size, it.size / 2, 3);
        ctx.fill();
      } else {
        ctx.globalAlpha = 0.25 * it.depth;
        ctx.beginPath();
        ctx.arc(0, 0, it.size / 2, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  // ---------- Animation loop (only while the hero is on screen) ----------
  let running = false;
  let frame = 0;

  function loop() {
    update();
    draw();
    frame = requestAnimationFrame(loop);
  }

  function start() {
    if (running || reduceMotion) return;
    running = true;
    frame = requestAnimationFrame(loop);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(frame);
  }

  new IntersectionObserver(([entry]) =>
    entry.isIntersecting ? start() : stop(),
  ).observe(hero);
  document.addEventListener("visibilitychange", () =>
    document.hidden ? stop() : start(),
  );
  new ResizeObserver(resize).observe(hero);

  // ---------- Pointer ----------
  hero.addEventListener("pointermove", (e) => {
    const rect = hero.getBoundingClientRect();
    pointer.x = e.clientX - rect.left;
    pointer.y = e.clientY - rect.top;
    pointer.active = true;
  });

  hero.addEventListener("pointerleave", () => (pointer.active = false));

  // Click on empty space scatters nearby cards
  hero.addEventListener("pointerdown", (e) => {
    if (e.target.closest("a, button")) return;
    const rect = hero.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;

    for (const it of items) {
      const dx = it.x + it.ox - cx;
      const dy = it.y + it.oy - cy;
      const dist = Math.hypot(dx, dy);
      if (dist < 280 && dist > 0.01) {
        const force = (1 - dist / 280) * 14 * it.depth;
        it.pvx += (dx / dist) * force;
        it.pvy += (dy / dist) * force;
        it.spin += rand(-0.02, 0.02);
      }
    }
  });
})();
