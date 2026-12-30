"""
The lantern's metal, texel by texel (docs/LANTERN.md "The body"): the source's own brass, its highlights left in, brought to the colours of the rest of the
investigator's kit; what is wrought on it in low relief (the frieze of arms about the hood, scales on the shoulder, barnacles on the foot, suckers, a shut eye on the wick's
wheel, the branch scratched on its back); and what the years did: worn edges, verdigris in the hollows, soot and the blue of heat above the flame.
Everything is drawn as heights in metres and as masks 0..1; page.py leans the normals by the heights.
"""
import numpy as np
from scipy.ndimage import binary_erosion, distance_transform_edt, gaussian_filter
from scipy.spatial import cKDTree

import page as pg
import shapes

GILT, PATINA = np.array([.86, .59, .295]), np.array([.36, .231, .137])  # tools/player/model_gear.py: the kit's own
DARK = np.array([.135, .092, .066])
VERDIGRIS = np.array([.27, .43, .36])
SOOT = np.array([.055, .047, .044])
BONE = np.array([.80, .73, .57])
PATCH = (.006, .9235, .720, .9625)  # the source's page: plain wall of the tank, which this lantern has glass for
PATCH_M = .3895  # metres to that page's side
MM = .001


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def noise(p, size, seed=0, octaves=3):
    """Smooth noise in space, 0..1, its largest patches `size` metres."""
    total, much, out = 0., 1., 0.
    for o in range(octaves):
        q = p / (size * .5 ** o) + seed * 17.13 + o * 5.7
        i = np.floor(q)
        f = q - i
        f = f * f * (3 - 2 * f)
        v = 0.
        for a in (0, 1):
            for b in (0, 1):
                for c in (0, 1):
                    h = np.sin((i[:, 0] + a) * 127.1 + (i[:, 1] + b) * 311.7 + (i[:, 2] + c) * 74.7) * 43758.5453
                    w = (f[:, 0] if a else 1 - f[:, 0]) * (f[:, 1] if b else 1 - f[:, 1]) * (f[:, 2] if c else 1 - f[:, 2])
                    v = v + (h - np.floor(h)) * w
        out = out + v * much
        total += much
        much *= .5
    return out / total


def drawn(points, path, radius, wrap=None):
    """How far within a stroke each 2D point lies: (its height as a round thing lying there, 0..1 of the stroke's half breadth; where along it; which side)."""
    path = np.asarray(path, float)
    p, r = path, np.broadcast_to(np.asarray(radius, float), (len(path),))
    k = np.arange(len(path))
    if wrap:
        p = np.concatenate([path + [s * wrap, 0] for s in (-1, 0, 1)])
        k = np.concatenate([k] * 3)
    far, at = cKDTree(p).query(points, k=1)
    i = k[at]
    t = np.gradient(path, axis=0)[i]
    d = points - p[at]
    side = np.sign(t[:, 0] * d[:, 1] - t[:, 1] * d[:, 0])
    u = far / np.maximum(r[i], 1e-9)
    return np.sqrt(np.clip(1 - u * u, 0, 1)), i / (len(path) - 1), side * far, r[i]


# ---- What is wrought on it: (height in metres, how much it stands out of a sunk ground, that ground) ------------------------------------------------------------------

HOOD_R = .0262
FRIEZE = (.1846, .1944)  # the hood's upper band, foot to head (source metres, after RAISE)


