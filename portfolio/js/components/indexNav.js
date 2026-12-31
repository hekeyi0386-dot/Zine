import { pad, clamp, esc } from "../util.js";

/**
 * Persistent index (desktop) — also reused for case-study sections.
 * items: [{ id, label }]  where id is the element id to jump to.
 * Returns { el, mount(), destroy() }.
 */
export function indexNav(items, { title = "Index" } = {}) {
  const html = `<nav class="index" aria-label="${esc(title)}">
    <p class="index__title">${esc(title)}</p>
    <div class="index__track" aria-hidden="true"><i class="index__fill"></i></div>
    <ol class="index__list">
      ${items.map((it, i) => `<li><a href="#${esc(it.id)}" data-jump="${esc(it.id)}" class="index__link">
        <span class="index__num">${pad(i + 1)}</span><span class="index__label">${esc(it.label)}</span></a></li>`).join("")}
    </ol>
  </nav>`;

  let cleanup = () => {};
  function mount(root) {
    const links = [...root.querySelectorAll(".index__link")];
    const fill = root.querySelector(".index__fill");
    const targets = items.map((it) => document.getElementById(it.id));
    let active = -1, ticking = false;

    const update = () => {
      ticking = false;
      const mid = innerHeight * 0.4;
      let idx = 0;
      targets.forEach((t, i) => { if (t && t.getBoundingClientRect().top <= mid) idx = i; });
      if (idx !== active) {
        active = idx;
        links.forEach((l, i) => { l.classList.toggle("is-active", i === idx); i === idx ? l.setAttribute("aria-current", "true") : l.removeAttribute("aria-current"); });
        window.dispatchEvent(new CustomEvent("index:change", { detail: { id: items[idx].id, index: idx } }));
      }
      const first = targets[0], last = targets[targets.length - 1];
      if (first && last) {
        const start = first.offsetTop, end = last.offsetTop + last.offsetHeight - innerHeight;
        fill.style.transform = `scaleY(${clamp((scrollY - start) / Math.max(1, end - start), 0, 1)})`;
      }
    };
    const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    const onClick = (e) => {
      const a = e.target.closest("[data-jump]");
      if (!a) return;
      e.preventDefault();
      jumpTo(a.dataset.jump);
    };
    root.addEventListener("click", onClick);
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onScroll);
    update();
    cleanup = () => { root.removeEventListener("click", onClick); removeEventListener("scroll", onScroll); removeEventListener("resize", onScroll); };
  }
  return { html, mount, destroy: () => cleanup() };
}

export function jumpTo(id) {
  const t = document.getElementById(id);
  if (!t) return;
  t.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  // Move focus for keyboard / screen-reader users without scrolling again.
  t.setAttribute("tabindex", "-1");
  t.focus({ preventScroll: true });
}
