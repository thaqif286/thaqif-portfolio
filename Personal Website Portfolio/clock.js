/* ==========================================================================
   clock.js
   Shows the live time and date in the hero (index.html).
   Uses the visitor's own device time and updates every second.
   ========================================================================== */
(function () {
  var timeEl = document.getElementById("clock-time");
  var dateEl = document.getElementById("clock-date");

  if (!timeEl || !dateEl) return;

  var timeFormat = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  var dateFormat = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  function tick() {
    var now = new Date();
    timeEl.textContent = timeFormat.format(now).toUpperCase();
    dateEl.textContent = dateFormat.format(now);
  }

  tick();
  setInterval(tick, 1000);
})();
