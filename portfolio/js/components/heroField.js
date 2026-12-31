import { prefersReducedMotion, isFinePointer, clamp } from "../util.js";

/**
 * A quiet dot-grid "instrument". Near the pointer, dots are drawn toward
 * it (a lens), warm to the signature yellow, and a crosshair + coordinate
 * readout appear — a nod to precision / measurement / interface.
 * Idle: a very slow wave keeps it alive. Reduced motion: static grid.
 */
export function heroField(canvas, readout) {
  const ctx = canvas.getContext("2d");
  const reduce = prefersReducedMotion();
  const fine = isFinePointer();
  const STEP = 30, R = 170;
  let w = 0, h = 0, dpr = 1, cols = 0, rows = 0, raf = 0, visible = true;
  const mouse = { x: -9999, y: -9999, tx: -9999, ty: -9999, on: false };

  function size() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    const r = canvas.getBoundingClientRect();
    w = r.width; h = r.height;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(w / STEP) + 1; rows = Math.ceil(h / STEP) + 1;
    draw(performance.now());
  }

  function draw(t) {
    ctx.clearRect(0, 0, w, h);
    mouse.x += (mouse.tx - mouse.x) * 0.14;
    mouse.y += (mouse.ty - mouse.y) * 0.14;
    const ox = (w - (cols - 1) * STEP) / 2, oy = (h - (rows - 1) * STEP) / 2;

    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        let x = ox + i * STEP, y = oy + j * STEP;
        const wave = reduce ? 0 : Math.sin(t / 2400 + i * 0.35 + j * 0.28) * 0.6;
        let near = 0;
        if (mouse.on) {
          const dx = mouse.x - x, dy = mouse.y - y, d = Math.hypot(dx, dy);
          if (d < R) {
            near = 1 - d / R;
            const pull = near * near * 14;
            x += (dx / (d || 1)) * pull; y += (dy / (d || 1)) * pull;
          }
        }
        const r = 1.1 + wave * 0.25 + near * 2.4;
        ctx.beginPath();
        ctx.arc(x, y, Math.max(0.6, r), 0, 6.2832);
        ctx.fillStyle = near > 0.02 ? `rgba(255,214,10,${0.35 + near * 0.65})` : "rgba(17,17,17,0.2)";
        ctx.fill();
        if (near > 0.55) { // dark core keeps yellow legible on off-white
          ctx.beginPath(); ctx.arc(x, y, Math.max(0.6, r * 0.38), 0, 6.2832);
          ctx.fillStyle = "#111"; ctx.fill();
        }
      }
    }
    if (mouse.on) { // crosshair
      ctx.strokeStyle = "rgba(17,17,17,0.18)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(mouse.x, 0); ctx.lineTo(mouse.x, h); ctx.moveTo(0, mouse.y); ctx.lineTo(w, mouse.y); ctx.stroke();
    }
  }

  function loop(t) {
    draw(t);
    raf = visible && !reduce ? requestAnimationFrame(loop) : 0;
  }
  const start = () => { if (!raf && !reduce) raf = requestAnimationFrame(loop); };

  const onMove = (e) => {
    const r = canvas.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    const inside = x >= 0 && y >= 0 && x <= r.width && y <= r.height;
    if (inside && !mouse.on) { mouse.x = x; mouse.y = y; }
    mouse.on = inside; mouse.tx = x; mouse.ty = y;
    if (readout) readout.textContent = inside ? `x ${String(Math.round(clamp(x, 0, 9999))).padStart(4, "0")}  y ${String(Math.round(clamp(y, 0, 9999))).padStart(4, "0")}` : "x ----  y ----";
    if (reduce) draw(0);
  };
  if (fine) addEventListener("pointermove", onMove, { passive: true });

  const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) start(); });
  io.observe(canvas);
  const ro = new ResizeObserver(size);
  ro.observe(canvas);
  size(); start();

  return () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); removeEventListener("pointermove", onMove); };
}
