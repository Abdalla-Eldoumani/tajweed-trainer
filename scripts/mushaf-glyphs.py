#!/usr/bin/env python3
"""Reads the 604 page fonts of the tajweed mushaf and writes where every ink sits.

    python3 scripts/mushaf-glyphs.py <folder for the downloads> [--quoted]

The fonts and the words come from the Quran Foundation and are kept in that folder, never in the
repo. Needs fontTools and brotli, and takes a few minutes. --quoted only does the second file again,
for when a lesson or a quiz quotes a new verse. Writes:

  src/data/mushaf-glyphs.jsonl  a line for each page, with every word: its glyph, width and coloured parts
  src/data/verse-glyphs.json    the same for the verses in verse-snapshots.json, so they work offline,
                                with an ink 0 part for each black letter a lesson points at
  src/lib/page-starts.ts        the first verse of each page in this edition

A page is {l, v, o, w}. `l` is the number of words on each line, 0 for a surah's name or basmala.
`v` is each verse and its number of words. `o` is the place of each word whose tanween is open, its two
strokes apart. The site's text writes every tanween the same. `w` is one array for each word: glyph, width, how far it goes
below the baseline, then an [ink, x, y, ...rules] for each coloured part. Lengths are hundredths of an
em, x from the left of the word and y down from the baseline to the last mark under that part.
"""

import collections
import json
import os
import re
import statistics
import subprocess
import sys
import urllib.parse
from concurrent.futures import ThreadPoolExecutor

from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.ttLib import TTFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT = "https://verses.quran.foundation/fonts/quran/hafs/v4/colrv1/woff2/p{}.woff2"
WORDS = "https://api.quran.com/api/v4/verses/by_page/{}?" + urllib.parse.urlencode({
    "words": "true", "mushaf": 19, "per_page": 50,
    "word_fields": "code_v2,text_uthmani,text_qpc_hafs,text_uthmani_tajweed,line_number,page_number",
    "fields": "text_uthmani_tajweed,text_qpc_hafs,text_uthmani",
})
PAGES = range(1, 605)
GLYPHS = f"{ROOT}/src/data/mushaf-glyphs.jsonl"
EM = 2500

# What each colour of the font's palette stands for. 1 and 15 are the two hamzat al-wasl greys and 2
# is every other letter that isn't said. 0 is plain, 10 to 13 draw the verse marker, 14 is a box.
INK = {1: 2, 15: 2, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7, 8: 8, 9: 9}

RULES = [
    "ham_wasl", "slnt", "laam_shamsiyah", "idgham_mutajanisayn", "idgham_mutaqaribayn", "ghunnah",
    "madda_normal", "madda_permissible", "madda_necessary", "madda_obligatory_mottasel",
    "madda_obligatory_monfasel", "qalaqah", "ikhafa", "ikhafa_shafawi", "iqlab", "idgham_shafawi",
    "idgham_ghunnah", "idgham_wo_ghunnah",
]
# What a lesson says about a letter without a colour.
PLAIN = ["clear", "hold2", "light", "heavy"]
# The saad of 2:245 and 7:69, with a small seen over it. Hafs reads both with a seen by the way of
# al-Shatibiyyah (al-Marsafi, Hidayat al-Qari 2:577), so the saad is grey, and "silent" would be half of it.
SEEN = len(RULES) + len(PLAIN)
SEEN_OVER_SAAD = re.compile("\u0635[\u064b-\u0652]*\u06dc")

# Letters a lesson points at that have no colour for it in the mushaf, like the clear noon of izhar. The
# font has no separate shape for most of them, so these were measured by eye: the word, and how far the
# letter's line is from the word's left edge, in hundredths of an em.
BLACK = {
    "clear": {
        "26:109:4": 35, "53:28:4": 29, "6:26:2": 153, "9:109:16": 46, "2:39:8": 30, "1:7:3": 118,
        # The laam of al-
        "1:2:1": 229, "75:8:2": 118, "2:2:2": 236, "8:2:2": 256,
    },
    "hold2": {"2:30:2": 70, "2:79:7": 205, "2:39:9": 88, "2:9:4": 156, "48:4:9": 127, "2:14:4": 149,
              "2:14:6": [139, 21]},
    "light": {
        # The laam of the Name of Allah
        "1:1:2": 64, "1:2:2": 60, "3:26:2": 132,
        "33:23:3": 165, "79:17:3": 148, "86:10:6": 42, "67:1:9": 40, "38:1:4": 42, "4:17:12": 120, "1:4:1": 197,
    },
    # An alif, and a qaf that the mushaf colours for its bounce
    "heavy": {"2:30:2": 70, "2:27:8": 294},
}

