// Decorative motion for the website: card tilt with a cursor sheen and
// scroll reveals. Everything here is decoration: it is skipped for
// reduced-motion preferences and coarse pointers, and every effect is
// built on top of the existing colour tokens so light, dark and RTL
// pages stay in sync. The cursor, headline reveals, hero field and
// entrance wipe live in motion.js.

const TILT_SELECTOR = ".home-case-card, .workflow-figure, .flywheel-diagram";
const REVEAL_SELECTOR =
  ".home-case-card, .guide-entry, .article-section, .workflow-figure";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = window.matchMedia("(pointer: fine)");

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function initializeTilt() {
  if (!finePointer.matches) return;

  const elements = Array.from(document.querySelectorAll(TILT_SELECTOR));
  if (elements.length === 0) return;

  const states = new Map();
  elements.forEach((element) => {
    element.classList.add("has-tilt");
    states.set(element, { targetX: 0, targetY: 0, x: 0, y: 0 });
  });

  let frame = 0;

  const render = () => {
    let settled = true;
    states.forEach((state, element) => {
      state.x += (state.targetX - state.x) * 0.16;
      state.y += (state.targetY - state.y) * 0.16;
      element.style.setProperty(
        "--tilt-x",
        `${(-state.y * 2.6).toFixed(2)}deg`,
      );
      element.style.setProperty("--tilt-y", `${(state.x * 2.6).toFixed(2)}deg`);
      if (
        Math.abs(state.targetX - state.x) + Math.abs(state.targetY - state.y) >
        0.002
      ) {
        settled = false;
      }
    });
    frame = settled ? 0 : window.requestAnimationFrame(render);
  };

  const schedule = () => {
    if (frame === 0) frame = window.requestAnimationFrame(render);
  };

  // Tracked so a move that is not near any card, and follows another such
  // move, can return without touching every card's custom properties.
  let hovered = null;

  document.addEventListener(
    "pointermove",
    (event) => {
      const target =
        event.target instanceof Element
          ? event.target.closest(TILT_SELECTOR)
          : null;
      if (target === null && hovered === null) return;
      hovered = target;

      states.forEach((state, element) => {
        if (element !== target) {
          if (
            state.targetX === 0 &&
            state.targetY === 0 &&
            !element.classList.contains("is-tilting")
          ) {
            return;
          }
          state.targetX = 0;
          state.targetY = 0;
          element.classList.remove("is-tilting");
          return;
        }
        const rect = element.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        const offsetX = (event.clientX - rect.left) / rect.width;
        const offsetY = (event.clientY - rect.top) / rect.height;
        state.targetX = clamp(offsetX - 0.5, -0.5, 0.5) * 2;
        state.targetY = clamp(offsetY - 0.5, -0.5, 0.5) * 2;
        element.style.setProperty("--spot-x", `${(offsetX * 100).toFixed(1)}%`);
        element.style.setProperty("--spot-y", `${(offsetY * 100).toFixed(1)}%`);
        element.classList.add("is-tilting");
      });

      schedule();
    },
    { passive: true },
  );

  document.addEventListener("pointerleave", () => {
    if (hovered === null) return;
    hovered = null;
    states.forEach((state, element) => {
      state.targetX = 0;
      state.targetY = 0;
      element.classList.remove("is-tilting");
    });
    schedule();
  });
}

function initializeReveals() {
  if (typeof IntersectionObserver !== "function") return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const element = entry.target;
        element.classList.add("is-visible");
        observer.unobserve(element);
        // Drop the reveal classes once the transition ends so they cannot
        // override the hover tilt transform later on.
        window.setTimeout(() => {
          element.classList.remove("reveal", "is-visible");
          element.style.removeProperty("--reveal-delay");
        }, 1000);
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
  );

  document.querySelectorAll(REVEAL_SELECTOR).forEach((element) => {
    // Only hide what is still below the fold, so a slow observer never blanks
    // content the reader is already looking at.
    if (element.getBoundingClientRect().top < window.innerHeight * 0.9) return;
    const siblings = element.parentElement
      ? Array.from(element.parentElement.children)
      : [];
    const order = siblings.indexOf(element);
    if (order > 0) {
      element.style.setProperty("--reveal-delay", `${(order % 4) * 70}ms`);
    }
    element.classList.add("reveal");
    observer.observe(element);
  });
}

function initializeScene() {
  if (reduceMotion.matches) return;

  initializeTilt();
  initializeReveals();

  reduceMotion.addEventListener("change", (event) => {
    if (!event.matches) return;
    document
      .querySelectorAll(".reveal, .has-tilt, .is-tilting")
      .forEach((element) => {
        element.classList.remove("reveal", "is-visible", "is-tilting");
        element.style.removeProperty("--tilt-x");
        element.style.removeProperty("--tilt-y");
      });
  });
}

initializeScene();
