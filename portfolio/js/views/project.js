import { projects, getProject } from "../data/projects.js";
import { esc, pad, ph, field, inline, media, splitChars } from "../util.js";
import { artwork } from "../components/artwork.js";
import { indexNav } from "../components/indexNav.js";
import { reveal } from "../components/reveal.js";

// ── Reusable case-study template ───────────────────────────────
// Each section = { id, title, render(project) → html }.
// Content comes from project.caseStudy; nothing is written here.
const sec = (n, id, title, body) => `
  <section class="cs" id="${id}" aria-labelledby="${id}-t">
    <header class="cs__head" data-reveal>
      <span class="cs__num mono">${pad(n)}</span>
      <h2 class="cs__title" id="${id}-t">${esc(title)}</h2>
    </header>
    <div class="cs__body">${body}</div>
  </section>`;

const block = (label, html) => `<div class="block" data-reveal><h3 class="block__label">${esc(label)}</h3><div class="prose">${html}</div></div>`;
const mediaRow = (slots, label, ratio = "4 / 3", n = slots.length) =>
  `<div class="media-row media-row--${n}" data-reveal>${slots.map((s, i) => media(s, { label: `${label} ${pad(i + 1)}`, ratio })).join("")}</div>`;

export const SECTIONS = [
  { id: "overview", title: "Project overview", render: (p) => { const c = p.caseStudy.overview;
    return block("Summary", field(c.summary ?? p.description, "Project overview")) + `<div data-reveal>${media(c.media, { label: "Overview image", ratio: "16 / 9" })}</div>`; } },
  { id: "context", title: "Context and problem", render: (p) => { const c = p.caseStudy.context;
    return block("Context", field(c.context, "Project context")) + block("Problem", field(c.problem, "Problem statement")); } },
  { id: "role", title: "My role", render: (p) => { const c = p.caseStudy.role;
    return block("Role", field(c.role, "My role")) + block("Responsibilities", field(c.responsibilities, "Responsibilities")); } },
  { id: "team", title: "Team and timeline", render: (p) => { const c = p.caseStudy.team;
    return block("Team", field(c.team, "Team members")) + block("Timeline", field(c.timeline ?? p.date, "Project timeline")); } },
  { id: "research", title: "Research and discovery", render: (p) => { const c = p.caseStudy.research;
    return block("Summary", field(c.summary, "Research summary", "to be documented")) + block("Methods", field(c.methods, "Research methods", "to be documented")) +
      block("Insights", field(c.insights, "Key insights", "to be documented")) + mediaRow(c.media, "Research image"); } },
  { id: "process", title: "Design process", render: (p) => { const c = p.caseStudy.process;
    return block("Process", field(c.summary, "Design process", "to be documented")) + mediaRow(c.media, "Process image"); } },
  { id: "decisions", title: "Key design decisions", render: (p) => {
    const list = p.caseStudy.decisions?.length ? p.caseStudy.decisions : [null, null, null];
    return list.map((d, i) => `<article class="decision" data-reveal>
      <span class="decision__n mono">D${pad(i + 1)}</span>
      <div><h3 class="decision__title">${d?.title ? esc(d.title) : ph(`Decision ${pad(i + 1)} title`, "to be documented")}</h3>
      <div class="prose">${field(d?.body, `Decision ${pad(i + 1)} rationale`, "to be documented")}</div></div>
      ${d?.media ? media(d.media, { ratio: "4 / 3" }) : ""}</article>`).join(""); } },
  { id: "solution", title: "Final solution", render: (p) => { const c = p.caseStudy.solution;
    return block("Solution", field(c.summary, "Final solution")) +
      `<div data-reveal>${media(c.media[0], { label: "Final solution image", ratio: "16 / 9" })}</div>` + mediaRow(c.media.slice(1), "Final solution image", "4 / 3"); } },
  { id: "outcome", title: "Outcome and reflection", render: (p) => { const c = p.caseStudy.outcome;
    return block("Outcome", field(c.outcome, "Project outcome")) + block("Reflection", field(c.reflection, "Reflection")); } },
  { id: "related", title: "Related projects", render: (p) => {
    const others = projects.filter((x) => x.slug !== p.slug);
    return `<ul class="related" data-reveal>${others.map((o) => `<li><a class="related__item" href="#/project/${esc(o.slug)}" data-cursor="View">
      <div class="related__thumb preview--${o.tone}">${artwork(o.pattern, o.tone)}</div>
      <div><span class="eyebrow">${inline(o.category, "Project category")}</span><span class="related__name">${esc(o.title)}</span></div>
      <span class="btn__arrow" aria-hidden="true">→</span></a></li>`).join("") || `<li>${ph("Related projects")}</li>`}</ul>`; } },
];

export const sectionItems = () => SECTIONS.map(({ id, title }) => ({ id, label: title }));

export function projectView(slug) {
  const p = getProject(slug);
  if (!p) return null;
  const i = projects.indexOf(p);
  const next = projects[(i + 1) % projects.length];
  const prev = projects[(i - 1 + projects.length) % projects.length];
  const items = sectionItems();
  const idx = indexNav(items, { title: "Case study" });

  const heroMedia = p.hero
    ? media(p.hero, { label: "Hero image", ratio: "21 / 9" })
    : `<figure class="media media--ph preview--${p.tone} media--art" style="--ratio:21 / 9">${artwork(p.pattern, p.tone)}<span class="media__label" data-placeholder>[Hero image — to be uploaded]</span></figure>`;

  const html = `
  <div class="shell">
    <aside class="shell__index">${idx.html}</aside>
    <article class="shell__main case">
      <header class="case__hero">
        <a class="back" href="#/work" data-cursor="Back">← All work</a>
        <p class="eyebrow" data-reveal><span class="eyebrow__n">${pad(i + 1)}</span> / ${pad(projects.length)}</p>
        <h1 class="case__title split" aria-label="${esc(p.title)}">${splitChars(p.title)}</h1>
        <dl class="case__meta" data-reveal>
          <div><dt>Category</dt><dd>${inline(p.category, "Project category")}</dd></div>
          <div><dt>Date</dt><dd>${inline(p.date, "Project date")}</dd></div>
          <div><dt>Role</dt><dd>${inline(p.caseStudy.role.role, "My role")}</dd></div>
        </dl>
        <div class="case__heroMedia" data-reveal>${heroMedia}</div>
      </header>
      ${SECTIONS.map((s, n) => sec(n + 1, s.id, s.title, s.render(p))).join("")}
      <nav class="pager" aria-label="Project navigation">
        <a href="#/project/${esc(prev.slug)}" data-cursor="Prev"><span class="eyebrow">Previous</span><strong>${esc(prev.title)}</strong></a>
        <a href="#/project/${esc(next.slug)}" data-cursor="Next" class="pager__next"><span class="eyebrow">Next project</span><strong>${esc(next.title)} →</strong></a>
      </nav>
    </article>
  </div>`;

  return {
    html, indexItems: items, title: p.title,
    mount(root) {
      idx.mount(root.querySelector(".index"));
      const stop = reveal(root);
      return () => { idx.destroy(); stop(); };
    },
  };
}
