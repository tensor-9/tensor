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

// The reference site's home entrance, ported: a white field carrying a black
// wordmark, a black field behind it, and each peeling away in diagonal cells
// over the page. The header drops from above while the content rises from the
// lower left, so the reveal reads as the page arriving rather than a loading
// screen. Only opacity and transforms animate, so nothing shifts.
function initializeEntrance() {
  // Only the landing page opens on the intro, and only when intro-arm.js armed
  // it before the first paint: inner pages arrive straight away.
  if (document.querySelector(".cp-hero") === null) return;
  if (!document.documentElement.classList.contains("mo-intro")) return;

  const root = document.documentElement;
  const gsap = window.gsap;
  const release = () => root.classList.remove("mo-intro", "mo-boot-off");
  if (gsap === undefined || reduceMotion.matches) {
    release();
    return;
  }

  const hero = document.querySelector(".cp-hero");
  const header = document.querySelector(".site-header");
  const main = document.querySelector("main");
  const lines = [...hero.querySelectorAll(".cp-line-in")];
  const narrow = window.innerWidth <= 768;

  const config = {
    cols: 50,
    rows: 30,
    initial: 1.05,
    duration: 1,
    stagger: 1.2,
    ease: gsap.parseEase("power4.out"),
    logoWidthVw: narrow ? 40 : 20,
    logoAspect: 232 / 600,
    pad: 12,
  };

  const panel = document.createElement("div");
  panel.className = "mo-entrance";
  panel.setAttribute("aria-hidden", "true");
  const frame = document.createElement("div");
  frame.className = "mo-entrance-frame";
  panel.append(frame);
  document.body.append(panel);

  // One cell layer. The white layer carries the mark; the black layer beneath
  // is the second tone the white one uncovers.
  const createGrid = (variant) => {
    const count = config.cols * config.rows;
    const delays = new Float32Array(count);
    const lefts = new Float32Array(count);
    const tops = new Float32Array(count);
    const originX = new Float32Array(count);
    const originY = new Float32Array(count);
    const cos = new Float32Array(count);
    const sin = new Float32Array(count);
    const scales = new Float32Array(count);
    const logoIndices = [];
    let width = 0;
    let height = 0;
    let dpr = 1;
    let cellW = 0;
    let cellH = 0;
    let logo = null;
    let bitmap = null;
    let distance = 0;
    let progress = 0;
    let elapsed = -1;

    // Cells open diagonally from the top-left corner, as on the reference.
    for (let index = 0; index < count; index += 1) {
      const angle = Math.random() * Math.PI * 2;
      cos[index] = Math.cos(angle);
      sin[index] = Math.sin(angle);
      const column = index % config.cols;
      const row = Math.floor(index / config.cols);
      delays[index] =
        ((column + row) / (config.cols + config.rows - 2)) * config.stagger;
    }

    const overlay = document.createElement("div");
    overlay.className = `mo-entrance-grid mo-entrance-grid--${variant}`;
    const canvas = document.createElement("canvas");
    overlay.append(canvas);
    panel.append(overlay);
    const context = canvas.getContext("2d");

    const buildBitmap = () => {
      if (logo === null || bitmap !== null) return;
      if (wordmark.naturalWidth === 0) return;
      const w = Math.max(1, Math.round(logo.width * dpr));
      const h = Math.max(1, Math.round(logo.height * dpr));
      const surface = document.createElement("canvas");
      surface.width = w;
      surface.height = h;
      const ctx = surface.getContext("2d");
      if (ctx === null) return;
      // Fill black, then punch the mark's silhouette out of it: the entrance
      // mark is a single ink no matter which colour the wordmark is.
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = "destination-in";
      ctx.drawImage(wordmark, 0, 0, w, h);
      bitmap = surface;
    };

    const markCells = () => {
      if (variant !== "white" || logo === null) return;
      logoIndices.length = 0;
      for (let index = 0; index < count; index += 1) {
        const left = lefts[index];
        const top = tops[index];
        const right = left + cellW;
        const bottom = top + cellH;
        // Cells are drawn from their bottom-right corner at cellInitialScale,
        // so the hit area is grown the same way.
        const growX = cellW * (config.initial - 1);
        const growY = cellH * (config.initial - 1);
        const hit =
          left - growX < logo.left + logo.width + config.pad &&
          right > logo.left &&
          top - growY < logo.top + logo.height + config.pad &&
          bottom > logo.top - config.pad;
        if (hit) logoIndices.push(index);
      }
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      if (width <= 0 || height <= 0 || context === null) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      overlay.style.width = `${width}px`;
      overlay.style.height = `${height}px`;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      cellW = width / config.cols;
      cellH = height / config.rows;
      for (let index = 0; index < count; index += 1) {
        const column = index % config.cols;
        const row = Math.floor(index / config.cols);
        lefts[index] = column * cellW;
        tops[index] = row * cellH;
        originX[index] = lefts[index] + cellW;
        originY[index] = tops[index] + cellH;
      }
      if (variant !== "white") return;
      const logoWidth = (width * config.logoWidthVw) / 100;
      const logoHeight = logoWidth * config.logoAspect;
      logo = {
        left: (width - logoWidth) / 2,
        top: (height - logoHeight) / 2,
        width: logoWidth,
        height: logoHeight,
      };
      distance = Math.max(cellW, cellH) + Math.max(logoWidth, logoHeight);
      buildBitmap();
      markCells();
    };

    const curves = () => {
      for (let index = 0; index < count; index += 1) {
        const delay = delays[index];
        if (elapsed < delay) {
          scales[index] = config.initial;
          continue;
        }
        const local = elapsed - delay;
        scales[index] =
          local >= config.duration
            ? 0
            : config.initial * (1 - config.ease(local / config.duration));
      }
      return scales;
    };

    const drawLogo = (offset, curve) => {
      if (bitmap === null || logo === null || context === null) return;
      const drift = distance * offset;
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";
      for (const index of logoIndices) {
        const dx = cos[index] * drift;
        const dy = sin[index] * drift;
        context.save();
        if (curve === null) {
          // Before the reveal the cells sit still and the mark assembles
          // inside each of them from its own random direction.
          context.setTransform(dpr, 0, 0, dpr, 0, 0);
          context.beginPath();
          context.rect(lefts[index], tops[index], cellW, cellH);
          context.clip();
          context.drawImage(
            bitmap,
            logo.left + dx,
            logo.top + dy,
            logo.width,
            logo.height,
          );
        } else {
          const scale = curve[index];
          if (scale <= 0.001) {
            context.restore();
            continue;
          }
          context.setTransform(
            dpr * scale,
            0,
            0,
            dpr * scale,
            dpr * (originX[index] - scale * cellW),
            dpr * (originY[index] - scale * cellH),
          );
          context.beginPath();
          context.rect(0, 0, cellW, cellH);
          context.clip();
          context.drawImage(
            bitmap,
            cellW + (logo.left + dx - lefts[index] - cellW) / scale,
            cellH + (logo.top + dy - tops[index] - cellH) / scale,
            logo.width / scale,
            logo.height / scale,
          );
        }
        context.restore();
      }
    };

    const draw = () => {
      if (width <= 0 || height <= 0 || context === null) return;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, width, height);
      context.fillStyle = variant === "white" ? "#ffffff" : "#000000";
      const revealing = elapsed >= 0;
      const curve = revealing ? curves() : null;
      for (let index = 0; index < count; index += 1) {
        const scale = revealing ? curve[index] : config.initial;
        if (scale <= 0.001) continue;
        context.setTransform(
          dpr * scale,
          0,
          0,
          dpr * scale,
          dpr * (originX[index] - scale * cellW),
          dpr * (originY[index] - scale * cellH),
        );
        // A one-pixel bleed keeps fractional cell edges from showing as seams
        // on narrow screens, where fifty columns are only a few pixels wide.
        context.fillRect(-1, -1, cellW + 2, cellH + 2);
      }
      if (variant === "white") drawLogo(1 - progress, curve);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    return {
      overlay,
      resize,
      draw,
      setProgress: (value) => {
        progress = Math.min(1, Math.max(0, value));
      },
      setElapsed: (value) => {
        elapsed = value;
      },
    };
  };

  const black = createGrid("black");
  const white = createGrid("white");

  const handleResize = () => {
    white.resize();
    black.resize();
    white.draw();
    black.draw();
  };

  const wordmark = new Image();
  wordmark.decoding = "async";
  wordmark.addEventListener("load", () => {
    if (panel.isConnected) handleResize();
  });
  wordmark.src = new URL("./tensor-wordmark.png", import.meta.url).href;

  window.addEventListener("resize", handleResize, { passive: true });
  gsap.set([white.overlay, black.overlay], { clipPath: "inset(0px)" });
  handleResize();
  root.classList.add("mo-boot-off");
  window.clearTimeout(window.moIntroFailsafe);
  try {
    window.sessionStorage.setItem("tensor-home-entrance", "1");
  } catch (error) {
    // Storage can be unavailable; the entrance has already played.
  }

  const state = { progress: 0, reveal: 0 };

  // The order is the reference's: the mark assembles, the field clips back to
  // its inset frame, then the white cells peel to black, the black cells peel
  // to the page, and the header and content arrive underneath.
  const timeline = gsap.timeline({
    defaults: { ease: "power3.out" },
    onComplete: () => {
      window.removeEventListener("resize", handleResize);
      gsap.set([header, main, ...lines].filter(Boolean), {
        clearProps: "transform,opacity,visibility",
      });
      root.classList.remove("mo-entrance-revealing");
      panel.remove();
      release();
    },
  });

  timeline
    .to(state, {
      progress: 1,
      duration: 1,
      ease: "power3.inOut",
      onUpdate: () => {
        white.setProgress(state.progress);
        white.draw();
      },
    })
    .to(
      [white.overlay, black.overlay],
      { clipPath: "inset(10px)", duration: 0.4, ease: "power3.inOut" },
      1,
    )
    .to(
      state,
      {
        reveal: 2.2,
        duration: 2.2,
        ease: "none",
        onUpdate: () => {
          white.setElapsed(state.reveal);
          black.setElapsed(Math.max(0, state.reveal - 0.2));
          white.draw();
          black.draw();
        },
      },
      1.4,
    )
    .call(
      () => {
        root.classList.add("mo-entrance-revealing");
      },
      undefined,
      1.4,
    );

  if (header !== null) {
    timeline.fromTo(
      header,
      { yPercent: -100 },
      { yPercent: 0, duration: 2, ease: "power3.inOut" },
      1.4,
    );
  }
  if (main !== null) {
    timeline.fromTo(
      main,
      { x: "-5vw", y: "-5vh" },
      { x: 0, y: 0, duration: 2.4, ease: "power4.out" },
      1.4,
    );
  }
  lines.forEach((line, index) => {
    timeline.fromTo(
      line,
      { opacity: 0, x: index % 2 === 0 ? "5vw" : "-5vw" },
      { opacity: 1, x: 0, duration: 2.4, ease: "power4.out" },
      1.4 + index * 0.1,
    );
  });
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
        // The cover art drifts a few pixels against the pointer, which gives
        // the frame some depth behind the glass.
        cover.style.setProperty("--art-x", `${((0.5 - x) * 6).toFixed(2)}px`);
        cover.style.setProperty("--art-y", `${((0.5 - y) * 6).toFixed(2)}px`);
        cover.style.setProperty("--tilt-scale", "1.03");
        schedule();
      },
      { passive: true },
    );
    cover.addEventListener("pointerleave", () => {
        targetX = 0;
        targetY = 0;
        cover.style.setProperty("--tilt-scale", "1");
        cover.style.setProperty("--art-x", "0px");
        cover.style.setProperty("--art-y", "0px");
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
  let samples = [];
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

  // A flick keeps gliding after the hand lets go: the arc coasts on its
  // release speed with an exponential decay, then a critically damped spring
  // carries the same speed into the nearest card. Starting the spring from the
  // coast's own position and speed is what removes the stop-then-snap jolt.
  const coastDecay = 0.012; // 1/ms, how quickly a flick loses speed
  const coastFloor = 0.0022; // deg/ms where the settle takes over
  const maxThrow = 0.5; // deg/ms, a very fast flick stops getting faster
  const settleRate = 0.014; // 1/ms, how firmly a card draws the arc in

  const throwTo = (speed) => {
    window.cancelAnimationFrame(frame);
    frame = 0;
    if (reduceMotion.matches) {
      rotation = Math.round(rotation / step) * step;
      render();
      return;
    }
    let velocity = Math.max(-maxThrow, Math.min(maxThrow, speed));
    // Once the coast has run out, stay in the settle: handing back to the
    // coast as the spring gathers speed would leave the arc crawling.
    let settling = false;
    let previous = window.performance.now();
    const tick = (now) => {
      const elapsed = Math.min(64, Math.max(1, now - previous));
      previous = now;
      if (!settling && Math.abs(velocity) > coastFloor) {
        rotation += velocity * elapsed;
        velocity *= Math.exp(-coastDecay * elapsed);
      } else {
        settling = true;
        const target = Math.round(rotation / step) * step;
        let remaining = Math.min(elapsed, 200);
        while (remaining > 0) {
          const slice = Math.min(8, remaining);
          remaining -= slice;
          velocity +=
            (settleRate * settleRate * (target - rotation) -
              2 * settleRate * velocity) *
            slice;
          rotation += velocity * slice;
        }
        if (Math.abs(target - rotation) < 0.02 && Math.abs(velocity) < 0.0004) {
          rotation = target;
          render();
          frame = 0;
          return;
        }
      }
      render();
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
  };

  // Release speed in degrees per millisecond, read from the last couple of
  // pointer samples so the arc answers the speed the hand had when it let go
  // rather than the average of a drag that was already slowing down. Letting
  // the mouse rest before the release counts as a stop, not as a last move.
  const releaseSpeed = (time) => {
    if (samples.length < 2) return 0;
    const last = samples[samples.length - 1];
    if (time - last.time > 120) return 0;
    const first = samples[Math.max(0, samples.length - 3)];
    const span = last.time - first.time;
    if (span <= 0) return 0;
    return ((last.x - first.x) / span) * degreesPerPixel;
  };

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
    samples = [{ x: event.clientX, time: event.timeStamp }];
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
      samples.push({ x: event.clientX, time: event.timeStamp });
      while (samples.length > 2 && event.timeStamp - samples[0].time > 100) {
        samples.shift();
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
    throwTo(releaseSpeed(event.timeStamp));
    samples = [];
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
