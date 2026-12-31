// Abstract, deliberately content-free artwork used ONLY while a real image
// is missing. Replaced automatically once `project.preview` is provided.
const fg = { light: "#111111", dark: "#FAFAFA", yellow: "#111111" };

export function artwork(pattern, tone) {
  const c = fg[tone] || fg.light;
  const accent = tone === "yellow" ? "#111111" : "#FFD60A";
  const open = `<svg class="art" viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true" fill="none" stroke="${c}" stroke-width="1" vector-effect="non-scaling-stroke">`;
  if (pattern === "rings") {
    const rings = [40, 80, 124, 170, 218, 268, 320].map((r) => `<circle cx="400" cy="250" r="${r}" opacity="${0.5 - r / 900}"/>`).join("");
    return `${open}<g class="art__drift">${rings}</g><circle class="art__pulse" cx="400" cy="250" r="9" fill="${accent}" stroke="none"/></svg>`;
  }
  if (pattern === "trace") {
    return `${open}<path class="art__draw" d="M-20 380 C 120 380, 160 140, 300 160 S 470 400, 560 300 S 700 90, 830 120" opacity=".9"/>
      <path d="M-20 400 C 120 400, 160 160, 300 180 S 470 420, 560 320 S 700 110, 830 140" opacity=".25"/>
      <circle class="art__pulse" cx="560" cy="300" r="9" fill="${accent}" stroke="none"/></svg>`;
  }
  // grid
  let g = "";
  for (let i = 1; i < 16; i++) g += `<line x1="${i * 50}" y1="0" x2="${i * 50}" y2="500" opacity=".16"/>`;
  for (let j = 1; j < 10; j++) g += `<line x1="0" y1="${j * 50}" x2="800" y2="${j * 50}" opacity=".16"/>`;
  return `${open}${g}<rect class="art__drift" x="250" y="150" width="300" height="200" opacity=".85"/><circle class="art__pulse" cx="550" cy="150" r="9" fill="${accent === "#111111" ? "#FAFAFA" : accent}" stroke="none"/></svg>`;
}
