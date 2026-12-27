// src/app/sw.js/route.ts fills in the version and the names of the lessons and exercises. Every build has
// its own caches, so nobody keeps reading an old deploy.
//
// Audio, api.quran.com and the fonts of the mushaf are left to the browser. A bug here should never stop a
// recitation, and the fonts aren't ours to keep copies of.
const CACHE_VERSION = "__BUILD_VERSION__";
const SHELL_CACHE = `tajweed-shell-${CACHE_VERSION}`;
const STATIC_CACHE = `tajweed-static-${CACHE_VERSION}`;

const LESSONS = "__LESSONS__".split(",");
const EXERCISES = "__EXERCISES__".split(",");
const SHELL_URLS = [
  "/",
  "/learn",
  "/practice",
  "/practice/mixed",
  "/practice/review",
  "/memorize",
  "/progress",
  "/search",
  "/settings",
  "/mushaf",
  "/mushaf/bookmarks",
  // Every page of the mushaf loads the same scripts, so this one brings them all.
  "/mushaf/page/1",
  "/mushaf/map",
  "/icon.svg",
  ...LESSONS.flatMap((id) => [`/learn/${id}`, `/practice/${id}`]),
  ...EXERCISES.map((id) => `/memorize/${id}`),
];

const NOT_SAVED = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Not saved yet | Tajweed Trainer</title>
<style>
  :root { color-scheme: light dark; }
  body { max-width: 34rem; margin: 20vh auto 0; padding: 0 1.25rem; font: 1.125rem/1.6 system-ui, sans-serif; }
  h1 { font-size: 1.5rem; line-height: 1.3; }
  [lang=ar] { margin-top: 2.5rem; }
  a { display: inline-block; padding: 0.6rem 0; }
</style>
<h1>This page isn't saved on this device yet</h1>
<p>Open it once while you're online. The lessons and quizzes are already here.</p>
<a href="/learn">Go to the lessons</a>
<div lang="ar" dir="rtl">
<h1>هذه الصفحة غير محفوظة على هذا الجهاز بعد</h1>
<p>افتحها مرة وأنت متصل بالإنترنت. أما الدروس والاختبارات فهي محفوظة هنا.</p>
<a href="/learn">إلى الدروس</a>
</div>
</html>`;

const FILE_NAME = /(?:\/_next\/)?static\/[\w./~-]+\.(?:js|css|woff2)/g;

async function saveOne(path) {
  const isFile = path.startsWith("/_next/");
  const cache = await caches.open(isFile ? STATIC_CACHE : SHELL_CACHE);
  if (await cache.match(path)) return "";
  // Losing the connection here fails the install, and the browser tries again on the next visit.
  const response = await fetch(path);
  if (!response.ok) return "";
  await cache.put(path, response.clone());
  return /\.(woff2|svg)$/.test(path) ? "" : response.text();
}

// Saves pages with the scripts, styles and fonts they name, then whatever those scripts load later.
async function save(paths) {
  const seen = new Set(paths);
  while (paths.length > 0) {
    const texts = await Promise.all(paths.map(saveOne));
    const named = texts.flatMap((text) => text.match(FILE_NAME) || []);
    paths = [...new Set(named.map((name) => (name.startsWith("/") ? name : `/_next/${name}`)))].filter((p) => !seen.has(p));
    paths.forEach((p) => seen.add(p));
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(save(SHELL_URLS).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const current = new Set([SHELL_CACHE, STATIC_CACHE]);
    await Promise.all(keys.filter((k) => !current.has(k)).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

// Turning a page fetches its verses and never the page itself, so the reader asks for it here.
self.addEventListener("message", (event) => {
  const path = event.data && event.data.save;
  if (typeof path === "string" && path.startsWith("/mushaf/page/")) event.waitUntil(save([path]));
});

function isHtmlNavigation(request) {
  return request.mode === "navigate" || (request.headers.get("accept") || "").includes("text/html");
}

function isStaticFile(url) {
  // The places of the words on their pages. They only change with a new build.
  if (url.pathname === "/mushaf/map" || url.pathname.startsWith("/mushaf/glyphs/")) return true;
  return /\.(js|css|svg|png|jpg|jpeg|webp|ico|woff2?|ttf)$/i.test(url.pathname);
}

async function networkFirstHtml(request) {
  // Without the query, or every search would be stored as a page of its own.
  const { pathname } = new URL(request.url);
  try {
    const network = await fetch(request);
    if (network.ok) {
      const cache = await caches.open(SHELL_CACHE);
      cache.put(pathname, network.clone());
    }
    return network;
  } catch {
    const cached = await caches.match(pathname);
    return cached || new Response(NOT_SAVED, { headers: { "Content-Type": "text/html; charset=utf-8" } });
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  try {
    const network = await fetch(request);
    if (network.status === 200) {
      const cache = await caches.open(STATIC_CACHE);
      cache.put(request, network.clone());
    }
    return network;
  } catch {
    return Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/_next/webpack-hmr") || url.pathname === "/sw.js") return;

  if (isStaticFile(url)) event.respondWith(cacheFirst(request));
  else if (isHtmlNavigation(request)) event.respondWith(networkFirstHtml(request));
});

// The reminder to revise opens the page with what's due.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const target = "/memorize";
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const existing = all.find((c) => "focus" in c);
    if (existing) {
      if ("navigate" in existing) {
        try { await existing.navigate(target); } catch { /* focus is enough */ }
      }
      return existing.focus();
    }
    return self.clients.openWindow(target);
  })());
});
