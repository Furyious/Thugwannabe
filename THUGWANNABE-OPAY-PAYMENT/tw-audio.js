(() => {
  const files = {
    intro: "../play at the first website screen where the thugwanabls logo is displayed.mp3",
    enter: "../play when the enter button is clicked, syopping the previous audio.mp3",
    gender: "../crop to the first 5 seconds thrn put to repeat which should play at the gender selection.mp3",
    hover: "../play when mouse is on the gender if men or woman. the part tht they enlarge, this sound should play.mp3"
  };
  const page = location.pathname.split("/").pop().toLowerCase();
  if (page !== "index.html" && page !== "gender.html") return;

  let current = null;
  const audio = (key, loop = false) => {
    const player = new Audio(encodeURI(files[key]));
    player.preload = "auto";
    player.loop = loop;
    player.volume = 0.72;
    return player;
  };
  const stop = () => {
    if (!current) return;
    current.pause();
    current.currentTime = 0;
    current = null;
  };
  const play = (key, loop = false) => {
    stop();
    current = audio(key, loop);
    const active = current;
    active.play().catch(() => {
      // Autoplay can be blocked by browser policy; the next user gesture retries.
    });
    return active;
  };

  if (page === "index.html") {
    const intro = play("intro", true);
    window.TWAudio = {
      enter() {
        if (intro && current === intro) stop();
        return play("enter", false);
      },
      stop
    };
    // Retry intro on the first non-ENTER gesture if autoplay was blocked.
    document.addEventListener("pointerdown", (event) => {
      if (event.target.closest("#enter")) return;
      if (!current) play("intro", true);
    }, { once: true, passive: true });
  }

  if (page === "gender.html") {
    const ambient = play("gender", false);
    // Repeat only the first five seconds, as requested in the uploaded filename.
    ambient.addEventListener("timeupdate", () => {
      if (ambient.currentTime >= 5) ambient.currentTime = 0;
    });
    let hoverPlayer = null;
    document.querySelectorAll(".genderPanel").forEach(panel => {
      panel.addEventListener("pointerenter", () => {
        // A panel interaction is a user gesture, so retry blocked ambient autoplay here.
        if (ambient.paused) ambient.play().catch(() => {});
        if (hoverPlayer) {
          hoverPlayer.pause();
          hoverPlayer.currentTime = 0;
        }
        hoverPlayer = audio("hover", false);
        hoverPlayer.play().catch(() => {});
      });
      panel.addEventListener("pointerleave", () => {
        if (hoverPlayer) {
          hoverPlayer.pause();
          hoverPlayer.currentTime = 0;
          hoverPlayer = null;
        }
      });
    });
    window.TWAudio = {
      select() {
        if (hoverPlayer) {
          hoverPlayer.pause();
          hoverPlayer.currentTime = 0;
          hoverPlayer = null;
        }
        stop();
      },
      stop
    };
  }
})();