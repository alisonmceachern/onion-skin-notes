// Onion Skin Notes: everything inside the notes window.
(() => {
  const api = window.osn;
  const $ = (id) => document.getElementById(id);
  const MOD = api.platform === "darwin" ? "Option" : "Alt";
  const store = {
    get(k, d) { try { const v = localStorage.getItem("osn." + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem("osn." + k, JSON.stringify(v)); } catch {} },
  };

  /* ---------- Status line ---------- */
  let statusTimer;
  function say(text, keep) {
    $("status").textContent = text;
    clearTimeout(statusTimer);
    if (text && !keep) statusTimer = setTimeout(() => { $("status").textContent = ""; }, 4500);
  }

  /* ---------- Notes and appearance ---------- */
  const notes = $("notes");
  const look = { film: store.get("film", 30), ink: store.get("ink", 92), size: store.get("size", 24),
    // 0 = dark film with light text, 1 = white film with dark text, 2 = yellow film with dark text.
    theme: store.get("theme", store.get("darkInk", false) ? 1 : 0) };
  const THEMES = ["Dark", "White", "Yellow"];
  function applyLook() {
    const root = document.documentElement.style;
    root.setProperty("--film", look.film / 100);
    root.setProperty("--ink", look.ink / 100);
    root.setProperty("--size", look.size);
    document.body.classList.toggle("theme-white", look.theme === 1);
    document.body.classList.toggle("theme-yellow", look.theme === 2);
    $("tone").textContent = "Colour: " + THEMES[look.theme];
    $("film").value = look.film;
    $("ink").value = look.ink;
  }
  function setLook(key, value) { look[key] = value; store.set(key, value); applyLook(); }
  notes.value = store.get("notes", "");
  notes.addEventListener("input", () => store.set("notes", notes.value));
  $("film").addEventListener("input", (e) => setLook("film", +e.target.value));
  $("ink").addEventListener("input", (e) => setLook("ink", +e.target.value));
  $("smaller").onclick = () => setLook("size", Math.max(12, look.size - 2));
  $("bigger").onclick = () => setLook("size", Math.min(56, look.size + 2));
  $("tone").onclick = () => setLook("theme", (look.theme + 1) % THEMES.length);
  applyLook();

  /* ---------- Scrolling and Play ---------- */
  const page = (dir) => notes.scrollBy({ top: dir * notes.clientHeight * 0.6, behavior: "smooth" });
  let speed = store.get("speed", 30), playTimer = 0, playPos = 0, playLast = 0;
  $("speed").value = speed;
  $("speed").addEventListener("input", (e) => { speed = +e.target.value; store.set("speed", speed); });
  function setPlaying(on) {
    clearInterval(playTimer);
    playTimer = 0;
    const end = () => notes.scrollHeight - notes.clientHeight;
    if (on && end() <= 0) { on = false; say("The notes fit in the window, so there is nothing to scroll."); }
    if (on) {
      if (notes.scrollTop >= end() - 1) notes.scrollTop = 0;
      playPos = notes.scrollTop;
      playLast = performance.now();
      playTimer = setInterval(() => {
        const now = performance.now(), dt = now - playLast;
        playLast = now;
        if (Math.abs(notes.scrollTop - playPos) > 2) playPos = notes.scrollTop;
        playPos += speed * dt / 1000;
        notes.scrollTop = playPos;
        if (notes.scrollTop >= end() - 1) setPlaying(false);
      }, 16);
    }
    $("play").textContent = playTimer ? "Pause" : "Play";
    $("play").setAttribute("aria-pressed", String(!!playTimer));
    report();
  }
  $("play").onclick = () => setPlaying(!playTimer);
  $("up").onclick = () => page(-1);
  $("down").onclick = () => page(1);
  $("top").onclick = () => { notes.scrollTop = 0; };

  /* ---------- Click-through ---------- */
  let clickThrough = false, ignoring = false;
  function report() { api.reportState({ clickThrough, playing: !!playTimer }); }
  function setIgnore(on) {
    if (on === ignoring) return;
    ignoring = on;
    api.setIgnore(on);
  }
  const overBar = (e) => e.target instanceof Element && !!e.target.closest("#bar");
  function setClickThrough(on, fromBar) {
    clickThrough = on;
    document.body.classList.toggle("ct", on);
    $("through").setAttribute("aria-pressed", String(on));
    if (on) notes.blur();
    notes.readOnly = on;
    // From the bar the pointer is on the bar, so wait for it to move off. From a shortcut, pass clicks through now.
    if (!on) setIgnore(false);
    else if (!fromBar) setIgnore(true);
    say(on ? "Click-through is on. Hold " + MOD + " to scroll the notes with the mouse. " + MOD + "+Shift+T turns it off." : "Click-through is off.");
    report();
  }
  // While click-through is on, the notes ignore the mouse but the bar still works.
  // Holding Option (Alt on Windows) hands the mouse back to the notes, so the wheel scrolls them.
  document.addEventListener("mousemove", (e) => {
    if (clickThrough) setIgnore(!(e.altKey || overBar(e)));
  });
  document.addEventListener("wheel", (e) => {
    if (clickThrough && !e.altKey && !overBar(e)) setIgnore(true);
  }, { passive: true });
  document.addEventListener("mouseleave", () => { if (clickThrough) setIgnore(true); });
  $("through").onclick = () => setClickThrough(!clickThrough, true);

  /* ---------- Window buttons ---------- */
  let sizeIndex = store.get("sizeIndex", 0);
  if (sizeIndex) api.setSize(sizeIndex);
  $("size").onclick = () => {
    sizeIndex = (sizeIndex + 1) % 4;
    store.set("sizeIndex", sizeIndex);
    api.setSize(sizeIndex);
  };
  $("camera").onclick = () => api.underCamera();
  $("hide").onclick = () => api.toggleVisible();
  $("quit").onclick = () => api.quit();

  // Windows can keep a window out of screen captures. macOS 15 and later cannot, so the button stays hidden there.
  if (api.platform === "win32") {
    let protect = store.get("protect", false);
    const applyProtect = () => {
      api.setProtect(protect);
      $("protect").setAttribute("aria-pressed", String(protect));
    };
    $("protect").hidden = false;
    $("protect").onclick = () => {
      protect = !protect;
      store.set("protect", protect);
      applyProtect();
      say(protect ? "The notes are hidden from screen shares and recordings." : "The notes can appear in screen shares and recordings.");
    };
    applyProtect();
  }

  /* ---------- Labels that name the right key for this computer ---------- */
  $("up").title = "Scroll up (" + MOD + "+Shift+K)";
  $("down").title = "Scroll down (" + MOD + "+Shift+J)";
  $("play").title = "Scroll the notes automatically (" + MOD + "+Shift+P)";
  $("through").title = "Let clicks pass through the notes to whatever is underneath (" + MOD + "+Shift+T)";
  $("hide").title = "Hide the notes (" + MOD + "+Shift+H brings them back)";

  /* ---------- Shortcuts and menu bar item ---------- */
  api.onCommand((cmd, data) => {
    if (cmd === "through") setClickThrough(!clickThrough);
    else if (cmd === "play") setPlaying(!playTimer);
    else if (cmd === "down") page(1);
    else if (cmd === "up") page(-1);
    else if (cmd === "missed" && Array.isArray(data)) {
      say("These shortcuts are taken by another app: " + data.join(", ").replaceAll("Alt", MOD), true);
    }
  });
  report();
})();
