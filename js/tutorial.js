/* Design... I guess?  -  onboarding tutorial (spotlight). A separate module: it only READS the zine's state
   (window.__zine) and never drives the zine itself. Content of the steps: js/tutorial.config.js

   It runs once per visit: every refresh / re-opening of the site starts it again (nothing is stored).
   Testing:  Shift+Esc skips it;  ZineTutorial.start() in the console runs it right now.                          */
(() => {
  "use strict";
  const CFG = window.ZINE_TUTORIAL;
  if (!CFG) return;
  const Z = () => window.__zine;
  const REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);

  const NO_HOVER = matchMedia("(hover: none)").matches;
  let ran = false;                                               // only for this visit; a refresh starts from zero

  // ---------------------------------------------------------------- what is highlighted
  const rectOf = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return r.width > 1 && r.height > 1 ? { x: r.left, y: r.top, w: r.width, h: r.height } : null; };
  const union = (list) => {
    list = list.filter(Boolean);
    if (!list.length) return null;
    const x0 = Math.min(...list.map((r) => r.x)), y0 = Math.min(...list.map((r) => r.y));
    const x1 = Math.max(...list.map((r) => r.x + r.w)), y1 = Math.max(...list.map((r) => r.y + r.h));
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  };
  const pageRect = () => {                                       // the visible page(s) of the zine
    const S = Z().S;
    return S.mode === "focus" ? rectOf(S.faces[S.focus][S.side]) : union(S.faces.map((f) => rectOf(f[S.side])));
  };
  const visiblePages = () => {                                   // what the visitor can see of the zine, neighbours included
    const S = Z().S;
    if (S.mode !== "focus") return pageRect();
    return union([S.focus - 1, S.focus, S.focus + 1].filter((k) => k >= 0 && k < S.faces.length).map((k) => rectOf(S.faces[k][S.side])));
  };
  const TARGETS = {
    zine: pageRect,
    gridCardHome: () => rectOf(document.querySelector("#home")),
    nextChevron: () => rectOf(document.querySelector("#next")),
    viewFullZine: () => rectOf(document.querySelector("#stripBtn")),
    turnOver: () => rectOf(document.querySelector("#turnBtn")),
    journey: () => rectOf(document.querySelector("#journey")),
    // the drawing, the room the Grid Card slides in, and the card itself while it is out
    drawingAndCard: () => {
      const z = Z(), d = z.drawingRect();
      if (!d) return rectOf(z.S.faces[z.S.focus] && z.S.faces[z.S.focus].front);
      const m = z.C.scan.cardMarginStripes * (d.sw / z.S.dpr), my = d.css.h * z.C.scan.cardMarginY;
      const room = { x: d.css.x - m, y: d.css.y - my, w: d.css.w + 2 * m + d.css.h * 0.13, h: d.css.h + 2 * my + 40 };
      return union([room, cardOut() ? rectOf(document.querySelector("#viewer")) : null]);
    }
  };
  const cardOut = () => { const st = Z().S.card.state; return st === "held" || st === "placed" || st === "aligned"; };
  // the card's slot (a little taller, so the "release to tuck away" label stays lit) and, while it is out, the Grid Card itself
  TARGETS.storageAndCard = () => {
    const h = rectOf(document.querySelector("#home"));
    return [h && { x: h.x, y: h.y - 46, w: h.w, h: h.h + 46 }, cardOut() ? rectOf(document.querySelector("#viewer")) : null];
  };
  const targetRects = (name) => {                                // always a list: the first one is what the hint points at
    const v = TARGETS[name] ? TARGETS[name]() : rectOf(document.querySelector(name));
    return (Array.isArray(v) ? v : [v]).filter(Boolean);
  };

  // ---------------------------------------------------------------- when a step starts, ends, and which phase it is in
  const idle = () => { const S = Z().S; return S.settled && !S.card.dragging; };
  const TRIGGERS = {
    overviewIdle: () => Z().S.mode === "overview" && idle(),
    focusIdle: () => Z().S.mode === "focus" && idle(),
    focusSettled: () => Z().S.mode === "focus" && Z().S.settled          // (the card may still be in the visitor's hand)
  };
  const COMPLETIONS = {
    enteredFocus: () => Z().S.mode === "focus",
    scanimationTried: (step) => {                                // the card is on the drawing and has really been slid
      const z = Z(), c = z.S.card, d = z.drawingRect();
      return !!d && c.state === "aligned" && c.slid > (d.sw / z.S.dpr) * (step.slideStripes || 10);
    },
    cardStored: () => Z().S.mode === "focus" && Z().S.card.state === "home" && !Z().S.card.dragging,   // let go and tucked away in its slot
    backToOverview: () => Z().S.mode === "overview" && Z().S.settled,
    turnedOver: () => Z().S.mode === "overview" && Z().S.side === "back" && Z().S.settled,
    hoveredJourney: (step) => T.dwell >= (NO_HOVER ? step.dwellTouchMs || 4500 : step.dwellMs || 1200)
  };
  const RESOLVERS = {
    gridCard: () => {
      const z = Z(), S = z.S;
      if (S.mode === "overview") return S.settled ? "recover" : "wait";
      if (S.mode !== "focus" || !S.settled) return "wait";
      if (!z.hasDrawing()) return "noScan";                      // a page without scanimation: lead the visitor to one
      const st = S.card.state;
      return st === "held" || st === "placed" || st === "aligned" ? "slide" : "pickup";
    }
  };

  // ---------------------------------------------------------------- the overlay
  let T = null;                                                  // the running tutorial, null when idle
  const mk = (tag, cls, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; };
  const ARROW_SVG = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4 C 20 16, 28 28, 24 42"/><path d="M13 31 L24 43 L35 31"/></svg>';

  const NS = "http://www.w3.org/2000/svg";
  function build() {
    const root = mk("div"); root.id = "tut"; root.setAttribute("aria-hidden", "true");
    root.style.setProperty("--tut-dim", CFG.dim);
    const dim = document.createElementNS(NS, "svg"), shade = document.createElementNS(NS, "path");   // the dimmed overlay, with a hole per highlight
    dim.setAttribute("class", "tut-dim"); shade.setAttribute("fill-rule", "evenodd"); shade.setAttribute("fill", CFG.dim);
    dim.appendChild(shade); root.appendChild(dim);
    const glows = mk("div", "tut-glows", root), blocks = mk("div", "tut-blocks", root), all = mk("i", "tut-block all", root);
    const hint = mk("div", "tut-hint", root), inner = mk("div", "tut-inner", hint);
    const body = mk("div", "tut-body", inner), text = mk("p", "tut-text", body), extra = mk("div", "tut-extra", body);
    const arrow = mk("div", "tut-arrow", inner), arrowArt = mk("div", "tut-arrow-art", arrow);
    document.body.appendChild(root);
    return { root, dim, shade, glows, blocks, all, hint, inner, body, text, extra, arrow, arrowArt };
  }
  const pool = (parent, cls, n) => { while (parent.children.length < n) mk("i", cls, parent); for (let k = 0; k < parent.children.length; k++) parent.children[k].style.display = k < n ? "" : "none"; return parent.children; };

  // the words of a phase in the current language (English = the config, Chinese = js/i18n.js); drawn art is English, so Chinese shows text unless there is an `artZh`
  function words(cfg) {
    const z = Z().C.lang === "zh" && window.ZINE_I18N && window.ZINE_I18N.zh.tutorial[cfg.key];
    if (!z) return { hint: cfg.hint, art: cfg.art, legend: (cfg.legend || []).map((l) => l.text), note: cfg.note };
    return { hint: z.hint || cfg.hint, art: cfg.artZh || null, legend: z.legend || (cfg.legend || []).map((l) => l.text), note: z.note || cfg.note };
  }
  function fillHint(cfg) {
    const d = T.dom, w = words(cfg);
    d.text.replaceChildren();
    if (w.art) { const i = new Image(); i.src = w.art; i.alt = w.hint; i.className = "tut-art"; d.text.appendChild(i); }
    else d.text.textContent = w.hint;
    d.extra.replaceChildren();
    (cfg.legend || []).forEach((l, i) => {
      const p = mk("p", "", d.extra), dot = mk("span", "tut-dot", p); dot.dataset.c = l.dot;
      p.append(w.legend[i] || l.text);
    });
    if (w.note) mk("p", "tut-note", d.extra).textContent = w.note;
    d.extra.style.display = d.extra.childNodes.length ? "" : "none";
    d.inner.dataset.size = cfg.size || "md";
    d.hint.style.setProperty("--tut-max", (cfg.maxWidth || 400) * (Z().C.lang === "zh" ? 1.5 : 1) + "px");   // Chinese has no spaces to break at: give it room
    T.hasArrow = cfg.arrow !== false;
    d.arrow.style.display = T.hasArrow ? "" : "none";
    d.arrowArt.replaceChildren();
    if (T.hasArrow) {
      if (cfg.arrow) { const i = new Image(); i.src = cfg.arrow; i.alt = ""; d.arrowArt.appendChild(i); }
      else d.arrowArt.innerHTML = ARROW_SVG;
    }
    T.rotateArrow = cfg.arrowRotate !== false;
    // measured once, to the real width of the words (not the box they could fill); placement is then pure arithmetic
    d.body.style.width = "";
    const wide = (el) => { const r = document.createRange(); r.selectNodeContents(el); const b = r.getBoundingClientRect(); return b.width; };
    const lines = [d.text, ...d.extra.children];
    const tight = Math.ceil(Math.max(...lines.map((el) => (el.querySelector && el.querySelector("img") ? el.getBoundingClientRect().width : wide(el))))) + 4;
    d.body.style.width = `${Math.min(tight, d.body.offsetWidth)}px`;
    T.tw = d.body.offsetWidth; T.th = d.body.offsetHeight;
  }
  function showHint(cfg) {
    const tok = ++T.hintTok, tr = cfg.transition || {};
    const swap = () => {
      if (!T || tok !== T.hintTok) return;
      fillHint(cfg);
      T.hintReady = true;
      setTimeout(() => { if (T && tok === T.hintTok) T.dom.inner.classList.add("in"); }, REDUCE ? 0 : tr.hintDelayMs == null ? 300 : tr.hintDelayMs);
    };
    if (T.hintReady) { T.dom.inner.classList.remove("in"); T.hintReady = false; setTimeout(swap, REDUCE ? 0 : 230); }   // one hint at a time
    else swap();
  }
  function hideHint() {
    if (!T) return;
    T.hintTok++;
    T.dom.inner.classList.remove("in");
    T.hintReady = false;
  }

  // ---------------------------------------------------------------- steps and phases
  const phaseCfg = (step, name) => {
    if (!name || name === "wait") return null;
    return Object.assign({}, step, name === "main" ? {} : step[name], { key: name === "main" ? step.id : `${step.id}.${name}` });
  };
  function setPhase(name, now) {
    const step = CFG.steps[T.i];
    T.phase = name;
    const cfg = phaseCfg(step, name);
    T.cfg = cfg;
    if (!cfg) { hideHint(); T.waitSince = now; return; }
    T.waitSince = 0;
    T.from = T.rects || [{ x: -innerWidth, y: -innerHeight, w: innerWidth * 3, h: innerHeight * 3 }];   // the first spotlight closes in from "everything lit"
    T.t0 = now; T.ms = REDUCE ? 1 : (cfg.transition && cfg.transition.spotlightMs) || 600;
    showHint(cfg);
  }
  function nextStep(now) {
    T.i++;
    T.cfg = null; T.phase = null; T.dwell = 0;
    hideHint();
    if (T.i >= CFG.steps.length) { finish(); return; }
    T.stage = "pending"; T.waitSince = now;
  }
  function evaluate(now, dt) {
    const step = CFG.steps[T.i];
    if (T.holdUntil && now < T.holdUntil) return;
    T.holdUntil = 0;
    if (T.stage === "pending") {
      if (TRIGGERS[step.trigger]()) { T.stage = "showing"; T.phase = undefined; } else return;
    }
    if (step.completion === "hoveredJourney" && T.cfg) {
      if (NO_HOVER) { if (T.hintReady) T.dwell += dt; }              // a finger cannot hover: the hint simply stays a few seconds (or a tap on the line ends it)
      else {                                                         // the pointer has to rest over the journey line
        const r = TARGETS.journey(), p = T.pointer;
        if (r && p && p.x >= r.x - 12 && p.x <= r.x + r.w + 12 && p.y >= r.y - 12 && p.y <= r.y + r.h + 12) T.dwell += dt;
      }
    }
    if (COMPLETIONS[step.completion](step)) {
      hideHint();
      T.cfg = null; T.phase = "wait";
      T.holdUntil = now + (step.afterMs || 0);
      nextStep(now);
      return;
    }
    const name = step.phaseResolver ? RESOLVERS[step.phaseResolver]() : "main";
    if (name !== T.phase) setPhase(name, now);
  }

  // ---------------------------------------------------------------- one frame
  function placeHint(rects, cfg) {
    const rect = rects[0];
    const d = T.dom, pos = cfg.position || {}, gap = pos.gap == null ? 16 : pos.gap, margin = 14;
    const aw = T.hasArrow ? (innerWidth <= 640 ? 40 : 56) : 0, ag = T.hasArrow ? 6 : 0, vw = innerWidth, vh = innerHeight;
    const size = (side) => (side === "above" || side === "below" ? { w: Math.max(T.tw, aw), h: T.th + ag + aw } : { w: T.tw + ag + aw, h: Math.max(T.th, aw) });
    // never cover the zine, the card's slot, the journey line or the buttons (unless that is the highlight itself)
    const keep = [visiblePages(), "#home", "#journey", "#turnBtn", "#stripBtn", "#lang"].map((k) => (typeof k === "string" ? rectOf(document.querySelector(k)) : k));
    const cand = (pos.prefer && pos.prefer.length ? pos.prefer : ["above", "below"]).concat(["above", "below", "left", "right"]).filter((s, i, a) => a.indexOf(s) === i).map((side, order) => {
      const s = size(side);
      let x, y;
      if (side === "above" || side === "below") {
        x = pos.align === "end" ? rect.x + rect.w - s.w : pos.align === "start" ? rect.x : rect.x + rect.w / 2 - s.w / 2;
        y = side === "above" ? rect.y - gap - s.h : rect.y + rect.h + gap;
      } else {
        x = side === "left" ? rect.x - gap - s.w : rect.x + rect.w + gap;
        y = rect.y + rect.h / 2 - s.h / 2;
      }
      const cx = clamp(x, margin, Math.max(margin, vw - s.w - margin)), cy = clamp(y, margin, Math.max(margin, vh - s.h - margin));
      const box = { x: cx, y: cy, w: s.w, h: s.h };
      const ov = (a, b) => (b ? Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)) : 0);
      let score = order * 40 + (Math.abs(cx - x) + Math.abs(cy - y)) * 60 + rects.reduce((a, r) => a + ov(box, r), 0) * 4;
      keep.forEach((k) => { if (k && !rects.some((r) => ov(k, r) >= 0.5 * Math.min(k.w * k.h, r.w * r.h))) score += ov(box, k); });
      return { side, box, score };
    });
    cand.sort((a, b) => a.score - b.score);
    let best = cand[0];
    const cur = cand.find((c) => c.side === T.side);
    if (cur && cur.score <= best.score + 2500) best = cur;                 // do not flip sides for a small gain
    T.side = best.side;
    d.inner.dataset.side = best.side;
    d.hint.style.transform = `translate(${best.box.x}px,${best.box.y}px)`;
    if (T.hasArrow) {                                                      // point at the highlight
      const vertical = best.side === "above" || best.side === "below";
      const along = vertical ? clamp(rect.x + rect.w / 2 - best.box.x, aw / 2, best.box.w - aw / 2) : clamp(rect.y + rect.h / 2 - best.box.y, aw / 2, best.box.h - aw / 2);
      d.arrow.style.alignSelf = "flex-start";
      d.arrow.style.marginLeft = vertical ? `${along - aw / 2}px` : "0px";
      d.arrow.style.marginTop = vertical ? "0px" : `${along - aw / 2}px`;
      const rot = { above: 0, below: 180, left: -90, right: 90 }[best.side];
      d.arrow.style.transform = T.rotateArrow ? `rotate(${rot}deg)` : "none";   // (the nodding animation lives on the inner element)
    }
  }
  function frame(now) {
    if (!T) return;
    T.raf = requestAnimationFrame(frame);
    const dt = Math.min(64, now - (T.last || now));
    T.last = now;
    evaluate(now, dt);
    if (!T) return;
    const d = T.dom, cfg = T.cfg, vw = innerWidth, vh = innerHeight;
    let live = false;
    if (cfg) {
      const list = targetRects(cfg.target), pad = cfg.pad == null ? 14 : cfg.pad;
      if (list.length) T.goal = list.map((t) => ({ x: t.x - pad, y: t.y - pad, w: t.w + 2 * pad, h: t.h + 2 * pad }));
      if (T.goal) {
        const k = ease(clamp((now - T.t0) / T.ms, 0, 1)), n = Math.max(T.from.length, T.goal.length), at = (a, i) => a[Math.min(i, a.length - 1)];
        T.rects = Array.from({ length: n }, (_, i) => { const a = at(T.from, i), b = at(T.goal, i); return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), w: lerp(a.w, b.w, k), h: lerp(a.h, b.h, k) }; });
        live = true;
      }
    }
    const stuck = !live && T.waitSince && now - T.waitSince > 4000;          // never lock the visitor out
    d.root.classList.toggle("dim", live);
    d.root.classList.toggle("shut", !live && !stuck);
    d.root.classList.toggle("free", !!stuck);
    if (!live) return;
    const rs = T.rects, rad = (r) => Math.min(cfg.radius == null ? 16 : cfg.radius, r.w / 2, r.h / 2);
    // the dimmed overlay: the whole screen minus a rounded hole for each highlight
    let path = `M-4 -4H${vw + 4}V${vh + 4}H-4Z`;   // a little beyond the screen, so no hairline shows at its edges
    rs.forEach((r) => { const q = rad(r), x1 = r.x + r.w, y1 = r.y + r.h; path += `M${r.x + q} ${r.y}H${x1 - q}A${q} ${q} 0 0 1 ${x1} ${r.y + q}V${y1 - q}A${q} ${q} 0 0 1 ${x1 - q} ${y1}H${r.x + q}A${q} ${q} 0 0 1 ${r.x} ${y1 - q}V${r.y + q}A${q} ${q} 0 0 1 ${r.x + q} ${r.y}Z`; });
    d.shade.setAttribute("d", path);
    const gl = pool(d.glows, "tut-glow", rs.length);
    rs.forEach((r, i) => { const g = gl[i]; g.style.transform = `translate(${r.x}px,${r.y}px)`; g.style.width = `${r.w}px`; g.style.height = `${r.h}px`; g.style.borderRadius = `${rad(r)}px`; });
    // blockers: every cell of the screen that is not inside a highlight swallows clicks, so the highlights stay usable
    const xs = [0, vw], ys = [0, vh];
    rs.forEach((r) => { xs.push(clamp(r.x, 0, vw), clamp(r.x + r.w, 0, vw)); ys.push(clamp(r.y, 0, vh), clamp(r.y + r.h, 0, vh)); });
    const ux = [...new Set(xs)].sort((a, b) => a - b), uy = [...new Set(ys)].sort((a, b) => a - b), cells = [];
    for (let a = 0; a < ux.length - 1; a++) for (let b = 0; b < uy.length - 1; b++) {
      const cx = (ux[a] + ux[a + 1]) / 2, cy = (uy[b] + uy[b + 1]) / 2;
      if (ux[a + 1] - ux[a] < 0.5 || uy[b + 1] - uy[b] < 0.5) continue;
      if (!rs.some((r) => cx > r.x && cx < r.x + r.w && cy > r.y && cy < r.y + r.h)) cells.push([ux[a], uy[b], ux[a + 1] - ux[a], uy[b + 1] - uy[b]]);
    }
    const bl = pool(d.blocks, "tut-block", cells.length);
    cells.forEach((c, i) => { const e = bl[i].style; e.left = `${c[0]}px`; e.top = `${c[1]}px`; e.width = `${c[2]}px`; e.height = `${c[3]}px`; });
    if (T.hintReady) placeHint(rs, cfg);
  }

  // ---------------------------------------------------------------- keeping the order: keys and wheel
  function onKey(e) {
    if (!T) return;
    if (e.key === "Escape" && e.shiftKey) { e.stopImmediatePropagation(); e.preventDefault(); finish(); return; }
    const arrows = e.key === "ArrowLeft" || e.key === "ArrowRight";
    const shortcuts = arrows || e.key === "f" || e.key === "F" || e.key === " " || e.key === "Escape" || e.key === "Enter";
    if (shortcuts && !(arrows && T.cfg && T.cfg.allowArrows)) { e.stopImmediatePropagation(); e.preventDefault(); }
  }
  function onWheel(e) { if (T && !(T.cfg && T.cfg.allowArrows)) { e.stopImmediatePropagation(); e.preventDefault(); } }
  const onPointer = (e) => { if (T) T.pointer = { x: e.clientX, y: e.clientY }; };
  function onTap(e) {                                            // touching the journey line counts as visiting it
    if (!T || !T.cfg || CFG.steps[T.i].completion !== "hoveredJourney") return;
    const r = TARGETS.journey();
    if (r && e.clientX >= r.x && e.clientX <= r.x + r.w && e.clientY >= r.y && e.clientY <= r.y + r.h) T.dwell = 1e9;
  }

  // ---------------------------------------------------------------- start / finish
  function start(force) {
    if (T || (!force && ran)) return;
    const z = Z();
    if (!z) return;
    ran = true;
    T = { i: 0, stage: "pending", phase: null, cfg: null, rects: null, goal: null, from: null, t0: 0, ms: 600, hintTok: 0, hintReady: false,
          holdUntil: 0, waitSince: performance.now(), dwell: 0, pointer: null, side: null, last: 0, hasArrow: false, rotateArrow: true, tw: 0, th: 0, dom: build() };
    z.S.tutorialActive = true;                                   // silences the zine's own hints
    addEventListener("keydown", onKey, true);
    addEventListener("wheel", onWheel, { capture: true, passive: false });
    addEventListener("pointermove", onPointer, true);
    addEventListener("pointerdown", onTap, true);
    T.raf = requestAnimationFrame(frame);
  }
  function finish() {
    if (!T) return;
    const t = T;
    cancelAnimationFrame(t.raf);
    hideHint();
    t.dom.root.classList.remove("dim", "shut");
    t.dom.root.classList.add("free", "out");                      // spotlight and overlay fade away, the zine is free again
    removeEventListener("keydown", onKey, true);
    removeEventListener("wheel", onWheel, { capture: true });
    removeEventListener("pointermove", onPointer, true);
    removeEventListener("pointerdown", onTap, true);
    const z = Z(); if (z) z.S.tutorialActive = false;
    T = null;
    setTimeout(() => t.dom.root.remove(), 700);
  }

  document.addEventListener("zine:unfolded", () => start(false));
  if (document.fonts) document.fonts.addEventListener("loadingdone", () => { if (T && T.cfg && T.hintReady) fillHint(T.cfg); });   // a late-loading font changes the width of the words
  document.addEventListener("zine:lang", () => { if (T && T.cfg && T.hintReady) fillHint(T.cfg); });   // switching language mid-tutorial re-words the hint in place
  window.ZineTutorial = {
    start: () => start(true),                                     // run it right now
    skip: finish,
    reset: () => { ran = false; }                                 // let it start again at the next unfold
  };
})();