# How the Complex's own text writes an open tanween.
OPEN = set("\u0656\u0657\u065e")

NOON = set("ن\u06e2\u06ed\u064b\u064c\u064d\u0657\u065e\u0656")


def download(folder):
    def get(url, path):
        if os.path.exists(path) and os.path.getsize(path):
            return
        # curl, because the API refuses Python's own client.
        subprocess.run(["curl", "-sSf", "--retry", "5", "--retry-all-errors", "-o", path + ".part", url], check=True)
        os.replace(path + ".part", path)

    for kind in ("fonts", "api"):
        os.makedirs(os.path.join(folder, kind), exist_ok=True)
    jobs = [(FONT.format(p), f"{folder}/fonts/p{p}.woff2") for p in PAGES]
    jobs += [(WORDS.format(p), f"{folder}/api/p{p}.json") for p in PAGES]
    with ThreadPoolExecutor(5) as pool:
        list(pool.map(lambda job: get(*job), jobs))


def open_tanween(words):
    """The places of the words whose tanween is open."""
    return [i for i, (_, word) in enumerate(words) if OPEN & set(word["text_qpc_hafs"])]


def check_tanween(words):
    """drawn() in src/lib/quran-text.ts opens a tanween by the letter after it. The Complex's text has to agree."""
    for word, after in zip(words, words[1:]):
        if after["char_type_name"] == "word" and re.search("[\u064b-\u064d]", word["text_uthmani"]):
            letter = re.search("[\u0621-\u063a\u0641-\u064a\u0671]", after["text_uthmani"]).group()
            assert bool(OPEN & set(word["text_qpc_hafs"])) == (letter not in "ءأإآؤئهعحغخبٱ"), word["text_uthmani"]


def words_by_page(folder):
    """The words of each page. The API groups verses by an older edition, so go by the word's own page."""
    pages = collections.defaultdict(list)
    for p in PAGES:
        with open(f"{folder}/api/p{p}.json", encoding="utf8") as f:
            data = json.load(f)
        assert data["pagination"]["total_pages"] == 1
        for verse in data["verses"]:
            # src/lib/quran-text.ts draws the sukoon of the first text as the one the Complex writes.
            assert verse["text_uthmani"].count("\u0652") == verse["text_qpc_hafs"].count("\u06e1"), verse["verse_key"]
            assert verse["text_uthmani"].count("\u06df") == verse["text_qpc_hafs"].count("\u0652"), verse["verse_key"]
            check_tanween(verse["words"])
            for word in verse["words"]:
                pages[word["page_number"]].append((verse["id"], word["position"], verse["verse_key"], word))
    return {p: [(key, word) for _, _, key, word in sorted(pages[p], key=lambda w: w[:2])] for p in PAGES}


# --- Outlines ---------------------------------------------------------------------------------------


