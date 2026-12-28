// verses.quran.foundation has the mushaf's fonts. verses.quran.com and quranicaudio.com carry the audio the
// Quran.com API links to, everyayah.com has the other reciters, and cdn.mp3quran.net the recitation of Warsh.
// blob: is somebody's own voice, recorded to hear it next to the reciter.
const isDev = process.env.NODE_ENV !== "production";
const csp = [
  "default-src 'self'",
  // Next and the theme script in layout.tsx both need inline scripts. A nonce would do it, but it
  // changes per request and most pages are built ahead of time.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data: https://verses.quran.foundation",
  "img-src 'self' data: blob:",
  "media-src 'self' blob: https://verses.quran.com https://*.quranicaudio.com https://audio.qurancdn.com https://everyayah.com https://cdn.mp3quran.net",
  "connect-src 'self' https://api.quran.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // The microphone is for recording yourself next to the reciter. The recording never leaves the
  // browser.
  {
    key: "Permissions-Policy",
    value: [
      "camera=()",
      "microphone=(self)",
      "geolocation=()",
      "payment=()",
      "usb=()",
      "serial=()",
      "bluetooth=()",
      "hid=()",
      "midi=()",
      "display-capture=()",
      "accelerometer=()",
      "gyroscope=()",
      "magnetometer=()",
    ].join(", "),
  },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Or a lockfile in a parent folder makes that folder the root.
  turbopack: {
    root: import.meta.dirname,
  },
  images: {
    unoptimized: true,
  },
  poweredByHeader: false,
  // Pages that nobody opened yet are built on the server, and it needs the glyphs for that.
  outputFileTracingIncludes: {
    "/mushaf/page/[page]": ["./src/data/mushaf-glyphs.jsonl"],
    "/mushaf/glyphs/[page]": ["./src/data/mushaf-glyphs.jsonl"],
  },
  reactStrictMode: true,
  // Both write files into the repo root when next dev starts.
  agentRules: false,
  experimental: { agentUpgrade: false },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
