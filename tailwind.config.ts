import type { Config } from "tailwindcss";

// One family for the Latin and the Arabic, drawn as a pair.
const text = ["var(--font-markazi)", '"Markazi Text"', "serif"];

const config: Config = {
  content: ["./src/components/**/*.{ts,tsx}", "./src/app/**/*.{ts,tsx}"],
  theme: {
    // No other colours. The rule inks are only used through --letter-* and --note-*.
    colors: {
      transparent: "transparent",
      current: "currentColor",
      paper: "var(--paper)",
      wash: "var(--wash)",
      ink: "var(--ink)",
      soft: "var(--soft)",
      line: "var(--line)",
    },
    fontFamily: {
      text,
      quran: ["var(--font-small-alif)", "var(--font-quran)", '"Amiri Quran"', "serif"],
      letter: ['"KFGQPC Hafs"', "var(--font-quran)", '"Amiri Quran"', "serif"],
    },
    // Markazi is drawn small on its body, so its lines stand closer than the numbers suggest.
    fontSize: {
      small: ["1.125rem", { lineHeight: "1.3" }],
      body: ["1.3125rem", { lineHeight: "1.4" }],
      h3: ["1.6875rem", { lineHeight: "1.05" }],
      h2: ["2.25rem", { lineHeight: "0.92" }],
      h1: ["clamp(2.25rem, 1.5rem + 2.4vw, 3rem)", { lineHeight: "0.92" }],
    },
    fontWeight: { normal: "400", medium: "500", bold: "600" },
    borderRadius: { none: "0", DEFAULT: "3px", full: "9999px" },
    extend: {
      maxWidth: { page: "78rem", read: "38rem" },
      minHeight: { tap: "2.75rem" },
      minWidth: { tap: "2.75rem" },
      transitionDuration: { DEFAULT: "120ms" },
    },
  },
  plugins: [],
};

export default config;