def contours(glyphs, name):
    pen = DecomposingRecordingPen(glyphs)
    glyphs[name].draw(pen)
    out, cur = [], []
    for op, args in pen.value:
        if op == "moveTo":
            cur = [args[0]]
        elif op == "lineTo":
            cur.append(args[0])
        elif op == "qCurveTo":
            points = list(args)
            if points[-1] is None:
                points = points[:-1]
                a, b = points[-1], points[0]
                cur = [((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)]
                points.append(cur[0])
            for i, c in enumerate(points[:-1]):
                n = points[i + 1]
                end = n if i == len(points) - 2 else ((c[0] + n[0]) / 2, (c[1] + n[1]) / 2)
                x0, y0 = cur[-1]
                for step in range(1, 7):
                    t = step / 6
                    u = 1 - t
                    cur.append((u * u * x0 + 2 * t * u * c[0] + t * t * end[0],
                                u * u * y0 + 2 * t * u * c[1] + t * t * end[1]))
        elif len(cur) > 1:
            out.append(cur)
            cur = []
    return out


def outlines(word, cmap, advance, layers, glyphs):
    """A word's width, its [(colour, shapes)], put together from its glyphs."""
    x, out = 0, []
    # Right to left, so the last glyph of a word stands furthest left.
    for ch in reversed(word["code_v2"]):
        name = cmap[ord(ch)]
        for layer in layers.get(name, []):
            if layer.colorID != 14:
                out.append((layer.colorID, [[(px + x, py) for px, py in s] for s in contours(glyphs, layer.name)]))
        x += advance[name][0]
    # In a few words a coloured shape lies under the same shape in black, and nobody sees it.
    over, seen = set(), []
    for colour, shapes in reversed(out):
        own = [tuple(shape) for shape in shapes]
        seen.append((colour, [shape for shape in own if shape not in over]))
        over.update(own)
    return x, seen[::-1]


def open_font(folder, page):
    font = TTFont(f"{folder}/fonts/p{page}.woff2")
    return font, (font.getBestCmap(), font["hmtx"], font["COLR"].ColorLayers, font.getGlyphSet())


def lowest(shapes, left, right):
    ys = []
    for shape in shapes:
        for (ax, ay), (bx, by) in zip(shape, shape[1:] + shape[:1]):
            if max(ax, bx) < left or min(ax, bx) > right:
                continue
            ys += [y for x, y in ((ax, ay), (bx, by)) if left <= x <= right]
            ys += [ay + (by - ay) * (x - ax) / (bx - ax) for x in (left, right) if min(ax, bx) < x < max(ax, bx)]
    return min(ys)


def area(shape):
    return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(shape, shape[1:] + shape[:1])))


def foot(shape):
    """Where a line drawn up from below should meet a letter: under its middle, or under the foot of a slanted alif."""
    xs, ys = [x for x, _ in shape], [y for _, y in shape]
    if max(xs) - min(xs) < 0.32 * EM:
        low = min(ys) + 0.12 * (max(ys) - min(ys))
        xs = [x for x, y in shape if y <= low]
    return (min(xs) + max(xs)) / 2


def parts(shapes):
    """Shapes of one ink, grouped into runs that touch or nearly touch from side to side."""
    runs = []
    for left, right, shape in sorted(((min(x for x, _ in s), max(x for x, _ in s), s) for s in shapes), key=lambda r: r[:2]):
        if runs and left <= runs[-1][0] + 70:
            runs[-1][0] = max(runs[-1][0], right)
            runs[-1][1].append(shape)
        else:
            runs.append([right, [shape]])
    return [run for _, run in runs]


def places(runs, count):
    """Where each run's line goes. A word can hold more letters of one ink than runs, when two of them are
    joined, like the meem and the noon of min after a tanween. Then the widest run is shared out evenly."""
    bodies = [max(run, key=area) for run in runs]
    at = [[foot(body)] for body in bodies]
    if count > len(runs):
        edges = [(min(x for x, _ in body), max(x for x, _ in body)) for body in bodies]
        widest = max(range(len(runs)), key=lambda i: edges[i][1] - edges[i][0])
        left, right = edges[widest]
        n = count - len(runs) + 1
        at[widest] = [left + (right - left) * (2 * i + 1) / (2 * n) for i in range(n)]
    return [x for xs in at for x in xs]


# --- Rule names -------------------------------------------------------------------------------------

TAG = re.compile(r"<rule class=([\w-]+)>|</rule>")
SIGNS = re.compile("[\u0640\u064b-\u065f\u0670\u06d6-\u06ed\u200c]")


def stands_apart(before, madd, after):
    """Whether a madd that the API calls muttasil has its hamzah in another word.

    That's so in 495 places at the end of a word, with only a silent alif after it, and in 240 with the yaa of
    calling or the haa of pointing. Those two are words of their own that are written joined to the next one
    (al-Marsafi, Hidayat al-Qari, 1:283).
    """
    before, after = SIGNS.sub("", before), SIGNS.sub("", after)
    return after in ("", "ا") or (before.lstrip("وأ") in ("ي", "ه") and "\u0670" in madd)


