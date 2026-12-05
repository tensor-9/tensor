// Motion layer: a difference-blend cursor, word reveals for headlines, the
// dithered hero field, a dot-grid opening, labels that decode on hover,
// a scroll-reactive ticker and a reading-progress hairline. Everything is decoration:
// nothing here is required to read a page, every effect is skipped for
// reduced-motion preferences, and touch devices keep their own cursor.

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const finePointer = window.matchMedia("(pointer: fine)");

function ready(callback) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", callback, { once: true });
  } else {
    callback();
  }
}

/* Cursor ---------------------------------------------------------------- */

function initializeCursor() {
  if (!finePointer.matches) return;

  const ring = document.createElement("div");
  ring.className = "mo-cursor mo-cursor-ring";
  ring.setAttribute("aria-hidden", "true");
  const dot = document.createElement("div");
  dot.className = "mo-cursor mo-cursor-dot";
  dot.setAttribute("aria-hidden", "true");
  const label = document.createElement("div");
  label.className = "mo-cursor-label";
  label.setAttribute("aria-hidden", "true");
  document.body.append(ring, dot, label);

  const state = { x: -100, y: -100, ringX: -100, ringY: -100, visible: false };
  let frame = 0;

  const render = () => {
    state.ringX += (state.x - state.ringX) * 0.22;
    state.ringY += (state.y - state.ringY) * 0.22;
    ring.style.transform = `translate3d(${state.ringX}px, ${state.ringY}px, 0) translate(-50%, -50%)`;
    dot.style.transform = `translate3d(${state.x}px, ${state.y}px, 0) translate(-50%, -50%)`;
    label.style.transform = `translate3d(${state.ringX + 26}px, ${state.ringY + 20}px, 0)`;
    const settled =
      Math.abs(state.x - state.ringX) + Math.abs(state.y - state.ringY) < 0.2;
    frame = settled ? 0 : window.requestAnimationFrame(render);
  };

  const schedule = () => {
    if (frame === 0) frame = window.requestAnimationFrame(render);
  };

  const show = () => {
    if (state.visible) return;
    state.visible = true;
    document.documentElement.classList.add("mo-has-cursor");
    ring.classList.add("is-visible");
    dot.classList.add("is-visible");
  };

  window.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType !== "mouse") return;
      show();
      state.x = event.clientX;
      state.y = event.clientY;
      schedule();
    },
    { passive: true },
  );

  document.addEventListener("pointerleave", () => {
    ring.classList.remove("is-visible");
    dot.classList.remove("is-visible");
    label.classList.remove("is-visible");
  });

  const setLabel = (text) => {
    if (text) {
      label.textContent = text;
      label.classList.add("is-visible");
      ring.classList.add("is-active");
    } else {
      label.classList.remove("is-visible");
      ring.classList.remove("is-active");
    }
  };

  // Elements that change the cursor into a label, mirroring the reference
  // site's "view" affordance over cards and links.
  const targets = [
    { selector: ".cp-read, .cp-card, .cp-tile, .cp-btn", text: "View" },
    { selector: ".agent-card__cover", text: "Open" },
    { selector: ".cp-ticker", text: "Scroll" },
  ];

  document.addEventListener("pointerover", (event) => {
    const hit = targets.find((target) => event.target.closest(target.selector));
    setLabel(hit ? hit.text : "");
  });
  document.addEventListener("pointerout", (event) => {
    if (event.relatedTarget === null) setLabel("");
  });
}

/* Headline reveals ------------------------------------------------------ */

function initializeTextReveals() {
  // The intro already owns the hero's lines and lede; splitting its words as
  // well would animate the same text twice.
  const introOwnsHero =
    window.gsap !== undefined &&
    document.documentElement.classList.contains("mo-intro");
  const elements = [
    ...document.querySelectorAll(
      ".cp-hero h1, .cp-sec-head h2, .cp-cta h2, .cp-hero .cp-lede",
    ),
  ].filter(
    (element) => !(introOwnsHero && element.closest(".cp-hero") !== null),
  );
  if (elements.length === 0 || typeof IntersectionObserver !== "function") {
    return;
  }

  // Wrap each word so it can rise out of its own box. Text nodes are walked
  // rather than innerHTML, so inline spans and <br> survive untouched.
  const wrapWords = (node, words) => {
    [...node.childNodes].forEach((child) => {
      if (child.nodeType === Node.TEXT_NODE) {
        const parts = child.textContent.split(/(\s+)/);
        if (!parts.some((part) => part.trim() !== "")) return;
        const fragment = document.createDocumentFragment();
        parts.forEach((part) => {
          if (part.trim() === "") {
            fragment.append(document.createTextNode(part));
            return;
          }
          const outer = document.createElement("span");
          outer.className = "mo-w";
          const inner = document.createElement("span");
          inner.className = "mo-i";
          inner.textContent = part;
          outer.append(inner);
          words.push(inner);
          fragment.append(outer);
        });
        child.replaceWith(fragment);
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        wrapWords(child, words);
      }
    });
  };

  elements.forEach((element) => {
    const words = [];
    wrapWords(element, words);
    if (words.length === 0) return;
    words.forEach((word, index) => {
      word.style.setProperty(
        "--mo-delay",
        `${Math.min(index, 18) * (element.matches(".cp-lede") ? 12 : 42)}ms`,
      );
    });
    element.classList.add("mo-split");

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          element.classList.add("mo-in", "mo-animating");
          observer.unobserve(element);
          window.setTimeout(() => {
            element.classList.remove("mo-animating");
          }, 1600);
        });
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.15 },
    );
    observer.observe(element);
  });
}

