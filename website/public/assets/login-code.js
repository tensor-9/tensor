// The Aegis login-code result, running live. The calculation is the one
// recovered from the compiled APK and kept in aegis-otp.js; this module only
// moves the clock, shows the six digits and checks the published RFC values.
import { generateExampleCode } from "./aegis-otp.js";

const bench = document.querySelector("[data-login-bench]");

if (bench !== null) {
  const PERIOD = 30;
  const code = bench.querySelector("[data-login-code]");
  const bar = bench.querySelector("[data-login-bar]");
  const next = bench.querySelector("[data-login-next]");
  const clock = bench.querySelector("[data-login-clock]");
  const pause = bench.querySelector("[data-login-pause]");
  const matched = bench.querySelector("[data-login-check]");
  const total = bench.querySelector("[data-login-total]");
  const runningLabel = bench.querySelector("[data-when-running]");
  const pausedLabel = bench.querySelector("[data-when-paused]");
  const liveLabel = bench.querySelector("[data-login-live]");

  let timer = 0;
  let paused = false;
  let block = -1;
  let revision = 0;

  const render = async () => {
    const seconds = Math.floor(Date.now() / 1000);
    const current = Math.floor(seconds / PERIOD);
    const remaining = PERIOD - (seconds % PERIOD);

    if (next !== null) next.textContent = String(remaining);
    if (bar !== null) {
      bar.style.setProperty("--window", `${(remaining / PERIOD) * 100}%`);
    }
    if (current === block) return;

    // Only the block number changes the code, so the hash runs once per
    // window rather than once per tick.
    block = current;
    const expected = current;
    const currentRevision = ++revision;
    try {
      const value = await generateExampleCode(current * PERIOD);
      if (currentRevision !== revision || block !== expected) return;
      if (code !== null) code.textContent = value;
    } catch {
      // Keep the last code, or the static example if the first call failed.
    }
  };

  const stop = () => {
    if (timer !== 0) {
      window.clearInterval(timer);
      timer = 0;
    }
  };

  const start = () => {
    stop();
    if (paused) return;
    render();
    timer = window.setInterval(render, 1000);
  };

  if (clock !== null) clock.hidden = false;
  start();

  if (pause !== null) {
    pause.addEventListener("click", () => {
      paused = !paused;
      pause.setAttribute("aria-pressed", String(paused));
      if (runningLabel !== null) runningLabel.hidden = paused;
      if (pausedLabel !== null) pausedLabel.hidden = !paused;
      if (liveLabel !== null) liveLabel.hidden = paused;
      if (paused) stop();
      else start();
    });
  }

  // Stop ticking while the page is hidden, and catch up when it returns.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") start();
    else stop();
  });

  // The standard publishes reference codes for this exact key. Checking both
  // six- and eight-digit forms gives twelve comparisons.
  const verify = async () => {
    try {
      const response = await fetch(
        new URL("../showcase/aegis/test-vectors.json", import.meta.url),
      );
      if (!response.ok) return;
      const { vectors } = await response.json();
      let passed = 0;
      let checks = 0;
      for (const vector of vectors) {
        for (const digits of [6, 8]) {
          checks += 1;
          const value = await generateExampleCode(vector.seconds, digits);
          if (value === vector.sha1.slice(-digits)) passed += 1;
        }
      }
      if (matched !== null) matched.textContent = String(passed);
      if (total !== null) total.textContent = String(checks);
    } catch {
      // Leave the placeholder dash: the check did not run.
    }
  };

  verify();
}
