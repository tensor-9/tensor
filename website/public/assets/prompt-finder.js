// Prompt library: beginner path, prompt builder, finder and live results.
// Every label, level, topic and prompt sentence lives in the page markup, so
// this logic stays independent of the page language.
const finder = document.querySelector("[data-prompt-finder]");

// A chip's own text without its count badge, so labels come from the markup.
const chipText = (button) => {
  const clone = button.cloneNode(true);
  clone.querySelectorAll("[data-chip-count]").forEach((badge) => badge.remove());
  return clone.textContent.replace(/\s+/g, " ").trim();
};

const textOf = (node) =>
  node === null ? "" : node.textContent.replace(/\s+/g, " ").trim();

if (finder !== null) {
  const search = finder.querySelector("[data-prompt-search]");
  const clear = finder.querySelector("[data-prompt-clear]");
  const empty = finder.querySelector("[data-prompt-empty]");
  const reset = finder.querySelector("[data-prompt-reset]");
  const shown = finder.querySelector("[data-prompt-shown]");
  const total = finder.querySelector("[data-prompt-total]");
  const expandAll = finder.querySelector("[data-prompt-expand-all]");
  const expandLabel = finder.querySelector("[data-label-expand]");
  const collapseLabel = finder.querySelector("[data-label-collapse]");
  const resultsWrap = document.querySelector("[data-prompt-results-wrap]");
  const resultsList = document.querySelector("[data-prompt-results]");
  const levelButtons = Array.from(
    finder.querySelectorAll("[data-level-filter]"),
  );
  const topicButtons = Array.from(
    finder.querySelectorAll("[data-topic-filter]"),
  );
  const cards = Array.from(
    document.querySelectorAll("[data-prompt][data-level]"),
  );
  const headings = Array.from(document.querySelectorAll(".article-section h3"));
  const sections = Array.from(document.querySelectorAll(".article-section"));
  const jumpLinks = Array.from(document.querySelectorAll("[data-jump]"));
  const startPrompts = Array.from(
    document.querySelectorAll("[data-start-prompt]"),
  );
  const startLevels = Array.from(
    document.querySelectorAll("[data-start-level]"),
  );
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const state = { level: "all", topic: "all" };
  // Open cards are restored when the reader clears the filters.
  let openState = null;
  const RESULT_LIMIT = 6;

  const normalize = (value) =>
    value.toLowerCase().replace(/\s+/g, " ").trim();
  const searchable = cards.map((card) =>
    normalize(
      `${card.dataset.level} ${card.dataset.topic} ${card.textContent}`,
    ),
  );

  const isFiltering = () =>
    normalize(search.value) !== "" ||
    state.level !== "all" ||
    state.topic !== "all";

  // A card matches the current filters. `skip` drops one facet so a chip can
  // show how many prompts it would add, and `extra` adds a facet back.
  const matches = (card, index, skip, extra) => {
    if (
      skip !== "level" &&
      state.level !== "all" &&
      card.dataset.level !== state.level
    ) {
      return false;
    }
    if (
      skip !== "topic" &&
      state.topic !== "all" &&
      card.dataset.topic !== state.topic
    ) {
      return false;
    }
    const query = normalize(search.value);
    if (query !== "" && !searchable[index].includes(query)) return false;
    if (extra !== undefined) {
      if (
        extra.level !== undefined &&
        extra.level !== "all" &&
        card.dataset.level !== extra.level
      ) {
        return false;
      }
      if (
        extra.topic !== undefined &&
        extra.topic !== "all" &&
        card.dataset.topic !== extra.topic
      ) {
        return false;
      }
    }
    return true;
  };

  const countMatching = (skip, extra) =>
    cards.reduce(
      (count, card, index) => count + (matches(card, index, skip, extra) ? 1 : 0),
      0,
    );

  const cardFor = (slug) =>
    cards.find((card) => card.dataset.prompt === slug);
  const titleOf = (card) => textOf(card.querySelector("summary"));

  // The level label comes from the matching filter chip, so it is translated
  // once in the markup rather than duplicated in this file.
  const levelLabel = (level) => {
    const chip = levelButtons.find(
      (button) => button.dataset.levelFilter === level,
    );
    return chip === undefined ? level : chipText(chip);
  };

  const reflectPressed = () => {
    for (const button of levelButtons) {
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.levelFilter === state.level),
      );
    }
    for (const button of topicButtons) {
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.topicFilter === state.topic),
      );
    }
  };

  const updateExpandLabel = () => {
    if (expandLabel === null || collapseLabel === null) return;
    const visible = cards.filter((card) => !card.hidden);
    const allOpen = visible.length > 0 && visible.every((card) => card.open);
    expandLabel.hidden = allOpen;
    collapseLabel.hidden = !allOpen;
  };

  const syncUrl = () => {
    const url = new URL(window.location.href);
    const params = url.searchParams;
    if (state.level === "all") params.delete("level");
    else params.set("level", state.level);
    if (state.topic === "all") params.delete("topic");
    else params.set("topic", state.topic);
    const query = search.value.trim();
    if (query === "") params.delete("q");
    else params.set("q", query);
    const next = `${url.pathname}${url.search}${url.hash}`;
    const current = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (next !== current) window.history.replaceState(null, "", next);
  };

  const scrollTo = (card) => {
    card.scrollIntoView({
      block: "center",
      behavior: reduceMotion.matches ? "auto" : "smooth",
    });
  };

  // Open one prompt in place, keeping whatever filters are active.
  const reveal = (card) => {
    card.open = true;
    updateExpandLabel();
    scrollTo(card);
    window.history.replaceState(null, "", `#prompt-${card.dataset.prompt}`);
  };

  // A compact list of the matches, so a filtered view needs one click rather
  // than a scroll through the page.
  const renderResults = (filtering) => {
    if (resultsWrap === null || resultsList === null) return;
    resultsList.replaceChildren();
    const visible = cards.filter((card) => !card.hidden);
    resultsWrap.hidden = !filtering || visible.length === 0;
    if (resultsWrap.hidden) return;
    for (const card of visible.slice(0, RESULT_LIMIT)) {
      const item = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      const title = document.createElement("span");
      title.textContent = titleOf(card);
      const level = document.createElement("span");
      level.className = "prompt-results__level";
      level.textContent = levelLabel(card.dataset.level);
      button.append(title, level);
      button.addEventListener("click", () => reveal(card));
      item.append(button);
      resultsList.append(item);
    }
  };

  const update = ({ sync = true } = {}) => {
    let visible = 0;

    cards.forEach((card, index) => {
      const match = matches(card, index, null, undefined);
      card.hidden = !match;
      if (match) visible += 1;
    });

    // Hide group headings whose prompts are all filtered out.
    for (const heading of headings) {
      let found = false;
      for (
        let node = heading.nextElementSibling;
        node !== null && node.tagName !== "H3";
        node = node.nextElementSibling
      ) {
        if (node.hasAttribute("data-prompt") && !node.hidden) {
          found = true;
          break;
        }
      }
      heading.hidden = !found;
    }

    const filtering = isFiltering();

    // Sections without a visible prompt collapse, so results stay together.
    for (const section of sections) {
      section.hidden =
        filtering &&
        !Array.from(section.querySelectorAll("[data-prompt]")).some(
          (card) => !card.hidden,
        );
    }

    // Open the matches while filtering, then restore the reader's own state.
    if (filtering) {
      openState ??= new Map(cards.map((card) => [card, card.open]));
      for (const card of cards) card.open = !card.hidden;
    } else if (openState !== null) {
      for (const card of cards) card.open = openState.get(card);
      openState = null;
    }

    // Chip counts ignore their own facet, so they show what each choice offers.
    for (const button of [...levelButtons, ...topicButtons]) {
      const isLevel = button.hasAttribute("data-level-filter");
      const value = isLevel
        ? button.dataset.levelFilter
        : button.dataset.topicFilter;
      const count = isLevel
        ? countMatching("level", { level: value })
        : countMatching("topic", { topic: value });
      const badge = button.querySelector("[data-chip-count]");
      if (badge !== null) badge.textContent = String(count);
      button.classList.toggle(
        "is-empty",
        count === 0 && button.getAttribute("aria-pressed") !== "true",
      );
    }

    // Point at the sections that still have something to show.
    for (const link of jumpLinks) {
      const section = document.getElementById(link.dataset.jump);
      link.hidden = section !== null && section.hidden;
    }

    if (shown !== null) shown.textContent = String(visible);
    if (total !== null) total.textContent = String(cards.length);
    if (empty !== null) empty.hidden = visible > 0;
    if (clear !== null) clear.hidden = !filtering;
    updateExpandLabel();
    renderResults(filtering);
    if (sync) syncUrl();
  };

  const resetAll = ({ focus = true } = {}) => {
    search.value = "";
    state.level = "all";
    state.topic = "all";
    reflectPressed();
    update();
    if (focus) search.focus();
  };

  const openPrompt = (slug) => {
    const card = cardFor(slug);
    if (card === undefined) return;
    resetAll({ focus: false });
    reveal(card);
  };

  // Apply filters carried in the URL so a filtered view can be shared.
  const params = new URLSearchParams(window.location.search);
  const linkedLevel = params.get("level");
  const linkedTopic = params.get("topic");
  if (levelButtons.some((button) => button.dataset.levelFilter === linkedLevel)) {
    state.level = linkedLevel;
  }
  if (topicButtons.some((button) => button.dataset.topicFilter === linkedTopic)) {
    state.topic = linkedTopic;
  }
  if (params.has("q")) search.value = params.get("q");

  reflectPressed();
  update({ sync: false });

  // A link such as #prompt-first-look opens that prompt directly.
  const linkedSlug = window.location.hash
    .replace(/^#/, "")
    .replace(/^prompt-/, "");
  const linkedCard = cardFor(linkedSlug);
  if (linkedSlug !== "" && linkedCard !== undefined) {
    linkedCard.open = true;
    updateExpandLabel();
    window.requestAnimationFrame(() => scrollTo(linkedCard));
  }

  search.addEventListener("input", () => update());
  search.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      const first = cards.find((card) => !card.hidden);
      if (first !== undefined) {
        event.preventDefault();
        reveal(first);
      }
      return;
    }
    if (event.key === "Escape" && isFiltering()) resetAll();
  });

  // "/" jumps to the search box, the shortcut readers expect on a library page.
  document.addEventListener("keydown", (event) => {
    if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) {
      return;
    }
    const target = event.target;
    if (
      target instanceof HTMLElement &&
      (target.isContentEditable ||
        ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
    ) {
      return;
    }
    event.preventDefault();
    search.focus();
    search.select();
  });

  for (const button of levelButtons) {
    button.addEventListener("click", () => {
      state.level = button.dataset.levelFilter;
      reflectPressed();
      update();
    });
  }

  for (const button of topicButtons) {
    button.addEventListener("click", () => {
      state.topic = button.dataset.topicFilter;
      reflectPressed();
      update();
    });
  }

  for (const button of [clear, reset]) {
    if (button !== null) button.addEventListener("click", () => resetAll());
  }

  if (expandAll !== null) {
    expandAll.addEventListener("click", () => {
      const visible = cards.filter((card) => !card.hidden);
      const allOpen = visible.length > 0 && visible.every((card) => card.open);
      for (const card of visible) card.open = !allOpen;
      if (openState !== null) {
        for (const card of visible) openState.set(card, card.open);
      }
      updateExpandLabel();
    });
  }

  for (const card of cards) card.addEventListener("toggle", updateExpandLabel);

  for (const button of startPrompts) {
    const exists = cardFor(button.dataset.startPrompt) !== undefined;
    button.hidden = !exists;
    button.addEventListener("click", () =>
      openPrompt(button.dataset.startPrompt),
    );
  }

  for (const button of startLevels) {
    button.addEventListener("click", () => {
      search.value = "";
      state.level = button.dataset.startLevel;
      state.topic = "all";
      reflectPressed();
      update();
      const first = cards.find((card) => !card.hidden);
      if (first !== undefined) scrollTo(first);
    });
  }

  // Highlight the section currently in view, so the jump nav doubles as a
  // position indicator.
  const sectionLinks = jumpLinks
    .map((link) => ({
      link,
      section: document.getElementById(link.dataset.jump),
    }))
    .filter((entry) => entry.section !== null);

  if (sectionLinks.length > 0) {
    const setActive = (id) => {
      for (const entry of sectionLinks) {
        const active = entry.section.id === id;
        entry.link.classList.toggle("is-active", active);
        if (active) entry.link.setAttribute("aria-current", "location");
        else entry.link.removeAttribute("aria-current");
      }
    };
    let frame = 0;
    const track = () => {
      frame = 0;
      // The last section whose heading is above the reading line is current;
      // sections hidden by a filter are skipped so the marker stays honest.
      const line = window.innerHeight * 0.35;
      let current = "";
      for (const entry of sectionLinks) {
        if (entry.section.hidden) continue;
        if (current === "" || entry.section.getBoundingClientRect().top <= line) {
          current = entry.section.id;
        }
      }
      setActive(current);
    };
    const request = () => {
      if (frame === 0) frame = window.requestAnimationFrame(track);
    };
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request);
    track();
  }

  // Prompt builder: assembles a real prompt from the library text and adds the
  // target line, so a newcomer can paste a complete prompt without editing.
  const builder = document.querySelector("[data-prompt-builder]");

  if (builder !== null) {
    const taskSelect = builder.querySelector("[data-builder-task]");
    const targetSelect = builder.querySelector("[data-builder-target]");
    const targetText = builder.querySelector("[data-builder-target-text]");
    const targetTag = builder.querySelector(".prompt-builder__tag");
    const textEl = builder.querySelector("[data-builder-text]");
    const meta = builder.querySelector("[data-builder-meta]");
    const copyButton = builder.querySelector("[data-builder-copy]");
    const copyLabel = builder.querySelector("[data-builder-copy-label]");
    const copyDone = builder.querySelector("[data-builder-copy-done]");
    const openLink = builder.querySelector("[data-builder-open]");
    let current = "";
    const promptTextOf = (card) =>
      textOf(card.querySelector('[id^="prompt-"]'));

    const renderPrompt = (prompt) => {
      textEl.replaceChildren();
      for (const part of prompt.split(/(<[^<>]+>)/g)) {
        if (part === "") continue;
        if (/^<[^<>]+>$/.test(part)) {
          const slot = document.createElement("mark");
          slot.className = "prompt-builder__slot";
          slot.textContent = part;
          textEl.append(slot);
        } else {
          textEl.append(document.createTextNode(part));
        }
      }
    };

    const compose = () => {
      const selected = taskSelect.selectedOptions[0];
      const slug =
        selected === undefined ? "" : selected.getAttribute("data-prompt-task");
      const card = cardFor(slug);
      if (card === undefined) return;
      current = slug;
      const target = targetSelect.selectedOptions[0];
      targetText.textContent = target === undefined ? "" : textOf(target);
      renderPrompt(promptTextOf(card));
      meta.textContent = textOf(card.querySelector(".terminal-title"));
      openLink.setAttribute("href", `#prompt-${slug}`);
    };

    copyButton.addEventListener("click", async () => {
      const text = `${textOf(targetTag)}: ${textOf(targetText)}.\n\n${textOf(textEl)}`;
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        // Clipboard access can be denied: select the text so it can be copied.
        const range = document.createRange();
        range.selectNodeContents(textEl);
        const selection = window.getSelection();
        if (selection !== null) {
          selection.removeAllRanges();
          selection.addRange(range);
        }
      }
      if (copyLabel !== null) copyLabel.hidden = true;
      if (copyDone !== null) copyDone.hidden = false;
      window.setTimeout(() => {
        if (copyLabel !== null) copyLabel.hidden = false;
        if (copyDone !== null) copyDone.hidden = true;
      }, 2000);
    });

    openLink.addEventListener("click", (event) => {
      event.preventDefault();
      openPrompt(current);
    });

    taskSelect.addEventListener("change", compose);
    targetSelect.addEventListener("change", compose);
    compose();
  }
}
