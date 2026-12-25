let failed = 0;

// Passes when nothing is wrong.
export function check(name, problems) {
  if (problems.length > 0) failed++;
  console.log(`${problems.length > 0 ? "FAIL" : "PASS"}: ${name}`);
  for (const problem of problems) console.log(`  ${problem}`);
}

export function finish() {
  if (failed > 0) process.exit(1);
}

export const THEMES = ["vellum", "pearl", "night", "sepia", "mihrab"];
export const DARK_THEMES = ["night", "sepia", "mihrab"];

// Every variable a theme sets in globals.css, by name.
export function themeVariables(css, theme) {
  const start = css.indexOf(`[data-theme="${theme}"] {`);
  if (start < 0) throw new Error(`globals.css has no ${theme} theme`);
  const block = css.slice(css.indexOf("{", start) + 1, css.indexOf("\n}", start));
  return Object.fromEntries(Array.from(block.matchAll(/--([\w-]+):\s*([^;]+);/g), (m) => [m[1], m[2]]));
}

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a, b) {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
}
