// One big Sound on / Sound off button for the games, and sound that actually plays on iPhones and iPads.
// Load this BEFORE a game's own scripts: it keeps a list of every AudioContext the page makes.
// - iPhone/iPad: the side Silent switch mutes browser game sound unless the page asks for "playback" audio.
//   We ask (navigator.audioSession), and on older iOS we play a silent clip once, which does the same.
// - Browsers only let sound start from a tap, so every tap wakes the sound back up.
// - The button remembers its choice on this device (no data leaves it).
// Add data-nobutton to the script tag on pages that already have their own sound button.
"use strict";
(function () {
  const KEY = "dnb-sound";
  let on = localStorage.getItem(KEY) !== "off";
  const ctxs = [];
  const Real = window.AudioContext || window.webkitAudioContext;
  if (Real) {
    const realResume = Real.prototype.resume;
    // While sound is off, a game asking to resume stays quiet.
    Real.prototype.resume = function () { return on ? realResume.call(this) : Promise.resolve(); };
    const Tracked = function (...args) { const c = new Real(...args); ctxs.push(c); return c; };
    Tracked.prototype = Real.prototype;
    window.AudioContext = Tracked;
    if (window.webkitAudioContext) window.webkitAudioContext = Tracked;
  }

  // A tiny silent WAV (0.1 s), played once from a tap, puts older iOS into "playback" mode.
  function silentWav() {
    const n = 4410, b = new ArrayBuffer(44 + n * 2), v = new DataView(b);
    const s = (o, t) => [...t].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
    s(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); s(8, "WAVEfmt "); v.setUint32(16, 16, true);
    v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 44100, true); v.setUint32(28, 88200, true);
    v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, "data"); v.setUint32(40, n * 2, true);
    return URL.createObjectURL(new Blob([b], { type: "audio/wav" }));
  }
  let kicked = false;
  function wake() {
    if (!on) return;
    try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) {}
    if (!kicked) {
      kicked = true;
      try { const a = document.createElement("audio"); a.src = silentWav(); a.setAttribute("playsinline", ""); a.play().catch(() => { kicked = false; }); } catch (e) {}
    }
    ctxs.forEach((c) => { if (c.state !== "running" && c.state !== "closed") c.resume(); });
    document.querySelectorAll("audio,video").forEach((m) => { m.muted = false; });
  }
  ["pointerdown", "touchend", "keydown", "click"].forEach((t) => window.addEventListener(t, wake, true));

  function apply() {
    if (on) wake();
    else {
      ctxs.forEach((c) => { if (c.state === "running") c.suspend(); });
      document.querySelectorAll("audio,video").forEach((m) => { m.muted = true; });
    }
    if (btn) {
      btn.textContent = on ? "🔊" : "🔇";
      btn.setAttribute("aria-label", on ? "Sound is on. Tap to turn it off." : "Sound is off. Tap to turn it on.");
      btn.setAttribute("aria-pressed", String(!on));
      btn.classList.toggle("off", !on);
    }
  }

  let btn = null;
  const me = document.currentScript;
  if (!(me && me.hasAttribute("data-nobutton"))) {
    const css = document.createElement("style");
    css.textContent = "#dnb-sound{position:fixed;top:72px;right:12px;z-index:9999;width:60px;height:60px;border-radius:50%;" +
      "border:4px solid #fff;background:#ffb703;font-size:30px;line-height:1;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.3);" +
      "touch-action:manipulation;-webkit-tap-highlight-color:transparent;padding:0}" +
      "#dnb-sound.off{background:#cfcfcf}#dnb-sound:active{transform:scale(.92)}" +
      "nav #dnb-sound{position:static;width:48px;height:48px;font-size:24px;border-width:3px;margin-left:auto;margin-right:10px;flex:none;box-shadow:none}";
    document.head.appendChild(css);
    btn = document.createElement("button");
    btn.id = "dnb-sound";
    btn.type = "button";
    // pointerdown so it reacts on the first touch; stop it here so the game doesn't also see the tap.
    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault(); e.stopPropagation();
      on = !on; localStorage.setItem(KEY, on ? "on" : "off"); apply();
    });
    btn.addEventListener("click", (e) => e.stopPropagation());
    // In the top bar, just left of "Back", when the page has one; otherwise it floats top right.
    const add = () => {
      const nav = document.querySelector("nav");
      const back = nav && [...nav.querySelectorAll("a")].pop();
      if (back && back.parentNode === nav) nav.insertBefore(btn, back); else document.body.appendChild(btn);
      apply();
    };
    if (document.body) add(); else document.addEventListener("DOMContentLoaded", add);
  }
  window.DnbSound = { isOn: () => on };
})();
