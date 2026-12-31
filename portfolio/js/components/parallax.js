import { prefersReducedMotion } from "../util.js";

// Light scroll-linked motion for preview frames: a gentle vertical drift
// and scale, driven by one rAF-throttled scroll listener. Writes only
// CSS variables (compositor-friendly transform in CSS).
export function initParallax(root) {
  if (prefersReducedMotion()) return () => {};
  const els = [...root.querySelectorAll("[data-parallax]")];
  let ticking = false;
  const update = () => {
    ticking = false;
    const vh = innerHeight;
    for (const el of els) {
      const r = el.parentElement.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) continue;
      const p = (r.top + r.height / 2 - vh / 2) / vh; // -1..1 around centre
      el.style.setProperty("--py", `${(p * -28).toFixed(1)}px`);
      el.style.setProperty("--ps", (1.06 - Math.min(1, Math.abs(p)) * 0.05).toFixed(3));
    }
  };
  const on = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener("scroll", on, { passive: true });
  addEventListener("resize", on);
  update();
  return () => { removeEventListener("scroll", on); removeEventListener("resize", on); };
}