/* Dithered hero field --------------------------------------------------- */

function initializeDitherHero() {
  const hero = document.querySelector(".cp-hero");
  if (hero === null) return;

  const canvas = document.createElement("canvas");
  canvas.className = "mo-dither";
  canvas.setAttribute("aria-hidden", "true");
  hero.prepend(canvas);

  const context = canvas.getContext("2d", { alpha: true });
  if (context === null) {
    canvas.remove();
    return;
  }

  const CELL = 4;
  const BAYER = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5],
  ];
  let columns = 0;
  let rows = 0;
  let buffer = null;
  let pixels = null;
  let xPhase = null;
  let yPhase = null;
  let wavePhase = null;
  let ridgePhase = null;
  let thresholds = null;
  let columnTerm = null;
  let rowTerm = null;
  let frame = 0;
  let active = false;
  let visible = false;
  let lastPaint = 0;

  const isDark = () => document.documentElement.dataset.theme !== "light";

  const resize = () => {
    const rect = hero.getBoundingClientRect();
    columns = Math.max(1, Math.ceil(rect.width / CELL));
    rows = Math.max(1, Math.ceil(rect.height / CELL));
    canvas.width = columns;
    canvas.height = rows;
    buffer = context.createImageData(columns, rows);
    pixels = new Uint32Array(buffer.data.buffer);

    // Everything that depends on the cell position but not on the clock is
    // resolved once here, so a frame only evaluates the two sines that move
    // with time. The tables stay in double precision, so the lit cells match
    // the per-frame arithmetic exactly.
    xPhase = new Float64Array(columns);
    yPhase = new Float64Array(rows);
    wavePhase = new Float64Array(columns * rows);
    ridgePhase = new Float64Array(columns * rows);
    thresholds = new Float64Array(columns * rows);
    columnTerm = new Float64Array(columns);
    rowTerm = new Float64Array(rows);
    for (let x = 0; x < columns; x += 1) xPhase[x] = (x / columns) * 9;
    for (let y = 0; y < rows; y += 1) {
      const ny = y / rows;
      yPhase[y] = ny * 13;
      for (let x = 0; x < columns; x += 1) {
        const nx = x / columns;
        const index = y * columns + x;
        wavePhase[index] = (nx + ny) * 6;
        ridgePhase[index] = Math.hypot(nx - 0.62, ny - 0.34) * 22;
        thresholds[index] = ((BAYER[y % 4][x % 4] + 0.5) / 16) * 0.92 + 0.04;
      }
    }
  };

  const paint = (time) => {
    if (!active || !visible) {
      frame = 0;
      return;
    }
    if (time - lastPaint < 1000 / 24) {
      frame = window.requestAnimationFrame(paint);
      return;
    }
    lastPaint = time;

    const t = time / 4200;
    const dark = isDark();
    const tone = dark ? 255 : 12;
    const rowT = t * 0.8;
    const waveT = t * 0.55;
    const ridgeT = t * 1.6;

    // One 32-bit store writes a whole pixel, and the two sines per cell are
    // all that is left to evaluate. The words carry the tone in both cases,
    // so the buffer stays byte-for-byte what the per-channel writes produced.
    const word = new Uint32Array(1);
    const channels = new Uint8Array(word.buffer);
    channels[0] = tone;
    channels[1] = tone;
    channels[2] = tone;
    channels[3] = dark ? 46 : 34;
    const litWord = word[0];
    channels[3] = 0;
    const unlitWord = word[0];

    for (let x = 0; x < columns; x += 1) {
      columnTerm[x] = Math.sin(xPhase[x] + t) * 0.5;
    }
    for (let y = 0; y < rows; y += 1) {
      rowTerm[y] = Math.sin(yPhase[y] - rowT) * 0.35;
    }

    for (let y = 0; y < rows; y += 1) {
      const row = y * columns;
      const rowValue = rowTerm[y];
      for (let x = 0; x < columns; x += 1) {
        const index = row + x;
        // Three slow waves plus a broadening ridge: enough structure to read
        // as a plasma, cheap enough to run on a laptop.
        const value =
          columnTerm[x] +
          rowValue +
          Math.sin(wavePhase[index] + waveT) * 0.3 +
          Math.sin(ridgePhase[index] - ridgeT) * 0.45;
        pixels[index] =
          value * 0.5 + 0.5 > thresholds[index] ? litWord : unlitWord;
      }
    }
    context.putImageData(buffer, 0, 0);
    frame = window.requestAnimationFrame(paint);
  };

  const start = () => {
    if (active || !visible || reduceMotion.matches) return;
    active = true;
    frame = window.requestAnimationFrame(paint);
  };

  const stop = () => {
    active = false;
    if (frame !== 0) window.cancelAnimationFrame(frame);
    frame = 0;
  };

  resize();
  const observer = new IntersectionObserver(
    (entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      if (visible) start();
      else stop();
    },
    { threshold: 0 },
  );
  observer.observe(hero);

  let resizeFrame = 0;
  window.addEventListener(
    "resize",
    () => {
      if (resizeFrame !== 0) return;
      resizeFrame = window.requestAnimationFrame(() => {
        resizeFrame = 0;
        resize();
        if (active) paint(performance.now());
      });
    },
    { passive: true },
  );

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") start();
    else stop();
  });
  window.addEventListener("website-theme-change", () => {
    resize();
    if (active) paint(performance.now());
  });
}

