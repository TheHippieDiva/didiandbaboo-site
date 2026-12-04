// Big Go and Honk buttons for little hands, on top of GB Studio's player (js/script.js, loaded first), whose
// `emulator` this presses the Game Boy's A and B buttons on. Tapping the game screen is Go too.
"use strict";
(function () {
  // Each new tap is a new press, even while another finger or a palm still rests on the button: let go for a
  // few frames, then press again, so the game sees it. The game reads the buttons once a frame (1/60 s).
  function wire(els, setButton) {
    const held = new Map(); // pointerId -> element
    const set = (on) => { if (emulator) setButton.call(emulator, on); };
    const show = (el) => el.classList.toggle("pressed", [...held.values()].includes(el));
    els.forEach((el) => {
      el.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        if (held.size) {
          set(false);
          setTimeout(() => { if (held.size) set(true); }, 50);
        } else {
          set(true);
        }
        held.set(e.pointerId, el);
        show(el);
      });
      const release = (e) => {
        if (!held.delete(e.pointerId)) return;
        if (!held.size) set(false);
        show(el);
      };
      ["pointerup", "pointercancel", "pointerleave"].forEach((type) => el.addEventListener(type, release));
      el.addEventListener("contextmenu", (e) => e.preventDefault()); // a long press shouldn't open a menu
    });
  }
  wire([document.getElementById("go"), document.getElementById("screen")], Emulator.prototype.setJoypA);
  wire([document.getElementById("honk")], Emulator.prototype.setJoypB);

  // The keyboard map (gbstudio.json) turns nearly every key into a game button, and the player then blocks the
  // key's usual job. Leave shortcuts alone (Cmd/Ctrl/Alt + a key), so reload, new tab and so on still work.
  window.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) e.stopImmediatePropagation();
  }, true);
})();
