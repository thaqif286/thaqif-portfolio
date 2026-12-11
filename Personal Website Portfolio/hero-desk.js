/* Hero desk: the photo and note cards can be picked up and moved around.
   "Put them back" returns every card to where it started. */
(() => {
  const hero = document.querySelector(".hero");
  const desk = hero && hero.querySelector(".desk");
  if (!desk) return;

  const cards = [...desk.querySelectorAll(".desk-card")];
  const resetButton = hero.querySelector(".desk-reset");
  const wideScreen = window.matchMedia("(min-width: 901px)");
  let topZ = 10;

  // ---------- Deal the cards after the intro screen closes ----------
  const body = document.body;
  if (body.classList.contains("locked")) {
    hero.classList.add("is-waiting");
    const reveal = () => {
      hero.classList.remove("is-waiting");
      observer.disconnect();
    };
    const observer = new MutationObserver(() => {
      if (!body.classList.contains("locked")) reveal();
    });
    observer.observe(body, { attributes: true, attributeFilter: ["class"] });
    setTimeout(reveal, 15000); // safety net
  }

  // ---------- Dragging ----------
  const getOffset = (card) => ({
    x: parseFloat(card.style.getPropertyValue("--dx")) || 0,
    y: parseFloat(card.style.getPropertyValue("--dy")) || 0,
  });

  const setOffset = (card, x, y) => {
    card.style.setProperty("--dx", `${x}px`);
    card.style.setProperty("--dy", `${y}px`);
  };

  cards.forEach((card) => {
    let start = null;

    card.addEventListener("pointerdown", (e) => {
      if (!wideScreen.matches || e.button !== 0) return;
      if (e.target.closest("a, button")) return;

      e.preventDefault();
      desk.classList.remove("is-returning");
      card.setPointerCapture(e.pointerId);

      const offset = getOffset(card);
      const cardRect = card.getBoundingClientRect();
      start = {
        pointerX: e.clientX,
        pointerY: e.clientY,
        x: offset.x,
        y: offset.y,
        // where the card would be with no drag offset
        homeLeft: cardRect.left - offset.x,
        homeTop: cardRect.top - offset.y,
        width: cardRect.width,
        height: cardRect.height,
      };

      card.style.zIndex = ++topZ;
      card.classList.add("is-dragging");
    });

    card.addEventListener("pointermove", (e) => {
      if (!start) return;
      const area = hero.getBoundingClientRect();

      let x = start.x + e.clientX - start.pointerX;
      let y = start.y + e.clientY - start.pointerY;

      // Keep at least half of the card inside the hero
      const minX = area.left - start.width / 2 - start.homeLeft;
      const maxX = area.right - start.width / 2 - start.homeLeft;
      const minY = area.top - start.homeTop;
      const maxY = area.bottom - start.height / 2 - start.homeTop;
      x = Math.min(maxX, Math.max(minX, x));
      y = Math.min(maxY, Math.max(minY, y));

      setOffset(card, x, y);
    });

    const drop = () => {
      if (!start) return;
      start = null;
      card.classList.remove("is-dragging");
      hero.classList.add("has-moved");
    };

    card.addEventListener("pointerup", drop);
    card.addEventListener("pointercancel", drop);
  });

  // ---------- Put them back ----------
  const resetCards = () => {
    desk.classList.add("is-returning");
    cards.forEach((card) => setOffset(card, 0, 0));
    hero.classList.remove("has-moved");
  };

  if (resetButton) resetButton.addEventListener("click", resetCards);

  // Small screens stack the cards, so clear any drag offsets there
  wideScreen.addEventListener("change", (e) => {
    if (!e.matches) cards.forEach((card) => setOffset(card, 0, 0));
  });
})();
