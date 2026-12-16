(() => {
  const files = {
    intro: "../play at the first website screen where the thugwanabls logo is displayed.mp3",
    enter: "../play when the enter button is clicked, syopping the previous audio.mp3",
    gender: "../crop to the first 5 seconds thrn put to repeat which should play at the gender selection.mp3",
    hover: "../play when mouse is on the gender if men or woman. the part tht they enlarge, this sound should play.mp3"
  };
  const segments = location.pathname.split("/").filter(Boolean).map(x => x.toLowerCase());
  const last = segments[segments.length - 1] || "";
  // GitHub Pages can expose the entrance as /folder, /folder/, or /folder/index.html.
  const page = (!last || last === "thugwannabe-opay-payment") ? "index.html" : last;
  if (page !== "index.html" && page !== "gender.html") return;

  const STORE_KEY = "tw-sound-enabled";
  let enabled = true;
  try { enabled = localStorage.getItem(STORE_KEY) !== "off"; } catch (_) {}
  let stagePlayer = null;
  let hoverPlayer = null;
  let stage = page === "index.html" ? "intro" : "gender";
  let ambientWasPlaying = false;
  let autoplayBlocked = false;

  const makeAudio = (key, loop = false) => {
    const a = new Audio(encodeURI(files[key]));
    a.preload = "auto";
    a.loop = loop;
    a.volume = 0.72;
    return a;
  };
  const safePlay = a => {
    if (!enabled || !a) return Promise.resolve(false);
    return a.play().then(() => {
      if (a === stagePlayer) { autoplayBlocked = false; paintButton(); }
      return true;
    }).catch(() => {
      if (a === stagePlayer) { autoplayBlocked = true; paintButton(); }
      return false;
    });
  };
  const stopOne = a => {
    if (!a) return;
    a.pause();
    try { a.currentTime = 0; } catch (_) {}
  };
  const stopAll = () => {
    stopOne(stagePlayer);
    stopOne(hoverPlayer);
    stagePlayer = hoverPlayer = null;
    ambientWasPlaying = false;
  };
  const playStage = key => {
    stopAll();
    stage = key;
    if (!enabled) return null;
    stagePlayer = makeAudio(key, key === "gender" ? false : false);
    if (key === "gender") {
      stagePlayer.addEventListener("timeupdate", () => {
        if (stagePlayer && stagePlayer.currentTime >= 5) {
          stagePlayer.currentTime = 0;
          if (enabled && stagePlayer.paused && !hoverPlayer) safePlay(stagePlayer);
        }
      });
    }
    safePlay(stagePlayer);
    return stagePlayer;
  };
  const soundButton = document.createElement("button");
  soundButton.type = "button";
  soundButton.id = "twSoundToggle";
  soundButton.setAttribute("aria-label", enabled ? "Turn sound off" : "Turn sound on");
  Object.assign(soundButton.style, {
    position:"fixed", top:"22px", right:"22px", zIndex:"2147483647", display:"block", visibility:"visible", opacity:"1",
    padding:"12px 15px", border:"1px solid rgba(255,255,255,.65)", borderRadius:"2px",
    background:"#111", color:"#fff", font:"11px Helvetica,Arial,sans-serif",
    letterSpacing:".18em", cursor:"pointer", backdropFilter:"blur(8px)"
  });
  const paintButton = () => {
    soundButton.textContent = !enabled ? "SOUND OFF" : (autoplayBlocked && stagePlayer && stagePlayer.paused ? "TAP FOR SOUND" : "SOUND ON");
    soundButton.setAttribute("aria-label", !enabled ? "Turn sound on" : (autoplayBlocked ? "Tap to start sound" : "Turn sound off"));
  };
  paintButton();
  document.body.appendChild(soundButton);
  soundButton.addEventListener("click", () => {
    if (enabled && stagePlayer && stagePlayer.paused) {
      safePlay(stagePlayer);
      return;
    }
    enabled = !enabled;
    try { localStorage.setItem(STORE_KEY, enabled ? "on" : "off"); } catch (_) {}
    paintButton();
    if (!enabled) stopAll();
    else playStage(stage);
  });

  if (page === "index.html") {
    playStage("intro");
    // If mobile autoplay is blocked, unlock the intro on the first non-ENTER tap.
    document.addEventListener("pointerdown", event => {
      if (!enabled || event.target.closest("#enter") || event.target.closest("#twSoundToggle")) return;
      if (stagePlayer && stagePlayer.paused) safePlay(stagePlayer);
    }, { passive:true });
    window.TWAudio = {
      enter() {
        stopAll();
        stage = "enter";
        if (!enabled) return null;
        stagePlayer = makeAudio("enter", false);
        safePlay(stagePlayer);
        return stagePlayer;
      },
      stop: stopAll
    };
  }

  if (page === "gender.html") {
    const ambient = playStage("gender");
    let panels = document.querySelectorAll(".genderPanel");
    panels.forEach(panel => {
      panel.addEventListener("pointerenter", () => {
        if (!enabled) return;
        if (stagePlayer && !stagePlayer.paused) {
          ambientWasPlaying = true;
          stagePlayer.pause();
        }
        stopOne(hoverPlayer);
        hoverPlayer = makeAudio("hover", false);
        safePlay(hoverPlayer);
      });
      panel.addEventListener("pointerleave", () => {
        stopOne(hoverPlayer);
        hoverPlayer = null;
        if (enabled && ambientWasPlaying && stagePlayer) safePlay(stagePlayer);
        ambientWasPlaying = false;
      });
    });
    window.TWAudio = {
      select() { stopAll(); },
      stop: stopAll
    };
    // Retry blocked autoplay on the first genuine interaction with the page.
    document.addEventListener("pointerdown", () => {
      if (enabled && stagePlayer && stagePlayer.paused && !hoverPlayer) safePlay(stagePlayer);
    }, { once:true, passive:true });
  }
})();