/* Entrance -------------------------------------------------------------- */

// The opening is drawn from the page's own grid: a dot field resolves the
// wordmark, then breaks apart cell by cell while the header, headline and
// ticker rise in behind it. The page is composed underneath the whole time and
// only opacity and transforms animate, so nothing is a loading screen and
// nothing shifts.
function initializeEntrance() {
  // Only the landing page opens on the intro, and only when intro-arm.js armed
  // it before the first paint: inner pages arrive straight away.
  if (document.querySelector(".cp-hero") === null) return;
  if (!document.documentElement.classList.contains("mo-intro")) return;

  const release = () => document.documentElement.classList.remove("mo-intro");
  const gsap = window.gsap;
  if (gsap === undefined || reduceMotion.matches) {
    release();
    return;
  }

  const panel = document.createElement("div");
  panel.className = "mo-intro";
  panel.setAttribute("aria-hidden", "true");
  panel.innerHTML =
    '<canvas class="mo-intro-grid"></canvas>' +
    '<div class="mo-intro-frame"></div>';
  document.body.append(panel);

  const canvas = panel.querySelector(".mo-intro-grid");
  const frame = panel.querySelector(".mo-intro-frame");
  const context = canvas.getContext("2d");
  if (context === null) {
    panel.remove();
    release();
    return;
  }

  const root = window.getComputedStyle(document.documentElement);
  const page = root.getPropertyValue("--page").trim() || "#ffffff";
  const ink = root.getPropertyValue("--ink").trim() || "#08090a";
  const line = root.getPropertyValue("--line").trim() || "#e6e7eb";

  // The name supplies a silhouette only. Each cell that touches a glyph is
  // drawn as one dot, so the mark is rebuilt out of the grid that later opens.
  // It is set in the page's own typeface rather than the logotype: the
  // wordmark's heavy slab merges into a block at this dot size.
  const mark = document.createElement("canvas");
  mark.width = 1200;
  mark.height = 400;
  const markContext = mark.getContext("2d", { willReadFrequently: true });
  let pixels = null;

  if (markContext !== null) {
    const family =
      window.getComputedStyle(document.body).fontFamily || "sans-serif";
    const size = mark.height * 0.68;
    markContext.font = `600 ${size}px ${family}`;
    const measured = markContext.measureText("Tensor").width;
    if (measured > mark.width * 0.94) {
      markContext.font = `600 ${(size * mark.width * 0.94) / measured}px ${family}`;
    }
    markContext.textAlign = "center";
    markContext.textBaseline = "middle";
    markContext.fillStyle = "#000000";
    markContext.fillText("Tensor", mark.width / 2, mark.height / 2);
    pixels = markContext.getImageData(0, 0, mark.width, mark.height).data;
  }

  const state = { appear: 0, dissolve: 0, field: 1 };
  let width = window.innerWidth;
  let height = window.innerHeight;
  let cell = 28;
  let cells = [];
  let logo = { x: 0, y: 0, w: 0, h: 0 };

  const touchesMark = (x, y) => {
    if (pixels === null || logo.w <= 0) return false;
    if (x + cell < logo.x || x > logo.x + logo.w) return false;
    if (y + cell < logo.y || y > logo.y + logo.h) return false;
    const scaleX = mark.width / logo.w;
    const scaleY = mark.height / logo.h;
    const left = Math.max(0, Math.floor((x - logo.x) * scaleX));
    const right = Math.min(
      mark.width,
      Math.ceil((x + cell - logo.x) * scaleX),
    );
    const top = Math.max(0, Math.floor((y - logo.y) * scaleY));
    const bottom = Math.min(
      mark.height,
      Math.ceil((y + cell - logo.y) * scaleY),
    );
    let hits = 0;
    let samples = 0;
    for (let py = top; py < bottom; py += 3) {
      for (let px = left; px < right; px += 3) {
        samples += 1;
        if (pixels[(py * mark.width + px) * 4 + 3] > 48) hits += 1;
      }
    }
    return samples > 0 && hits / samples > 0.08;
  };

  const layout = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    cell = Math.max(8, Math.min(width / 72, height / 44, 26));
    const columns = Math.ceil(width / cell);
    const rows = Math.ceil(height / cell);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);

    const logoWidth = Math.min(width * (width < 640 ? 0.84 : 0.68), 1200);
    const logoHeight = logoWidth * (mark.height / mark.width);
    logo = {
      x: (width - logoWidth) / 2,
      y: (height - logoHeight) / 2,
      w: logoWidth,
      h: logoHeight,
    };

    cells = [];
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const x = column * cell;
        const y = row * cell;
        const across = x / width;
        const down = y / height;
        const marked = touchesMark(x, y);
        cells.push({
          x,
          y,
          marked,
          // Dots arrive from the centre out; the mark fills left to right, so
          // the eye reads the name before the field opens.
          appear: marked
            ? 0.16 + across * 0.44
            : Math.hypot(across - 0.5, down - 0.5) * 0.3,
          // The field opens top-left to bottom-right, with the mark leaving last.
          dissolve: across * 0.5 + down * 0.28 + (marked ? 0.16 : 0),
        });
      }
    }
  };

  const draw = () => {
    context.clearRect(0, 0, width, height);
    if (state.field > 0.001) {
      context.globalAlpha = state.field;
      context.fillStyle = page;
      context.fillRect(0, 0, width, height);
    }
    const dot = Math.max(1.5, cell * 0.11);
    for (const slot of cells) {
      const arrival = Math.min(
        1,
        Math.max(0, (state.appear - slot.appear) / 0.22),
      );
      if (arrival === 0) continue;
      const departure = Math.min(
        1,
        Math.max(0, (state.dissolve - slot.dissolve) / 0.3),
      );
      const scale = arrival * (1 - departure * departure);
      if (scale < 0.01) continue;
      const size = (slot.marked ? cell * 0.82 : dot) * scale;
      context.globalAlpha = slot.marked ? arrival : arrival * 0.9;
      context.fillStyle = slot.marked ? ink : line;
      context.fillRect(
        slot.x + (cell - size) / 2,
        slot.y + (cell - size) / 2,
        size,
        size,
      );
    }
    context.globalAlpha = 1;
  };

  const resize = () => {
    layout();
    draw();
  };
  window.addEventListener("resize", resize, { passive: true });

  const hero = document.querySelector(".cp-hero");
  const lines = hero.querySelectorAll(".cp-line-in");
  const eyebrow = hero.querySelector(".cp-eyebrow");
  const lede = hero.querySelector(".cp-lede");
  const ticker = hero.querySelector(".cp-ticker");
  const headerItems = [...document.querySelectorAll(".header-inner > *")];
  const actions = [...hero.querySelectorAll(".cp-actions > *")];
  const entrance = [...headerItems, eyebrow, lede, ...actions, ticker];

  layout();
  draw();
  // The canvas now covers the page, so the pre-paint splash can go, and the
  // arm script's failsafe must not cut the animation short on a slow load.
  document.documentElement.classList.add("mo-boot-off");
  window.clearTimeout(window.moIntroFailsafe);

  // The field holds while the mark resolves, then fades as its cells scatter.
  // The header drops and the masked headline rises under the opening grid, so
  // the two halves read as one reveal rather than a screen then a page.
  gsap
    .timeline({
      defaults: { ease: "power3.out" },
      onComplete: () => {
        window.removeEventListener("resize", resize);
        document.documentElement.classList.remove("mo-boot-off");
        gsap.set([...entrance, ...lines], {
          clearProps: "opacity,transform",
        });
        panel.remove();
        release();
      },
    })
    .to(
      state,
      { appear: 1, duration: 0.7, ease: "power3.inOut", onUpdate: draw },
      0.05,
    )
    .fromTo(frame, { opacity: 0 }, { opacity: 1, duration: 0.5 }, 0.2)
    .to(
      state,
      { field: 0, duration: 0.75, ease: "power2.inOut", onUpdate: draw },
      1,
    )
    .to(
      state,
      { dissolve: 1.3, duration: 1.1, ease: "none", onUpdate: draw },
      1,
    )
    .to(frame, { opacity: 0, duration: 0.5, ease: "power2.in" }, 1.05)
    .fromTo(
      headerItems,
      { opacity: 0, y: -14 },
      { opacity: 1, y: 0, duration: 0.75, stagger: 0.06 },
      1,
    )
    .fromTo(
      eyebrow,
      { opacity: 0, y: 10 },
      { opacity: 1, y: 0, duration: 0.6 },
      1.08,
    )
    .fromTo(
      lines,
      { opacity: 0, yPercent: 112 },
      {
        opacity: 1,
        yPercent: 0,
        duration: 1,
        stagger: 0.1,
        ease: "power4.out",
      },
      1.05,
    )
    .fromTo(
      [lede, ...actions],
      { opacity: 0, y: 16 },
      { opacity: 1, y: 0, duration: 0.7, stagger: 0.08 },
      1.3,
    )
    .fromTo(
      ticker,
      { opacity: 0, y: 10 },
      { opacity: 1, y: 0, duration: 0.7 },
      1.45,
    );
}

