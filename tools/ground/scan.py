"""What tools/ground/bake.py makes its grounds of (2026-12-31; docs/GROUNDS.md): photographed ground and its height, brought to one tile of
four metres and SIZE texels that wraps at every edge, and the few ways two of them are laid over one another. Everything wraps: every filter and
every noise here goes round the tile's edge. Run with python3 -I: it reads downloaded files."""
import json
import os
import subprocess
import zipfile

import numpy as np
from PIL import Image
from scipy import ndimage as nd

SIZE = 512
METRES = 4.0
LUMA = np.array([0.30, 0.59, 0.11])


class Ground:
    """A colour (0..1, display sRGB) and a height (0..1, its highest 1) at each texel."""

    def __init__(self, c, h):
        self.c, self.h = c, h

    def copy(self):
        return Ground(self.c.copy(), self.h.copy())


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def blur(x, sigma):
    return nd.gaussian_filter(x, (sigma, sigma) + (0,) * (x.ndim - 2), mode='wrap')


def luma(c):
    return c @ LUMA


def spread(h):
    lo, hi = np.percentile(h, (0.5, 99.5))
    return np.clip((h - lo) / max(hi - lo, 1e-6), 0, 1)


def noise(seed, metres, rough=0.0):
    """Soft blotches about `metres` across, each value as common as any other (so `noise < 0.3` is three tenths of the tile); `rough`: with a finer grain in them."""
    rng = np.random.default_rng(seed)
    s = metres / METRES * SIZE / 3.2
    n = blur(rng.standard_normal((SIZE, SIZE)), s)
    n /= n.std()
    if rough:
        f = blur(rng.standard_normal((SIZE, SIZE)), max(s / 6, 0.7))
        n += rough * f / f.std()
    return n.ravel().argsort().argsort().reshape(n.shape) / (SIZE * SIZE - 1)


# ---- the scans themselves, fetched once into a folder of their own

