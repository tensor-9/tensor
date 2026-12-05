// Progressive reveal for the landing page. Content is visible without JS.
// The hero and the shelf carry their own entrance animations, so the generic
// reveal leaves them alone rather than fading the same content twice.
const sections = [...document.querySelectorAll(".cp-section, .cp-cta")].filter(
  (section) => section.querySelector("[data-agents-arc]") === null,
);
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

if (
  sections.length > 0 &&
  "IntersectionObserver" in window &&
  !reduceMotion.matches
) {
  sections.forEach((section) => section.classList.add("cp-reveal"));
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("cp-revealed");
        observer.unobserve(entry.target);
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
  );
  sections.forEach((section) => observer.observe(section));
}
