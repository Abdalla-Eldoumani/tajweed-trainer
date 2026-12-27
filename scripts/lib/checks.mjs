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

const linear = (hex) =>
  [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });

function luminance(hex) {
  const [r, g, b] = linear(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a, b) {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
}

function lab(hex) {
  const [r, g, b] = linear(hex);
  const [x, y, z] = [
    (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505,
    luminance(hex),
    (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089,
  ].map((c) => (c > 0.008856 ? Math.cbrt(c) : 7.787 * c + 16 / 116));
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

// How far apart two colours look, in CIELAB. Side by side, most people see a difference from about 2.
export function difference(a, b) {
  const [from, to] = [lab(a), lab(b)];
  return Math.hypot(...from.map((part, i) => part - to[i]));
}
