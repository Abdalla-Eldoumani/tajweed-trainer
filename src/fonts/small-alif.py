"""Builds small-alif.woff2 from Amiri Quran.

Quran.com's colour-coded text writes the small alif as U+0672, which Amiri Quran
doesn't have, so browsers borrowed a full alif with a hamza from another font.
The outlines here are Amiri Quran's own, at the height it gives a small alif and
the marks above it on a tatweel.

    pip install fonttools brotli uharfbuzz
    python small-alif.py path/to/AmiriQuran.ttf
"""
import io
import sys
from pathlib import Path

import uharfbuzz as hb
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

TATWEEL, SMALL_ALIF, MARKS = "\u0640", "\u0670", (0x0653, 0x0654)
SIDE = 40  # space on each side of the alif, in font units

amiri = TTFont(sys.argv[1], recalcTimestamp=False)
amiri.flavor = None
raw = io.BytesIO()
amiri.save(raw)
shaper = hb.Font(hb.Face(raw.getvalue()))
glyphs, order, cmap = amiri.getGlyphSet(), amiri.getGlyphOrder(), amiri.getBestCmap()


def bounds(name):
    pen = BoundsPen(glyphs)
    glyphs[name].draw(pen)
    return pen.bounds


def placed(text):
    """Where the font puts each glyph of `text`."""
    buffer = hb.Buffer()
    buffer.add_str(text)
    buffer.guess_segment_properties()
    hb.shape(shaper, buffer)
    x, out = 0, {}
    for info, pos in zip(buffer.glyph_infos, buffer.glyph_positions):
        out[order[info.codepoint]] = (x + pos.x_offset, pos.y_offset)
        x += pos.x_advance
    return out


def outline(name, dx=0, dy=0):
    pen = TTGlyphPen(None)
    glyphs[name].draw(TransformPen(pen, (1, 0, 0, 1, dx, dy)))
    return pen.glyph()


alif = cmap[ord(SMALL_ALIF)]
left, _, right, _ = bounds(alif)
width = round(right - left) + 2 * SIDE
alif_x, alif_y = placed(TATWEEL + SMALL_ALIF)[alif]
shift = (SIDE - left, alif_y)

outlines = {".notdef": TTGlyphPen(None).glyph(), "smallalif": outline(alif, *shift)}
metrics = {".notdef": (width, 0), "smallalif": (width, SIDE)}
features = "languagesystem DFLT dflt;\nlanguagesystem arab dflt;\n"
for code in MARKS:
    name = f"mark{code:04x}"
    x, y = placed(TATWEEL + SMALL_ALIF + chr(code))[cmap[code]]
    outlines[name] = outline(cmap[code])
    metrics[name] = (0, round(bounds(cmap[code])[0]))
    features += f"markClass {name} <anchor {round(alif_x - x - shift[0])} {round(alif_y - y - shift[1])}> @ABOVE;\n"
features += (
    "feature mark { pos base smallalif <anchor 0 0> mark @ABOVE; } mark;\n"
    "table GDEF { GlyphClassDef [smallalif], , [mark0653 mark0654], ; } GDEF;\n"
)

font = FontBuilder(amiri["head"].unitsPerEm, isTTF=True)
font.updateHead(created=amiri["head"].created, modified=amiri["head"].modified)
font.setupGlyphOrder(list(outlines))
font.setupCharacterMap({0x0672: "smallalif", **{code: f"mark{code:04x}" for code in MARKS}})
font.setupGlyf(outlines)
font.setupHorizontalMetrics(metrics)
font.setupHorizontalHeader(ascent=amiri["hhea"].ascent, descent=amiri["hhea"].descent)
font.setupNameTable(
    {
        "copyright": amiri["name"].getDebugName(0),
        "familyName": "Small Alif",
        "styleName": "Regular",
        "uniqueFontIdentifier": "SmallAlif-Regular",
        "fullName": "Small Alif Regular",
        "version": "Version 1.0",
        "psName": "SmallAlif-Regular",
        "licenseDescription": "This Font Software is licensed under the SIL Open Font License, Version 1.1.",
        "licenseInfoURL": "https://openfontlicense.org",
    }
)
os2 = amiri["OS/2"]
font.setupOS2(
    fsType=0,
    sTypoAscender=os2.sTypoAscender,
    sTypoDescender=os2.sTypoDescender,
    sTypoLineGap=os2.sTypoLineGap,
    usWinAscent=os2.usWinAscent,
    usWinDescent=os2.usWinDescent,
)
font.setupPost()
addOpenTypeFeaturesFromString(font.font, features)
font.font.flavor = "woff2"
font.save(Path(__file__).with_name("small-alif.woff2"))
