import { site } from "./data/site.js";
import { prefersReducedMotion } from "./util.js";
import { initHeader } from "./components/header.js";
import { initCursor } from "./components/cursor.js";
import { initProgress } from "./components/progress.js";
import { jumpTo } from "./components/indexNav.js";
import { homeView } from "./views/home.js";
import { projectView } from "./views/project.js";
import { pageView, hasPage } from "./views/page.js";

const app = document.getElementById("app");
const wipe = document.querySelector(".wipe");
const header = initHeader();
const updateProgress = initProgress();
initCursor();

history.scrollRestoration = "manual";
document.getElementById("menu").addEventListener("click", (e) => {
  const a = e.target.closest("[data-jump]");
  if (a) { e.preventDefault(); setTimeout(() => jumpTo(a.dataset.jump), 30); }
});

let cleanup = () => {};
let current = null;
const reduce = prefersReducedMotion;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function parse() {
  const [, a = "", b] = location.hash.replace(/^#/, "").split("/");
  if (a === "project" && b) return { key: `project/${b}`, name: "project", slug: b };
  if (a === "" ) return { key: "home", name: "home" };
  if (a === "work") return { key: "home", name: "home", scrollTo: "work" };
  if (hasPage(a)) return { key: a, name: "page", route: a };
  return { key: "home", name: "home" };
}

function build(r) {
  if (r.name === "project") return projectView(r.slug);
  if (r.name === "page") return pageView(r.route);
  return homeView({ scrollTo: r.scrollTo });
}

async function render() {
  const r = parse();
  // Same view, different anchor (Work ↔ Home): just scroll.
  if (current === r.key && r.name === "home") {
    document.getElementById(r.scrollTo || "intro")?.scrollIntoView({ behavior: reduce() ? "auto" : "smooth" });
    return;
  }
  const view = build(r) || build({ name: "home" });
  const first = current === null;
  current = r.key;

  if (!first && !reduce()) { wipe.className = "wipe is-in"; await sleep(420); }
  cleanup();
  header.close();
  app.innerHTML = view.html;
  scrollTo(0, 0);
  document.title = view.title ? `${view.title} — ${site.name}` : `${site.name} — Portfolio`;
  header.setActive(r.name === "project" || r.name === "home" ? "work" : r.route);
  header.setIndex(view.indexItems);
  cleanup = view.mount(app) || (() => {});
  updateProgress();
  document.documentElement.classList.add("is-ready");
  if (!first && !reduce()) { wipe.className = "wipe is-out"; await sleep(520); wipe.className = "wipe"; }
  if (!first) { (app.querySelector("h1") || app).setAttribute("tabindex", "-1"); app.querySelector("h1")?.focus({ preventScroll: true }); }
}

addEventListener("hashchange", render);
render();