/* Carousel entrance ------------------------------------------------------ */

function initializeShelfEntrance() {
  const arc = document.querySelector("[data-agents-arc]");
  if (arc === null || window.gsap === undefined || reduceMotion.matches) return;
  if (typeof IntersectionObserver !== "function") return;

  const gsap = window.gsap;
  let shown = false;
  const show = () => {
    if (shown) return;
    shown = true;
    gsap.fromTo(
      arc,
      { opacity: 0, y: 28 },
      {
        opacity: 1,
        y: 0,
        duration: 1,
        ease: "power3.out",
        onComplete: () => gsap.set(arc, { clearProps: "opacity,transform" }),
      },
    );
  };

  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      // The arc clones its cards before its first render; start from the
      // finished shelf so the clones do not pop in on their own.
      const settle = (frames) => {
        if (arc.classList.contains("is-ready") || frames > 120) show();
        else window.requestAnimationFrame(() => settle(frames + 1));
      };
      settle(0);
    },
    { threshold: 0.15 },
  );
  observer.observe(arc);
}

/* Page transitions ------------------------------------------------------ */

function initializePageTransitions() {
  // A short curtain on internal navigation, so following a link feels like one
  // continuous document rather than a reload. Never intercepts modified
  // clicks, new tabs, downloads, hash links or off-site destinations.
  const wipe = document.createElement("div");
  wipe.className = "mo-wipe";
  wipe.setAttribute("aria-hidden", "true");
  document.body.append(wipe);

  const leave = (event) => {
    const link = event.target.closest("a[href]");
    if (link === null) return;
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    if (link.target && link.target !== "_self") return;
    if (link.hasAttribute("download")) return;
    const url = new URL(link.href, window.location.href);
    if (url.origin !== window.location.origin) return;
    if (url.pathname === window.location.pathname && url.hash) return;
    if (url.href === window.location.href) return;
    if (!url.pathname.endsWith("/") && !url.pathname.endsWith(".html")) return;

    event.preventDefault();
    wipe.classList.add("is-leaving");
    window.setTimeout(() => {
      window.location.assign(url.href);
    }, 320);
  };

  document.addEventListener("click", leave);
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) wipe.classList.remove("is-leaving");
  });
}

