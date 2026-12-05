// Arms the page-load intro before the first paint. The hero and header start
// hidden only when this browser will actually animate them in, and a failed
// animation layer can never leave the page hidden: the class is dropped again
// on a timer. Loaded synchronously, ahead of the stylesheet, so nothing flashes.
(function () {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  try {
    var referrer = document.referrer ? new URL(document.referrer) : null;
    // An in-site navigation already gets the page-transition curtain.
    if (referrer !== null && referrer.origin === window.location.origin) return;
  } catch (error) {
    // An unparsable referrer is treated as a fresh visit.
  }

  var root = document.documentElement;
  root.classList.add("mo-intro");
  // Only covers a motion layer that never starts; the intro clears this once
  // its first frame is on screen.
  window.moIntroFailsafe = window.setTimeout(function () {
    root.classList.remove("mo-intro", "mo-boot-off");
  }, 3000);
})();
