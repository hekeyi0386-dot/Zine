/* Design... I guess?  -  interaction engine. Reads everything from js/config.js. */
(() => {
  "use strict";
  const C = window.ZINE, N = C.pages.length;
  const W = 900, H = W / C.pageAspect;              // world size of one page; the camera scales it
  const SIGN = -1;                                   // pages after the cover fold behind it
  const $ = (q) => document.querySelector(q);
  const app = $("#app"), viewport = $("#viewport"), world = $("#world"), shadowEl = $("#shadow");
  const ink = $("#ink"), ctx = ink.getContext("2d");
  const guides = $("#guides"), gTop = guides.querySelector(".top"), gBot = guides.querySelector(".bottom");
  const viewer = $("#viewer"), film = viewer.querySelector(".film"), tab = viewer.querySelector(".tab"), chip = viewer.querySelector(".chip");
  const scrub = $("#scrub"), knob = scrub.querySelector(".knob");
  const homeBtn = $("#home"), hintEl = $("#hint"), cueEl = $("#cue"), marksEl = $("#marks"), countEl = $("#count"), tuckEl = $("#tuck");
  const prevBtn = $("#prev"), nextBtn = $("#next"), turnBtn = $("#turnBtn"), stripBtn = $("#stripBtn");
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeInOut = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const easeOut = (k) => 1 - Math.pow(1 - k, 3);
  const REDUCE = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------------------------------------------------------------- language (English is the base; js/i18n.js holds the Chinese)
  const I18N = window.ZINE_I18N || {};
  const BASE = { words: { ...C.words }, hints: { ...C.hints } };
  const UI_EN = { aligned: "Aligned", pages: (n) => `${n} pages`, page: (i, q) => `Page ${i}: ${q}`, pageAlt: (i) => `Page ${i}`, prev: "Previous page", next: "Next page", zine: "The Zine", langButton: "\u4e2d\u6587", langLabel: "Switch to Chinese" };
  let UI = UI_EN;
  const qOf = (i) => (C.lang === "zh" && I18N.zh && I18N.zh.questions[i]) || C.pages[i].question;

  const S = {
    mode: "loading", side: "front", focus: -1, hover: -1, visited: new Set(), shown: {},
    cam: { phi: C.fold.closed, a1: 1, u: 0.5, s: 0.3, tilt: C.fold.tiltIntro, flip: 0, cy: 0.46 },
    animId: 0, settled: true, dpr: 1, img: {}, panels: [], faces: [], hintKey: null, hintTimer: 0,
    wheelAcc: 0, wheelLock: 0,
    card: { state: "home", x: 0, y: 0, ref: 150, rot: -5, gx: 0.5, gy: 0.5, lockY: 0, px: 0, py: 0, vx: 0,
            hoverIdx: -1, hoverT: 0, slid: 0, lastX: 0, anim: 0, tuckK: 1, tucking: false, relX: null }
  };

  // ---------------------------------------------------------------- geometry of the accordion
  function chain(phi, a1) {
    const out = [];
    let m = new DOMMatrix().translate(0, -H / 2, 0).rotate(0, SIGN * a1, 0);
    out.push(m);
    for (let k = 1; k < N; k++) { m = m.translate(W, 0, 0).rotate(0, SIGN * (k % 2 ? -phi : phi), 0); out.push(m); }
    return out;
  }
  function trackPoint(Ms, u) {
    const k = clamp(Math.floor(u), 0, N - 1), f = clamp(u - k, 0, 1);
    return Ms[k].transformPoint(new DOMPoint(f * W, H / 2, 0));
  }
  const yawOf = (k, phi, a1) => SIGN * a1 + (k % 2 ? -SIGN * phi : 0);   // angle of page k to the viewer

  // camera targets for each state
  function focusScale() { return Math.min(innerWidth * (innerWidth <= 640 ? 0.86 : 0.6) / W, innerHeight * 0.58 / H); }
  function introScale() { return Math.min(innerWidth * 0.3 / W, innerHeight * 0.36 / H); }
  function overviewScale(phi, a1) {
    const Ms = chain(phi, a1);
    let x0 = Infinity, x1 = -Infinity;
    for (const m of Ms) for (const [x, y] of [[0, 0], [W, 0], [0, H], [W, H]]) {
      const p = m.transformPoint(new DOMPoint(x, y, 0));
      x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x);
    }
    return Math.min((innerWidth * 0.88) / (x1 - x0), (innerHeight * 0.42) / H);
  }
  const flipNow = () => (S.side === "back" ? 180 : 0);
  function target(mode, i = S.focus) {
    if (mode === "intro") return { phi: C.fold.closed, a1: (180 - C.fold.closed) / 2, u: 0.5, s: introScale(), tilt: C.fold.tiltIntro, flip: 0, cy: 0.44 };
    if (mode === "focus") { const phi = C.fold.focus; return { phi, a1: i % 2 ? phi : 0, u: i + 0.5, s: focusScale(), tilt: 0, flip: flipNow(), cy: 0.47 }; }
    const phi = C.fold.overview, a1 = phi / 2;
    return { phi, a1, u: N / 2, s: overviewScale(phi, a1), tilt: C.fold.tiltOverview, flip: flipNow(), cy: 0.49 };
  }

  function applyCam() {
    const c = S.cam, Ms = chain(c.phi, c.a1), P = trackPoint(Ms, c.u);
    S.panels.forEach((el, k) => {
      el.style.transform = k === 0 ? `translate3d(0px,${-H / 2}px,0px) rotateY(${SIGN * c.a1}deg)`
                                   : `translate3d(${W}px,0px,0px) rotateY(${SIGN * (k % 2 ? -c.phi : c.phi)}deg)`;
      const yaw = yawOf(k, c.phi, c.a1), lean = Math.abs(Math.sin((yaw * Math.PI) / 180));
      const dark = Math.min(0.24, lean * 0.15 + (yaw > 0 ? 0.05 : 0) * lean * 2);
      for (const f of Object.values(S.faces[k])) f.shade.style.opacity = dark.toFixed(3);
    });
    world.style.transform = `translate3d(${innerWidth / 2}px,${innerHeight * c.cy}px,0px) scale3d(${c.s},${c.s},${c.s}) ` +
      `rotateX(${c.tilt}deg) rotateX(${c.flip}deg) translate3d(${-P.x}px,${-P.y}px,${-P.z}px)`;
    world.style.setProperty("--inv", (1 / c.s).toFixed(4));
  }

  function go(to, ms, ease = easeInOut, done) {
    const from = { ...S.cam }, t0 = performance.now(), id = ++S.animId;
    if (REDUCE) ms = 1;
    S.settled = false;
    const step = (t) => {
      if (id !== S.animId) return;
      const k = Math.min(1, (t - t0) / ms), e = ease(k);
      for (const key in to) S.cam[key] = lerp(from[key], to[key], e);
      applyCam();
      frame();
      if (k < 1) requestAnimationFrame(step);
      else { S.settled = true; frame(); if (done) done(); }
    };
    requestAnimationFrame(step);
  }

  // ---------------------------------------------------------------- building
  const loadImg = (src) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
  async function preload() {
    const list = [];
    C.pages.forEach((p) => { list.push(p.front, p.back); if (p.frame1) list.push(p.frame1, p.frame2); });
    let done = 0;
    const bar = $("#loader i");
    await Promise.all(list.map((src) => loadImg(src).then((im) => { S.img[src] = im; bar.style.width = `${(++done / list.length) * 100}%`; })));
  }
  function buildStrip() {
    let parent = world;
    C.pages.forEach((p, i) => {
      const el = document.createElement("div");
      el.className = "panel";
      el.style.width = `${W}px`; el.style.height = `${H}px`;
      const faces = {};
      for (const side of ["front", "back"]) {
        const f = document.createElement("div");
        f.className = `face ${side}`;
        f.dataset.index = i; f.dataset.side = side;
        const im = new Image(); im.src = p[side]; im.alt = side === "back" ? qOf(i) : UI.pageAlt(i + 1); im.draggable = false;
        const sh = document.createElement("i"); sh.className = "shade";
        const ring = document.createElement("i"); ring.className = "ring";
        f.append(im, sh, ring);
        el.appendChild(f);
        faces[side] = f; f.shade = sh;
      }
      parent.appendChild(el);
      parent = el;
      S.panels.push(el); S.faces.push(faces);
    });
  }
  function buildJourney() {
    const path = $("#pathLine"), len = path.getTotalLength();
    S.pathLen = len;
    C.pages.forEach((p, i) => {
      const pt = path.getPointAtLength(((i + 0.5) / N) * len);
      const li = document.createElement("li");
      li.style.left = `${pt.x}px`; li.style.top = `${pt.y}px`;
      const b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", UI.page(i + 1, qOf(i)));
      b.innerHTML = `<i></i>`;
      b.addEventListener("click", (e) => { if (e.detail > 0) b.blur(); focusPage(i); });
      li.append(b);
      marksEl.appendChild(li);
    });
  }
  function applyWords() {
    const w = C.words, zh = C.lang === "zh";
    const a = zh ? { ...C.art, wordmark: null, unfold: null, turnOver: null, wholeStrip: null, alignedChip: null, hints: {} } : C.art;   // the drawn words are English
    const put = (el, text, src) => { if (!el) return; el.textContent = text; if (src) { const i = new Image(); i.src = src; i.alt = text; i.className = "art"; el.replaceChildren(i); } };
    put($("#brand .mark"), w.wordmark, a.wordmark);
    $("#brand .by").textContent = w.byline;
    put(cueEl, w.unfold, a.unfold);
    put(turnBtn.querySelector("span"), w.turnOver, null);
    put(stripBtn.querySelector("span"), w.wholeStrip, null);
    if (a.turnOver) { const i = new Image(); i.src = a.turnOver; i.alt = w.turnOver; i.className = "art"; turnBtn.replaceChildren(i); }
    if (a.wholeStrip) { const i = new Image(); i.src = a.wholeStrip; i.alt = w.wholeStrip; i.className = "art"; stripBtn.replaceChildren(i); }
    if (a.chevronLeft) prevBtn.innerHTML = `<img class="art" src="${a.chevronLeft}" alt="">`;
    if (a.chevronRight) nextBtn.innerHTML = `<img class="art" src="${a.chevronRight}" alt="">`;
    if (a.viewerFilm) film.style.background = `url("${a.viewerFilm}") center / 100% 100% no-repeat`;
    if (a.viewerTab) tab.innerHTML = `<img src="${a.viewerTab}" alt="" style="width:100%;height:100%;object-fit:contain">`;
    chip.textContent = UI.aligned;
    if (a.alignedChip) chip.innerHTML = `<img class="art" src="${a.alignedChip}" alt="Aligned">`;
    if (a.cursor) document.body.style.cursor = `url("${a.cursor}") 4 4, auto`;
    $("#home .label").textContent = w.gridCard;
    tuckEl.textContent = C.hints.tuck;
    if (a.hints && a.hints.tuck) { const i = new Image(); i.src = a.hints.tuck; i.alt = C.hints.tuck; i.className = "art"; tuckEl.replaceChildren(i); }
  }

  // ---------------------------------------------------------------- modes
  function setMode(m) {
    S.mode = m;
    app.dataset.mode = m;
    if (m !== "overview") setHover(-1);
    updateJourney();
  }
  function intro() {
    setMode("intro");
    Object.assign(S.cam, target("intro"));
    S.cam.s *= 0.94;
    applyCam();
    go(target("intro"), 900, easeOut);                 // the zine settles onto the table
  }
  function unfold() {
    if (S.mode !== "intro") return;
    setMode("opening");
    go(target("overview"), 1900, easeInOut, () => {
      setMode("overview");
      document.dispatchEvent(new CustomEvent("zine:unfolded"));   // the tutorial (js/tutorial.js) starts from here
    });
  }
  function focusPage(i, ms) {
    if (i < 0 || i >= N || S.mode === "intro" || S.mode === "opening" || S.mode === "loading") return;
    const from = S.mode, prevFocus = S.focus;
    S.focus = i;
    S.visited.add(i);
    setMode("focus");
    const near = from === "focus" && Math.abs(prevFocus - i) === 1;
    go(target("focus", i), ms || (near ? 650 : 850), easeInOut, () => {
      reattachCard();
    });
    if (S.card.state === "aligned") reattachCard();
    frame();
  }
  function toOverview() {
    if (S.mode !== "focus") return;
    sendHome();
    setMode("overview");
    go(target("overview"), 850);
  }
  function turnOver() {
    if (S.mode === "intro" || S.mode === "opening" || S.mode === "loading") return;
    S.side = S.side === "front" ? "back" : "front";
    app.dataset.side = S.side;
    if (S.card.state !== "home" && S.card.state !== "held") sendHome();
    hideHint();
    go(target(S.mode), 950, easeInOut, () => {
      if (S.mode === "focus" && S.side === "back") say("question", { once: true, ms: 4200 });
    });
  }
  function step(d) {
    if (S.mode === "focus") focusPage(clamp(S.focus + d, 0, N - 1));
    else if (S.mode === "overview") focusPage(d > 0 ? 0 : N - 1);
  }
  const hasDrawing = () => S.mode === "focus" && S.side === "front" && S.focus >= 0 && !!C.pages[S.focus].frame1;

  // ---------------------------------------------------------------- the focused drawing, measured on screen
  function drawingRect() {
    if (!hasDrawing() || !S.settled) return null;
    const r = S.faces[S.focus].front.getBoundingClientRect();
    const dh = r.height, dw = dh * C.drawingAspect;
    const css = { x: r.left + (r.width - dw) / 2, y: r.top, w: dw, h: dh };
    const k = S.dpr;
    const dev = { x: Math.round(css.x * k), y: Math.round(css.y * k), w: Math.round(css.w * k), h: Math.round(css.h * k) };
    return { css: { x: dev.x / k, y: dev.y / k, w: dev.w / k, h: dev.h / k }, dev, sw: dev.w * C.scan.stripeFraction };
  }

  // ---------------------------------------------------------------- the viewer card
  // the Grid Card's slot: 150 on a desktop, smaller on a phone (the slot box is sized from it in layoutUI)
  let HOME_REF = 150, SLOT_H = 128;
  const compactUI = () => innerWidth <= 640 || innerHeight <= 480;
  function layoutUI() {
    HOME_REF = compactUI() ? 100 : 150;
    const k = HOME_REF / 150;
    SLOT_H = 128 * k;
    homeBtn.style.width = `${196 * k}px`; homeBtn.style.height = `${168 * k}px`;
    homeBtn.style.setProperty("--slot", `${SLOT_H}px`);
    const j = Math.min(1, (innerWidth - 24) / 420, innerHeight <= 480 ? 0.85 : 1);      // the journey line shrinks to fit a narrow screen
    $("#journey").style.transform = j < 1 ? `scale(${j})` : "";
  }
  function liveRef() {
    const d = drawingRect();
    if (d) return d.css.w;
    return W * S.cam.s * (C.drawingAspect / C.pageAspect);
  }
  function dims(ref) {
    const f = C.scan.stripeFraction, m = C.scan.cardMarginStripes;
    const w = ref * (1 + 2 * m * f), h = (ref / C.drawingAspect) * (1 + 2 * C.scan.cardMarginY);
    return { w, h, tw: Math.max(14, h * 0.13) };
  }
  function homePos() {
    const b = homeBtn.getBoundingClientRect(), d = dims(HOME_REF);
    return { x: b.left + (b.width - d.w - d.tw) / 2, y: b.top + 6 + (SLOT_H - d.h) / 2, ref: HOME_REF, rot: -5 };
  }
  function alignTarget(d, c) {
    const { w, h } = dims(c.ref);
    return { yT: d.css.y - (h - d.css.h) / 2, xMin: d.css.x - (w - d.css.w), xMax: d.css.x };
  }
  function cardRest() {
    const c = S.card;
    if (c.state === "home") Object.assign(c, homePos());
  }
  function takeViewer(e) {
    const c = S.card;
    if (c.anim) { cancelAnimationFrame(c.anim); c.anim = 0; }
    if (c.state === "home" || c.state === "returning") {
      const d0 = dims(c.ref);
      c.gx = clamp((e.clientX - c.x) / d0.w, 0, 1); c.gy = clamp((e.clientY - c.y) / d0.h, 0, 1);
    } else {
      const d0 = dims(c.ref);
      c.gx = clamp((e.clientX - c.x) / d0.w, 0, 1.2); c.gy = clamp((e.clientY - c.y) / d0.h, 0, 1);
    }
    if (c.state === "aligned") c.lockY = c.y;
    else c.state = "held";
    c.dragging = true;
    c.tickT = performance.now();
    c.px = e.clientX; c.py = e.clientY; c.lastX = e.clientX; c.vx = 0;
    viewer.classList.add("held");
    viewer.setPointerCapture(e.pointerId);
    tickCard();
    frame();
  }
  function moveViewer(e) {
    const c = S.card;
    if (!c.dragging) return;
    c.vx = lerp(c.vx, e.clientX - c.lastX, 0.35);
    c.lastX = e.clientX;
    c.px = e.clientX; c.py = e.clientY;
    frame();
  }
  function dropViewer() {
    const c = S.card;
    if (!c.dragging) return;
    c.dragging = false;
    viewer.classList.remove("held");
    tuckEl.classList.remove("on");
    if (c.tucking) {                                   // released over its slot: tuck it away from where it is now
      const k = c.tuckK;
      c.x = c.px + (c.x - c.px) * k; c.y = c.py + (c.y - c.py) * k; c.ref *= k;
      c.tuckK = 1; c.tucking = false;
      sendHome();
      return;
    }
    if (c.tuckK < 1) restoreSize();
    { const dm = dims(c.ref);                          // only if let go with the card completely off screen
      if (overlap(c.x, dm.w + dm.tw, 0, innerWidth) < 24 || overlap(c.y, dm.h, 0, innerHeight) < 24) { sendHome(); return; } }
    if (c.state === "aligned") { frame(); return; }
    const d = drawingRect();
    const { w, h } = dims(c.ref);
    if (d && overlap(c.x, w, d.css.x, d.css.w) > d.css.w * 0.25 && c.y < d.css.y + d.css.h && c.y + h > d.css.y) { c.state = "placed"; settleRot(); }
    else if (S.mode === "focus" && overlapRect(c, w, h, S.faces[S.focus][S.side].getBoundingClientRect()) > 0.25) { c.state = "placed"; settleRot(); }
    else sendHome();
    frame();
  }
  const overlap = (x, w, x2, w2) => Math.max(0, Math.min(x + w, x2 + w2) - Math.max(x, x2));
  function overlapRect(c, w, h, r) {
    const ox = overlap(c.x, w, r.left, r.width), oy = overlap(c.y, h, r.top, r.height);
    return (ox * oy) / (w * h);
  }
  function settleRot() {
    const c = S.card;
    const r0 = c.rot, t0 = performance.now();
    const f = (t) => { const k = Math.min(1, (t - t0) / 220); c.rot = lerp(r0, 0, easeOut(k)); frame(); if (k < 1 && !c.dragging) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  }
  function restoreSize() {
    const c = S.card;
    const f = () => { c.tuckK = lerp(c.tuckK, 1, 0.3); if (1 - c.tuckK < 0.004) c.tuckK = 1; frame(); if (c.tuckK < 1 && !c.dragging) requestAnimationFrame(f); };
    requestAnimationFrame(f);
  }
  function sendHome() {
    const c = S.card;
    tuckEl.classList.remove("on");
    c.tucking = false;
    if (c.tuckK !== 1) { c.tuckK = 1; }
    if (c.state === "home") return;
    setAligned(false);
    c.dragging = false;
    c.state = "returning";
    viewer.classList.remove("held", "near");
    const from = { x: c.x, y: c.y, ref: c.ref, rot: c.rot }, t0 = performance.now();
    if (c.anim) cancelAnimationFrame(c.anim);
    const f = (t) => {
      const to = homePos(), k = REDUCE ? 1 : Math.min(1, (t - t0) / 460), e = easeInOut(k);
      c.x = lerp(from.x, to.x, e); c.y = lerp(from.y, to.y, e); c.ref = lerp(from.ref, to.ref, e); c.rot = lerp(from.rot, to.rot, e);
      frame();
      if (k < 1 && c.state === "returning") c.anim = requestAnimationFrame(f);
      else { c.anim = 0; if (c.state === "returning") { c.state = "home"; frame(); } }
    };
    c.anim = requestAnimationFrame(f);
  }
  function setAligned(on) {
    const c = S.card;
    if (on && c.state !== "aligned") {
      c.state = "aligned";
      c.slid = 0;
      c.rot = 0;
      viewer.classList.add("aligned", "flash", "snap");
      setTimeout(() => viewer.classList.remove("snap"), 240);
      setTimeout(() => viewer.classList.remove("flash"), 1400);
      say("slide", { ms: 5000 });
    } else if (!on && c.state === "aligned") {
      c.state = c.dragging ? "held" : "placed";
      viewer.classList.remove("aligned", "flash");
      if (S.hintKey === "slide" || S.hintKey === "lift") hideHint();
    }
  }
  // after the camera moves to another page: keep the viewer aligned if that page has a drawing too
  function reattachCard() {
    const c = S.card;
    if (c.state !== "aligned" && c.state !== "placed") return;
    if (!hasDrawing()) { if (c.state === "aligned") { setAligned(false); sendHome(); } return; }
    if (c.state === "aligned" && S.settled) {
      const d = drawingRect();
      c.ref = d.css.w;
      const t = alignTarget(d, c);
      c.y = c.lockY = t.yT;
      if (c.relX != null) c.x = d.css.x + c.relX * d.css.w;   // same place on the drawing, never pulled back
    }
    frame();
  }

  // runs every frame while the viewer is held: follows the pointer, smart guides, snapping, hover-to-step-in
  function overHome(x, y) {
    const b = homeBtn.getBoundingClientRect();
    return x >= b.left - 8 && x <= b.right + 8 && y >= b.top - 8 && y <= b.bottom + 8;
  }
  function tickCard() {
    const c = S.card;
    if (!c.dragging) return;
    c.tucking = overHome(c.px, c.py);                  // decided by the pointer, not by the card's edges
    const now = performance.now(), dt = Math.min(64, now - (c.tickT || now));
    c.tickT = now;
    const goal = c.tucking ? clamp((HOME_REF * 1.6) / c.ref, 0.35, 0.7) : 1;
    c.tuckK = lerp(c.tuckK, goal, 1 - Math.exp(-dt / 55));
    if (Math.abs(c.tuckK - goal) < 0.003) c.tuckK = goal;
    tuckEl.classList.toggle("on", c.tucking);
    const d = drawingRect();
    c.ref = d ? d.css.w : lerp(c.ref, liveRef(), 0.25);
    const { w, h } = dims(c.ref);
    const rx = c.px - c.gx * w, ry = c.py - c.gy * h;
    let near = false;
    if (c.state === "aligned") {
      if (d && Math.abs(ry - c.lockY) <= C.snap.releasePx) {
        c.slid += Math.abs(rx - c.x);
        c.x = rx; c.y = c.lockY;                           // only the vertical position is locked
        c.relX = (c.x - d.css.x) / d.css.w;
        if (c.slid > d.sw / S.dpr * 6) say("lift", { once: true, ms: 4200 });
        near = true;
      } else setAligned(false);
    }
    if (c.state === "held") {
      c.x = rx; c.y = ry;
      const tilt = clamp(c.vx * 0.35, -5, 5);
      c.rot = lerp(c.rot, tilt, 0.2);
      if (d) {
        const t = alignTarget(d, c), dy = ry - t.yT, cover = overlap(c.x, w, d.css.x, d.css.w) / d.css.w;
        if (Math.abs(dy) < C.snap.approachPx && cover > C.snap.minOverlap) {
          near = true;
          c.y = ry - dy * 0.62 * Math.pow(1 - Math.abs(dy) / C.snap.approachPx, 2);
          c.rot = lerp(c.rot, 0, 0.35);
          if (Math.abs(dy) < C.snap.lockPx) {
            c.x = rx; c.y = c.lockY = t.yT;                  // no horizontal jump when it clicks in
            c.relX = (c.x - d.css.x) / d.css.w;
            c.gx = (c.px - c.x) / w; c.gy = (c.py - c.y) / h;    // the card stays exactly under the hand after the click-in
            setAligned(true);
          }
          else say("level", { once: true, ms: 3500 });
        }
      } else if (S.mode === "focus" && S.settled && overlapRect(c, w, h, S.faces[S.focus][S.side].getBoundingClientRect()) > 0.3) {
        say("nothing", { once: true, ms: 3000 });
      }
      if (S.mode === "overview") hoverToStepIn();
    }
    viewer.classList.toggle("near", near && c.state !== "aligned");
    frame();
    requestAnimationFrame(tickCard);
  }
  function hoverToStepIn() {
    const c = S.card;
    let idx = -1;
    if (S.side === "front") for (const el of document.elementsFromPoint(c.px, c.py)) {
      const f = el.closest && el.closest(".face");
      if (f) { if (f.dataset.side === "front" && C.pages[+f.dataset.index].frame1) idx = +f.dataset.index; break; }
    }
    const now = performance.now();
    if (idx !== c.hoverIdx) { c.hoverIdx = idx; c.hoverT = now; c.hoverAt = [c.px, c.py]; setHover(idx); if (idx >= 0) say("carry", { once: true, ms: 2600 }); }
    else if (idx >= 0) {
      // step in only when the hand rests over the page, not while it is passing over it on the way somewhere else
      if (Math.hypot(c.px - c.hoverAt[0], c.py - c.hoverAt[1]) > 24) { c.hoverT = now; c.hoverAt = [c.px, c.py]; }
      else if (now - c.hoverT > C.snap.hoverFocusMs) { c.hoverIdx = -1; focusPage(idx, 800); }
    }
  }

  // ---------------------------------------------------------------- one frame: card, guides, canvas, shadow
  let rafPending = 0;
  function frame() { if (!rafPending) rafPending = requestAnimationFrame(() => { rafPending = 0; paint(); }); }
  function paint() {
    const c = S.card;
    cardRest();
    const k = c.tuckK;
    const base = dims(c.ref);
    const w = base.w * k, h = base.h * k, tw = base.tw * k;
    const vx = k < 1 ? c.px + (c.x - c.px) * k : c.x, vy = k < 1 ? c.py + (c.y - c.py) * k : c.y;
    viewer.style.transform = `translate(${vx}px,${vy}px) rotate(${c.rot}deg)`;
    viewer.style.transformOrigin = `${w / 2}px ${h / 2}px`;
    viewer.style.width = `${w + tw}px`; viewer.style.height = `${h}px`;
    film.style.width = `${w}px`; film.style.height = `${h}px`;
    tab.style.left = `${w - 1}px`; tab.style.width = `${tw}px`;
    chip.style.left = `${w - 60}px`;

    // guides along the drawing's top and bottom edge while the card is near or aligned
    const d = drawingRect();
    const showG = d && k > 0.98 && (viewer.classList.contains("near") || c.state === "aligned");
    if (showG) for (const [el, y] of [[gTop, d.css.y], [gBot, d.css.y + d.css.h]]) { el.style.left = `${d.css.x - 60}px`; el.style.width = `${d.css.w + 120}px`; el.style.top = `${y - 1}px`; }
    guides.classList.toggle("on", !!showG);
    guides.classList.toggle("locked", !!showG && c.state === "aligned");

    // slide indicator under the aligned card: one tick per stripe, the dot is the card
    if (d && c.state === "aligned" && k > 0.98) {
      const stripe = d.sw / S.dpr, half = C.scan.cardMarginStripes * stripe, anchor = c.x + half;
      scrub.style.left = `${anchor - half}px`; scrub.style.width = `${2 * half}px`; scrub.style.top = `${c.y + h + 12}px`;
      scrub.style.setProperty("--tick", `${stripe}px`);
      scrub.style.setProperty("--phase", `${(((d.css.x - (anchor - half)) % stripe) + stripe) % stripe}px`);
      knob.style.left = `${half}px`;
      scrub.classList.add("on");
    } else scrub.classList.remove("on");

    // canvas: the drawing exactly as printed, then the card's bars on top
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ink.width, ink.height);
    if (d) {
      const key = `${S.focus}|${d.dev.x}|${d.dev.y}|${d.dev.w}|${d.dev.h}`;
      if (S.pageKey !== key) {
        const off = S.pageCanvas || (S.pageCanvas = document.createElement("canvas"));
        off.width = d.dev.w; off.height = d.dev.h;
        const octx = off.getContext("2d");
        drawPage(C.pages[S.focus], { x: 0, y: 0, w: d.dev.w, h: d.dev.h }, d.sw, octx);
        S.pageKey = key;
      }
      ctx.drawImage(S.pageCanvas, d.dev.x, d.dev.y);
    }
    const visible = S.mode === "overview" || S.mode === "focus";
    if (visible) drawBars({ x: vx, y: vy, rot: c.rot }, w, h, (d && c.state !== "home" && c.state !== "returning" ? d.sw : c.ref * S.dpr * C.scan.stripeFraction) * k);
    if (tuckEl.classList.contains("on")) {
      tuckEl.style.transform = `translate(${clamp(vx, 8, innerWidth - tuckEl.offsetWidth - 8)}px,${Math.max(8, vy - 30)}px)`;
    }
    paintShadow();
  }
  // frame 1 everywhere; inside the moving zones every odd stripe shows frame 2 (this is how the page is printed)
  function drawPage(p, d, sw, ctx) {
    const f1 = S.img[p.frame1], f2 = S.img[p.frame2];
    if (!f1 || !f2) return;
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = "high";
    ctx.fillStyle = "#fff";
    ctx.fillRect(d.x, d.y, d.w, d.h);
    ctx.drawImage(f1, d.x, d.y, d.w, d.h);
    const kx = f2.naturalWidth / d.w, ky = f2.naturalHeight / d.h;
    for (const z of p.zones) {
      const zx0 = d.x + z[0] * d.w, zx1 = d.x + z[2] * d.w, Y0 = Math.round(d.y + z[1] * d.h), Y1 = Math.round(d.y + z[3] * d.h);
      for (let j = Math.floor((zx0 - d.x) / sw); j * sw < zx1 - d.x; j++) {
        if ((j & 1) === 0) continue;
        const X0 = Math.max(Math.round(d.x + j * sw), Math.round(zx0)), X1 = Math.min(Math.round(d.x + (j + 1) * sw), Math.round(zx1));
        if (X1 <= X0 || Y1 <= Y0) continue;
        ctx.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
        ctx.drawImage(f2, (X0 - d.x) * kx, (Y0 - d.y) * ky, (X1 - X0) * kx, (Y1 - Y0) * ky, X0, Y0, X1 - X0, Y1 - Y0);
      }
    }
  }
  // the card: a black bar on every odd stripe, counted from its own left edge
  function drawBars(c, w, h, sw) {
    const k = S.dpr;
    ctx.fillStyle = "#000";
    if (Math.abs(c.rot) < 0.01) {
      const x = c.x * k, y = c.y * k, Y0 = Math.round(y), Y1 = Math.round(y + h * k), XE = Math.round(x + w * k);
      for (let j = 1; j * sw < w * k; j += 2) {
        const X0 = Math.round(x + j * sw), X1 = Math.min(Math.round(x + (j + 1) * sw), XE);
        if (X1 > X0) ctx.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
      }
      return;
    }
    ctx.save();
    ctx.translate((c.x + w / 2) * k, (c.y + h / 2) * k);
    ctx.rotate((c.rot * Math.PI) / 180);
    for (let j = 1; j * sw < w * k; j += 2) ctx.fillRect(-w * k / 2 + j * sw, -h * k / 2, Math.min(sw, w * k - j * sw), h * k);
    ctx.restore();
  }
  function paintShadow() {
    if (S.mode === "loading") return;
    const list = S.mode === "focus" ? [S.faces[S.focus][S.side]] : S.faces.map((f) => f[S.side]);
    let x0 = Infinity, x1 = -Infinity, y1 = -Infinity, hh = 0;
    for (const f of list) { const r = f.getBoundingClientRect(); x0 = Math.min(x0, r.left); x1 = Math.max(x1, r.right); y1 = Math.max(y1, r.bottom); hh = Math.max(hh, r.height); }
    if (!isFinite(x0)) return;
    const wdt = (x1 - x0) * 1.04, ht = Math.max(18, hh * 0.26);
    shadowEl.style.width = `${wdt}px`; shadowEl.style.height = `${ht}px`;
    shadowEl.style.transform = `translate(${x0 - (x1 - x0) * 0.02}px, ${y1 - ht * 0.55}px)`;
  }

  // ---------------------------------------------------------------- journey line and hints
  function updateJourney() {
    const here = S.mode === "focus" ? S.focus : -1;
    [...marksEl.children].forEach((li, i) => { li.classList.toggle("visited", S.visited.has(i)); li.classList.toggle("here", i === here); });
    countEl.textContent = S.mode === "focus" ? `${S.focus + 1} / ${N}` : UI.pages(N);
    prevBtn.disabled = S.focus <= 0; nextBtn.disabled = S.focus >= N - 1;
  }
  function say(key, opts = {}) {
    if (S.tutorialActive) return;                      // the tutorial speaks alone
    if (opts.once && S.shown[key]) return;
    S.shown[key] = true;
    const text = C.hints[key];
    if (!text) return;
    S.hintKey = key;
    const art = C.art.hints && C.art.hints[key];
    if (art) { const i = new Image(); i.src = art; i.alt = text; i.className = "art"; hintEl.replaceChildren(i); }
    else hintEl.textContent = text;
    hintEl.classList.add("on");
    clearTimeout(S.hintTimer);
    S.hintTimer = setTimeout(() => hideHint(key), opts.ms || 4500);
  }
  function hideHint(key) {
    if (key && S.hintKey !== key) return;
    hintEl.classList.remove("on");
    S.hintKey = null;
  }
  function setHover(i) {
    if (S.hover === i) return;
    if (S.hover >= 0) for (const f of Object.values(S.faces[S.hover])) f.classList.remove("hover");
    S.hover = i;
    if (i >= 0) S.faces[i][S.side].classList.add("hover");
  }

  // ---------------------------------------------------------------- input
  function faceAt(x, y) {
    for (const el of document.elementsFromPoint(x, y)) {
      if (el === viewer || viewer.contains(el)) continue;
      const f = el.closest && el.closest(".face");
      if (f) return f;
      if (el === viewport) return null;
    }
    return null;
  }
  function bind() {
    let down = null;
    viewport.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    viewport.addEventListener("pointerup", (e) => {
      if (!down) return;
      const sx = down.x, sy = down.y, moved = Math.hypot(e.clientX - sx, e.clientY - sy) > 6;
      down = null;
      if (moved) {                                                 // a swipe sideways turns to the next / previous page
        const dx = e.clientX - sx, dy = e.clientY - sy;
        if (S.mode === "focus" && !S.card.dragging && Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.6) step(dx < 0 ? 1 : -1);
        return;
      }
      if (S.mode === "intro") { unfold(); return; }
      const f = faceAt(e.clientX, e.clientY);
      if (S.mode === "overview") { if (f) focusPage(+f.dataset.index); }
      else if (S.mode === "focus") {
        if (f && +f.dataset.index !== S.focus) focusPage(+f.dataset.index);
        else if (!f) toOverview();
      }
    });
    viewport.addEventListener("pointermove", (e) => {
      if (S.mode === "intro") {
        const over = !!faceAt(e.clientX, e.clientY);
        if (over !== !!S.introHover) { S.introHover = over; go({ phi: over ? C.fold.closed - 10 : C.fold.closed }, 320, easeOut); }
        return;
      }
      if (S.mode === "overview" && !S.card.dragging) { const f = faceAt(e.clientX, e.clientY); setHover(f ? +f.dataset.index : -1); }
      else if (S.mode === "focus") {
        const f = faceAt(e.clientX, e.clientY);
        S.faces.forEach((fs) => Object.values(fs).forEach((x) => x.classList.remove("peek")));
        if (f && +f.dataset.index !== S.focus) f.classList.add("peek");
      }
    });
    viewport.addEventListener("pointerleave", () => { if (S.mode === "intro" && S.introHover) { S.introHover = false; go({ phi: C.fold.closed }, 320, easeOut); } setHover(-1); });
    addEventListener("wheel", (e) => {
      if (S.mode !== "focus" || S.card.dragging) return;
      e.preventDefault();
      const now = performance.now();
      if (now < S.wheelLock) return;
      if (now - (S.wheelLast || 0) > 280) S.wheelAcc = 0;          // a fresh gesture starts from zero
      S.wheelLast = now;
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1;
      S.wheelAcc += (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * unit;
      if (Math.abs(S.wheelAcc) > 40) { step(Math.sign(S.wheelAcc)); S.wheelAcc = 0; S.wheelLock = now + 560; }
    }, { passive: false });

    viewer.addEventListener("pointerdown", (e) => { if (S.mode !== "overview" && S.mode !== "focus") return; e.preventDefault(); e.stopPropagation(); takeViewer(e); });
    viewer.addEventListener("pointermove", moveViewer);
    viewer.addEventListener("pointerup", dropViewer);
    viewer.addEventListener("pointercancel", dropViewer);
    viewer.addEventListener("dblclick", sendHome);
    homeBtn.addEventListener("pointerdown", (e) => { if (S.card.state === "home") { e.preventDefault(); takeViewer(e); } });
    homeBtn.addEventListener("pointermove", moveViewer);
    homeBtn.addEventListener("pointerup", dropViewer);

    turnBtn.addEventListener("click", turnOver);
    stripBtn.addEventListener("click", toOverview);
    prevBtn.addEventListener("click", () => step(-1));
    nextBtn.addEventListener("click", () => step(1));
    addEventListener("keydown", (e) => {
      if (e.repeat && (e.key === "f" || e.key === " ")) return;
      if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
      else if (e.key === "f" || e.key === "F" || e.key === " ") { e.preventDefault(); turnOver(); }
      else if (e.key === "Escape") { if (S.card.state !== "home") sendHome(); else toOverview(); }
      else if (e.key === "Enter" && S.mode === "intro") unfold();
    });
    addEventListener("resize", () => {
      layoutUI();
      S.dpr = window.devicePixelRatio || 1;
      ink.width = Math.round(innerWidth * S.dpr); ink.height = Math.round(innerHeight * S.dpr);
      if (S.mode !== "loading") { S.animId++; Object.assign(S.cam, target(S.mode === "opening" ? "overview" : S.mode)); if (S.mode === "opening") setMode("overview"); S.settled = true; applyCam(); }
      if (S.card.state === "aligned") reattachCard();
      frame();
    });
  }

  // ---------------------------------------------------------------- language switch
  function setLang(code, quiet) {
    C.lang = code === "zh" && I18N.zh ? "zh" : "en";
    const t = C.lang === "zh" ? I18N.zh : null;
    Object.assign(C.words, BASE.words, t ? t.words : {});
    Object.assign(C.hints, BASE.hints, t ? t.hints : {});
    UI = t ? t.ui : UI_EN;
    document.documentElement.lang = t ? "zh-CN" : "en";
    if (!quiet) { try { localStorage.setItem("zine.lang", C.lang); } catch (e) {} }   // only a choice the visitor made is remembered
    applyWords();
    $("#viewport").setAttribute("aria-label", UI.zine);
    prevBtn.setAttribute("aria-label", UI.prev); nextBtn.setAttribute("aria-label", UI.next);
    [...marksEl.querySelectorAll("button")].forEach((b, i) => b.setAttribute("aria-label", UI.page(i + 1, qOf(i))));
    S.faces.forEach((f, i) => { f.back.querySelector("img").alt = qOf(i); f.front.querySelector("img").alt = UI.pageAlt(i + 1); });
    const lb = $("#lang");
    lb.querySelector("span").textContent = UI.langButton; lb.setAttribute("aria-label", UI.langLabel);
    if (S.hintKey) hideHint();
    updateJourney();
    if (!quiet) document.dispatchEvent(new CustomEvent("zine:lang"));      // the tutorial re-words its current hint
  }
  function initLang() {
    let saved = null;
    try { saved = localStorage.getItem("zine.lang"); } catch (e) {}
    C.lang = saved === "zh" ? "zh" : "en";                       // English unless the visitor chose Chinese
    $("#lang").addEventListener("click", () => setLang(C.lang === "zh" ? "en" : "zh"));
  }

  // ---------------------------------------------------------------- start
  async function init() {
    S.dpr = window.devicePixelRatio || 1;
    ink.width = Math.round(innerWidth * S.dpr); ink.height = Math.round(innerHeight * S.dpr);
    layoutUI();
    initLang();
    applyWords();
    buildStrip();
    buildJourney();
    setLang(C.lang, true);
    await preload();
    bind();
    intro();
    document.body.classList.add("ready");
  }
  window.__zine = { S, C, hasDrawing, setLang, focusPage, toOverview, turnOver, drawingRect, alignTarget: () => { const d = drawingRect(); return d ? alignTarget(d, S.card) : null; }, dims: () => dims(S.card.ref), sendHome };
  init();
})();