def fetch(name, cache):
    """The scan's colour and height files, by its library's name: ambientCG's begin with a capital, Poly Haven's do not."""
    d = os.path.join(cache, name)
    os.makedirs(d, exist_ok=True)
    have = {f: os.path.join(d, f) for f in os.listdir(d)}
    if name[0].isupper():
        if not any(f.endswith('_Color.jpg') for f in have):
            z = os.path.join(d, 'a.zip')
            subprocess.run(['curl', '-sfL', '-m', '120', '-o', z, f'https://ambientcg.com/get?file={name}_1K-JPG.zip'], check=True)
            with zipfile.ZipFile(z) as zf:
                for i in zf.namelist():
                    b = os.path.basename(i)
                    if b.endswith(('_Color.jpg', '_Displacement.jpg')):
                        with open(os.path.join(d, b), 'wb') as f:
                            f.write(zf.read(i))
            os.remove(z)
        pick = lambda end: next((os.path.join(d, f) for f in sorted(os.listdir(d)) if f.endswith(end)), None)
        return pick('_Color.jpg'), pick('_Displacement.jpg')
    out = []
    for m, names in (('diff', ('diff', 'diffuse', 'col', 'col_01', 'color')), ('disp', ('disp',))):
        p = os.path.join(d, m + '.jpg')
        for n in names:
            if os.path.exists(p):
                break
            subprocess.run(['curl', '-sfL', '-m', '120', '-o', p, f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/{name}/{name}_{n}_1k.jpg'])
        out.append(p if os.path.exists(p) else None)
    return out


CACHE = {'dir': None}


def _tile(img, w, resample=Image.LANCZOS):
    n = round(SIZE * w / METRES)
    a = np.asarray(img.resize((n, n), resample), dtype=np.float64)
    return np.tile(a, (SIZE // n, SIZE // n) + (1,) * (a.ndim - 2))


def scan(name, w=4, flat=0.75, quilt=True, seed=1):
    """A scan with its width laid over `w` metres (4, 2 or 1). `flat`: how much of its broad light and dark is taken out, or it would be seen again every
    four metres. One narrower than the tile is quilted: turned, shifted copies of it, met by their heights along a noise, so that it does not repeat inside it."""
    colour, height = fetch(name, CACHE['dir'])
    c = _tile(Image.open(colour).convert('RGB'), w) / 255
    if height:
        im = Image.open(height)
        im = im.convert('I;16') if im.mode.startswith('I') else im.convert('L')
        h = _tile(Image.fromarray(np.asarray(im, dtype=np.float32)), w)
    else:
        h = luma(c)
    h = h - blur(h, SIZE / METRES * 0.55) * 0.8
    g = Ground(c, spread(h))
    if quilt and w < METRES:
        a = g.copy()
        for k in range(1, 4):
            b = Ground(np.rot90(a.c, k), np.rot90(a.h, k))
            b = shift(b, 0.37 * k, 0.61 * k)
            g = over(g, b, noise(seed * 31 + k, 1.1, 0.5) < 0.42, 0.25)
    if flat:
        broad = blur(luma(g.c), SIZE / METRES * 0.45)
        g.c = g.c * (1 + flat * (broad.mean() / np.maximum(broad, 1e-3) - 1))[..., None]
    return g


def shift(g, u, v):
    d = (round(v * SIZE), round(u * SIZE))
    return Ground(np.roll(g.c, d, (0, 1)), np.roll(g.h, d, (0, 1)))


def turn(g, k=1):
    return Ground(np.rot90(g.c, k).copy(), np.rot90(g.h, k).copy())


def over(base, top, mask, soft=0.18, lift=0.0, by=0.7):
    """`top` laid over `base` where `mask` (0..1) is: at its edge the higher of the two shows (`by`: how far their heights decide), and it stands `lift` higher."""
    m = blur(mask.astype(np.float64), soft * SIZE / METRES * 0.35)
    k = smooth(0.5 - 0.5 * 0.35, 0.5 + 0.5 * 0.35, m + by * 0.5 * (top.h - base.h) * (4 * m * (1 - m)))
    h = base.h * (1 - k) + (top.h * (1 - abs(lift)) + max(lift, 0)) * k
    return Ground(base.c * (1 - k[..., None]) + top.c * k[..., None], h)


def tone(g, mean, sat=1.0, sd=None, tint=0.0):
    """Brought to a mean colour. `sat`: how much of its own spread of hues it keeps about it; `sd`: the spread of its light; `tint`: how far every texel's hue is drawn to the mean's."""
    mean = np.asarray(mean, dtype=np.float64)
    l = luma(g.c)
    own = g.c / np.maximum(l, 1e-3)[..., None]
    grey = own.reshape(-1, 3).mean(0)
    l2 = l / l.mean()
    if sd is not None:
        l2 = 1 + (l2 - 1) * (sd / luma(mean)) / max(l2.std(), 1e-6)
    l2 = soft_clip(l2, 0.12, 3.0)
    hue = mean / luma(mean)
    ratio = 1 + (own / grey - 1) * sat * (1 - tint)
    c = hue * ratio * (l2 * luma(mean))[..., None]
    c *= mean / np.maximum(c.reshape(-1, 3).mean(0), 1e-4)
    return Ground(np.clip(c, 0, 1), g.h)


def soft_clip(x, lo, hi):
    x = np.where(x < 0.5, lo + (0.5 - lo) * np.exp((x - 0.5) / (0.5 - lo)), x)
    k = 1.6
    return np.where(x > k, k + (hi - k) * (1 - np.exp(-(x - k) / (hi - k))), x)


def depth(g, dark=0.5, light=0.18):
    """Its own hollows darkened and its crests lit, from its height: the light a flat picture of it lacks."""
    c = 0
    for s, w in ((1.2, 0.5), (3.5, 0.35), (9, 0.25)):
        d = blur(g.h, s) - g.h
        c = c + w * d / max(d.std(), 1e-6)
    k = 1 - dark * np.clip(c, 0, 2.2) / 2.2 + light * np.clip(-c, 0, 2.2) / 2.2
    return Ground(np.clip(g.c * k[..., None], 0, 1), g.h)


def crisp(g, much=0.6, r=0.9):
    return Ground(np.clip(g.c + much * (g.c - blur(g.c, r)), 0, 1), g.h)


def wet(g, level, colour, much=0.8):
    """Water or slime lying in it up to `level` of its height."""
    k = (1 - smooth(level - 0.06, level + 0.02, g.h)) * much
    c = g.c * (1 - k[..., None]) + (np.asarray(colour) * (0.8 + 0.2 * noise(77, 0.8))[..., None]) * k[..., None]
    return Ground(c, np.where(k > 0.01, g.h * (1 - k) + level * k, g.h))


def dye(g, stops, by='l', keep=0.35):
    """Another world's ground in this one's form: its colours read off a ramp by its light (`l`) or its height (`h`), `keep` of its own grain left in them."""
    x = spread(luma(g.c)) if by == 'l' else g.h
    x = x.ravel().argsort().argsort().reshape(x.shape) / (x.size - 1)
    at = [s[0] for s in stops]
    c = np.stack([np.interp(x, at, [s[1][i] for s in stops]) for i in range(3)], -1)
    grain = luma(g.c) / np.maximum(blur(luma(g.c), 6), 1e-3)
    return Ground(np.clip(c * (1 + keep * (grain - 1))[..., None], 0, 1), g.h)


def strew(g, colours, count, size, seed, long=1.6, lift=0.12, where=None):
    """Petals, blossoms, shells or stones let fall on it: `count` to the tile, about `size` metres long, each turned its own way and of one of `colours`; only `where` that is over a half."""
    rng = np.random.default_rng(seed)
    out = g.copy()
    r = size / METRES * SIZE / 2
    n = int(np.ceil(r * 1.5)) + 1
    yy, xx = np.mgrid[-n:n + 1, -n:n + 1]
    for _ in range(count):
        x, y = rng.random(2) * SIZE
        i, j = int(x), int(y)
        if where is not None and where[j % SIZE, i % SIZE] < 0.5:
            continue
        a, k = rng.random() * np.pi, 0.65 + 0.7 * rng.random()
        dx, dy = xx - (x - i), yy - (y - j)
        u, v = (dx * np.cos(a) + dy * np.sin(a)) / (r * k), (dy * np.cos(a) - dx * np.sin(a)) / (r * k / long)
        d = u * u + v * v * (1 + 0.35 * u)
        m = np.clip((1 - d) * r * k / long, 0, 1)
        c = np.asarray(colours[rng.integers(len(colours))]) * (0.82 + 0.36 * rng.random())
        jj, ii = (yy + j) % SIZE, (xx + i) % SIZE
        shade = (0.82 + 0.3 * np.clip(1 - d, 0, 1))[..., None]
        out.c[jj, ii] = out.c[jj, ii] * (1 - m[..., None]) + np.clip(c * shade, 0, 1) * m[..., None]
        out.h[jj, ii] = np.maximum(out.h[jj, ii], (out.h[jj, ii] + lift * np.clip(1.2 - d, 0, 1)) * (m > 0.3))
    return out


def _petal(rng, n):
    """One fallen petal from above, `n` texels a side, by eight times as many: narrow and deep-coloured at its root, broad and pale at its notched lip, one side of it curled up into the light."""
    k = 8
    t = (np.arange(n * k) + 0.5) / (n * k) * 2 - 1
    xx, yy = np.meshgrid(t, t)
    a, slim, bend = rng.random() * 2 * np.pi, 0.60 + 0.28 * rng.random(), 0.35 * (rng.random() - 0.5)
    u, v = xx * np.cos(a) + yy * np.sin(a), yy * np.cos(a) - xx * np.sin(a)
    along = (u + 0.95) / 1.85  # 0 its root, 1 its lip
    v = v - bend * (along - 0.5) ** 2 * 1.6
    half = slim * np.sqrt(np.clip(along, 0, 1)) * np.clip(1 - np.clip(along - 0.52, 0, 1) ** 2 * 2.9, 0, 1) ** 0.5
    notch = (0.13 - 0.5 * np.abs(v)).clip(0)
    inside = (np.abs(v) < half) & (along > 0) & (along < 1 - notch)
    w = np.clip(v / np.maximum(half, 1e-3), -1, 1)
    curl = rng.choice([-1, 1])
    light = (0.70 + 0.42 * along) * (1 + 0.20 * curl * w) * (1 - 0.13 * np.exp(-(w / 0.13) ** 2)) * (1 - 0.06 * (np.sin(w * 17) > 0.6))
    deep = np.clip(0.95 - along * 1.25, 0, 1)  # how much of its root's own colour
    lift = 0.35 + 0.65 * np.clip(curl * w, 0, 1) * along
    cell = lambda m: m.reshape(n, k, n, k).mean((1, 3))
    share = cell(inside.astype(float))
    part = lambda m: cell(m * inside) / np.maximum(share, 1e-3)
    return share, part(light), part(deep), part(lift)


def _flower(rng, n, petals=5):
    """One small flower that looks up: its petals about a golden eye, each darker toward it and creased, lapping over the next."""
    k = 8
    t = (np.arange(n * k) + 0.5) / (n * k) * 2 - 1
    xx, yy = np.meshgrid(t, t)
    r, a = np.hypot(xx, yy), np.arctan2(yy, xx) + rng.random() * 6.283
    lean = rng.random() * 6.283
    f = (a * petals / (2 * np.pi)) % 1.0 - 0.5
    rim = 0.94 * (0.40 + 0.60 * np.sqrt(np.clip(1 - (2 * f) ** 2, 0, 1)))
    inside = r < rim
    light = (0.62 + 0.42 * np.clip(r / 0.8, 0, 1)) * (1 - 0.16 * np.exp(-(f / 0.07) ** 2)) * (1 + 0.16 * f * 2) * (1 + 0.10 * np.cos(a - lean))
    eye = np.clip((0.25 - r) / 0.06, 0, 1)
    lift = 0.45 + 0.55 * r
    cell = lambda m: m.reshape(n, k, n, k).mean((1, 3))
    share = cell(inside.astype(float))
    part = lambda m: cell(m * inside) / np.maximum(share, 1e-3)
    return share, part(light), part(eye), part(lift)


def fallen(g, colours, root, count, size, seed, where=None, kind='petal', lift=0.10, shade=0.42, apart=0.0):
    """Petals or flowers on it (2027-01-01), each drawn as one: `root` the colour at a petal's root or of a flower's eye; `apart`: the metres no two of this strewing stand nearer than."""
    rng = np.random.default_rng(seed)
    out = g.copy()
    make = _petal if kind == 'petal' else _flower
    bank = []
    for _ in range(40):
        n = max(5, int(round(size * (0.72 + 0.56 * rng.random()) / METRES * SIZE)))
        bank.append((n, *make(rng, n)))
    at = []
    for _ in range(count):
        x, y = (int(c) for c in rng.integers(0, SIZE, 2))
        if where is not None and where[y, x] < 0.5:
            continue
        if apart and any(min(abs(x - p), SIZE - abs(x - p)) ** 2 + min(abs(y - q), SIZE - abs(y - q)) ** 2 < (apart / METRES * SIZE) ** 2 for p, q in at):
            continue
        at.append((x, y))
        n, share, light, deep, up = bank[rng.integers(len(bank))]
        c = np.asarray(colours[rng.integers(len(colours))]) * (0.90 + 0.18 * rng.random())
        jj, ii = np.meshgrid((np.arange(n) + y) % SIZE, (np.arange(n) + x) % SIZE, indexing='ij')
        # its shadow, a texel down and across of it
        js, is_ = (jj + 1) % SIZE, (ii + 1) % SIZE
        out.c[js, is_] = out.c[js, is_] * (1 - shade * share)[..., None]
        paint = np.clip((c * (1 - deep[..., None]) + np.asarray(root) * deep[..., None]) * light[..., None], 0, 1)
        out.c[jj, ii] = out.c[jj, ii] * (1 - share[..., None]) + paint * share[..., None]
        out.h[jj, ii] = np.maximum(out.h[jj, ii], (out.h[jj, ii] + lift * up) * (share > 0.4))
    return out


# ---- what hands laid: blocks, drawn here, whose faces are photographed stone

def courses(seed, rows, across, chip=0.02, uneven=0.35):
    """Paving in courses: which block each texel is of, and its distance (metres) from that block's edge. `across`: blocks to a course; `chip`: metres its edges have crumbled by."""
    rng = np.random.default_rng(seed)
    y, x = (np.mgrid[0:SIZE, 0:SIZE] + 0.5) / SIZE * METRES
    wx, wy = [(noise(seed * 7 + k, 0.16, 0.8) - 0.5) * 2 * chip + (noise(seed * 7 + 2 + k, 1.6) - 0.5) * chip * 1.4 for k in (0, 1)]
    x, y = np.mod(x + wx, METRES), np.mod(y + wy, METRES)
    cuts = np.arange(rows) / rows + (rng.random(rows) - 0.5) * uneven / rows
    cuts = np.sort(np.mod(cuts, 1)) * METRES
    ids, edge = np.zeros((SIZE, SIZE), int), np.full((SIZE, SIZE), 9.0)
    for r in range(rows):
        a, b = cuts[r], cuts[(r + 1) % rows] + (METRES if r == rows - 1 else 0)
        yy = np.where(y < a, y + METRES, y)
        row = (yy >= a) & (yy < b)
        n = across + int(rng.integers(-1, 2)) if across > 2 else across
        v = (np.arange(n) + (rng.random(n) - 0.5) * uneven * 1.6) / n * METRES + rng.random() * METRES
        v = np.sort(np.mod(v, METRES))
        k = np.searchsorted(v, x) - 1
        left = np.where(k < 0, v[-1] - METRES, v[np.maximum(k, 0)])
        right = np.where(k + 1 >= n, v[0] + METRES, v[np.minimum(k + 1, n - 1)])
        d = np.minimum(np.minimum(x - left, right - x), np.minimum(yy - a, b - yy))
        ids = np.where(row, r * 64 + np.mod(k, n), ids)
        edge = np.where(row, d, edge)
    return ids, edge


def rubble(seed, count, chip=0.03, square=0.0):
    """Blocks of any angle, each fitted to those about it: which, and its distance from the edge. `square`: how far they are set in rows."""
    rng = np.random.default_rng(seed)
    n = int(round(count ** 0.5))
    gy, gx = np.mgrid[0:n, 0:n]
    p = np.stack([(gx + 0.5 + 0.5 * (gy % 2) * square + (rng.random((n, n)) - 0.5) * (1.0 - 0.6 * square)) / n, (gy + 0.5 + (rng.random((n, n)) - 0.5) * (1.0 - 0.6 * square)) / n], -1).reshape(-1, 2) * METRES
    y, x = (np.mgrid[0:SIZE, 0:SIZE] + 0.5) / SIZE * METRES
    x = x + (noise(seed * 7, 0.18, 0.8) - 0.5) * 2 * chip
    y = y + (noise(seed * 7 + 1, 0.18, 0.8) - 0.5) * 2 * chip
    best, second = np.full((SIZE, SIZE), 1e9), np.full((SIZE, SIZE), 1e9)
    ids = np.zeros((SIZE, SIZE), int)
    off = np.zeros((SIZE, SIZE, 2))
    for k, (px, py) in enumerate(p):
        dx, dy = np.mod(x - px + METRES / 2, METRES) - METRES / 2, np.mod(y - py + METRES / 2, METRES) - METRES / 2
        d = dx * dx + dy * dy
        ids = np.where(d < best, k, ids)
        off = np.where((d < best)[..., None], np.stack([dx, dy], -1), off)
        best = np.minimum(best, d)
    edge = np.full((SIZE, SIZE), 9.0)
    for k, (px, py) in enumerate(p):
        dx, dy = np.mod(x - px + METRES / 2, METRES) - METRES / 2, np.mod(y - py + METRES / 2, METRES) - METRES / 2
        gx_, gy_ = off[..., 0] - dx, off[..., 1] - dy  # from this block's middle to that one's
        g = np.hypot(gx_, gy_)
        far = (dx * dx + dy * dy - best) / np.maximum(2 * g, 1e-6)
        edge = np.where((ids != k) & (g > 1e-6), np.minimum(edge, far), edge)
    return ids, edge


def hexes(seed, across, chip=0.008):
    """Cells of six sides, `across` to the tile and as many rows of them (an even number) as fit: which, their distance from the edge, and where in its cell each texel is (metres from its middle)."""
    y, x = (np.mgrid[0:SIZE, 0:SIZE] + 0.5) / SIZE * METRES
    x = x + (noise(seed * 7, 0.12, 0.8) - 0.5) * 2 * chip
    y = y + (noise(seed * 7 + 1, 0.12, 0.8) - 0.5) * 2 * chip
    w = METRES / across
    rows = 2 * int(round(across / (3 ** 0.5)))
    t = METRES / rows
    best, ids = np.full((SIZE, SIZE), 1e9), np.zeros((SIZE, SIZE), int)
    ux, uy = np.zeros((SIZE, SIZE)), np.zeros((SIZE, SIZE))
    ky = t / (w * 3 ** 0.5 / 2)  # the tile holds no whole number of true hexagons: each is a hair taller or flatter
    for r in range(rows):
        for q in range(across):
            dx = np.mod(x - (q + 0.5 * (r % 2)) * w + METRES / 2, METRES) - METRES / 2
            dy = (np.mod(y - r * t + METRES / 2, METRES) - METRES / 2) / ky
            d = dx * dx + dy * dy
            m = d < best
            best, ids, ux, uy = np.where(m, d, best), np.where(m, r * across + q, ids), np.where(m, dx, ux), np.where(m, dy, uy)
    edge = w / 2 - np.maximum(np.abs(ux), np.abs(ux) * 0.5 + np.abs(uy) * (3 ** 0.5) / 2)
    return ids, edge, ux / (w / 2), uy / (w / 2)


def engrave(g, line, deep=0.5, dark=0.45):
    """Lines cut into it: `line` 0 to 1."""
    return Ground(g.c * (1 - dark * line)[..., None], g.h * (1 - deep * line))


def from_middle(x, ids, n):
    """How many texels each texel lies along `x` from the middle of its own block, also where that block goes on over the tile's edge (by the mean itself, its canted face was broken there in a line)."""
    a = x * (2 * np.pi / SIZE)
    sin, cos = [np.bincount(ids.ravel(), w.ravel(), n)[ids] for w in (np.sin(a), np.cos(a))]
    return np.angle(np.exp(1j * (a - np.arctan2(sin, cos)))) * SIZE / (2 * np.pi)


def laid(blocks, stone, joint, seed, gap=0.03, bevel=0.05, uneven=0.16, vary=0.12, sunk=0.0):
    """Blocks with the faces of `stone`, each cut from another place of it and turned its own way, some higher and some canted; `joint` lies between them; `sunk`: the share of them it has covered."""
    ids, edge = blocks
    rng = np.random.default_rng(seed)
    names, inv = np.unique(ids, return_inverse=True)
    inv = inv.reshape(ids.shape)
    n = len(names)
    yy, xx = np.mgrid[0:SIZE, 0:SIZE]
    ox, oy, t = rng.integers(0, SIZE, n)[inv], rng.integers(0, SIZE, n)[inv], rng.integers(0, 4, n)[inv]
    u = np.select([t == 0, t == 1, t == 2], [xx, yy, -xx], -yy) + ox
    v = np.select([t == 0, t == 1, t == 2], [yy, -xx, -yy], xx) + oy
    c, h = stone.c[v % SIZE, u % SIZE], stone.h[v % SIZE, u % SIZE]
    tone_ = 1 + (rng.random(n) - 0.5) * 2 * vary
    warm = (rng.random(n) - 0.5) * vary * 0.5
    c = c * (tone_[inv][..., None] * (1 + warm[inv][..., None] * np.array([1.0, 0.1, -1.0])))
    a, cant = rng.random(n) * 2 * np.pi, rng.random(n) * uneven
    lean = (np.cos(a)[inv] * from_middle(xx, inv, n) + np.sin(a)[inv] * from_middle(yy, inv, n)) / SIZE * cant[inv] * 2.2
    top = 0.80 + (rng.random(n) - 0.5)[inv] * uneven + lean
    face = smooth(gap * 0.4, gap * 0.4 + bevel, edge)
    h2 = top * face ** 0.6 * (1 - 0.16 * (1 - h)) + 0.12 * (1 - face)
    lit = 1 + 0.10 * np.exp(-((edge - gap - bevel * 0.7) / 0.02) ** 2)
    g = Ground(np.clip(c * lit[..., None], 0, 1), np.clip(h2, 0, 1))
    low = (rng.random(n) < sunk)[inv]
    k = np.clip(1 - smooth(gap * 0.5, gap * 1.3, edge) + 0.65 * low, 0, 1)
    k = smooth(0.3, 0.7, k + (joint.h - 0.5) * 0.7 * (k > 0.02))
    jh = 0.20 + 0.22 * joint.h + 0.45 * low
    return Ground(g.c * (1 - k[..., None]) + joint.c * k[..., None], g.h * (1 - k) + np.maximum(jh, g.h * 0.55) * k)


def done(g, light, dark=0.55, crest=0.18, sharp=0.6):
    """Finished: its hollows darkened, its grain brought out, and its mean light the one asked for (or left)."""
    light = light or luma(g.c).mean()
    g = crisp(depth(g, dark, crest), sharp)
    for _ in range(4):
        g = Ground(np.clip(g.c * (light / luma(g.c).mean()), 0, 1), g.h)
    return g


def shelf(g, u, v, size, colour, rng):
    """One plate of a crust that grows outward in rings, its rim pale and a little raised, over those that were there before it."""
    r = size / METRES * SIZE / 2
    n = int(np.ceil(r * 1.4)) + 1
    x, y = u * SIZE, v * SIZE
    i, j = int(x), int(y)
    yy, xx = np.mgrid[-n:n + 1, -n:n + 1]
    a = np.arctan2(yy, xx)
    wave = 1 + sum((0.10 / (1 + 0.25 * f)) * np.sin(a * f + rng.random() * 6.283) for f in (3, 5, 8, 13, 21))
    d = np.hypot(xx - (x - i), yy - (y - j)) / (r * wave)
    jj, ii = (yy + j) % SIZE, (xx + i) % SIZE
    under = np.clip((1.22 - d) / 0.22, 0, 1) * 0.6
    m = np.clip((1 - d) * r * 0.8, 0, 1)
    ring = 0.80 + 0.13 * np.cos(d * (9 + 26 * size)) + 0.42 * smooth(0.80, 0.97, d) - 0.28 * smooth(0.5, 0.0, d)
    paint = np.asarray(colour) * ring[..., None]
    c, h = g.c[jj, ii] * (1 - under[..., None]), g.h[jj, ii]
    g.c[jj, ii] = c * (1 - m[..., None]) + np.clip(paint, 0, 1) * m[..., None]
    g.h[jj, ii] = np.where(m > 0.4, np.maximum(h * 0.55 + 0.25, 0.3) + 0.22 * smooth(0.35, 0.95, d), h)
    return g


def cap(g, u, v, size, colour, rng):
    """One fungus's cap seen from over it: a dome, darker at its rim, paler and pitted at its crown, its shadow on what lies under it. (Written into `g`.)"""
    r = size / METRES * SIZE / 2
    n = int(np.ceil(r * 1.35)) + 1
    x, y = u * SIZE, v * SIZE
    i, j = int(x), int(y)
    yy, xx = np.mgrid[-n:n + 1, -n:n + 1]
    a = np.arctan2(yy, xx)
    wave = 1 + 0.05 * np.sin(a * rng.integers(1, 4) + rng.random() * 6) + 0.018 * np.sin(a * rng.integers(5, 10) + rng.random() * 6)
    d = np.hypot(xx - (x - i), yy - (y - j)) / (r * wave)
    jj, ii = (yy + j) % SIZE, (xx + i) % SIZE
    under = np.clip((1.32 - d) / 0.32, 0, 1) * 0.55
    c, h = g.c[jj, ii] * (1 - under[..., None]), g.h[jj, ii]
    m = np.clip((1 - d) * r, 0, 1)
    dome = np.sqrt(np.clip(1 - d * d, 0, 1))
    gills = 1 + 0.10 * np.sin(a * int(18 + 40 * size)) * smooth(0.45, 0.95, d)
    paint = np.asarray(colour) * ((0.55 + 0.6 * dome + 0.35 * smooth(0.45, 0.0, d)) * gills)[..., None]
    top = min(0.35 + 1.6 * size, 0.95)
    g.c[jj, ii] = c * (1 - m[..., None]) + np.clip(paint, 0, 1) * m[..., None]
    g.h[jj, ii] = np.where(m > 0.4, np.maximum(h, h.mean() * 0.5 + top * (0.35 + 0.65 * dome)), h)
    return g


def save(g, path, quality=88):
    """Its colour above, its height below, in one picture."""
    a = np.concatenate([g.c, np.repeat(spread(g.h)[..., None], 3, 2)], 0)
    Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).save(path, 'WEBP', quality=quality, method=6)
