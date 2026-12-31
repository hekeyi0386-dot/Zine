import { esc, ph } from "../util.js";
import { reveal } from "../components/reveal.js";
import { splitChars } from "../util.js";

// Stub pages for sections not designed yet. They keep the architecture
// (routes, nav state, transitions) real while content is pending.
const PAGES = {
  research: { title: "Research", lede: "Academic research, independent studies, design exploration and emerging technology.", slots: ["Research entry", "Independent study", "Design exploration"] },
  playground: { title: "Playground", lede: "Personal projects, creative coding, photography and interactive experiments.", slots: ["My Garden", "My Design Mind"], named: true },
  about: { title: "About", lede: "Background, interests, education, design philosophy and creative journey.", slots: ["Story", "Education", "Design philosophy"] },
  resume: { title: "Résumé", lede: "A downloadable PDF will live here.", slots: ["Résumé PDF"] },
  contact: { title: "Contact", lede: "Ways to reach me.", slots: ["Email address", "LinkedIn URL", "Other professional link"] },
};

export const hasPage = (r) => r in PAGES;

export function pageView(route) {
  const pg = PAGES[route];
  const html = `
  <section class="page">
    <p class="eyebrow" data-reveal>${esc(pg.title)}</p>
    <h1 class="page__title split" aria-label="${esc(pg.title)}">${splitChars(pg.title)}</h1>
    <p class="page__lede" data-reveal>${esc(pg.lede)}</p>
    <ul class="page__slots" data-reveal>
      ${pg.slots.map((s) => `<li>${pg.named ? `<strong>${esc(s)}</strong> ` : ""}${pg.named ? ph("Project details") : ph(s)}</li>`).join("")}
    </ul>
    <p class="page__note mono">Page template — next in the build.</p>
  </section>`;
  return { html, indexItems: null, title: pg.title, mount: (root) => reveal(root) };
}
