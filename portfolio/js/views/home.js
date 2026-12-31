import { site } from "../data/site.js";
import { projects } from "../data/projects.js";
import { esc, pad, ph, inline, splitChars, media } from "../util.js";
import { artwork } from "../components/artwork.js";
import { heroField } from "../components/heroField.js";
import { indexNav } from "../components/indexNav.js";
import { reveal } from "../components/reveal.js";
import { initParallax } from "../components/parallax.js";

export const homeIndexItems = () => [
  { id: "intro", label: "Introduction" },
  ...projects.map((p) => ({ id: p.slug, label: p.title })),
  { id: "contact", label: "Contact" },
];

function projectSection(p, i) {
  const previewInner = p.preview
    ? media(p.preview, { label: "Project image", cls: "media--bleed" })
    : `<div class="preview__art preview--${p.tone}">${artwork(p.pattern, p.tone)}
         <span class="media__label" data-placeholder>[Project image — to be uploaded]</span></div>`;
  return `
  <section class="project" id="${esc(p.slug)}" aria-labelledby="${esc(p.slug)}-t">
    <header class="project__head">
      <p class="eyebrow" data-reveal><span class="eyebrow__n">${pad(i + 1)}</span> / ${pad(projects.length)}</p>
      <h2 class="project__title split" id="${esc(p.slug)}-t" aria-label="${esc(p.title)}">${splitChars(p.title)}</h2>
    </header>
    <dl class="project__meta" data-reveal>
      <div><dt>Category</dt><dd>${inline(p.category, "Project category")}</dd></div>
      <div><dt>Date</dt><dd>${inline(p.date, "Project date")}</dd></div>
    </dl>
    <p class="project__desc" data-reveal>${inline(p.description, "Project description")}</p>
    <a class="btn" href="#/project/${esc(p.slug)}" data-reveal>View Project <span class="btn__arrow" aria-hidden="true">→</span></a>
    <a class="preview" href="#/project/${esc(p.slug)}" data-cursor="View" aria-label="View project: ${esc(p.title)}" tabindex="-1">
      <div class="preview__frame" data-parallax>${previewInner}</div>
    </a>
  </section>`;
}

export function homeView({ scrollTo } = {}) {
  const idx = indexNav(homeIndexItems(), { title: "Index" });
  const html = `
  <div class="shell">
    <aside class="shell__index">${idx.html}</aside>
    <div class="shell__main">
      <section class="hero" id="intro" aria-label="Introduction">
        <canvas class="hero__field" aria-hidden="true"></canvas>
        <div class="hero__content">
          <p class="eyebrow hero__kicker" data-reveal>
            ${site.focus.map(esc).join('<span class="sep" aria-hidden="true"></span>')}
          </p>
          <h1 class="hero__name split" aria-label="${esc(site.name)}">${splitChars(site.name)}</h1>
          <p class="hero__role" data-reveal>${inline(site.positioning, "Professional title", "to be confirmed")}</p>
          <p class="hero__intro" data-reveal>${inline(site.intro, "Personal introduction")}</p>
          <div class="hero__actions" data-reveal>
            <a class="btn btn--solid" href="#/work" data-scroll="${esc(projects[0]?.slug || "contact")}">Selected Work <span class="btn__arrow" aria-hidden="true">↓</span></a>
            <span class="hero__edu">${esc(site.role)}, ${esc(site.affiliation)}</span>
          </div>
        </div>
        <p class="hero__readout mono" aria-hidden="true">x ----  y ----</p>
        <p class="hero__scroll mono" aria-hidden="true"><i></i>Scroll</p>
      </section>

      <div class="work" id="work">
        <p class="work__label eyebrow" data-reveal>Selected Work <span class="work__count">(${pad(projects.length)})</span></p>
        ${projects.map(projectSection).join("")}
      </div>

      <section class="closing" id="contact" aria-labelledby="closing-t">
        <p class="eyebrow" data-reveal>Contact</p>
        <h2 class="closing__title split" id="closing-t" aria-label="Let’s make something precise.">${splitChars("Let’s make something precise.")}</h2>
        <ul class="closing__links" data-reveal>
          <li><span>Email</span>${inline(site.contact.email && `${site.contact.email}`, "Email address")}</li>
          <li><span>LinkedIn</span>${inline(site.contact.linkedin, "LinkedIn URL")}</li>
          <li><span>Other</span>${inline(site.contact.other, "Other professional link")}</li>
        </ul>
        <a class="btn btn--solid" href="#/contact" data-reveal>Contact page <span class="btn__arrow" aria-hidden="true">→</span></a>
      </section>
    </div>
  </div>`;

  return {
    html,
    indexItems: homeIndexItems(),
    mount(root) {
      idx.mount(root.querySelector(".index"));
      const stopField = heroField(root.querySelector(".hero__field"), root.querySelector(".hero__readout"));
      const stopReveal = reveal(root);
      const stopParallax = initParallax(root);
      root.querySelector("[data-scroll]")?.addEventListener("click", (e) => {
        e.preventDefault();
        document.getElementById("work").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      });
      if (scrollTo) requestAnimationFrame(() => document.getElementById(scrollTo)?.scrollIntoView());
      return () => { idx.destroy(); stopField(); stopReveal(); stopParallax(); };
    },
  };
}