def ink_of(rule, text, first, last):
    """The ink a named rule is printed in, or None for the half of the rule that stays black.

    A merge starts at the end of one word and lands at the start of the next, so it matters whether the
    text comes first or last in its word.
    """
    noon = any(ch in NOON for ch in text)
    if rule in RULES[:5]:
        return 2
    if rule == "idgham_ghunnah":
        return 6 if first else 2
    if rule == "idgham_shafawi" and last and not first:
        return None
    if rule == "idgham_wo_ghunnah":
        return 2 if noon else None
    if rule in ("ikhafa", "iqlab"):
        return 6 if noon else None
    if rule == "ikhafa_shafawi":
        return 6 if "م" in text else None
    return {"ghunnah": 6, "idgham_shafawi": 6, "qalaqah": 8, "madda_normal": 5, "madda_permissible": 4,
            "madda_necessary": 3}.get(rule, 9)


def named_rules(markup):
    """[(ink, [rules])] in reading order. Neighbours in one ink, like the two halves of al-, are one part."""
    found, stack, at, read = [], [], 0, 0
    for m in TAG.finditer(markup):
        text = markup[at:m.start()]
        at = m.end()
        read += len(text)
        for tag in stack:
            tag[1] += text
        if m.group(1):
            stack.append([m.group(1), "", read, read])
            found.append(stack[-1])
        elif stack:
            stack.pop()[3] = read
    # The verse's stop signs come after a space.
    word = TAG.sub("", markup).split(" ")[0]
    length = len(word)
    out = []
    for rule, text, start, end in found:
        if rule == "custom-alef-maksora":
            continue
        if rule == "madda_obligatory_mottasel" and stands_apart(word[:start], text, word[end:]):
            rule = "madda_obligatory_monfasel"
        ink = ink_of(rule, text, start == 0, end >= length)
        if ink is None:
            continue
        # The noon of iqlab is grey and the small meem over it green.
        if rule == "iqlab" and "ن" in text:
            out.append([2, [rule], end])
        if out and out[-1][0] == ink and out[-1][2] == start:
            out[-1][1].append(rule)
            out[-1][2] = end
        else:
            out.append([ink, [rule], end])
    return [(ink, rules) for ink, rules, _ in out]


def match(inks, rules):
    """Names for the coloured parts of a word, by order and ink. A part that doesn't fit gets none."""
    n, m = len(inks), len(rules)
    best = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(n - 1, -1, -1):
        for j in range(m - 1, -1, -1):
            best[i][j] = best[i + 1][j + 1] + 1 if inks[i] == rules[j][0] else max(best[i + 1][j], best[i][j + 1])
    names, i, j = [[] for _ in inks], 0, 0
    while i < n and j < m:
        if inks[i] == rules[j][0]:
            names[i] = rules[j][1]
            i, j = i + 1, j + 1
        elif best[i + 1][j] >= best[i][j + 1]:
            i += 1
        else:
            j += 1
    return names


# --- Lines ------------------------------------------------------------------------------------------


def break_lines(widths, starts, ends, count, full):
    """Splits a page into `count` lines as even as they can be. A surah starts a line, and may end on a short one."""
    n = len(widths)
    upto = [0]
    for w in widths:
        upto.append(upto[-1] + w)
    inf = float("inf")
    best = [[inf] * (n + 1) for _ in range(count + 1)]
    back = [[0] * (n + 1) for _ in range(count + 1)]
    best[0][0] = 0
    for k in range(1, count + 1):
        for j in range(1, n + 1):
            for i in range(j - 1, -1, -1):
                w = upto[j] - upto[i]
                if w > full * 1.4 or any(i < s < j for s in starts):
                    break
                miss = (w - full) ** 2
                if j in ends and w < full:
                    miss *= 0.02
                if best[k - 1][i] + miss < best[k][j]:
                    best[k][j], back[k][j] = best[k - 1][i] + miss, i
    lines, j = [], n
    for k in range(count, 0, -1):
        lines.append(j - back[k][j])
        j = back[k][j]
    return lines[::-1]