def frieze(par):
    """Arms that curl one over another round the hood, six and six; at the back they part about a plate with the branch on it."""
    s, y = par[:, 0] * HOOD_R, par[:, 1]
    lo, hi = FRIEZE
    mid, half = (lo + hi) / 2, (hi - lo) / 2
    round_ = 2 * np.pi * HOOD_R
    plate = np.hypot((np.abs(np.abs(par[:, 0]) - np.pi) * HOOD_R) / .0066, (y - mid) / .0051)  # about the back: 1 at its rim
    n = 10
    wide = round_ / n
    best, along, across, broad = np.zeros(len(s)), np.zeros(len(s)), np.ones(len(s)), np.ones(len(s))
    for flip in (1, -1):  # those that come from below, and between them those from above
        t = np.linspace(0, 1, 420)
        rise = np.minimum(t / .30, 1)
        x = np.where(t < .30, -.62 * wide + .56 * wide * rise, 0)
        v = np.where(t < .30, -half * 1.05 + half * .72 * step(0, 1, rise), 0)
        c = np.clip((t - .30) / .70, 0, 1)
        big = half * .74
        rr = big * (1 - c) ** .72 + .10 * half * c
        a = -np.pi / 2 - .15 + c * 2 * np.pi * 1.55
        cx, cy = .06 * wide, -half * .33 + big * .985
        x = np.where(t < .30, x, cx + rr * np.cos(a) * 1.0)
        v = np.where(t < .30, v, cy + rr * np.sin(a))
        join = step(.24, .36, t)
        x = x * join + (1 - join) * x
        r = (.00125 * (1 - t) ** .8 + .00022)
        for k in range(n):
            if (k % 2 == 0) != (flip == 1):
                continue
            at = (k + .5) * wide - round_ / 2
            q = np.stack([(s - at + round_ / 2) % round_ - round_ / 2, (y - mid) * flip], 1)
            some = np.abs(q[:, 0]) < wide * 1.1
            h, i, sd, br = drawn(q[some], np.stack([x, v], 1), r)
            h = h * br / .00125
            idx = np.flatnonzero(some)
            over = h > best[idx]
            idx, h, i, sd, br = idx[over], h[over], i[over], sd[over], br[over]
            best[idx], along[idx], across[idx], broad[idx] = h, i, sd, br
    keep = step(1.12, 1.24, plate)
    best = best * keep
    inside = step(lo - .0002, lo + .0002, y) * (1 - step(hi - .0002, hi + .0002, y))
    cups = .5 + .5 * np.cos(np.minimum(along * 60, 200.))
    pit = best * step(.0002, .0006, across) * step(.35, .8, cups) * (broad > .0005)
    rim = np.exp(-((plate - 1.06) / .075) ** 2)
    height = (best * .00062 - pit * .00020 + rim * .00042 * (plate < 1.3)) * inside
    sunk = inside * (1 - step(.05, .35, best)) * keep
    raised = inside * np.maximum(step(.30, .75, best) * (1 - .5 * pit), step(.4, .9, rim))
    return height, raised, sunk, plate


def branch(par):
    """The Elder Sign as the shrines have it (src/render/signMeshes.ts STROKES), scratched by hand into the plate on the hood's back."""
    x = -(np.mod(par[:, 0], 2 * np.pi) - np.pi) * HOOD_R  # as he who walks behind him sees it: right is +
    y = par[:, 1]
    size = (FRIEZE[1] - FRIEZE[0]) * .70 / 1.35
    foot = np.array([0., (FRIEZE[0] + FRIEZE[1]) / 2 - size * .675])
    q = np.stack([x, y], 1) - foot
    out = np.zeros(len(x))
    for k, (sx, sy, lean, far) in enumerate([(0, 0, 0, 1.35), (0, .88, .65, .5), (0, .88, -.65, .5), (0, .46, .8, .42), (0, .46, -.8, .42)]):
        a = np.array([sx, sy]) * size
        way = np.array([np.sin(lean + .05 * np.sin(k * 5.1)), np.cos(lean + .05 * np.sin(k * 5.1))])
        for again in (0, 1):  # each stroke gone over twice, not quite in the same place
            o = a + np.array([.00011, -.00008]) * (again * 2 - 1) * np.cos(k * 2.3 + again)
            d = q - o
            t = np.clip(d @ way, -.05 * size, (far + .05) * size)
            out = np.maximum(out, np.exp(-(np.linalg.norm(d - t[:, None] * way, axis=1) / .00023) ** 2))
    return out


