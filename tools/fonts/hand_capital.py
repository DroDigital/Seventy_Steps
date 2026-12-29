"""The capital I of the hands people write in (2026-12-28), drawn here in code: `SeventyHands-Regular.woff2`, one letter.

    python3 -I tools/fonts/hand_capital.py [--sheet specimen.png]

needs `pip install fonttools brotli shapely`. Both hands of the game (src/ui/hands.ts) were taught the round schoolroom I of their time, which
whoever learned to write since reads as an S or a J: "S killed her. S had to." A letter in the first person is half made of it. So their I is
taken from here: a stem and two short strokes, as somebody prints it who wants to be read, with the same pen and at the same slope as the
rest. The files of the two hands are left as they are. Nothing here is needed to play or to build the game: the file is committed.
"""

import sys
from math import radians, tan
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from fontTools.fontBuilder import FontBuilder  # noqa: E402
from fontTools.pens.ttGlyphPen import TTGlyphPen  # noqa: E402
from shapely.geometry.polygon import orient  # noqa: E402

from signs import U, brush  # noqa: E402

OUT = Path(__file__).resolve().parents[2] / 'public/fonts/SeventyHands-Regular.woff2'
EM, ASCENT, DESCENT = 1024, 1103, -794  # La Belle Aurore's own, so that a line stands where it stood
TALL = 668  # as tall as its other capitals
PEN = 56  # and as thick as its line
SLOPE = tan(radians(17))
WIDTH = 384


def capital():
    """The letter, in the units of the em, its foot on the line."""
    def at(x, y):
        return (x + y * SLOPE, y)

    left = 118
    stem = brush([at(left + 6, TALL - 14), at(left + 1, TALL * 0.6), at(left - 3, TALL * 0.28), at(left, 16)], [PEN * 0.95, PEN * 1.08, PEN])
    head = brush([at(left - 98, TALL - 27), at(left - 20, TALL - 13), at(left + 112, TALL - 4)], [PEN * 0.72, PEN * 0.95, PEN * 0.7])
    foot = brush([at(left - 108, 11), at(left - 10, 20), at(left + 96, 25), at(left + 124, 34)], [PEN * 0.74, PEN * 0.98, PEN * 0.6])
    return U([stem, head, foot]).simplify(0.7)


def build(path):
    pen = TTGlyphPen(None)
    shape = orient(capital(), -1)
    for ring in [shape.exterior, *shape.interiors]:
        points = [(round(x), round(y)) for x, y in ring.coords[:-1]]
        pen.moveTo(points[0])
        for p in points[1:]:
            pen.lineTo(p)
        pen.closePath()
    glyphs = {'.notdef': TTGlyphPen(None).glyph(), 'I': pen.glyph()}
    font = FontBuilder(EM, isTTF=True)
    font.setupGlyphOrder(list(glyphs))
    font.setupCharacterMap({0x49: 'I'})
    font.setupGlyf(glyphs)
    font.setupHorizontalMetrics({'.notdef': (0, 0), 'I': (WIDTH, font.font['glyf']['I'].xMin)})
    font.setupHorizontalHeader(ascent=ASCENT, descent=DESCENT)
    font.setupNameTable({'familyName': 'Seventy Hands', 'styleName': 'Regular'})
    font.setupOS2(sTypoAscender=ASCENT, sTypoDescender=DESCENT, usWinAscent=ASCENT, usWinDescent=-DESCENT)
    font.setupPost()
    font.font.flavor = 'woff2'
    font.font.save(path)


def sheet(path, folder):
    """The letter among the others, in both hands, to be looked at."""
    from fontTools.ttLib import TTFont
    from PIL import Image, ImageDraw, ImageFont

    def plain(name):
        font = TTFont(folder / name)
        font.flavor = None
        out = Path(path).with_name(name.replace('.woff2', '.ttf'))
        font.save(out)
        return out

    capitals = plain('SeventyHands-Regular.woff2')
    picture = Image.new('RGB', (1300, 520), (171, 156, 123))
    draw = ImageDraw.Draw(picture)
    y = 14
    for name, size in (('LaBelleAurore-Regular.woff2', 46), ('CedarvilleCursive-Regular.woff2', 42)):
        faces = (ImageFont.truetype(str(plain(name)), size), ImageFont.truetype(str(capitals), size))
        for words in ("I killed her. I had to. It was sudden, but I was in", "It's Ed. The coat is mine. Ich in Innsmouth. Il a dit", "I thought for a while I was all right"):
            x = 14
            for letter in words:
                face = faces[letter == 'I']
                draw.text((x, y + faces[0].getmetrics()[0]), letter, font=face, fill=(33, 27, 34), anchor='ls')
                x += face.getlength(letter)
            y += 78
        y += 14
    picture.save(path)


if __name__ == '__main__':
    build(OUT)
    if '--sheet' in sys.argv:
        sheet(sys.argv[sys.argv.index('--sheet') + 1], OUT.parent)
