# Keyi He — Portfolio (prototype)

Dependency-free static site (HTML / CSS / ES modules). No build step.

```bash
cd portfolio && python3 -m http.server 8000   # then open http://localhost:8000
```
Works on GitHub Pages as-is (hash routing: `#/`, `#/project/<slug>`, `#/about` …).

## Editing content
| What | Where |
|---|---|
| Name, positioning, intro, contact links, résumé PDF | `js/data/site.js` |
| Add / remove / reorder projects | `js/data/projects.js` (array order = home order, index, related, prev/next) |
| Project fields | `null` renders a yellow-highlighted placeholder, e.g. `[Project description — to be provided]` |
| Images / video | Set a media slot to `{ type: "image", src, alt }` or `{ type: "video", src, poster }` |
| Case-study sections | `js/views/project.js` → `SECTIONS` (10 sections; content comes from `project.caseStudy`) |
| Colours, type, spacing, motion | `css/tokens.css` |

## System notes
- Yellow `#FFD60A` is a signal colour (active nav, hover, progress, markers, "content needed"). It is never used as text on light backgrounds (1.3:1 contrast).
- Motion: char reveals, scroll reveals, preview parallax, yellow page wipe, cursor — all disabled/simplified under `prefers-reduced-motion`. Cursor is only enabled for fine pointers.
- Status: Home, global nav, persistent index, mobile menu and the case-study template are designed. Research / Playground / About / Résumé / Contact are routed stubs awaiting their templates.