def scales(par):
    """Fish scales over the shoulder, each row's tips over the next: (height, edge). `par`: the angle, how far from the axis."""
    a, r = par[:, 0], par[:, 1]
    n, deep = 40, .0032
    down = (r - .0205) / 1.0  # down the shoulder, near enough
    row = np.floor(down / deep)
    height, edge, done = np.zeros(len(a)), np.zeros(len(a)), np.zeros(len(a), bool)
    for back in (1, 0):  # the row above lies over this one
        k = row - back
        y = (down - k * deep) / (deep * 1.62)  # 0 at its root, 1 at its tip
        x = ((a * n / (2 * np.pi) + .5 * (k % 2)) % 1) * 2 - 1
        tip = np.where(y < .45, 1., np.sqrt(np.clip(1 - ((y - .45) / .55) ** 2, 0, 1)))
        inside = (np.abs(x) < tip) & (y >= 0) & (y <= 1) & ~done
        rim = np.minimum(tip - np.abs(x), (1 - y) * 1.2)
        h = .00012 + .00030 * y ** 1.2 - .00016 * x * x + .00005 * np.cos(x * 9) * step(.2, .8, y)
        height = np.where(inside, h, height)
        edge = np.where(inside, 1 - step(.0, .30, rim), edge)
        done |= inside
    fade = step(.0240, .0275, r)
    return height * fade, edge * fade


def barnacles(par, arms):
    """Small limpets and barnacles along the foot ring, thickest by the arms' roots: (height, their mouths, their rims)."""
    rng = np.random.default_rng(11)
    r = .047
    s, y = par[:, 0] * r, par[:, 1]
    round_ = 2 * np.pi * r
    spots = []
    for _ in range(4000):
        near = rng.random() < .6
        a = arms[rng.integers(len(arms))] + rng.normal() * .10 if near else rng.uniform(-np.pi, np.pi)
        size = rng.uniform(.0006, .00155) * (1. if near else .8)
        c = np.array([((a * r + round_ / 2) % round_) - round_ / 2, rng.uniform(.0062, .0126)])
        if all(np.hypot((c[0] - q[0] + round_ / 2) % round_ - round_ / 2, c[1] - q[1]) > (size + z) * .93 for q, z in spots):
            spots.append((c, size))
        if len(spots) > 260:
            break
    height, mouth, rim = np.zeros(len(s)), np.zeros(len(s)), np.zeros(len(s))
    for (cx, cy), z in spots:
        dx, dy = (s - cx + round_ / 2) % round_ - round_ / 2, y - cy
        some = np.flatnonzero((np.abs(dx) < z) & (np.abs(dy) < z))
        d = np.hypot(dx[some], dy[some]) / z
        ribs = 1 + .10 * np.cos(np.arctan2(dy[some], dx[some]) * 9)
        h = np.clip((1 - d * ribs) / .62, 0, 1) * z * .62
        hole = 1 - step(.20, .36, d)
        height[some] = np.maximum(height[some], h * (1 - .75 * hole))
        mouth[some] = np.maximum(mouth[some], hole)
        rim[some] = np.maximum(rim[some], np.exp(-((d - .42) / .13) ** 2))
    return height, mouth, rim


