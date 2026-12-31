import { isFinePointer, prefersReducedMotion } from "../util.js";

// A small ring that follows the pointer. It grows over interactive
// elements and shows a word over elements with [data-cursor="Word"].
export function initCursor() {
  if (!isFinePointer()) return;
  const el = document.createElement("div");
  el.className = "cursor";
  el.setAttribute("aria-hidden", "true");
  el.innerHTML = `<span class="cursor__label"></span>`;
  document.body.append(el);
  document.documentElement.classList.add("has-cursor");

  const label = el.firstElementChild;
  const reduce = prefersReducedMotion();
  let x = -100, y = -100, cx = x, cy = y, raf = 0;

  const tick = () => {
    cx += (x - cx) * (reduce ? 1 : 0.22);
    cy += (y - cy) * (reduce ? 1 : 0.22);
    el.style.transform = `translate3d(${cx}px, ${cy}px, 0)`;
    raf = Math.abs(x - cx) + Math.abs(y - cy) > 0.1 ? requestAnimationFrame(tick) : 0;
  };
  addEventListener("pointermove", (e) => {
    x = e.clientX; y = e.clientY;
    el.classList.add("is-on");
    if (!raf) raf = requestAnimationFrame(tick);
  }, { passive: true });
  document.addEventListener("pointerleave", () => el.classList.remove("is-on"));
  addEventListener("pointerdown", () => el.classList.add("is-down"));
  addEventListener("pointerup", () => el.classList.remove("is-down"));

  document.addEventListener("pointerover", (e) => {
    const t = e.target.closest?.("[data-cursor], a, button, [role=button], summary");
    const word = t?.dataset?.cursor;
    el.classList.toggle("is-link", !!t && !word);
    el.classList.toggle("is-word", !!word);
    label.textContent = word || "";
  });
}
