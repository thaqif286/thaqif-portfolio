(() => {
  const DURATION = 650; // must match the clip-path transition in transition.css
  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const root = document.documentElement;

  // ---------- Overlay ----------
  const overlay = document.createElement("div");
  overlay.className = "pt-overlay";
  overlay.setAttribute("aria-hidden", "true");
  overlay.innerHTML = '<span class="pt-label"></span>';
  document.body.appendChild(overlay);
  const label = overlay.querySelector(".pt-label");

  const setOrigin = (x, y) => {
    overlay.style.setProperty("--pt-x", `${x}px`);
    overlay.style.setProperty("--pt-y", `${y}px`);
  };

  // ---------- Which links get the transition ----------
  const isInternal = (link) => {
    const url = link.getAttribute("href");
    return !(
      !url ||
      url.startsWith("#") ||
      url.startsWith("//") ||
      /^[a-z][a-z0-9+.-]*:/i.test(url) || // http:, https:, mailto:, tel:, etc.
      link.target === "_blank" ||
      link.hasAttribute("download") ||
      link.hasAttribute("data-no-transition")
    );
  };

  // ---------- ENTER: new page loads covered, then the circle shrinks away ----------
  const pending = sessionStorage.getItem("pt-label");
  sessionStorage.removeItem("pt-label");

  if (pending !== null && !reduceMotion) {
    label.textContent = pending;
    setOrigin(window.innerWidth / 2, window.innerHeight / 2);
    overlay.classList.add("no-anim", "is-active");
    root.classList.remove("pt-entering");
    void overlay.offsetWidth; // force layout so the start state sticks
    overlay.classList.remove("no-anim");
    setTimeout(() => overlay.classList.remove("is-active"), 200);
  } else {
    root.classList.remove("pt-entering");
  }

  // ---------- LEAVE: circle grows from where the visitor clicked ----------
  document.addEventListener("click", (e) => {
    const link = e.target.closest("a");
    if (!link || !isInternal(link)) return;
    // Let ctrl/cmd/shift-click open new tabs normally
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey
    )
      return;

    e.preventDefault();
    const destination = link.href;

    if (reduceMotion) {
      window.location.href = destination;
      return;
    }

    // Keyboard "clicks" report 0,0 — use the link's centre instead
    let x = e.clientX;
    let y = e.clientY;
    if (!x && !y) {
      const r = link.getBoundingClientRect();
      x = r.left + r.width / 2;
      y = r.top + r.height / 2;
    }

    const text = link.dataset.transitionLabel ?? link.textContent.trim();
    label.textContent = text;
    setOrigin(x, y);
    overlay.classList.add("is-active");
    sessionStorage.setItem("pt-label", text);

    setTimeout(() => (window.location.href = destination), DURATION);
  });

  // ---------- Prefetch on hover so the next page arrives fast ----------
  const prefetched = new Set();
  document.addEventListener("pointerover", (e) => {
    const link = e.target.closest("a");
    if (!link || !isInternal(link) || prefetched.has(link.href)) return;
    prefetched.add(link.href);
    const hint = document.createElement("link");
    hint.rel = "prefetch";
    hint.href = link.href;
    document.head.appendChild(hint);
  });

  // ---------- Magnetic links (opt-in with data-magnetic) ----------
  if (!reduceMotion && window.matchMedia("(hover: hover)").matches) {
    document.querySelectorAll("[data-magnetic]").forEach((el) => {
      const strength = parseFloat(el.dataset.magnetic) || 0.3;
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        el.style.transform = `translate(${dx * strength}px, ${dy * strength}px)`;
      });
      el.addEventListener("pointerleave", () => (el.style.transform = ""));
    });
  }

  // ---------- Back/forward cache: don't come back to a covered page ----------
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) {
      root.classList.remove("pt-entering");
      overlay.classList.remove("is-active");
    }
  });
})();