/* Magnetic buttons ------------------------------------------------------ */

function initializeMagnetic() {
  if (!finePointer.matches) return;
  document.querySelectorAll(".cp-btn").forEach((button) => {
    button.addEventListener("pointermove", (event) => {
      const rect = button.getBoundingClientRect();
      const x = (event.clientX - rect.left - rect.width / 2) * 0.18;
      const y = (event.clientY - rect.top - rect.height / 2) * 0.3;
      button.style.setProperty("--mo-pull-x", `${x.toFixed(1)}px`);
      button.style.setProperty("--mo-pull-y", `${y.toFixed(1)}px`);
    });
    button.addEventListener("pointerleave", () => {
      button.style.setProperty("--mo-pull-x", "0px");
      button.style.setProperty("--mo-pull-y", "0px");
    });
  });
}

/* Reading progress ------------------------------------------------------ */

function initializeProgress() {
  // A hairline on the header rule that fills with the document. Reading is
  // the one interaction every page has, so it gets the quietest indicator.
  const bar = document.createElement("div");
  bar.className = "mo-progress";
  bar.setAttribute("aria-hidden", "true");
  const fill = document.createElement("span");
  bar.append(fill);
  document.body.append(bar);

  let frame = 0;
  let scrollable = 0;
  let painted = -1;

  // The document height is read when content can actually change it, not on
  // every scroll frame: reading it per frame forced a layout mid-scroll.
  const measure = () => {
    scrollable = document.documentElement.scrollHeight - window.innerHeight;
  };
  const update = () => {
    frame = 0;
    const ratio =
      scrollable <= 0
        ? 0
        : Math.min(1, Math.max(0, window.scrollY / scrollable));
    const rounded = Number(ratio.toFixed(4));
    if (rounded === painted) return;
    painted = rounded;
    fill.style.setProperty("--mo-progress", ratio.toFixed(4));
  };
  const schedule = () => {
    if (frame === 0) frame = window.requestAnimationFrame(update);
  };
  const remeasure = () => {
    measure();
    schedule();
  };

  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", remeasure, { passive: true });
  if (typeof ResizeObserver === "function") {
    new ResizeObserver(remeasure).observe(document.body);
  }
  measure();
  update();
}

/* Decoding labels ------------------------------------------------------- */

