"""
The films' drawn materials (2026-12-25, src/render/film/fine.ts): what nobody has photographed as the films need it: a day's chalk wiped off a board, a run of tooled spines, a long
Turkey runner, laid paper, combed hair, tarnishing brass. (Wood, plaster, stone, tile and cloth were drawn here too; since 2026-12-26 they are scans: scans.py.) Each is made from how the
thing is made, as a height in metres, a colour and a gloss, and written as two pictures: `<name>.jpg`, its colour, and `<name>.form.jpg`, the slope of its surface along u and v and its gloss.

    python3 tools/film/materials.py [name ...]        writes public/film/ (about a second each)
    python3 tools/film/materials.py --sheet out.png   a sheet of them all, lit from one side

Colours are display sRGB, pale, for the pieces' own tints are laid over them. All of it is made by this file: there is nothing to license.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

from noise import Field, mix, step

OUT = Path(__file__).resolve().parents[2] / 'public' / 'film'
SLOPE = 0.7  # what 1 of a slope's channel means (fine.ts `FINE_SLOPE`)
MADE = {}


def material(metres, size=512, seed=1):
    def keep(f):
        MADE[f.__name__] = (f, metres, size, seed)
        return f
    return keep


def grey(l, warm=0.0):
    return np.stack([l * (1 + warm), l, l * (1 - warm)], -1)


@material(0.16, seed=31)
def strands(f):  # combed hair: strands that run along v, gathered into locks, the dark lying between the locks
    sway = 0.03 * f.cloud(1, 3, 1.5, (1, 1.5))
    lock = f.warp(f.cloud(4, 26, 0.7, (1, 24)), sway, 0 * sway)
    strand = f.warp(f.cloud(34, 256, 0.2, (1, 60)), sway, 0 * sway)
    part = step(0.6, 2.4, -lock)
    l = 0.74 + 0.05 * lock + 0.08 * strand - 0.2 * part
    h = 0.00022 * lock + 0.00005 * strand - 0.0002 * part
    return h, grey(l, 0.012), 0.42 - 0.3 * part + 0.05 * strand


@material(1.6, size=1024, seed=25)
def slate(f):  # a blackboard: a day's chalk wiped off it in long arcs, and what was written before still there under it
    wipe = np.zeros((f.n, f.n))
    for k in range(5):
        r = np.hypot(f.u - 0.5 + 0.6 * np.sin(k * 2.1), f.v + 0.7 + 0.3 * k)
        wipe += 0.35 * np.sin(2 * np.pi * r * (30 + 7 * k) + 2 * f.cloud(1, 6, 1.4))
    haze = f.cloud(1, 9, 1.4) + 0.4 * f.cloud(6, 60, 0.9)
    grit = f.cloud(80, 512, 0.1)
    dust = np.clip(0.4 + 0.26 * haze + 0.1 * wipe, 0, 1.4)
    old = f.scratches(150, 0.05, 0.9, bend=1.6) * step(-0.4, 1.2, haze)
    l = 0.3 + 0.17 * dust + 0.07 * old + 0.012 * grit
    c = np.stack([l * 0.97, l, l * 0.99], -1)
    return 0.00006 * grit + 0.0002 * f.cloud(2, 14, 1.2), c, 0.3 - 0.16 * dust


@material(0.4, seed=26)
def laid(f):  # good paper: its laid lines, its fibres, a thumb's shine
    lines = np.sin(2 * np.pi * f.v * 150) * 0.5 + 0.5
    chain = np.exp(-(((f.u * 8) % 1 - 0.5) / 0.03) ** 2)
    fibre = f.scratches(420, 0.018, 0.6, bend=1.2)
    soft = f.cloud(1, 14, 1.4)
    fox = step(2.0, 3.2, f.cloud(4, 40, 0.8))
    l = 0.9 + 0.012 * soft - 0.012 * lines - 0.01 * chain - 0.035 * fibre
    c = np.stack([l, l * 0.98, l * 0.93], -1)
    c = mix(c, np.array([0.78, 0.66, 0.46]), fox * 0.4)
    return 0.00002 * lines + 0.0003 * soft + 0.00003 * fibre, c, np.full_like(l, 0.14)


@material(0.5, seed=27)
def brass(f):  # turned and polished metal, handled daily: bright, a little brown in its hollows, fine wiped scratches
    lathe = f.cloud(80, 256, 0.0, (0.2, 1.0))
    tarnish = 0.45 * step(0.9, 3.4, f.cloud(2, 30, 1.3)) + 0.12 * step(0.3, 2.6, f.cloud(24, 120, 0.6))
    scr = f.scratches(150, 0.1, 0.6)
    l = 0.84 - 0.2 * tarnish + 0.012 * lathe
    c = np.stack([l, l * (0.97 - 0.05 * tarnish), l * (0.92 - 0.12 * tarnish)], -1)
    h = 0.000012 * lathe + 0.00005 * f.cloud(1, 9, 1.4) - 0.00004 * scr
    return h, c, 0.88 - 0.3 * tarnish - 0.05 * scr


TITLES = [('BIBLIA', 'SACRA'), ('DE VERMIS', 'MYSTERIIS'), ('HISTORY', 'OF THE', 'COLONIES'), ('CULTES', 'DES', 'GOULES'), ('PLATO'), ('VIRGIL'), ('MATHER', 'MAGNALIA'), ('ANNALS', 'OF', 'ARKHAM'), ('GIBBON', 'III'),
          ('OPTICKS'), ('PNAKOTIC', 'MSS.'), ('THEATRUM', 'CHEMICUM'), ('SERMONS'), ('LIBER', 'IVONIS'), ('HERBAL'), ('MISKATONIC', 'PAPERS')]


def lettered(n, seed):
    """What is stamped on `n` spines side by side, read as they stand: 0..1, v down the rows."""
    from io import BytesIO

    from fontTools.ttLib import TTFont
    from PIL import ImageFont
    font = TTFont(OUT.parent / 'fonts' / 'EBGaramond-Regular.woff2')
    font.flavor = None
    raw = BytesIO()
    font.save(raw)
    size = 2048
    im = Image.new('L', (size, size), 0)
    pen = ImageDraw.Draw(im)
    w = size // n
    rng = np.random.default_rng(seed)
    places = []
    for k in range(n):
        lines = TITLES[k % len(TITLES)]
        lines = (lines,) if isinstance(lines, str) else lines
        y0 = int(size * (0.2 + 0.05 * rng.random()))
        tall = 0
        for line in lines:
            fit = 150
            while True:
                raw.seek(0)
                f = ImageFont.truetype(raw, fit)
                box = f.getbbox(line)
                if box[2] - box[0] < w * 0.66 or fit < 12:
                    break
                fit -= 3
            # (a spine is a quarter of a metre high and four centimetres wide, and the tile is square: its letters are drawn squat, and stand right on the book)
            t = Image.new('L', (w, int(fit * 1.3)), 0)
            ImageDraw.Draw(t).text(((w - box[2] + box[0]) // 2 - box[0], 0), line, font=f, fill=255)
            t = t.resize((w, max(8, int(t.height * 1.3))), Image.LANCZOS)
            im.paste(t, (k * w, y0 + tall))
            tall += int(t.height * 0.86)
        places.append(((y0 - 14) / size, (y0 + tall + 14) / size))
    return np.asarray(im, float)[::-1] / 255, places


@material(1.0, size=2048, seed=33)
def spines(f):  # books on a shelf, sixteen across: a spine's raised bands, the gilt of its title and its rules, its rubbed head and joints, in pale leather for each book's own dye
    n = 16
    b = np.floor(f.u * n).astype(int)
    t = f.u * n - b
    rng = np.random.default_rng(41)
    letters, places = lettered(n, 8)
    z = np.zeros((f.n, f.n))
    gilt, rib, label, fillet = letters.copy(), z.copy(), z.copy(), z.copy()
    for k in range(n):
        on = b == k
        lo, hi = 1 - places[k][1], 1 - places[k][0]  # its title, as v goes up the book
        bands = [at for at in np.linspace(0.13, 0.87, rng.integers(4, 7)) if not lo - 0.02 < at < hi + 0.02] if rng.random() < 0.72 else []
        for at in bands:
            rib = np.where(on, np.maximum(rib, np.exp(-((f.v - at) / 0.0085) ** 4)), rib)
            for s in (-0.016, 0.016):
                gilt = np.where(on, np.maximum(gilt, 1 - step(0.0009, 0.0018, np.abs(f.v - at - s))), gilt)
        if rng.random() < 0.6:
            label = np.where(on & (f.v > lo) & (f.v < hi) & (np.abs(t - 0.5) < 0.43), 1.0, label)
            for e in (lo + 0.003, hi - 0.003):
                gilt = np.where(on & (np.abs(t - 0.5) < 0.42), np.maximum(gilt, 1 - step(0.0008, 0.0016, np.abs(f.v - e))), gilt)
        for at in (0.035, 0.965, 0.045, 0.955):
            gilt = np.where(on, np.maximum(gilt, 0.9 * (1 - step(0.0008, 0.0018, np.abs(f.v - at)))), gilt)
        if len(bands) > 2 and rng.random() < 0.7:  # a flower stamped between the bands
            for lo_, hi_ in zip(bands, bands[1:]):
                if hi_ - lo_ > 0.24 or lo_ < hi and hi_ > lo:
                    continue
                x, y = (t - 0.5) / 0.17, (f.v - (lo_ + hi_) / 2) / 0.028
                r, a = np.hypot(x, y), np.arctan2(y, x)
                gilt = np.where(on, np.maximum(gilt, 0.95 * (np.abs(r - 0.55 - 0.32 * np.cos(4 * a)) < 0.12)), gilt)
    tone = rng.normal(0, 0.06, n)[b]
    near, nxt, _ = f.cells(230)
    peb = step(0.0, 0.4, nxt - near)
    round_ = np.sin(np.pi * np.clip(t, 0.02, 0.98)) ** 0.5
    ends = np.minimum(f.v, 1 - f.v) + 0.012 * f.cloud(20, 400, 0.6)
    joint = np.minimum(t, 1 - t) + 0.02 * f.cloud(20, 400, 0.6)
    rub = np.clip((1 - step(0.0, 0.03, ends)) + 0.8 * (1 - step(0.0, 0.07, joint)) + 0.6 * rib * step(-0.4, 1.6, f.cloud(16, 200, 0.7)) + 0.7 * step(1.7, 2.8, f.cloud(8, 200, 0.8, (3.0, 1.0))), 0, 1)
    crack = step(0.25, 0.9, f.scratches(260, 0.05, 0.6, way=np.pi / 2, bend=0.6))
    stain = f.cloud(1, 40, 1.0, (2.5, 1.0))
    gilt = f.blur(gilt, 0.6) * (1 - 0.7 * step(0.3, 1.8, f.cloud(16, 400, 0.6)))
    l = 0.6 + tone + 0.035 * peb + 0.055 * stain + 0.05 * rib - 0.12 * crack
    c = np.stack([l * 1.02, l * 0.98, l * 0.9], -1)
    c = mix(c, c * np.array([0.42, 0.3, 0.26]), label)
    c = mix(c, np.array([0.86, 0.72, 0.5]), rub * 0.42)
    c = mix(c, np.array([1.0, 0.8, 0.42]), np.clip(gilt, 0, 1))
    h = 0.004 * round_ + 0.0026 * f.blur(rib, 1.2) + 0.00008 * peb - 0.00012 * gilt - 0.0001 * crack + 0.0003 * label
    gloss = 0.4 + 0.07 * peb + 0.42 * gilt - 0.22 * rub
    return h, c, gloss


@material(2.4, size=1024, seed=34)
def carpet(f):  # a long Turkey runner, its field and its border, knotted: across u its breadth, along v its length
    u, v = f.u, f.v
    fold = np.minimum(u, 1 - u)
    kn = 200
    ku, kv = np.floor(u * kn) / kn, np.floor(v * kn) / kn
    ku, kv = ku + 0.5 / kn, kv + 0.5 / kn
    fu = np.minimum(ku, 1 - ku)
    red, blue, cream, gold, dark = [np.array(c) for c in ([0.4, 0.12, 0.09], [0.13, 0.16, 0.22], [0.6, 0.52, 0.39], [0.5, 0.36, 0.18], [0.11, 0.09, 0.085])]
    c = np.broadcast_to(red, (f.n, f.n, 3)).copy()
    n = 4
    med = np.abs(((kv * n) % 1) - 0.5) * 0.62 + np.abs(ku - 0.5) * 1.15
    for at, w, col in ((0.30, 0.03, cream), (0.26, 0.05, blue), (0.17, 0.02, gold), (0.13, 0.05, dark), (0.07, 0.03, cream)):
        c = mix(c, col, (np.abs(med - at) < w / 2) * 1.0)
    c = mix(c, blue, (med < 0.05) * 1.0)
    star = (np.sin(2 * np.pi * ku * 20) * np.sin(2 * np.pi * kv * 40) > 0.72) & (med > 0.33) & (fu > 0.2)
    c = mix(c, gold, star * 1.0)
    border = fu < 0.17
    c = mix(c, blue, border * 1.0)
    zig = np.abs(((kv * 24) % 1) - 0.5) * 0.09
    c = mix(c, cream, (border & (np.abs(fu - 0.105 + zig - 0.022) < 0.009)) * 1.0)
    flower = border & ((((kv * 24) % 1) - 0.5) ** 2 / 0.05 + ((fu - 0.075) / 0.012) ** 2 < 1)
    c = mix(c, red * 1.2, flower * 1.0)
    for at in (0.17, 0.15, 0.035, 0.02):
        c = mix(c, gold if at in (0.17, 0.02) else dark, (np.abs(fu - at) < 0.0045) * 1.0)
    knot = np.sin(np.pi * ((u * kn) % 1)) * np.sin(np.pi * ((v * kn) % 1))
    pile = f.cloud(60, 512, 0.2)
    worn = step(-0.2, 1.8, f.cloud(1, 9, 1.4) + 1.1 * (1 - np.abs(2 * u - 1)) - 0.4)
    abrash = f.cloud(1, 30, 1.2, (4.0, 1.0))
    c = c * (0.86 + 0.16 * knot + 0.05 * pile + 0.05 * abrash)[..., None]
    c = mix(c, c * 0.72 + 0.12, worn * 0.45)
    h = 0.0011 * knot + 0.0005 * pile + 0.0014 * f.cloud(1, 9, 1.4) - 0.0006 * worn
    return h, np.clip(c * 1.25, 0, 1), np.full_like(u, 0.06)


def write(name):
    make, metres, size, seed = MADE[name]
    f = Field(size, seed)
    h, colour, gloss = make(f)
    texel = metres / size
    su = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * texel)
    sv = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / (2 * texel)
    under = np.clip((f.blur(h, size / 90) - h) / (0.0035 * metres), 0, 1)  # what lies in a hollow is a little darker, whatever the light does
    colour = np.clip(colour * (1 - 0.4 * under)[..., None], 0, 1)
    form = np.stack([0.5 + 0.5 * np.clip(su / SLOPE, -1, 1), 0.5 + 0.5 * np.clip(sv / SLOPE, -1, 1), np.clip(gloss, 0, 1)], -1)
    save = dict(quality=86, subsampling=0)
    OUT.mkdir(parents=True, exist_ok=True)
    Image.fromarray(np.round(colour * 255).astype(np.uint8)).save(OUT / f'{name}.jpg', **save)
    Image.fromarray(np.round(form * 255).astype(np.uint8)).save(OUT / f'{name}.form.jpg', **{**save, 'quality': 80})
    return colour, su, sv, np.clip(gloss, 0, 1), metres


def sheet(path):
    side, tiles = 380, []
    for name in MADE:
        colour = np.asarray(Image.open(OUT / f'{name}.jpg'), float) / 255
        form = np.asarray(Image.open(OUT / f'{name}.form.jpg'), float) / 255
        n = np.dstack([-(form[..., 0] * 2 - 1) * SLOPE, -(form[..., 1] * 2 - 1) * SLOPE, np.ones(form.shape[:2])])
        n /= np.linalg.norm(n, axis=2, keepdims=True)
        L = np.array([-0.62, 0.45, 0.64])
        half = L + np.array([0, 0, 1])
        half /= np.linalg.norm(half)
        lit = 0.22 + 1.15 * np.clip(n @ L, 0, 1)
        spec = form[..., 2] ** 2 * np.clip(n @ half, 0, 1) ** (4 + 90 * form[..., 2])
        img = np.clip(colour * lit[..., None] * 0.85 + 0.25 * spec[..., None], 0, 1)[::-1]
        im = Image.fromarray((img * 255).astype(np.uint8)).resize((side, side), Image.LANCZOS)
        ImageDraw.Draw(im).text((6, 4), f'{name} {MADE[name][1]} m', fill=(255, 240, 120))
        tiles.append(im)
    cols = 6
    out = Image.new('RGB', (cols * side, -(-len(tiles) // cols) * side))
    for i, im in enumerate(tiles):
        out.paste(im, (i % cols * side, i // cols * side))
    out.save(path)


if __name__ == '__main__':
    args = sys.argv[1:]
    if args and args[0] == '--sheet':
        sheet(args[1])
    else:
        for name in args or MADE:
            write(name)
            print(name, *(f'{(OUT / f"{name}{s}.jpg").stat().st_size // 1024} KB' for s in ('', '.form')))