def suckers(par, aux, length):
    """Down the inner side of an arm two rows of cups, less and less toward its tip; and the wrinkles across its back."""
    a, s = par[:, 0], par[:, 1]
    r = np.maximum(aux, 4e-4)
    grid = np.linspace(0, length, 1200)
    order = np.argsort(s)
    rr = np.interp(grid, s[order][::max(1, len(s) // 4000)], np.maximum.accumulate(r[order][::max(1, len(s) // 4000)][::-1])[::-1])
    count = np.r_[0, np.cumsum(np.diff(grid) / (1.05 * (rr[1:] + rr[:-1]) / 2))]
    turn = np.interp(s, grid, count)
    height, cup = np.zeros(len(s)), np.zeros(len(s))
    for row, at in ((0, .86), (.5, 1.46)):
        k = np.round(turn - row) + row
        dy = (turn - k) * 1.05 * r
        dx = (a - at) * r
        d = np.hypot(dx, dy) / (.40 * r)
        height += (np.exp(-((d - .72) / .26) ** 2) * .16 - .20 * (1 - step(.2, .7, d))) * r * .55
        cup = np.maximum(cup, 1 - step(.35, .75, d))
    fold = np.sin(turn * 2 * np.pi * 1.5 + np.sin(a * 3) * .7) * .035 * r * step(.9, .2, np.abs(a - 1.3) / 1.3)
    return height + fold, cup


def eye(par):
    """A shut eye on the wheel's face, its lashes, the notches round the rim: (height, the seam and lashes, the notches)."""
    x, y = par[:, 0] / .0066, par[:, 1] / .0066  # the face's own radius: 1
    r = np.hypot(x, y)
    seam = -.30 * (1 - (x / .86) ** 2)  # the lids' meeting, hung low in the middle
    top = .52 * (1 - (x / .92) ** 2)
    ball = np.clip(1 - (x / .92) ** 2 - ((y - .04) / .62) ** 2, 0, 1) ** .5
    line = np.exp(-((y - seam) / .055) ** 2) * (np.abs(x) < .88)
    fold = np.exp(-((y - top) / .05) ** 2) * (np.abs(x) < .84)
    lash = np.zeros(len(x))
    for k in np.linspace(-.74, .74, 9):
        o = np.array([k, -.30 * (1 - (k / .86) ** 2)])
        way = np.array([k * .85, -1.])
        way /= np.linalg.norm(way)
        d = np.stack([x, y], 1) - o
        t = np.clip(d @ way, 0, .30 - .10 * abs(k))
        lash = np.maximum(lash, np.exp(-(np.linalg.norm(d - t[:, None] * way, axis=1) / .036) ** 2))
    on = r < .98
    height = (ball * .00042 - line * .00026 - fold * .00014 - lash * .00016) * on
    rim = step(.0079, .0083, np.hypot(par[:, 0], par[:, 1]))
    notch = (.5 + .5 * np.cos(np.arctan2(par[:, 1], par[:, 0]) * 44)) * rim
    return height + notch * .00030, np.clip(np.maximum(line, lash) + fold * .6, 0, 1) * on, notch


def stars(par, tall):
    """The shutter's pinholes: two rows of small five-pointed stars that let its light out."""
    r = shapes.SHUTTER['r']
    out, about = np.zeros(len(par)), np.zeros(len(par))
    for row, n, z in ((.36, 11, .0021), (.64, 11, .0021), (.50, 11, .0010)):
        k = np.round(par[:, 0] / (2 * np.pi) * n - (.5 if row == .50 else 0)) + (.5 if row == .50 else 0)
        dx, dy = (par[:, 0] - k / n * 2 * np.pi) * r, par[:, 1] - row * tall
        a = np.arctan2(dx, dy)
        fifth = np.mod(a + np.pi / 5, 2 * np.pi / 5) - np.pi / 5
        d = np.hypot(dx, dy) / z
        edge = np.cos(np.pi / 5 * 2) / np.cos(np.abs(fifth) - np.pi / 5 * 2) if False else (.42 + .58 * (1 - np.abs(fifth) / (np.pi / 5)) ** 1.35)
        out = np.maximum(out, 1 - step(.94, 1.06, d / edge))
        about = np.maximum(about, np.exp(-np.clip(d / edge - 1, 0, None) * 5) * (d / edge > 1))
    return out, about


def stands_out(p, size=1024):
    """How far each place stands out of what is about it (an edge that hands wear: over 0), or lies in it, told on a page of `size`."""
    q = p if p.size <= size else pg.Page(p.whole, p.cuv, size)
    out = np.zeros(len(q.pos))
    for reach, much in ((.0016, 1.), (.0045, .8)):
        # As many neighbours as lie within `reach`, evenly strewn: every so-manieth texel by its piece.
        every = max(1, int(round((np.pi * reach ** 2 / 36) / np.median(q.texel) ** 2)))
        pick = np.flatnonzero((q.at[0] * 7 + q.at[1] * 3) % every == 0)
        tree = cKDTree(q.pos[pick])
        for some in np.array_split(np.arange(len(q.pos)), 1 + len(q.pos) // 120000):
            far, at = tree.query(q.pos[some], k=44, distance_upper_bound=reach, workers=-1)
            ok = np.isfinite(far)
            at = np.minimum(at, len(pick) - 1)
            ok &= q.of[pick][at] == q.of[some][:, None]
            d = q.pos[pick][at] - q.pos[some][:, None]
            w = ok * np.clip(1 - far / reach, 0, 1, where=ok, out=np.zeros_like(far)) * ((q.nrm[pick][at] * q.nrm[some][:, None]).sum(2) > -.35)  # (not the sheet's other side)
            k = -(d * q.nrm[some][:, None]).sum(2) / reach
            out[some] += much * (k * w).sum(1) / np.maximum(w.sum(1), 1e-9)
    out = gaussian_filled(q, out, .8)
    if q is p:
        return out
    return pg.looked_up(q.filled(out), np.stack([(p.at[1] + .5) / p.size, (p.at[0] + .5) / p.size], 1))[:, 0]


# ---- The whole ------------------------------------------------------------------------------------------------------------------------------------------------------

def brass(p, pictures, rng):
    """The source's brass at every texel: its colour, its roughness, how much of it is metal, its own hollows, and the way it leans (in the source's frame, or of the patch)."""
    src = np.array([q.src for q in p.whole.pieces])[p.of]
    uv = p.flat.copy()
    made = ~src
    x0, y0, x1, y1 = PATCH
    off = rng.random((len(p.whole.pieces), 2))[p.of[made]]
    fold = lambda v: np.abs((v % 2) - 1)  # noqa: E731  (there and back, so that no seam shows)
    uv[made, 0] = x0 + (x1 - x0) * fold(p.flat[made, 0] / PATCH_M / (x1 - x0) + off[:, 0] * 2)
    uv[made, 1] = y0 + (y1 - y0) * fold(p.flat[made, 1] / PATCH_M / (y1 - y0) + off[:, 1] * 2)
    colour, arm, lean = (pg.looked_up(pictures[k], uv) for k in ('diff', 'arm', 'nor'))
    # (At an island's very edge the source's picture has what lay beside it mixed in: the last texels take what lies a little within.)
    inside = binary_erosion(p.mask, iterations=max(1, round(p.size / 700)))
    near = distance_transform_edt(~inside, return_distances=False, return_indices=True)
    rim = p.mask & ~inside
    for v in (colour, arm, lean):
        q = p.sheet(v)
        v[:] = np.where(rim[p.at][:, None], q[near[0], near[1]][p.at], v)
    lean = lean * 2 - 1
    lean[:, 2] = np.maximum(lean[:, 2], .2)
    return src, colour, arm, lean


def paint(p, pictures, light):
    """Every texel's colour (sRGB, as the game lights in), roughness, metal, normal, and how much of the flame's own light comes out of it. `light`: (seen, open, thrown)."""
    rng = np.random.default_rng(3)
    names = np.array(p.whole.names)[p.of]
    on = lambda *n: np.isin(names, n)  # noqa: E731
    src, colour, arm, lean = brass(p, pictures, rng)
    seen, free, thrown = light
    pos, n = p.pos, p.nrm
    par = p.par.copy()
    par[src, 0] = np.arctan2(pos[src, 0], pos[src, 2])  # (from the place itself: a triangle that closes the ring has a corner on either side of it)

    # The source's own small forms.
    t = pg.unit(p.along_u - n * (p.along_u * n).sum(1, keepdims=True))
    b = pg.unit(-(p.along_v - n * (p.along_v * n).sum(1, keepdims=True)))
    bent = pg.unit(t * lean[:, :1] + b * lean[:, 1:2] + n * lean[:, 2:])
    n = np.where(src[:, None], bent, n)

    height, raised, sunk, bright = (np.zeros(len(pos)) for _ in range(4))
    glow = np.zeros(len(pos))
    matt = np.zeros(len(pos))

    m = on('hood') & (np.hypot(pos[:, 0], pos[:, 2]) > .0255)
    h, up, low, plate = frieze(par[m])
    cut = branch(par[m]) * (plate < .95) * (np.abs(par[m][:, 1] - sum(FRIEZE) / 2) < .006)
    height[m] += h - cut * .00016
    raised[m], sunk[m], bright[m] = up, low, cut
    y = par[:, 1]
    for at in (.1752, .1762, .1800, .1810):  # turned lines on the band under it
        height -= np.where(on('hood'), np.exp(-((y - at) / .00022) ** 2) * .00016, 0)
        sunk = np.maximum(sunk, np.where(on('hood'), np.exp(-((y - at) / .00026) ** 2) * .8, 0))

    m = on('shoulder')
    h, edge = scales(par[m])
    height[m] += h
    sunk[m] = np.maximum(sunk[m], edge * .75)

    m = on('foot')
    h, mouth, rim = barnacles(par[m], np.radians(22.5 + 45 * np.arange(8)))
    height[m] += h
    sunk[m], raised[m] = np.maximum(sunk[m], mouth), np.maximum(raised[m], rim * .55)

    for name in ('arm', 'crownarm'):
        m = on(name)
        h, cup = suckers(par[m], p.aux[m], par[m][:, 1].max())
        height[m] += h
        sunk[m] = np.maximum(sunk[m], cup * .7)

    m = on('wheel')
    h, line, notch = eye(par[m])
    height[m] += h
    sunk[m] = np.maximum(sunk[m], line)

    m = on('bud')  # two slits, shut, that look the way he came
    a, yy = par[m][:, 0], par[m][:, 1] - (.2066 + shapes.RAISE)
    for s in (-1, 1):
        d = np.stack([((np.mod(a, 2 * np.pi) - np.pi) - s * .52) * .0068, yy - .0071 - s * 0], 1)
        slit = np.exp(-((d[:, 1] + 90 * d[:, 0] ** 2 - .0002) / .00022) ** 2) * (np.abs(d[:, 0]) < .0017)
        lid = np.exp(-(d[:, 0] / .0018) ** 2 - (d[:, 1] / .0013) ** 2)
        height[m] += lid * .00045 - slit * .0003
        sunk[m] = np.maximum(sunk[m], slit)
    height[m] += (noise(pos[m], .0016, 4, 2) - .5) * .00022

    m = on('shutter')
    hole, about = stars(par[m], shapes.SHUTTER['tall'])
    glow[m] = hole
    height[m] += about * .00025 * (1 - hole)
    raised[m] = np.maximum(raised[m], about * .6)

    m = on('cap')
    r = np.hypot(pos[:, 0], pos[:, 2])
    height -= np.where(m & (n[:, 1] > .5), (.5 + .5 * np.cos(r * 2 * np.pi / .0021)) * .00006, 0)

    n = p.leaned(n, height)

    out = stands_out(p)
    out = out + step(.00008, .0003, height) * .10

    grime, patch, fine = noise(pos, .013, 1), noise(pos, .030, 2), noise(pos, .0022, 3)
    luma = colour @ [.30, .59, .11]
    # The source's own light and dark, spread to the kit's span (its brightest edges to gilt), and its hues half its own.
    tone = np.interp(luma, [.0, .10, .20, .27, .34, .42, .52, .70], [.015, .06, .15, .235, .34, .48, .63, .80])
    warm = step(.20, .62, tone)
    hue = PATINA / (PATINA @ [.30, .59, .11]) * (1 - warm[:, None]) + GILT / (GILT @ [.30, .59, .11]) * warm[:, None]
    own = colour / np.maximum(luma[:, None], .02)
    c = tone[:, None] * (hue * .62 + own * .38)
    rough = np.clip(arm[:, 1], .16, .86)
    metal = np.clip(arm[:, 2] * 1.15, 0, 1)

    hollow = np.clip(1 - free * 1.7, 0, 1) * .55 + step(.0, -.10, out) * .75
    # (A wire or a rib stands out all along: hands have been on the whole of it, and it is worn by halves.)
    scratch = noise(pos * [1, 3.2, 1], .0016, 5, 2)
    edge = step(.075, .150, out + (patch - .5) * .030 + (scratch - .5) * .020)
    slim = on('link', 'bail', 'ear', 'guards', 'lift', 'hooks', 'rod', 'arm', 'crownarm', 'bud')
    worn = np.where(slim, edge * np.clip(.18 + .9 * step(.35, .75, patch) + .5 * (scratch - .5), 0, 1) * .75, edge) * (1 - on('shutterin', 'floor') * 1.)
    worn = np.clip(np.maximum(worn, raised * (.55 + .45 * fine)), 0, 1)
    low = np.clip(np.maximum(sunk, hollow * .8) * (.55 + .7 * grime), 0, 1) * (1 - worn * .8)
    c = c * (1 - .62 * low[:, None]) + DARK * .30 * low[:, None]
    rough = rough + .22 * low
    # Verdigris: in the hollows, where damp stands; more toward the foot, none where the flame dries it.
    damp = np.clip(low * 1.25 - .15, 0, 1) * step(.46, .70, noise(pos, .0085, 7)) * (1 - .85 * step(.085, .135, pos[:, 1])) + .5 * sunk * on('foot', 'shoulder', 'arm') * step(.42, .7, grime)
    damp = np.clip(damp, 0, .62)[:, None]
    c = c * (1 - damp) + VERDIGRIS * (.62 + .5 * fine[:, None]) * damp
    metal = metal * (1 - .8 * damp[:, 0])
    rough = rough + .3 * damp[:, 0]
    # What hands and the years have rubbed bright.
    shine = GILT * (.80 + .34 * fine[:, None])
    c = c * (1 - worn[:, None] * .82) + shine * worn[:, None] * .82
    rough = rough * (1 - worn * .45) + .24 * worn * .45
    metal = np.maximum(metal, worn)
    c = c * (1 - bright[:, None] * .9) + GILT * 1.10 * bright[:, None] * .9  # the branch: bare metal
    rough = rough * (1 - bright * .5)

    # Above the flame: straw, then a breath of purple and blue on the chimney's skirt; and soot, inside it all, on the cap's underside and licked up from the slots.
    yy = pos[:, 1]
    r = np.hypot(pos[:, 0], pos[:, 2])
    outer = (n[:, 0] * pos[:, 0] + n[:, 2] * pos[:, 2]) > 0
    heat = on('chimney') * np.exp(-((yy - .1452 - .004 * (patch - .5)) / .0042) ** 2) * outer
    c = c * (1 - .34 * heat[:, None]) + np.array([.27, .235, .31]) * .34 * heat[:, None]
    straw = on('chimney') * np.exp(-((yy - .1535 - .004 * (patch - .5)) / .0050) ** 2) * outer
    c = c * (1 - .35 * straw[:, None]) + np.array([.72, .50, .20]) * .35 * straw[:, None]
    lick = on('chimney', 'cap') * step(.2005, .2090, yy + .004 * (grime - .5)) * (.35 + .65 * step(.35, .75, noise(pos * [1, .25, 1], .006, 9)))
    lick = np.where(on('cap') & (n[:, 1] > .2), lick * .30, lick)
    inner = on('chimney', 'hood') * ~outer * (np.abs(n[:, 1]) < .9) * .85
    under = on('cap') * (n[:, 1] < -.3) * .9 + on('hood') * (n[:, 1] < -.2) * .35
    smoke = np.clip(np.maximum.reduce([lick * .85, inner * 1., under * 1., on('plate') * .25 * step(.4, .8, grime)]), 0, .94) * (1 - .55 * worn)
    c = c * (1 - smoke[:, None]) + SOOT * smoke[:, None]
    rough, metal = rough * (1 - smoke) + .92 * smoke, metal * (1 - .9 * smoke)

    # Pieces of another stuff.
    m = on('wick')
    wick = np.clip(colour * 1.25, 0, 1)
    top = yy.max(where=m, initial=0)
    char = step(top - .0062, top - .0022, yy + .0012 * (fine - .5))
    wick = wick * (1 - .92 * char[:, None]) + SOOT * .7 * .92 * char[:, None]
    c[m], rough[m], metal[m] = wick[m], .95, 0
    glow[m] = (step(top - .0021, top - .0002, yy + .0009 * (fine - .5)))[m]
    m = on('shutter', 'shutterin')  # blackened iron
    iron = np.array([.17, .155, .15]) * (.75 + .5 * grime[:, None]) * (.6 + 1.4 * tone[:, None])
    c[m] = (iron * (1 - .6 * worn[:, None]) + np.array([.55, .43, .29]) * .6 * worn[:, None])[m]
    m = on('link', 'bail', 'ear', 'guards', 'lift', 'hooks')  # what is handled: darker, its high places bright
    c[m] = c[m] * .92
    return dict(colour=np.clip(c, 0, 1), rough=np.clip(rough, .12, .97), metal=np.clip(metal, 0, 1), normal=n, glow=np.clip(glow, 0, 1), height=height)


def gaussian_filled(p, values, sigma):
    """A picture's blur that does not take in what lies beside an island."""
    m = p.mask.astype(float)
    return (gaussian_filter(p.sheet(values), sigma) / np.maximum(gaussian_filter(m, sigma), 1e-6))[p.at]
