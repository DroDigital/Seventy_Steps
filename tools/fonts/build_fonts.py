"""Makes the interface's typefaces of 2026-12-23 (asked for: "find new and better fonts to use. You can even create your own font").

    python3 -I tools/fonts/build_fonts.py <folder of the unpacked @fontsource packages> [--sheet specimen.png]
    python3 -I tools/fonts/build_fonts.py --signs        (the game's own symbols alone: no folder)

needs `pip install fonttools brotli shapely`, and in the folder the npm packages `@fontsource/vollkorn` and
`@fontsource/im-fell-double-pica-sc` (`npm pack @fontsource/vollkorn`, unpacked each into a folder of its own name). It writes into
public/fonts:

  Vollkorn-Regular, -Italic, -SemiBold   what is read: Friedrich Althausen's Vollkorn (OFL), its figures made lining (`lnum`, which a
                                         canvas cannot ask for) and as wide as one another (`tnum`), so a count does not shift; its
                                         upright 3, flat-topped and at a menu's sizes too near its 5, drawn round (`THREE`)
  SeventyTitling-Regular                 the titles' face, cut for this game from Igino Marini's IM Fell Double Pica SC (OFL): the
                                         capitals made bolder and an engraver's line opened down their lit side, the small capitals
                                         a little stronger; it stays under the OFL (public/fonts/OFL-SeventyTitling.txt)
  SeventySigns-Regular                   the game's own symbols, drawn in code (signs.py), and src/ui/signs.ts, their names

Nothing here is needed to play or to build the game: the files are committed.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from fontTools.fontBuilder import FontBuilder  # noqa: E402
from fontTools.pens.recordingPen import DecomposingRecordingPen  # noqa: E402
from fontTools.pens.ttGlyphPen import TTGlyphPen  # noqa: E402
from fontTools.subset import Options, Subsetter  # noqa: E402
from fontTools.ttLib import TTFont  # noqa: E402
from shapely.affinity import scale, translate  # noqa: E402
from shapely.geometry import Polygon  # noqa: E402
from shapely.geometry.polygon import orient  # noqa: E402
from shapely.ops import unary_union  # noqa: E402

import signs  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public/fonts'
HINTS = ('fpgm', 'prep', 'cvt ', 'gasp', 'hdmx', 'VDMX', 'LTSH')


def rings(font, name, n=10):
    """A glyph's outlines as rings of points, its curves walked."""
    pen = DecomposingRecordingPen(font.getGlyphSet())
    font.getGlyphSet()[name].draw(pen)
    out, cur, at = [], [], None
    for op, a in pen.value:
        if op == 'moveTo':
            cur, at = [a[0]], a[0]
        elif op == 'lineTo':
            cur.append(a[0])
            at = a[0]
        elif op == 'qCurveTo':
            pts = list(a)
            if pts[-1] is None:  # a contour with no point on it
                pts = pts[:-1]
                at = ((pts[-1][0] + pts[0][0]) / 2, (pts[-1][1] + pts[0][1]) / 2)
                cur = [at]
                pts.append(at)
            off, end = pts[:-1], pts[-1]
            for i, c in enumerate(off):
                e = end if i == len(off) - 1 else ((c[0] + off[i + 1][0]) / 2, (c[1] + off[i + 1][1]) / 2)
                for k in range(1, n + 1):
                    t = k / n
                    cur.append(tuple((1 - t) ** 2 * at[j] + 2 * t * (1 - t) * c[j] + t * t * e[j] for j in (0, 1)))
                at = e
        elif op == 'curveTo':
            b, c, e = a
            for k in range(1, n + 1):
                t = k / n
                cur.append(tuple((1 - t) ** 3 * at[j] + 3 * t * (1 - t) ** 2 * b[j] + 3 * t * t * (1 - t) * c[j] + t ** 3 * e[j] for j in (0, 1)))
            at = e
        elif op in ('closePath', 'endPath'):
            if len(cur) > 2:
                out.append(cur)
            cur = []
    return out


def solid(outlines):
    """Rings to one shape: TrueType's outer rings run clockwise, its counters the other way."""
    outer, inner = [], []
    for r in outlines:
        p = Polygon(r)
        (inner if p.exterior.is_ccw else outer).append(p.buffer(0))
    if not outer:
        outer, inner = inner, outer
    s = unary_union(outer)
    return s.difference(unary_union(inner)) if inner else s


def outline(shape, tidy=0.7, least=60):
    """A shape written as a TrueType glyph."""
    pen = TTGlyphPen(None)
    for p in [shape] if isinstance(shape, Polygon) else [g for g in getattr(shape, 'geoms', []) if isinstance(g, Polygon)]:
        if p.is_empty or p.area < least:
            continue
        p = orient(p.simplify(tidy), -1)
        for ring in (p.exterior, *p.interiors):
            c = [(round(x), round(y)) for x, y in list(ring.coords)[:-1]]
            if len(c) < 3:
                continue
            pen.moveTo(c[0])
            for q in c[1:]:
                pen.lineTo(q)
            pen.closePath()
    return pen.glyph()