function initializeDecoding() {
  // Labels resolve out of machine glyphs on hover, as if the interface were
  // reading the string back out of a binary. Only leaf, monospaced labels
  // take part, so resolving text never reflows a paragraph.
  if (!finePointer.matches) return;
  const GLYPHS = "0123456789ABCDEF<>/\\|=+*#";
  const targets = document.querySelectorAll(
    ".navigation a, .footer-links a, .cp-btn, .cp-eyebrow > span, .agent-card__title a, .agent-card__link",
  );

  targets.forEach((element) => {
    if (element.childElementCount !== 0) return;
    const original = element.textContent;
    if (original.trim().length < 3) return;
    let frame = 0;

    const restore = () => {
      if (frame !== 0) window.cancelAnimationFrame(frame);
      frame = 0;
      element.textContent = original;
      element.classList.remove("mo-decoding");
    };

    const decode = () => {
      if (reduceMotion.matches) return;
      // A focused label belongs to the keyboard, even if the pointer rests on it.
      if (element === document.activeElement) return;
      if (frame !== 0) window.cancelAnimationFrame(frame);
      element.classList.add("mo-decoding");
      const start = window.performance.now();
      const duration = 360;
      const characters = [...original];

      const step = (now) => {
        const progress = Math.min(1, (now - start) / duration);
        const settled = Math.floor(progress * characters.length);
        let text = "";
        characters.forEach((character, index) => {
          if (index < settled || character === " ") {
            text += character;
            return;
          }
          text += GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
        });
        element.textContent = text;
        if (progress < 1) {
          frame = window.requestAnimationFrame(step);
        } else {
          restore();
        }
      };
      frame = window.requestAnimationFrame(step);
    };

    // Pointer only. Focus must never rewrite a label: a screen reader would be
    // handed the scrambled characters, and the link's accessible name has to
    // stay stable for keyboard users.
    element.addEventListener("pointerenter", decode);
    element.addEventListener("pointerleave", restore);
  });
}

/* Scroll-reactive ticker ------------------------------------------------ */

function initializeTicker() {
  // The marquee under the hero is driven by the scroll: it runs ahead while
  // the page moves down, rewinds while it moves up, and settles to its own
  // pace when the reader stops.
  const track = document.querySelector(".cp-ticker-track");
  if (track === null || typeof track.getAnimations !== "function") return;
  const animation = track.getAnimations()[0];
  if (animation === undefined) return;

  let rate = 1;
  let target = 1;
  let frame = 0;
  let idle = 0;
  let last = window.scrollY;

  const step = () => {
    rate += (target - rate) * 0.16;
    if (Math.abs(target - rate) < 0.01) rate = target;
    animation.playbackRate = rate;
    frame = rate === target ? 0 : window.requestAnimationFrame(step);
  };
  const kick = () => {
    if (frame === 0) frame = window.requestAnimationFrame(step);
  };

  window.addEventListener(
    "scroll",
    () => {
      const position = window.scrollY;
      const distance = position - last;
      last = position;
      if (Math.abs(distance) < 1) return;
      target = distance > 0 ? 2.4 : -1.8;
      if (idle !== 0) window.clearTimeout(idle);
      idle = window.setTimeout(() => {
        target = 1;
        kick();
      }, 420);
      kick();
    },
    { passive: true },
  );
}

/* Agents archive -------------------------------------------------------- */

function initializeAgentArchive() {
  const grid = document.querySelector("[data-agents-grid] .agents-grid");
  if (grid === null) return;
  const cards = [...grid.querySelectorAll(".agent-card")];

  // Rows rise in as they reach the viewport, staggered by column so each row
  // resolves left to right the way the reference shelf does.
  if (!reduceMotion.matches && typeof IntersectionObserver === "function") {
    grid.classList.add("is-reveal-ready");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.1 },
    );
    cards.forEach((card, index) => {
      card.style.setProperty("--reveal-step", String(index % 5));
      observer.observe(card);
    });
  }

  const filters = [...document.querySelectorAll("[data-agent-filter]")];
  const count = document.getElementById("agents-count");
  const nouns = {
    all: "agents",
    terminal: "terminal agents",
    editor: "editor agents",
    desktop: "desktop agents",
  };
  filters.forEach((button) => {
    button.addEventListener("click", () => {
      const filter = button.dataset.agentFilter;
      filters.forEach((other) => {
        other.setAttribute("aria-pressed", String(other === button));
      });
      let shown = 0;
      cards.forEach((card) => {
        const match = filter === "all" || card.dataset.kind === filter;
        card.hidden = !match;
        if (!match) return;
        shown += 1;
        card.style.setProperty("--reveal-step", "0");
        card.classList.add("is-in");
      });
      if (count !== null) {
        count.textContent =
          filter === "all"
            ? `Showing all ${shown} agents`
            : `Showing ${shown} ${nouns[filter]}`;
      }
    });
  });

  // Covers answer the pointer with a small tilt and a moving glare.
  if (!finePointer.matches) return;
  grid.querySelectorAll(".agent-card__cover").forEach((cover) => {
    const surface = cover.querySelector(".agent-card__surface");
    if (surface === null) return;
    let tiltX = 0;
    let tiltY = 0;
    let targetX = 0;
    let targetY = 0;
    let frame = 0;

    const render = () => {
      tiltX += (targetX - tiltX) * 0.16;
      tiltY += (targetY - tiltY) * 0.16;
      surface.style.setProperty("--tilt-x", `${tiltX.toFixed(2)}deg`);
      surface.style.setProperty("--tilt-y", `${tiltY.toFixed(2)}deg`);
      if (Math.abs(targetX - tiltX) + Math.abs(targetY - tiltY) < 0.02) {
        surface.style.setProperty("--tilt-x", `${targetX}deg`);
        surface.style.setProperty("--tilt-y", `${targetY}deg`);
        frame = 0;
        return;
      }
      frame = window.requestAnimationFrame(render);
    };
    const schedule = () => {
      if (frame === 0) frame = window.requestAnimationFrame(render);
    };

    cover.addEventListener(
      "pointermove",
      (event) => {
        if (reduceMotion.matches) return;
        const rect = cover.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;
        targetX = (0.5 - y) * 12;
        targetY = (x - 0.5) * 14;
        cover.style.setProperty("--glare-x", `${(x * 100).toFixed(1)}%`);
        cover.style.setProperty("--glare-y", `${(y * 100).toFixed(1)}%`);
        cover.style.setProperty("--tilt-scale", "1.03");
        schedule();
      },
      { passive: true },
    );
    cover.addEventListener("pointerleave", () => {
      targetX = 0;
      targetY = 0;
      cover.style.setProperty("--tilt-scale", "1");
      schedule();
    });
  });
}

