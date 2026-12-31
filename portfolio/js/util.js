export const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const prefersReducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const isFinePointer = () => matchMedia("(hover: hover) and (pointer: fine)").matches;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const pad = (n) => String(n).padStart(2, "0");

/** Visible, editable placeholder: [Label — to be provided] */
export const ph = (label, verb = "to be provided") =>
  `<span class="ph" data-placeholder>[${esc(label)} — ${esc(verb)}]</span>`;

/** Render a text field, or a placeholder when empty. Arrays become paragraphs. */
export function field(value, label, verb) {
  if (value == null || value === "" || (Array.isArray(value) && !value.length)) return ph(label, verb);
  return (Array.isArray(value) ? value : [value]).map((t) => `<p>${esc(t)}</p>`).join("");
}

/** Inline (non-paragraph) version for metadata lines. */
export function inline(value, label, verb) {
  return value ? esc(value) : ph(label, verb);
}

/**
 * Media slot. `slot` is null | {type:"image"|"video", src, alt, poster}.
 * Null renders a labelled, replaceable placeholder frame.
 */
export function media(slot, { label = "Project image", ratio = "16 / 10", tone = "tint", verb = "to be uploaded", cls = "" } = {}) {
  const style = `--ratio:${ratio}`;
  if (slot && slot.type === "image")
    return `<figure class="media ${cls}" style="${style}"><img src="${esc(slot.src)}" alt="${esc(slot.alt || "")}" loading="lazy" decoding="async"></figure>`;
  if (slot && slot.type === "video")
    return `<figure class="media ${cls}" style="${style}"><video src="${esc(slot.src)}" ${slot.poster ? `poster="${esc(slot.poster)}"` : ""} muted loop playsinline autoplay preload="metadata"></video></figure>`;
  return `<figure class="media media--ph media--${tone} ${cls}" style="${style}" role="img" aria-label="${esc(label)} placeholder">
    <span class="media__label" data-placeholder>[${esc(label)} — ${esc(verb)}]</span>
  </figure>`;
}

/** Wrap each character (inside word wrappers) for staggered typographic reveals. */
export function splitChars(text) {
  let n = 0;
  return text
    .split(" ")
    .map((word) => `<span class="word">${[...word].map((ch) => `<span class="ch" aria-hidden="true" style="--i:${n++}"><span class="ch__in">${esc(ch)}</span></span>`).join("")}</span>`)
    .join(`<span class="word-space" aria-hidden="true"> </span>`);
}
