import type { Config } from "tailwindcss";

// Alegreya Sans has no Arabic, so those letters fall through to Amiri.
const sans = ["var(--font-body)", '"Alegreya Sans"', "var(--font-amiri)", "Amiri", "sans-serif"];

const config: Config = {
  // Three of the five themes are dark, so `dark:` has to match all of them.
  darkMode: [
    "variant",
    [
      '[data-theme="night"] &',
      '[data-theme="sepia"] &',
      '[data-theme="mihrab"] &',
    ],
  ],
  content: [
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Grounds, text and ornament follow the theme through the variables in
        // globals.css. A -dark token points at the same variable as its base.
        primary: {
          DEFAULT: "#1E4279",
          light: "#D9B45C",
          weak: "#2A5694",
        },
        "on-primary": "#FFFFFF",
        ink: "#101726",
        accent: "#B0552F",
        gold: {
          DEFAULT: "rgb(var(--gold-rgb) / <alpha-value>)",
          light: "rgb(var(--gold-light-rgb) / <alpha-value>)",
          dark: "rgb(var(--gold-dark-rgb) / <alpha-value>)",
          deep: "#B8902F",
        },
        bg: {
          DEFAULT: "var(--bg)",
          card: "var(--bg-card)",
          subtle: "rgb(var(--bg-subtle-rgb) / <alpha-value>)",
          "subtle-dark": "rgb(var(--bg-subtle-rgb) / <alpha-value>)",
          dark: "var(--bg)",
          "card-dark": "var(--bg-card)",
        },
        text: {
          DEFAULT: "var(--text)",
          muted: "var(--text-muted)",
          dark: "var(--text)",
        },
        ok: "rgb(var(--ok-rgb) / <alpha-value>)",
        err: "rgb(var(--err-rgb) / <alpha-value>)",
        warn: "rgb(var(--warn-rgb) / <alpha-value>)",
        border: "var(--border)",
        tajweed: {
          qalqalah: "var(--tajweed-qalaqah)",
        },
      },
      fontFamily: {
        quran: ["var(--font-small-alif)", "var(--font-quran)", '"Amiri Quran"', '"Scheherazade New"', "serif"],
        arabic: ["var(--font-amiri)", "Amiri", "serif"],
        heading: sans,
        body: sans,
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
      },
      borderRadius: {
        lg: "6px",
        xl: "8px",
        "2xl": "10px",
      },
      fontSize: {
        "arabic-sm": ["clamp(1.25rem, 1.1rem + 0.5vw, 1.5rem)", { lineHeight: "2" }],
        "arabic-md": ["clamp(1.375rem, 1.2rem + 0.6vw, 1.75rem)", { lineHeight: "2" }],
        "arabic-lg": ["clamp(1.625rem, 1.4rem + 0.7vw, 2rem)", { lineHeight: "2" }],
        "arabic-xl": ["clamp(1.875rem, 1.5rem + 1vw, 2.5rem)", { lineHeight: "2" }],
        xs: ["0.875rem", { lineHeight: "1.25rem" }],
        sm: ["1rem", { lineHeight: "1.5rem" }],
        base: ["1.0625rem", { lineHeight: "1.65rem" }],
        display: ["2.5rem", { lineHeight: "1.15", letterSpacing: "-0.01em" }],
        h1: ["2rem", { lineHeight: "1.2", letterSpacing: "-0.01em" }],
        h2: ["1.5rem", { lineHeight: "1.25" }],
        h3: ["1.25rem", { lineHeight: "1.3" }],
        "body-lg": ["1.1875rem", { lineHeight: "1.6" }],
        body: ["1.0625rem", { lineHeight: "1.6" }],
        small: ["1rem", { lineHeight: "1.5" }],
        micro: ["0.875rem", { lineHeight: "1.4" }],
      },
    },
  },
  plugins: [],
};

export default config;
