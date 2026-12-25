// Remote HTML from the Quran.com API is escaped in full first, and then only the tags listed here
// are put back. Stripping bad tags instead would let "<<img onerror=x>img ...>" turn into a live
// tag. No DOMParser, because this also runs on the server.

const ALLOWED_TAJWEED_CLASS = /^[a-z_]+$/;

// `&` is left alone so entities already in the text still work.
function escapeBrackets(s: string): string {
  return s.replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Removing one tag can join up another, so repeat until nothing changes.
function stripEscapedTags(s: string): string {
  const re = /&lt;\/?[a-zA-Z][a-zA-Z0-9]*\b(?:(?!&gt;).)*&gt;/g;
  let out = s;
  let prev: string;
  do {
    prev = out;
    out = out.replace(re, "");
  } while (out !== prev);
  return out;
}

function attrsOf(escapedAttrs: string): string {
  return String(escapedAttrs ?? "");
}

// Verse text comes with two shapes, <tajweed class="rule_name"> and <span class="end">.
export function sanitizeTajweedHtml(input: string): string {
  if (typeof input !== "string") return "";

  let out = input.replace(/<!--[\s\S]*?-->/g, "").replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, "");

  out = escapeBrackets(out);

  out = out
    .replace(/&lt;tajweed\b((?:(?!&gt;).)*)&gt;/gi, (_full, rawAttrs) => {
      const m = attrsOf(rawAttrs).match(/class\s*=\s*(?:"([a-z_]+)"|'([a-z_]+)'|([a-z_]+))/i);
      const cls = m ? (m[1] || m[2] || m[3] || "") : "";
      return ALLOWED_TAJWEED_CLASS.test(cls) ? `<tajweed class="${cls}">` : "<tajweed>";
    })
    .replace(/&lt;span\b((?:(?!&gt;).)*)&gt;/gi, (_full, rawAttrs) =>
      /class\s*=\s*(?:"end"|'end'|end\b)/i.test(attrsOf(rawAttrs)) ? '<span class="end">' : "",
    )
    .replace(/&lt;\/(tajweed|span)&gt;/gi, "</$1>");

  out = stripEscapedTags(out);

  // Verse text has no brackets in it, but the API's markup for 32:3 leaves a stray ">".
  out = out.replace(/&[lg]t;/g, "");

  out = out.replace(/javascript\s*:/gi, "").replace(/data\s*:\s*text\/html/gi, "");

  return out;
}

// Tafsir and translations keep a few formatting tags and lose every attribute.
const TAFSIR_ALLOWED_TAGS = [
  "p", "br", "b", "strong", "i", "em", "u",
  "sup", "sub", "h3", "h4", "blockquote",
  "ul", "ol", "li", "span", "div",
];

const TAFSIR_TAG_RE = new RegExp(
  `&lt;(/?)(${TAFSIR_ALLOWED_TAGS.join("|")})\\b(?:(?!&gt;).)*&gt;`,
  "gi",
);

export function sanitizeTafsirHtml(input: string): string {
  if (typeof input !== "string") return "";

  // Only so the text inside a script or style doesn't show up on the page.
  let out = input.replace(/<!--[\s\S]*?-->/g, "").replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, "");
  out = out.replace(
    /<(script|style|iframe|object|embed|svg|math|template|noscript|link|meta|base)\b[\s\S]*?<\/\1\s*>/gi,
    "",
  );

  out = escapeBrackets(out);

  out = out.replace(TAFSIR_TAG_RE, (_full, slash, tag) => `<${slash ? "/" : ""}${String(tag).toLowerCase()}>`);

  out = stripEscapedTags(out);

  out = out.replace(/javascript\s*:/gi, "").replace(/data\s*:\s*text\/html/gi, "");

  return out;
}