/* Home page shelf ------------------------------------------------------- */

// The home shelf arranges the agent cards on a wide circle and repeats them
// around it, so a drag spins the arc in either direction and always settles on
// a card. Without this script the cards stay a plain grid.
function initializeAgentArc() {
  const arc = document.querySelector("[data-agents-arc]");
  if (arc === null) return;
  const viewport = arc.querySelector(".agents-arc__viewport");
  const ring = arc.querySelector(".agents-grid");
  if (viewport === null || ring === null) return;
  const cards = [...ring.children].filter((node) =>
    node.classList.contains("agent-card"),
  );
  if (cards.length === 0) return;

  const radian = Math.PI / 180;
  const step =
    parseFloat(window.getComputedStyle(arc).getPropertyValue("--arc-step")) ||
    8;
  const degreesPerPixel = 0.12;
  const gap = 64;
  const more = arc.querySelector("[data-agents-arc-more]");

  // Card width sets the arc: neighbours sit one card plus a gap apart on the
  // circle, which keeps the curve as flat as the reference shelf.
  const layout = () => {
    const width = Math.min(300, Math.max(190, viewport.clientWidth * 0.34));
    arc.style.setProperty("--arc-card-w", `${Math.round(width)}px`);
    // Measure the card at its shelf width, without the slot height the arc
    // gives it, so a resize cannot read the radius back as card content.
    const sample = cards[0];
    sample.style.inlineSize = `${Math.round(width)}px`;
    sample.style.blockSize = "auto";
    const contentHeight = sample.offsetHeight;
    sample.style.removeProperty("inline-size");
    sample.style.removeProperty("block-size");
    const radius = (width * 1.06 + gap) / (2 * Math.sin((step / 2) * radian));
    const sag = radius * (1 - Math.cos(Math.min(48, step * 2) * radian));
    arc.style.setProperty("--arc-radius", `${Math.round(radius)}px`);
    viewport.style.setProperty(
      "--arc-height",
      `${Math.ceil((contentHeight + sag + 24) * 0.95)}px`,
    );
  };
  layout();

  // Fill the rest of the circle with copies, so the shelf never reaches an end.
  const slotsPerTurn = Math.round(360 / step);
  for (let index = cards.length; index < slotsPerTurn; index += 1) {
    const clone = cards[index % cards.length].cloneNode(true);
    clone.dataset.arcClone = "true";
    clone.setAttribute("aria-hidden", "true");
    clone
      .querySelectorAll("[id]")
      .forEach((node) => node.removeAttribute("id"));
    clone
      .querySelectorAll("a")
      .forEach((link) => link.setAttribute("tabindex", "-1"));
    ring.appendChild(clone);
  }
  const slots = [...ring.children];
  slots.forEach((slot, index) =>
    slot.style.setProperty("--slot", String(index)),
  );

  arc.classList.add("is-ready");

  // The shelf opens on the first card.
  let rotation = 0;
  let frame = 0;
  let dragging = false;
  let suppressClick = false;
  let pointerId = null;
  let startX = 0;
  let startRotation = 0;
  let travel = 0;
  let lastX = 0;
  let lastTime = 0;
  let velocity = 0;
  let settle = 0;

  const render = () => {
    arc.style.setProperty("--arc-rot", `${rotation.toFixed(2)}deg`);
    slots.forEach((slot, index) => {
      const facing = Math.cos((index * step + rotation) * radian);
      slot.style.zIndex = String(Math.round((facing + 1) * 100));
      slot.style.visibility = facing > 0 ? "" : "hidden";
      slot.style.pointerEvents = facing >= 0.35 ? "" : "none";
    });
  };

  const glideTo = (value, duration) => {
    window.cancelAnimationFrame(frame);
    const from = rotation;
    const distance = value - from;
    if (reduceMotion.matches) {
      rotation = value;
      render();
      return;
    }
    const started = window.performance.now();
    const tick = (now) => {
      const progress = Math.min(1, (now - started) / duration);
      const remaining = 1 - progress;
      rotation = from + distance * (1 - remaining * remaining * remaining);
      render();
      frame = progress < 1 ? window.requestAnimationFrame(tick) : 0;
    };
    frame = window.requestAnimationFrame(tick);
  };

  const snap = () => glideTo(Math.round(rotation / step) * step, 520);
  const nearestTurn = (delta) => (((delta % 360) + 540) % 360) - 180;

  // Bring one card of the shelf to the front by the shortest way round.
  const centre = (index) => {
    const delta = nearestTurn(-index * step - rotation);
    if (Math.abs(delta) < 0.5) return;
    glideTo(rotation + delta, 450);
  };

  const focusCard = (index) => {
    if (index < 0 || index >= cards.length) return;
    const link = cards[index].querySelector(".agent-card__title a");
    if (link !== null) link.focus();
  };

  viewport.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    pointerId = event.pointerId;
    dragging = true;
    travel = 0;
    startX = event.clientX;
    startRotation = rotation;
    lastX = event.clientX;
    lastTime = event.timeStamp;
    velocity = 0;
    window.cancelAnimationFrame(frame);
    frame = 0;
    arc.classList.add("is-dragging");
  });

  window.addEventListener(
    "pointermove",
    (event) => {
      if (!dragging || event.pointerId !== pointerId) return;
      const distance = event.clientX - startX;
      travel = Math.max(travel, Math.abs(distance));
      rotation = startRotation + distance * degreesPerPixel;
      const elapsed = event.timeStamp - lastTime;
      if (elapsed > 0) {
        velocity = ((event.clientX - lastX) / elapsed) * degreesPerPixel;
        lastX = event.clientX;
        lastTime = event.timeStamp;
      }
      render();
    },
    { passive: true },
  );

  const release = (event) => {
    if (
      !dragging ||
      (event.pointerId !== undefined && event.pointerId !== pointerId)
    )
      return;
    dragging = false;
    pointerId = null;
    arc.classList.remove("is-dragging");
    // A drag should never open the card the reader started the drag on.
    if (travel > 8) {
      suppressClick = true;
      window.setTimeout(() => {
        suppressClick = false;
      }, 180);
    }
    if (Math.abs(velocity) > 0.12) {
      glideTo(Math.round((rotation + velocity * 220) / step) * step, 620);
    } else {
      snap();
    }
  };

  window.addEventListener("pointerup", release);
  window.addEventListener("pointercancel", release);

  viewport.addEventListener(
    "click",
    (event) => {
      if (!suppressClick) return;
      event.preventDefault();
      event.stopPropagation();
      suppressClick = false;
    },
    true,
  );

  // A trackpad swipe across the shelf spins it; vertical scrolling stays with
  // the page so the section never traps the reader.
  viewport.addEventListener(
    "wheel",
    (event) => {
      const horizontal =
        Math.abs(event.deltaX) > Math.abs(event.deltaY)
          ? event.deltaX
          : event.shiftKey
            ? event.deltaY
            : 0;
      if (horizontal === 0) return;
      event.preventDefault();
      window.cancelAnimationFrame(frame);
      frame = 0;
      rotation -= horizontal * 0.08;
      render();
      window.clearTimeout(settle);
      settle = window.setTimeout(snap, 110);
    },
    { passive: false },
  );

  // Focus follows the shelf: tabbing to a card brings it round to the front.
  ring.addEventListener("focusin", (event) => {
    const card =
      event.target.closest === undefined
        ? null
        : event.target.closest(".agent-card");
    if (card === null || card.dataset.arcClone) return;
    centre(cards.indexOf(card));
  });

  ring.addEventListener("keydown", (event) => {
    const link =
      event.target.closest === undefined
        ? null
        : event.target.closest(".agent-card__title a");
    if (link === null) return;
    const card = link.closest(".agent-card");
    if (card === null || card.dataset.arcClone) return;
    const index = cards.indexOf(card);
    if (index < 0) return;
    if (event.key === "Escape") {
      event.preventDefault();
      if (more !== null) more.focus();
      return;
    }
    let next = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown")
      next = index + 1;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp")
      next = index - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = cards.length - 1;
    else return;
    event.preventDefault();
    focusCard(next);
  });

  // Clicking the title of a card that is not in front turns the shelf to it.
  ring.addEventListener("click", (event) => {
    const link =
      event.target.closest === undefined
        ? null
        : event.target.closest(".agent-card__title a");
    if (link === null) return;
    const card = link.closest(".agent-card");
    if (card === null || card.dataset.arcClone) return;
    const index = cards.indexOf(card);
    if (index < 0) return;
    if (Math.abs(nearestTurn(index * step + rotation)) > 1) {
      event.preventDefault();
      centre(index);
    }
  });

  // The arc is measured in pixels, so a resize needs a new radius and height.
  let resizeTimer = 0;
  window.addEventListener(
    "resize",
    () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        layout();
        render();
      }, 150);
    },
    { passive: true },
  );

  render();
}

ready(() => {
  initializeCursor();
  if (reduceMotion.matches) return;
  initializeEntrance();
  initializeShelfEntrance();
  initializeTextReveals();
  initializeDitherHero();
  initializeMagnetic();
  initializePageTransitions();
  initializeProgress();
  initializeDecoding();
  initializeTicker();
  initializeAgentArchive();
  initializeAgentArc();
});
