"""Cuts the site's display face from Audiowide (SIL Open Font License 1.1, by Astigmatic).

    pip install fonttools brotli skia-pathops
    npm pack @fontsource/audiowide && tar xzf fontsource-audiowide-*.tgz
    python3 tools/display-font.py package/files/audiowide-latin-400-normal.woff2 src/assets/fonts/og-display.woff2

The letters get heavier, narrower and slanted, and small letters look like capitals. The result
is a modified version: the licence lets us make one, but not call it Audiowide.
"""

import math
import sys

import pathops
from fontTools import subset
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont, newTable
from fontTools.ttLib.tables.otBase import ValueRecord

NAME = "OG Display"
# Font units; an em is 2048.
CAP = 1320
BOLD = 104  # added to the thickness of every stroke
NARROW = 0.88  # width of a letter, against its height
TIGHT = -10  # added to the room every letter takes
SLANT = 23  # degrees
SPACE = 520
# The top bars of these run out into a point, this far past the letter.
TIPS = {"E": 190, "F": 190, "T": 170}
# Space above and below a line. Letters stand in the middle of their buttons with these.
ASCENT, DESCENT = 1579, 458

source, target = sys.argv[1:3]
font = TTFont(source)
glyphs = font.getGlyphSet()
cmap = font.getBestCmap()
old_cap = font["OS/2"].sCapHeight or 1434
up = (CAP - BOLD) / old_cap
across = up * NARROW / 0.92
lean = math.tan(math.radians(SLANT))
# Thickness of a level stroke once it has grown.
THICK = 255 * up + BOLD


def recut(name):
    path = pathops.Path()
    # Joined with their accents first, so that a stroke grows around the whole letter.
    glyphs[name].draw(TransformPen(path.getPen(glyphSet=glyphs), (across, 0, 0, up, 0, 0)))
    path.simplify(fix_winding=True)
    if len(list(path.segments)):
        rim = pathops.Path(path)
        rim.stroke(BOLD, pathops.LineCap.BUTT_CAP, pathops.LineJoin.MITER_JOIN, 4)
        path = pathops.op(path, rim, pathops.PathOp.UNION, fix_winding=True)
    if name in TIPS:
        # The corner of the bar is rounded off; the point starts before it and covers it.
        _, _, right, top = path.bounds
        start, bar = right - 120, top - THICK
        tip = pathops.Path()
        nib = tip.getPen()
        nib.moveTo((start, top))
        nib.lineTo((right + TIPS[name], top))
        nib.lineTo((right - 40, bar))
        nib.lineTo((start, bar))
        nib.closePath()
        path = pathops.op(path, tip, pathops.PathOp.UNION, fix_winding=True)
    pen = TTGlyphPen(None)
    # Growing pushed the feet below the line: BOLD / 2 lifts them back onto it.
    path.draw(TransformPen(Cu2QuPen(pen, 1, reverse_direction=False), (1, 0, lean, 1, BOLD / 2 + lean * BOLD / 2, BOLD / 2)))
    return pen.glyph(), round(glyphs[name].width * across + BOLD + TIGHT + (TIPS.get(name, 0) // 4))


cut = {name: recut(name) for name in font.getGlyphOrder()}
for name, (glyph, width) in cut.items():
    font["glyf"][name] = glyph
    font["hmtx"][name] = (width, 0)
font["hmtx"]["space"] = (SPACE, 0)
for name in cut:
    glyph = font["glyf"][name]
    glyph.recalcBounds(font["glyf"])
    font["hmtx"][name] = (font["hmtx"][name][0], getattr(glyph, "xMin", 0) if glyph.numberOfContours else 0)


def scale_kerning(node, seen):
    """Pairs move together as much less as the letters got narrower."""
    if id(node) in seen:
        return
    seen.add(id(node))
    if isinstance(node, (list, tuple)):
        for item in node:
            scale_kerning(item, seen)
    elif isinstance(node, ValueRecord):
        for key, value in vars(node).items():
            if isinstance(value, int):
                setattr(node, key, round(value * across))
    elif hasattr(node, "__dict__"):
        for value in list(vars(node).values()):
            scale_kerning(value, seen)


if "GPOS" in font:
    font["GPOS"].ensureDecompiled(recurse=True)
    scale_kerning(font["GPOS"].table, set())

# A small letter is drawn as its capital, and the zero without its slash.
for table in font["cmap"].tables:
    if table.isUnicode():
        for code in list(table.cmap):
            capital = chr(code).upper()
            if len(capital) == 1 and ord(capital) in cmap:
                table.cmap[code] = cmap[ord(capital)]
        table.cmap[ord("0")] = cmap[ord("O")]

for tag in ("fpgm", "prep", "cvt ", "gasp"):
    if tag in font:
        del font[tag]
font["gasp"] = newTable("gasp")
font["gasp"].version, font["gasp"].gaspRange = 1, {0xFFFF: 0x000F}

line, os2 = font["hhea"], font["OS/2"]
line.ascent, line.descent, line.lineGap = ASCENT, -DESCENT, 0
os2.sTypoAscender, os2.sTypoDescender, os2.sTypoLineGap = ASCENT, -DESCENT, 0
os2.usWinAscent, os2.usWinDescent = ASCENT, DESCENT
os2.sCapHeight = os2.sxHeight = CAP
font["post"].italicAngle = -SLANT

owner = font["name"].getDebugName(0) or ""
font["name"].names = []
for name_id, text in {
    0: f"{owner} Modified for OG Garage.",
    1: NAME,
    2: "Regular",
    3: f"{NAME} 1.0",
    4: NAME,
    5: "Version 1.000",
    6: NAME.replace(" ", ""),
    13: "This Font Software is licensed under the SIL Open Font License, Version 1.1.",
    14: "https://openfontlicense.org",
}.items():
    font["name"].setName(text, name_id, 3, 1, 0x409)

options = subset.Options(layout_features=["kern"], name_IDs=["*"], notdef_outline=True, flavor="woff2")
cutter = subset.Subsetter(options)
cutter.populate(unicodes=font.getBestCmap().keys())
cutter.subset(font)
font.flavor = "woff2"
font.save(target)
