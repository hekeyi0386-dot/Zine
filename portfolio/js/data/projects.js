// ─────────────────────────────────────────────────────────────
// Centralized project data.
//
// • Add a project  → append an object.   • Remove → delete it.
// • Reorder        → change array order (home, index nav, related
//                    projects and prev/next all follow).
// • Any field left `null` renders as an editable placeholder.
//
// Media slots accept: null (placeholder) or
//   { type: "image", src: "assets/x.jpg", alt: "…" }
//   { type: "video", src: "assets/x.mp4", poster: "assets/x.jpg" }
// ─────────────────────────────────────────────────────────────

const emptyCaseStudy = () => ({
  overview:  { summary: null, media: null },
  context:   { context: null, problem: null },
  role:      { role: null, responsibilities: null },
  team:      { team: null, timeline: null },
  research:  { summary: null, methods: null, insights: null, media: [null, null] },
  process:   { summary: null, media: [null, null] },
  decisions: [], // [{ title, body, media }] — empty → three placeholder slots
  solution:  { summary: null, media: [null, null, null] },
  outcome:   { outcome: null, reflection: null },
});

export const projects = [
  {
    slug: "lotus-food-company",
    title: "Lotus Food Company",
    category: null,   // [Project category — to be provided]
    description: null, // [Project description — to be provided]
    date: null,        // [Project date — to be provided]
    tone: "light",     // visual tone of the placeholder preview: light | dark | yellow
    pattern: "rings",  // placeholder artwork: rings | trace | grid
    preview: null,     // media slot for the home preview
    hero: null,        // media slot for the case study header
    caseStudy: emptyCaseStudy(),
  },
  {
    slug: "human-trace",
    title: "Human Trace",
    category: null,
    description: null,
    date: null,
    tone: "dark",
    pattern: "trace",
    preview: null,
    hero: null,
    caseStudy: emptyCaseStudy(),
  },
  {
    slug: "daiva",
    title: "DAIVA",
    category: null,
    description: null,
    date: null,
    tone: "yellow",
    pattern: "grid",
    preview: null,
    hero: null,
    caseStudy: emptyCaseStudy(),
  },
];

export const getProject = (slug) => projects.find((p) => p.slug === slug);