def engraved(shape, edge, wide, bold, least=6):
    """A letter made bolder and a line opened down the side the light comes from, `edge` in from its outline."""
    shape = shape.buffer(bold, join_style=2, mitre_limit=2.5)
    core = shape.buffer(-edge, join_style=1)
    if core.is_empty:
        return shape
    cut = core.difference(translate(core, wide, 0))
    return shape.difference(cut.buffer(-least).buffer(least))


def rename(font, family, style='Regular', note=None):
    for r in font['name'].names:
        if r.nameID in (1, 16):
            r.string = family
        elif r.nameID in (2, 17):
            r.string = style
        elif r.nameID in (3, 4):
            r.string = f'{family} {style}'
        elif r.nameID == 6:
            r.string = f'{family.replace(" ", "")}-{style}'
    if note:
        font['name'].setName(note, 10, 3, 1, 0x409)


def save(font, name):
    for t in HINTS:
        if t in font:
            del font[t]
    font.recalcTimestamp = False  # (a rerun is byte for byte the same)
    font.flavor = 'woff2'
    path = OUT / f'{name}.woff2'
    font.save(path)
    print(f'{path.relative_to(ROOT)}: {path.stat().st_size} bytes, {len(font.getBestCmap())} characters')


def titling(source):
    font = TTFont(source)
    unit = font['head'].unitsPerEm / 1000
    caps = {n for c, n in font.getBestCmap().items() if chr(c).isupper() or chr(c) == '&'}
    for name in font.getGlyphOrder():
        found = rings(font, name)
        if not found:
            continue
        shape = solid(found)
        shape = engraved(shape, 30 * unit, 36 * unit, 28 * unit) if name in caps else shape.buffer(7 * unit, join_style=2, mitre_limit=2.5)
        font['glyf'][name] = outline(shape)
    for t in ('DSIG', 'kern'):
        if t in font:
            del font[t]
    rename(font, 'Seventy Titling', note='The titles of Seventy Steps: IM Fell Double Pica SC (Igino Marini) made bolder, its capitals engraved. SIL Open Font License 1.1.')
    save(font, 'SeventyTitling-Regular')


# The upright 3 made round (2026-12-24): the shoulder and the hanging end of the face's own 2 over the bowl of its own 3, met at the
# waist as in its italic's, which is round already. Each list is a stroke of the outline: points off the curve, then the one it ends on.
THREE = {
    'Regular': (
        (211, -9),
        [(164, -9), (102, 8), (67, 30), (59, 36)],
        [(59, 44), (65, 62), (72, 69)],
        [(84, 60), (155, 41), (192, 41)],
        [(239, 41), (320, 78), (370, 148), (370, 197)],
        [(370, 252), (316, 322), (220, 328)],
        [(212, 334), (205, 353), (207, 366)],
        [(288, 380), (345, 446), (345, 516)],
        [(345, 577), (298, 629), (246, 629)],
        [(208, 629), (163, 598), (137, 540), (131, 495)],
        [(99, 495), (77, 502)],
        [(81, 534), (80, 599), (75, 632)],
        [(119, 658), (211, 680), (263, 680)],
        [(352, 680), (443, 606), (443, 526)],
        [(443, 462), (386, 402), (312, 378)],
        [(400, 366), (470, 296), (470, 217)],
        [(470, 149), (406, 47), (290, -9), (211, -9)],
    ),
    'SemiBold': (
        (216, -9),
        [(171, -9), (109, 6), (69, 28), (57, 37)],
        [(58, 49), (68, 73), (77, 82)],
        [(93, 70), (156, 51), (192, 51)],
        [(236, 51), (309, 85), (352, 150), (352, 194)],
        [(352, 244), (303, 306), (218, 311)],
        [(208, 319), (199, 346), (201, 365)],
        [(277, 379), (328, 443), (328, 512)],
        [(328, 568), (286, 620), (239, 620)],
        [(210, 620), (167, 592), (142, 531), (136, 481)],
        [(95, 480), (64, 491)],
        [(68, 526), (68, 599), (63, 633)],
        [(109, 657), (210, 680), (265, 680)],
        [(362, 680), (457, 608), (457, 529)],
        [(457, 465), (399, 404), (322, 379)],
        [(410, 367), (482, 296), (482, 216)],
        [(482, 147), (417, 46), (298, -9), (216, -9)],
    ),
}


def round_three(font, strokes):
    pen = TTGlyphPen(None)
    pen.moveTo(strokes[0])
    for s in strokes[1:]:
        pen.qCurveTo(*s)
    pen.closePath()
    name = font.getBestCmap()[ord('3')]
    glyph = pen.glyph()
    glyph.recalcBounds(font['glyf'])
    font['glyf'][name] = glyph
    font['hmtx'][name] = (font['hmtx'][name][0], glyph.xMin)


