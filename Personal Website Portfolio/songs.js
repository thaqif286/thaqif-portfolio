/* songs.js: custom players for the "On repeat" songs.
   - play / pause, a seek bar, times and volume
   - only one song plays at a time, and the next one starts when a song ends
   - the record spins and the equaliser moves while a song plays
   Without this script, the browser's plain audio player is shown instead. */
(function () {
  var rows = Array.prototype.slice.call(document.querySelectorAll(".fv-song"));
  if (!rows.length) return;

  function format(seconds) {
    if (!isFinite(seconds) || seconds < 0) return "0:00";
    var m = Math.floor(seconds / 60);
    var s = Math.floor(seconds % 60);
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  function paint(range) {
    var max = Number(range.max) || 1;
    range.style.setProperty("--p", (Number(range.value) / max) * 100 + "%");
  }

  var players = rows.map(function (row) {
    var audio = row.querySelector("audio");
    var custom = row.querySelector(".fv-custom");
    if (!audio || !custom) return null;

    var title = row.querySelector("h3");
    var playBtn = custom.querySelector(".fv-play");
    var seek = custom.querySelector(".fv-seek");
    var vol = custom.querySelector(".fv-volume");
    var cur = custom.querySelector(".fv-cur");
    var dur = custom.querySelector(".fv-dur");
    var msg = row.querySelector(".fv-msg");

    // Swap the plain player for the custom one
    audio.removeAttribute("controls");
    custom.hidden = false;

    audio.volume = Number(vol.value);
    paint(seek);
    paint(vol);

    function label(playing) {
      var name = title ? title.textContent.trim() : "song";
      playBtn.setAttribute("aria-label", (playing ? "Pause " : "Play ") + name);
    }
    label(false);

    var player = { row: row, audio: audio };

    audio.addEventListener("loadedmetadata", function () {
      dur.textContent = format(audio.duration);
    });

    audio.addEventListener("timeupdate", function () {
      if (audio.duration) {
        seek.value = (audio.currentTime / audio.duration) * 1000;
        paint(seek);
      }
      cur.textContent = format(audio.currentTime);
    });

    audio.addEventListener("play", function () {
      row.classList.add("is-playing");
      label(true);
      msg.textContent = "";
    });

    audio.addEventListener("pause", function () {
      row.classList.remove("is-playing");
      label(false);
    });

    audio.addEventListener("ended", function () {
      seek.value = 0;
      paint(seek);
      cur.textContent = "0:00";

      // Carry on with the next song, if there is one
      var next = players[players.indexOf(player) + 1];
      if (next) next.audio.play().catch(function () {});
    });

    audio.addEventListener("error", function () {
      row.classList.remove("is-playing");
      label(false);
      msg.textContent =
        "This song could not load. Check that " +
        audio.getAttribute("src") +
        " is in the same folder as this page.";
    });

    playBtn.addEventListener("click", function () {
      if (audio.paused) {
        // Pause every other song first
        players.forEach(function (other) {
          if (other && other !== player) other.audio.pause();
        });
        audio.play().catch(function () {
          /* the error event shows the message */
        });
      } else {
        audio.pause();
      }
    });

    seek.addEventListener("input", function () {
      paint(seek);
      if (audio.duration) {
        audio.currentTime = (Number(seek.value) / 1000) * audio.duration;
      }
    });

    vol.addEventListener("input", function () {
      audio.volume = Number(vol.value);
      paint(vol);
    });

    return player;
  });
})();
