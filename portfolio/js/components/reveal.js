import { prefersReducedMotion } from "../util.js";

// Adds .is-in to [data-reveal] elements as they enter the viewport.
export function reveal(root) {
  const els = [...root.querySelectorAll("[data-reveal], .split")];
  if (prefersReducedMotion() || !("IntersectionObserver" in window)) {
    els.forEach((e) => e.classList.add("is-in"));
    return () => {};
  }
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
  els.forEach((e) => io.observe(e));
  return () => io.disconnect();
}