def page_lines(page, words, widths, last_ayah):
    """Words on each of the page's lines, 0 for a heading.

    The API numbers the lines of an older edition. In this one a full line is always as wide as the
    next, so the widths say where the lines break. The two opening pages and the last one have lines
    of their own shape, and there the API is right.
    """
    starts = [i for i, (key, word) in enumerate(words) if key.endswith(":1") and word["position"] == 1]
    headings = {i: 1 if words[i][0] in ("1:1", "9:1") else 2 for i in starts}
    if page in (1, 2, 604):
        counts = collections.Counter(word["line_number"] for _, word in words)
        text = [counts[line] for line in sorted(counts)]
    else:
        ends = {i + 1 for i, (key, word) in enumerate(words) if word["char_type_name"] == "end" and key in last_ayah}
        full = 16.2 * EM
        for _ in range(2):
            text = break_lines(widths, starts, ends, 15 - sum(headings.values()), full)
            at, sums = 0, []
            for count in text:
                sums.append(sum(widths[at:at + count]))
                at += count
            full = statistics.median(sums)
    lines, at = [], 0
    for count in text:
        lines += [0] * headings.get(at, 0) + [count]
        at += count
    return lines


def black_parts(folder, pages, page_of):
    """An [ink 0, x, y, note] for each letter in BLACK, by its word."""
    found, wanted = collections.defaultdict(list), collections.defaultdict(list)
    for note, letters in BLACK.items():
        for name, places in letters.items():
            for x in places if isinstance(places, list) else [places]:
                wanted[page_of[name.rsplit(":", 1)[0]]].append((name, x, len(RULES) + PLAIN.index(note)))
    for page, letters in wanted.items():
        font, tables = open_font(folder, page)
        words = {f"{key}:{word['position']}": word for key, word in pages[page]}
        for name, x, note in letters:
            shapes = [shape for _, own in outlines(words[name], *tables)[1] for shape in own]
            at = x * EM / 100
            found[name].append([0, x, round(-lowest(shapes, at - 110, at + 110) * 100 / EM), note])
        font.close()
    return found


def write_quoted(folder, pages):
    with open(f"{ROOT}/src/data/verse-snapshots.json", encoding="utf8") as f:
        quoted = json.load(f)
    with open(GLYPHS, encoding="utf8") as f:
        glyphs = [json.loads(line)["w"] for line in f]
    page_of = {key: p for p in PAGES for key, _ in pages[p]}
    black = black_parts(folder, pages, page_of)
    rows = {}
    for key in sorted(quoted, key=lambda k: tuple(map(int, k.split(":")))):
        p = page_of[key]
        own = []
        for glyph, (k, word) in zip(glyphs[p - 1], pages[p], strict=True):
            if k == key:
                own.append(glyph[:3] + sorted(glyph[3:] + black[f"{key}:{word['position']}"], key=lambda part: -part[1]))
        opened = open_tanween([(k, word) for k, word in pages[p] if k == key])
        rows[key] = {"p": p, **({"o": opened} if opened else {}), "w": own}
    with open(f"{ROOT}/src/data/verse-glyphs.json", "w", encoding="utf8", newline="\n") as f:
        f.write("{\n" + ",\n".join(
            f'"{k}":' + json.dumps(row, ensure_ascii=False, separators=(",", ":")) for k, row in rows.items()) + "\n}\n")
    print(f"{len(rows)} quoted verses")


