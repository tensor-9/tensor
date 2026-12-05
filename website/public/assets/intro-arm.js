// Arms the page-load entrance before the first paint. The splash is shown only
// when this browser will actually animate the page in, and a failed animation
// layer can never leave the page held: the class is dropped again on a timer.
// Loaded synchronously, ahead of the stylesheet, so nothing flashes.
(function () {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // The entrance belongs to the first visit of a session; a reload replays it,
  // matching how the reference site treats its opening.
  try {
    var entry = performance.getEntriesByType("navigation")[0];
    if (entry !== undefined && entry.type === "reload") {
      window.sessionStorage.removeItem("tensor-home-entrance");
    } else if (window.sessionStorage.getItem("tensor-home-entrance") === "1") {
      return;
    }
  } catch (error) {
    // Storage can be unavailable; the entrance still plays.
  }

  var root = document.documentElement;
  root.classList.add("mo-intro");
  // Only covers a motion layer that never starts; the intro clears this once
  // its first frame is on screen.
  window.moIntroFailsafe = window.setTimeout(function () {
    root.classList.remove("mo-intro", "mo-boot-off");
  }, 3000);
})();
