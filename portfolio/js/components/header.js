import { nav, site } from "../data/site.js";
import { esc } from "../util.js";

// Global header + mobile menu. Index items (per page) are injected into
// the mobile menu so the "persistent index" becomes a compact menu section.
export function initHeader() {
  const header = document.querySelector(".header");
  header.innerHTML = `
    <a class="header__brand" href="#/" data-cursor="Home" aria-label="${esc(site.name)} — home">
      <span class="header__dot" aria-hidden="true"></span>${esc(site.name)}
    </a>
    <nav class="header__nav" aria-label="Primary">
      ${nav.map((n) => `<a href="#/${n.route}" data-route="${n.route}" class="nav-link">${esc(n.label)}</a>`).join("")}
    </nav>
    <button class="header__menu" type="button" aria-expanded="false" aria-controls="menu">
      <span class="header__menu-label">Menu</span><span class="header__menu-icon" aria-hidden="true"><i></i><i></i></span>
    </button>`;

  const menu = document.getElementById("menu");
  menu.innerHTML = `
    <div class="menu__inner">
      <nav aria-label="Primary mobile" class="menu__primary">
        ${nav.map((n, i) => `<a href="#/${n.route}" data-route="${n.route}" class="menu__link"><span>${String(i + 1).padStart(2, "0")}</span>${esc(n.label)}</a>`).join("")}
      </nav>
      <div class="menu__index" hidden>
        <p class="menu__index-title">On this page</p>
        <ol class="menu__index-list"></ol>
      </div>
    </div>`;

  const btn = header.querySelector(".header__menu");
  const setOpen = (open) => {
    btn.setAttribute("aria-expanded", String(open));
    btn.querySelector(".header__menu-label").textContent = open ? "Close" : "Menu";
    document.documentElement.classList.toggle("menu-open", open);
    menu.setAttribute("aria-hidden", String(!open));
    menu.inert = !open;
    if (open) menu.querySelector("a")?.focus({ preventScroll: true });
  };
  setOpen(false);
  btn.addEventListener("click", () => setOpen(btn.getAttribute("aria-expanded") !== "true"));
  addEventListener("keydown", (e) => { if (e.key === "Escape" && btn.getAttribute("aria-expanded") === "true") { setOpen(false); btn.focus(); } });
  menu.addEventListener("click", (e) => { if (e.target.closest("a, [data-jump]")) setOpen(false); });

  return {
    setActive(route) {
      document.querySelectorAll("[data-route]").forEach((a) => {
        const on = a.dataset.route === route;
        a.classList.toggle("is-active", on);
        on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
      });
    },
    setIndex(items) { // [{id,label}] or null
      const wrap = menu.querySelector(".menu__index");
      wrap.hidden = !items?.length;
      menu.querySelector(".menu__index-list").innerHTML = (items || [])
        .map((it, i) => `<li><a href="#${esc(it.id)}" data-jump="${esc(it.id)}"><span>${String(i + 1).padStart(2, "0")}</span>${esc(it.label)}</a></li>`).join("");
    },
    close: () => setOpen(false),
  };
}