def main(folder, only_quoted):
    download(folder)
    pages = words_by_page(folder)
    if only_quoted:
        write_quoted(folder, pages)
        return
    last_ayah = {}
    for p in PAGES:
        for key, _ in pages[p]:
            surah, ayah = map(int, key.split(":"))
            last_ayah[surah] = max(last_ayah.get(surah, 0), ayah)
    last_ayah = {f"{s}:{a}" for s, a in last_ayah.items()}

    seen, named, wide = collections.Counter(), collections.Counter(), []
    page_starts, written = [], []
    for p in PAGES:
        font, tables = open_font(folder, p)
        rows, widths = [], []
        for key, word in pages[p]:
            x, layers = outlines(word, *tables)
            shapes, inked = [shape for _, own in layers for shape in own], collections.defaultdict(list)
            for colour, own in layers:
                if colour in INK and word["char_type_name"] == "word":
                    inked[INK[colour]] += own
            widths.append(x)
            wanted = named_rules(word["text_uthmani_tajweed"] or "")
            found = []
            for ink, own in inked.items():
                # Only for the nose, where one note for two letters would be half of what to do.
                count = sum(i == ink for i, _ in wanted) if ink == 6 else 0
                found += [(at, ink, lowest(shapes, at - 110, at + 110)) for at in places(parts(own), count)]
            found.sort(reverse=True)
            # The API has no name for a heavy letter.
            light = [part for part in found if part[1] != 7]
            names = dict(zip(light, match([ink for _, ink, _ in light], wanted)))
            deepest = min(y for shape in shapes for _, y in shape)
            row = [word["code_v2"], round(x * 100 / EM), round(-deepest * 100 / EM)]
            for part in found:
                at, ink, low = part
                rules = [RULES.index(r) for r in names.get(part, [])]
                if ink == 2 and SEEN_OVER_SAAD.search(word["text_uthmani"]):
                    rules = [SEEN]
                row.append([ink, round(at * 100 / EM), round(-low * 100 / EM), *rules])
                seen[ink] += 1
                named[ink] += bool(rules)
            rows.append(row)
        font.close()

        lines = page_lines(p, pages[p], widths, last_ayah)
        at = 0
        for line, count in enumerate(lines, 1):
            total = sum(widths[at:at + count]) / EM
            at += count
            if count:
                wide.append((total, p, line))
        assert at == len(rows) and len(lines) == (8 if p < 3 else 15), p

        verses = list(collections.Counter(key for key, _ in pages[p]).items())
        page_starts.append(verses[0][0])
        written.append(json.dumps({"l": lines, "v": [x for verse in verses for x in verse], "o": open_tanween(pages[p]), "w": rows},
                                  ensure_ascii=False, separators=(",", ":")))
        if p % 50 == 0:
            print(f"page {p}", flush=True)

    with open(GLYPHS, "w", encoding="utf8", newline="\n") as f:
        f.write("\n".join(written) + "\n")
    write_page_starts(page_starts)
    write_quoted(folder, pages)

    sizes = [len(page.encode()) for page in written]
    print(f"{len(sizes)} pages, {sum(sizes) / 1e6:.1f} MB, {statistics.mean(sizes) / 1000:.1f} kB on average, {max(sizes) / 1000:.1f} at most")
    full = [w for w, p, _ in wide if p not in (1, 2)]
    print(f"{len(full)} lines, median {statistics.median(full):.2f} em, widest {max(wide)}")
    for ink in sorted(seen):
        print(f"ink {ink}: {seen[ink]} parts, {named[ink]} with a rule's name ({100 * named[ink] / seen[ink]:.1f}%)")


def write_page_starts(keys):
    path = f"{ROOT}/src/lib/page-starts.ts"
    body = "\n".join(f"  [{k.replace(':', ', ')}], // page {i}" for i, k in enumerate(keys, 1))
    with open(path, "w", encoding="utf8", newline="\n") as f:
        f.write(
            "// GENERATED by scripts/mushaf-glyphs.py. Don't edit it by hand.\n"
            "// The first [surah, ayah] of each of the 604 pages of the Madinah mushaf printed in 1441H, which is\n"
            "// the edition the page fonts draw. 22 pages of it start at another verse than in older printings.\n"
            "// PAGE_STARTS[p - 1] is the first verse of page p. navigation.test.ts checks the table.\n"
            f"export const PAGE_STARTS: ReadonlyArray<readonly [number, number]> = [\n{body}\n];\n")


if __name__ == "__main__":
    folders = [arg for arg in sys.argv[1:] if arg != "--quoted"]
    if len(folders) != 1:
        sys.exit(__doc__)
    main(os.path.abspath(folders[0]), "--quoted" in sys.argv)