def text(source, name, style):
    font = TTFont(source)
    cmap = font.getBestCmap()
    gsub = font['GSUB'].table
    swaps = {}
    for tag in ('lnum', 'tnum'):
        for rec in gsub.FeatureList.FeatureRecord:
            if rec.FeatureTag != tag:
                continue
            for i in rec.Feature.LookupListIndex:
                for sub in gsub.LookupList.Lookup[i].SubTable:
                    sub = getattr(sub, 'ExtSubTable', sub)
                    if hasattr(sub, 'mapping'):
                        swaps.setdefault(tag, {}).update(sub.mapping)
            break
    for c in range(0x30, 0x3A):
        g = cmap[c]
        for tag in ('lnum', 'tnum'):
            g = swaps.get(tag, {}).get(g, g)
        for table in font['cmap'].tables:
            if c in table.cmap:
                table.cmap[c] = g
    options = Options()
    options.layout_features = ['kern', 'liga', 'locl', 'ccmp', 'mark', 'mkmk', 'calt']
    options.notdef_outline = True
    options.name_IDs = ['*']
    cut = Subsetter(options)
    cut.populate(unicodes=list(cmap))
    cut.subset(font)
    if style in THREE:
        round_three(font, THREE[style])
    save(font, f'{name}-{style}')


def symbols():
    order, cmap, glyphs, metrics = ['.notdef', 'space'], {0x20: 'space'}, {}, {}
    glyphs['.notdef'] = outline(signs.square(False))
    glyphs['space'] = TTGlyphPen(None).glyph()
    metrics['.notdef'], metrics['space'] = (900, 0), (260, 0)
    middle = 318  # half the height of Vollkorn's lining figures: every mark is centred on the figures beside it
    names = {}
    for code, (draw, wide, tall, name) in signs.SIGNS.items():
        g = f'u{code:04X}'
        shape = scale(draw(), 9.6 * tall, 9.6 * tall, origin=(50, 50))
        x0, y0, x1, y1 = shape.bounds
        advance = round(wide * 9.6 * tall) + 40
        shape = translate(shape, advance / 2 - (x0 + x1) / 2, middle - 50)
        order.append(g)
        cmap[code] = g
        glyphs[g] = outline(shape, tidy=0.6, least=20)
        metrics[g] = (advance, 0)
        if name:
            names[name] = code
    fb = FontBuilder(1000, isTTF=True)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap(cmap)
    fb.setupGlyf(glyphs)
    glyf = fb.font['glyf']
    fb.setupHorizontalMetrics({n: (w, getattr(glyf[n], 'xMin', 0) or 0) for n, (w, _) in metrics.items()})
    fb.setupHorizontalHeader(ascent=952, descent=-441)
    fb.setupNameTable({'familyName': 'Seventy Signs', 'styleName': 'Regular', 'copyright': 'Drawn for Seventy Steps. Copyright 2026 Alessandro A. Foddis (DigitalDro). All rights reserved.'})
    fb.setupOS2(sTypoAscender=952, sTypoDescender=-441, usWinAscent=1000, usWinDescent=441)
    fb.setupPost()
    fb.updateHead(created=3880828800, modified=3880828800)  # (2026-12-23, in seconds from 1904)
    save(fb.font, 'SeventySigns-Regular')
    lines = '\n'.join(f"  {n}: '\\u{c:04X}'," for n, c in sorted(names.items(), key=lambda t: t[1]))
    (ROOT / 'src/ui/signs.ts').write_text(f'''/**
 * The interface's own marks by name (2026-12-23): characters of the symbol face Seventy Signs, drawn in tools/fonts/signs.py and
 * written here by tools/fonts/build_fonts.py. It stands first in every stack of `hudKit`, for these characters alone, so a mark is
 * the same on every system and beside whichever text face is chosen.
 */
export const SIGNS = {{
{lines}
}} as const;
export type SignName = keyof typeof SIGNS;

/** The characters Seventy Signs is used for (CSS unicode-range): the marks above and those the game's words already have (arrows, lozenges, −, ✓). */
export const SIGN_RANGE = '{spans(sorted(signs.SIGNS))}';
''')
    print('src/ui/signs.ts')


def spans(codes):
    out, i = [], 0
    while i < len(codes):
        j = i
        while j + 1 < len(codes) and codes[j + 1] == codes[j] + 1:
            j += 1
        out.append(f'U+{codes[i]:04X}' if i == j else f'U+{codes[i]:04X}-{codes[j]:04X}')
        i = j + 1
    return ', '.join(out)


def main():
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    if sys.argv[1] == '--signs':  # the marks alone: they need none of the packages
        return symbols()
    source = Path(sys.argv[1])
    vollkorn = source / 'vollkorn/files'
    text(vollkorn / 'vollkorn-latin-400-normal.woff2', 'Vollkorn', 'Regular')
    text(vollkorn / 'vollkorn-latin-400-italic.woff2', 'Vollkorn', 'Italic')
    text(vollkorn / 'vollkorn-latin-600-normal.woff2', 'Vollkorn', 'SemiBold')
    titling(source / 'im-fell-double-pica-sc/files/im-fell-double-pica-sc-latin-400-normal.woff2')
    symbols()


main()
