async function initializeWebsite() {
  // Decorative motion is optional: a failed import must never block the page.
  // Both start immediately so they download alongside the copy module rather
  // than waiting for it.
  import("./scene.js").catch((cause) => {
    console.error("Website motion failed to load", cause);
  });
  import("./motion.js").catch((cause) => {
    console.error("Website cursor and reveal layer failed to load", cause);
  });

  const { t } = await import("./i18n.js");

  function initializeCopyButtons() {
    document.querySelectorAll("[data-copy]").forEach((button) => {
      const label = button.textContent;
      button.addEventListener("click", async () => {
        const target = document.getElementById(
          button.getAttribute("data-copy"),
        );
        if (target === null) return;

        const status = document.getElementById("copy-status");
        const content = target.textContent.trim();
        const text =
          target.closest(".terminal-prompt") === null
            ? content
            : content.replace(/\s+/g, " ");
        try {
          await navigator.clipboard.writeText(text);
          button.textContent = t("Copied");
          if (status !== null)
            status.textContent = t("Code copied to clipboard.");
        } catch {
          const range = document.createRange();
          range.selectNodeContents(target);
          const selection = window.getSelection();
          if (selection !== null) {
            selection.removeAllRanges();
            selection.addRange(range);
          }
          button.textContent = t("Selected");
          if (status !== null)
            status.textContent = t(
              "Code selected. Use your keyboard to copy it.",
            );
        }

        window.setTimeout(() => {
          button.textContent = label;
        }, 2000);
      });
    });
  }

  initializeCopyButtons();

  function initializeStepComparisons() {
    document
      .querySelectorAll("[data-step-comparison]")
      .forEach((comparison) => {
        const buttons = comparison.querySelectorAll("[data-select-step]");
        const selectStep = (button) => {
          const selected = button.getAttribute("data-select-step");
          buttons.forEach((candidate) => {
            candidate.setAttribute(
              "aria-pressed",
              String(candidate === button),
            );
          });
          comparison.querySelectorAll("[data-step]").forEach((fragment) => {
            fragment.classList.toggle(
              "is-active",
              fragment.getAttribute("data-step") === selected,
            );
          });
          comparison.querySelectorAll("[data-step-note]").forEach((note) => {
            note.hidden = note.getAttribute("data-step-note") !== selected;
          });
        };
        buttons.forEach((button) => {
          button.addEventListener("click", () => selectStep(button));
        });
        const initial = Array.from(buttons).find(
          (button) => button.getAttribute("aria-pressed") === "true",
        );
        if (initial) selectStep(initial);
      });
  }

  initializeStepComparisons();

  function initializeLinkedDetails() {
    const revealTarget = (fragment) => {
      if (!fragment.startsWith("#")) return;
      let id;
      try {
        id = decodeURIComponent(fragment.slice(1));
      } catch {
        return;
      }
      const target = document.getElementById(id);
      let opened = false;
      for (let element = target; element; element = element.parentElement) {
        if (element instanceof HTMLDetailsElement && !element.open) {
          element.open = true;
          opened = true;
        }
      }
      if (opened) target.scrollIntoView({ block: "start" });
    };
    window.addEventListener("hashchange", () =>
      revealTarget(window.location.hash),
    );
    document.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener("click", () =>
        revealTarget(link.getAttribute("href")),
      );
    });
    revealTarget(window.location.hash);
  }

  initializeLinkedDetails();

  function initializeBackToTop() {
    const link = document.querySelector(".back-to-top");
    if (link === null) return;

    // Batched into a frame and only written when the state actually flips,
    // so scrolling never queues a style change per event.
    let frame = 0;
    let hidden = link.hidden;
    const updateVisibility = () => {
      frame = 0;
      const next = window.scrollY < 400;
      if (next === hidden) return;
      hidden = next;
      link.hidden = next;
    };
    const scheduleVisibility = () => {
      if (frame === 0) frame = window.requestAnimationFrame(updateVisibility);
    };
    window.addEventListener("scroll", scheduleVisibility, { passive: true });
    updateVisibility();

    link.addEventListener("click", (event) => {
      event.preventDefault();
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
      document
        .querySelector(".brand, .breadcrumb a")
        ?.focus({ preventScroll: true });
    });
  }

  initializeBackToTop();

  async function initializeGitHubStars() {
    const link = document.querySelector(".nav-github");
    const count = link?.querySelector(".nav-github-count");
    if (count === null || count === undefined) return;

    try {
      const response = await fetch(
        "https://api.github.com/repos/tensor-9/tensor",
        {
          headers: { Accept: "application/vnd.github+json" },
          credentials: "omit",
          signal: AbortSignal.timeout(5000),
        },
      );
      if (!response.ok) return;
      const repository = await response.json();
      const stars = repository.stargazers_count;
      if (!Number.isSafeInteger(stars) || stars < 0) return;

      const formatted = new Intl.NumberFormat(
        document.documentElement.lang,
      ).format(stars);
      const label = t("Tensor on GitHub ({count})", { count: formatted });
      count.textContent = formatted;
      count.hidden = false;
      link.setAttribute("aria-label", label);
      link.setAttribute("title", label);
    } catch {
      // Keep the repository link usable when GitHub is unavailable.
    }
  }

  return initializeGitHubStars();
}

initializeWebsite().catch((cause) => {
  console.error("Website initialization failed", cause);
});
