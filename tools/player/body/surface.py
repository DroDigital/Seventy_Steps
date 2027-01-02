"""The page of his body, baked off the full figure: its colour, its form (a normal for each texel, in the bind) and its sheen.

The Studio's colour is one photograph's worth of stains over a good drawing: the drawing (seams, creases, laces, his face) is kept and the stains are evened out,
cloth by cloth; each cloth then takes the colour it should have, worn pale where it rubs, dark where it folds, dusty on the shoulders and muddy at the hem. What the
Studio left out is drawn in: the storm flap across his back, the seams, the stitching along every edge; and all of what he wears over the coat (gear.py) is painted here.
"""
import os
import time
from types import SimpleNamespace

import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates

import bindpose as R
import build
import pieces as Q
import skirt
import studio
from bindpose import ramp

KIND = {k: i for i, k in enumerate(['coat', 'lining', 'belt', 'brass', 'scarf', 'felt', 'band', 'skin', 'hair', 'wool', 'boot', 'sole', 'lace', 'glove', 'neck', 'dark', 'tan', 'case', 'iron'])}
# each cloth's colour (display sRGB), how much of the source's drawing it keeps, its sheen, the depth its grain is pressed to (metres). Of the colours only what he has no likeness of is
# still seen (dressed.py: the glove, the lining, tan, case, brass, iron, and the wool of the trousers' seat); his belt and his buttons are mended to the same tan and brass (tools/people/mend.py)
MATTER = {
    'coat': ((0.272, 0.275, 0.266), 0.80, 0.35, 0.00042), 'lining': ((0.300, 0.088, 0.078), 0.0, 0.34, 0.0), 'belt': ((0.255, 0.162, 0.100), 0.7, 0.55, 0.0003),
    'brass': ((0.640, 0.468, 0.205), 0.8, 1.0, 0.0), 'scarf': ((0.318, 0.126, 0.084), 0.6, 0.05, 0.0007),
    'felt': ((0.196, 0.164, 0.138), 0.7, 0.16, 0.0002), 'band': ((0.092, 0.066, 0.060), 0.7, 0.40, 0.0002), 'skin': ((0.560, 0.395, 0.315), 1.0, 0.30, 0.0),
    'hair': ((0.150, 0.110, 0.085), 0.9, 0.25, 0.0005), 'wool': ((0.112, 0.101, 0.080), 0.85, 0.08, 0.0005), 'boot': ((0.226, 0.148, 0.098), 0.8, 0.60, 0.0003),
    'sole': ((0.120, 0.098, 0.082), 0.6, 0.25, 0.0), 'lace': ((0.430, 0.352, 0.245), 0.6, 0.12, 0.0), 'glove': ((0.330, 0.200, 0.122), 0.0, 0.46, 0.0), 'neck': ((0.300, 0.200, 0.158), 0.0, 0.12, 0.0), 'dark': ((0.070, 0.062, 0.058), 0.0, 0.05, 0.0),
    'tan': ((0.392, 0.226, 0.126), 0.0, 0.50, 0.0), 'case': ((0.262, 0.122, 0.080), 0.0, 0.55, 0.0), 'iron': ((0.112, 0.112, 0.114), 0.0, 0.62, 0.0),
}
GEAR = {'strap': 'tan', 'satchel': 'tan', 'holster': 'case', 'brass': 'brass', 'iron': 'iron'}  # what each of the gear's pieces is made of
_LATTICE = np.random.default_rng(70).random((64, 64, 64))


def noise(p, size, seed=0):
    """Smooth noise through space, 0..1, its cells `size` metres."""
    q = np.asarray(p) / size + np.array([17.3, 5.9, 41.1]) * (seed + 1)
    i = np.floor(q)
    f = q - i
    f = f * f * (3 - 2 * f)
    return map_coordinates(_LATTICE, (i + f).T % 64, order=1, mode='grid-wrap')


def fbm(p, size, seed=0, octaves=4):
    return sum(noise(p, size / 2 ** k, seed + k) * 0.5 ** k for k in range(octaves)) / sum(0.5 ** k for k in range(octaves))


class Texels:
    """Each used texel of the page: where it lies, which triangle it is of, and what the source has there."""

    def __init__(self, lod, size, s=None, surf=None):
        import paint_surface
        import ray
        t = time.time()
        self.s = s = s or studio.load()
        surf = surf or paint_surface.Surface(lod, size)
        self.mask, self.size = surf.mask, size
        self.at = np.nonzero(surf.mask)
        self.pos, self.own, tri = surf.pos[self.at], surf.nrm[self.at], surf.tri[self.at]
        self.ao = surf.ao[self.at]
        self.part = lod['part'][lod['tris'][tri, 0]]
        self.gu, self.gv = self._slopes(lod, tri, size)
        w = self._shares(lod, tri)
        self.bearing = (lod['at'][lod['tris'][tri]] * w[:, :, None]).sum(1)
        n = len(self.pos)
        self.nrm, self.rgb, self.drawn, self.bump = self.own.copy(), np.zeros((n, 3)), self.pos.copy(), np.zeros(n)
        curve = self._curve(s)
        self.un = skirt.Unrolled(ray.Ground(s, s.coat, 'drawn'))
        for name, keep in (('head', s.head), ('upper', s.coat), ('legR', s.legR), ('legL', s.legL)):
            of = np.flatnonzero(self.part == build.PIECES.index(name))
            g = ray.Ground(s, keep)
            q, f = g.near(self.pos[of], 0.03)
            ok = f >= 0
            normal, colour = g.look(np.where(ok[:, None], q, 0), f)
            share = np.zeros((len(of), 3))
            share[ok] = g.shares(q[ok], f[ok])
            own = self.own[of]
            # a texel of the source's own surface takes its form; one of what was made since (a cuff's inside, a thigh, the neck) keeps its own
            near = ok & (np.linalg.norm(np.where(ok[:, None], q, 9) - self.pos[of], axis=1) < 0.012) & ((normal * own).sum(1) > 0.35)
            self.nrm[of] = np.where(near[:, None], normal, own)
            self.rgb[of] = colour
            corner = s.T[np.where(ok, f, 0)]
            self.drawn[of] = np.where(ok[:, None], (s.drawn[corner] * share[:, :, None]).sum(1), self.pos[of])
            self.bump[of] = np.where(near, (curve[corner] * share).sum(1), 0)
        for side in 'RL':
            of = np.flatnonzero(self.part == build.PIECES.index('skirt' + side))
            th, y = self.bearing[of].T
            c = skirt.Cloth(side, self.un)
            e = 0.0016
            p = lambda a, b: c.point(a, b, 1.0)
            du, dv = p(th + e / 0.2, y) - p(th - e / 0.2, y), p(th, y + e) - p(th, y - e)
            m = np.cross(du, dv)
            self.nrm[of] = m / np.linalg.norm(m, axis=1, keepdims=True)
            self.rgb[of] = self.un.at(self.un.colour, th, y)
            self.bump[of] = np.clip(self.un.at(self.un.relief, th, y) - self.un.at(self.un.smooth(self.un.relief, 0.006), th, y), -0.002, 0.002)
        print('texels', n, 'of', size * size, round(time.time() - t, 1))

    @staticmethod
    def _curve(s):
        """How far each point of the source stands out of its surroundings (metres; under 0, how far it lies in)."""
        near = studio.eased(s.B, s.g, s.count, 6)
        return ((s.B - near) * s.N).sum(1)

    def _shares(self, lod, tri):
        a, b, c = (lod['pos'][lod['tris'][tri, i]] for i in range(3))
        ab, ac, aq = b - a, c - a, self.pos - a
        d00, d01, d11 = (ab * ab).sum(1), (ab * ac).sum(1), (ac * ac).sum(1)
        d20, d21 = (aq * ab).sum(1), (aq * ac).sum(1)
        den = np.maximum(d00 * d11 - d01 * d01, 1e-20)
        v, w = (d11 * d20 - d01 * d21) / den, (d00 * d21 - d01 * d20) / den
        return np.stack([1 - v - w, v, w], 1)

    @staticmethod
    def _slopes(lod, tri, size):
        """For each texel, the two directions in space along which a height drawn on the page slopes: per texel right, per texel down."""
        t = lod['tris'][tri]
        P = lod['pos'][t]
        U = np.stack([lod['uv'][t][:, :, 0] * size, (1 - lod['uv'][t][:, :, 1]) * size], -1)
        e1, e2, d1, d2 = P[:, 1] - P[:, 0], P[:, 2] - P[:, 0], U[:, 1] - U[:, 0], U[:, 2] - U[:, 0]
        det = d1[:, 0] * d2[:, 1] - d1[:, 1] * d2[:, 0]
        det = np.where(np.abs(det) < 1e-9, 1e-9, det)[:, None]
        px, py = (e1 * d2[:, 1:] - e2 * d1[:, 1:]) / det, (e2 * d1[:, :1] - e1 * d2[:, :1]) / det
        n = np.cross(px, py)
        nn = np.maximum((n * n).sum(1, keepdims=True), 1e-24)
        return np.cross(py, n) / nn, np.cross(n, px) / nn

    def page(self, f, fill=0.0):
        out = np.full((self.size, self.size) + f.shape[1:], fill, float)
        out[self.at] = f
        return out

    def sloped(self, nrm, height):
        """Normals leaned by a height drawn on the page (a number for each texel, metres)."""
        h, m = self.page(height), self.mask.astype(float)
        soft = lambda f: f
        gx = np.zeros_like(h)
        gy = np.zeros_like(h)
        both = m[:, 2:] * m[:, :-2]
        gx[:, 1:-1] = soft((h[:, 2:] - h[:, :-2]) * 0.5 * both)
        both = m[2:] * m[:-2]
        gy[1:-1] = (h[2:] - h[:-2]) * 0.5 * both
        n = nrm - self.gu * gx[self.at][:, None] - self.gv * gy[self.at][:, None]
        return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)


def evened(pos, rgb, cell, rounds=2):
    """The colour each place has about it: means over cells of space, eased."""
    if not len(pos):
        return rgb
    lo = pos.min(0) - 2 * cell
    n = np.ceil((pos.max(0) - lo) / cell).astype(int) + 3
    q = (pos - lo) / cell
    i = np.round(q).astype(int)
    k = np.ravel_multi_index(i.T, n)
    w = np.bincount(k, minlength=n.prod()).reshape(n).astype(float)
    w0 = gaussian_filter(w, 0.9 * rounds)
    out = [map_coordinates(gaussian_filter(np.bincount(k, rgb[:, c], n.prod()).reshape(n), 0.9 * rounds) / np.maximum(w0, 1e-6), q.T, order=1) for c in range(3)]
    return np.stack(out, 1)


CROWN = (-0.006, 0.075)  # the middle of his hat, x and z
BUTTONS = ((-0.107, 1.410), (0.1245, 1.4915), (-0.058, 1.265), (0.074, 1.270), (0.010, 1.165), (-0.052, 1.137), (0.080, 1.137), (-0.052, 1.076), (0.072, 1.075))  # x and height, in the drawn pose
BUTTON = 0.0122  # their radius


BUCKLE = (0.553, 0.105)  # the plate of his belt's buckle: its middle's bearing, and how far it goes either way
KEEPER = (0.865, 0.075)  # and the loop its end is held by


def belt_top(P, bearing, outer):
    """How high the belt's upper edge is at a bearing: as far up from its middle as what is there stands out with it."""
    at = np.arange(-np.pi, np.pi, 0.05)
    rows = np.arange(1.180, 1.206, 0.004)
    r = np.hypot(P[:, 0], P[:, 2])
    def out(b, lo, hi):
        m = outer & (np.abs((bearing - b + np.pi) % (2 * np.pi) - np.pi) < 0.045) & (P[:, 1] >= lo) & (P[:, 1] < hi)
        return np.percentile(r[m], 85) if m.sum() > 2 else 0.0
    top = np.zeros(len(at))
    for i, b in enumerate(at):
        full, up = out(b, 1.160, 1.180), 1.180
        for y in rows:
            if out(b, y, y + 0.004) < full - 0.0034:
                break
            up = y + 0.004
        top[i] = up
    top = np.median([np.roll(top, j) for j in range(-2, 3)], axis=0)
    return np.interp(bearing, np.append(at, np.pi), np.append(top, top[0]))


def kinds(x):
    """What each texel is made of."""
    P, D, c, part = x.pos, x.drawn, x.rgb, x.part
    names = build.PIECES
    k = np.full(len(P), KIND['coat'])
    of = lambda n: part == names.index(n)
    r, g, b = c.T
    top = c.max(1)
    # the coat above the belt
    up = of('upper')
    trunk = up & (np.abs(D[:, 0]) < 0.25)
    way = np.arctan2(P[:, 0], P[:, 2])
    belt = trunk & (D[:, 1] > 1.1475) & (D[:, 1] < belt_top(P, way, trunk))
    k[belt] = KIND['belt']
    # its buckle: a frame of brass, the prong across it to the frame's far side, and the belt's leather behind (how far up a bar's round a texel lies: x.bar)
    u, v = (way - BUCKLE[0]) / BUCKLE[1], (D[:, 1] - 1.169) / 0.0225
    over = lambda off, half: np.clip(1 - (off / half) ** 2, 0, 1)
    x.bar = (belt & (np.abs(u) < 1)) * np.max([over(np.abs(u) - 0.81, 0.19), over(np.abs(v) - 0.84, 0.17), over(v, 0.10) * (u > -0.75)], axis=0)
    k[x.bar > 0] = KIND['brass']
    red = up & (r > 1.42 * g) & (D[:, 1] > 1.205) & (np.abs(D[:, 0]) < 0.12) & (r > 0.05)
    k[red] = KIND['scarf']
    m = up & (D[:, 1] > 1.205) & (np.abs(D[:, 0]) < 0.12)  # (a fold of the scarf too dark to tell by its colour is told by what is about it)
    share = evened(P[m], np.repeat(red[m][:, None].astype(float), 3, 1), 0.008, 1)[:, 0]
    k[np.flatnonzero(m)[share > 0.5]] = KIND['scarf']
    k[up & (np.hypot(P[:, 0], P[:, 2] - 0.01) < 0.085) & (P[:, 1] > 1.52) & (np.linalg.norm(x.nrm - x.own, axis=1) < 1e-6)] = KIND['scarf']  # what shuts the collar about his neck is a turn of the scarf
    arm = up & (np.abs(D[:, 0]) > 0.3)
    down = np.zeros(len(P))
    for side, sign in R.SIDES:
        q = R.unplace(R.bind()['arm' + side], P)
        on = arm & (np.sign(P[:, 0]) == sign)
        down[on] = -q[on, 1]
        rad = np.linalg.norm(q[:, [0, 2]], axis=1)
    x.down = down
    # his head
    hd = of('head')
    qx, qz, y = P[:, 0] - CROWN[0], P[:, 2] - CROWN[1], P[:, 1]
    round_, fore = np.hypot(qx, qz), np.clip(qz, 0, 0.2)
    ruddy = np.zeros(len(P))
    ruddy[hd] = evened(P[hd], np.repeat((r[hd] / np.maximum(g[hd], 0.02))[:, None], 3, 1), 0.004, 1)[:, 0]
    # his face goes up under the brim: what is red there is skin, and so are the hollows of his eyes
    face = hd & (qz > -0.035) & (round_ < 0.130) & (y < 1.778) & ((y < 1.728) | (ruddy > 1.42) | ((np.abs(qx) < 0.062) & (y < 1.752) & (qz > 0.055) & (round_ < 0.118)))
    hat = hd & ~face & ((y > 1.765) | ((round_ > 0.108) & (y > 1.722)))
    k[hd] = KIND['skin']
    k[hd & (top < 0.20) & (qz < -0.030)] = KIND['hair']
    k[hat] = KIND['felt']
    bow = (qx > 0.05) & (np.abs(qz - 0.045) < 0.05)
    ribbon = np.abs(y - (1.8135 - 0.14 * fore - 0.03 * np.clip(qz, -0.2, 0))) < 0.0150 + 0.028 * fore + 0.006 * bow
    k[hat & ribbon & (round_ < 0.136 + 0.008 * bow) & (np.abs(x.nrm[:, 1]) < 0.80)] = KIND['band']
    k[hd & (P[:, 1] < 1.612 - 0.35 * np.clip(P[:, 2] - 0.03, -0.1, 0.06))] = KIND['neck']
    for s in 'RL':
        lg = of('leg' + s)
        boot = lg & (P[:, 1] < 0.247)
        k[lg] = KIND['wool']
        k[boot] = KIND['boot']
        k[lg & (P[:, 1] < 0.026)] = KIND['sole']
        k[boot & (x.bump > 0.0010) & (P[:, 2] > 0.035) & (P[:, 1] > 0.105) & (P[:, 1] < 0.250)] = KIND['lace']
        k[of('glove' + s)] = KIND['glove']
        k[of('lining' + s)] = KIND['lining']
        sk = of('skirt' + s)
        k[sk & (x.bearing[:, 1] > 1.1475)] = KIND['dark']
        k[sk & (x.bearing[:, 1] > 1.1360) & (np.abs(way - KEEPER[0]) < KEEPER[1]) & (top > 0.16)] = KIND['belt']  # (the loop on the belt hangs a little below it)
    k[of('seat')] = KIND['wool']
    # his buttons, each a whole disc about where it stands out of the cloth
    x.button = np.full(len(P), 9.0)
    front = (up | of('skirtR') | of('skirtL')) & (D[:, 2] > 0.09) & np.isin(k, [KIND['coat'], KIND['belt']])
    for bx, by in BUTTONS:
        near = np.flatnonzero(front & (np.hypot(D[:, 0] - bx, D[:, 1] - by) < 0.018))
        if not len(near):
            continue
        w = np.clip(x.bump[near] - 0.0006, 0, 0.002)
        c = (D[near, :2] * w[:, None]).sum(0) / w.sum()
        x.button[near] = np.minimum(x.button[near], np.hypot(*(D[near, :2] - c).T) / BUTTON)
    k[x.button < 1] = KIND['brass']
    for n, m in GEAR.items():
        k[of(n)] = KIND[m]
    return k


def line(d, half):
    """1 on a line, gone `half` metres either side of it."""
    return np.clip(1 - np.abs(d) / half, 0, 1)


def drawn_in(x, k):
    """What the tailor put in and the Studio left out: (height in metres, how dark a seam is, how pale a stitch is) for each texel."""
    P, D = x.pos, x.drawn
    h, dark, pale = np.zeros(len(P)), np.zeros(len(P)), np.zeros(len(P))
    names = build.PIECES
    dash = lambda along: (np.mod(along, 0.0125) < 0.0085)
    up = (x.part == names.index('upper')) & (k == KIND['coat']) & (np.abs(D[:, 0]) < 0.235)
    back = up & (D[:, 2] < 0.0)
    # the storm flap: a second cloth over the shoulders, its lower edge a shallow curve from armhole to armhole
    edge = 1.318 + 0.030 * (D[:, 0] / 0.19) ** 2 - 0.012 * np.exp(-(D[:, 0] / 0.03) ** 2)
    d = D[:, 1] - edge
    h += back * 0.0030 * ramp(-0.0012, 0.0016, d) * ramp(0.10, 0.04, d)
    dark += back * (line(d + 0.0030, 0.0055) * 0.85)
    pale += back * line(d - 0.0095, 0.0014) * dash(D[:, 0]) * 0.6
    # the seam down the middle of his back, to the belt
    low = back & (d < -0.002)
    h -= low * 0.0014 * line(D[:, 0], 0.0035)
    dark += low * line(D[:, 0], 0.0026) * 0.55
    # the cloth gathered into the belt
    a = np.arctan2(D[:, 0], D[:, 2] - 0.02)
    full = up & (D[:, 1] > 1.185)
    gather = ramp(1.335, 1.19, D[:, 1]) ** 1.4 * (0.35 + 0.65 * ramp(0.4, 1.4, np.abs(a)))
    wave = np.cos(17 * a + 5.5 * noise(np.stack([a * 0.3, D[:, 1] * 0.4, a * 0], 1), 0.10, 4)) * 0.6 + np.cos(29 * a + 7 * noise(np.stack([a * 0.3, D[:, 1] * 0.5, a * 0 + 3], 1), 0.08, 7)) * 0.4
    h += full * 0.0030 * gather * wave
    for side in 'RL':
        sk = x.part == names.index('skirt' + side)
        th, y = x.bearing.T
        c = skirt.Cloth(side, x.un)
        r = 0.2 + 0.07 * ramp(1.1, 0.45, y)
        hem = x.un.at(np.repeat(x.un.hem[None, :], x.un.ny, 0), th, np.full(len(th), 0.5))
        inner = skirt.edge_at(y) if side == 'L' else np.full(len(th), 9.0)
        coat = sk & (k == KIND['coat'])
        up_hem = y - hem
        pale += coat * line(up_hem - 0.030, 0.0014) * dash(th * r) * 0.7
        dark += coat * line(up_hem - 0.0305, 0.0034) * 0.30
        h -= coat * line(up_hem - 0.030, 0.004) * 0.0008
        if side == 'L':
            f = (th - inner) * r
            pale += coat * line(f - 0.021, 0.0014) * dash(y) * 0.8
            dark += coat * (line(f - 0.0215, 0.0032) * 0.3)
            h -= coat * line(f - 0.021, 0.004) * 0.0008
        v = (np.pi - np.abs(th)) * r  # from the middle of the back
        open_ = ramp(0.80, 0.78, y)
        if side == 'R':
            pale += coat * line(v - 0.020, 0.0014) * dash(y) * 0.8 * (y < 1.05)
            dark += coat * line(v, 0.0045) * (0.55 + 0.4 * open_)
        side_seam = (np.abs(th) - 1.60) * r
        h -= coat * 0.0014 * line(side_seam, 0.0035)
        dark += coat * line(side_seam, 0.0028) * 0.5
        gather = ramp(0.99, 1.14, y) ** 1.3
        h += coat * 0.0022 * gather * (np.cos(23 * th + 2 * np.sin(3 * th)) * 0.6 + np.cos(37 * th + 1.0) * 0.4)
        # the bar tack over the vent's head
        dark += coat * line(y - 0.806, 0.004) * (v < 0.022) * 0.6
    # the gloves: three lines on the back, the thumb's seam, a strap
    for side, sign in R.SIDES:
        g = x.part == names.index('glove' + side)
        q = R.unplace(R.bind()['hand' + side], P) * np.array([1 if side == 'R' else -1, 1, 1])
        backside = g & (q[:, 0] < -0.004) & (q[:, 1] < -0.030) & (q[:, 1] > -0.088)
        for z0, z1 in ((0.012, 0.022), (0.0, 0.0), (-0.011, -0.022)):
            zz = z0 + (z1 - z0) * ramp(-0.030, -0.088, q[:, 1])
            h += backside * line(q[:, 2] - zz, 0.0030) * 0.0011
            dark += backside * (line(q[:, 2] - zz - 0.0024, 0.0016) + line(q[:, 2] - zz + 0.0024, 0.0016)) * 0.5
        strap = g & (np.abs(q[:, 1] - 0.004) < 0.0085)
        h += g * 0.0016 * ramp(0.0105, 0.0085, np.abs(q[:, 1] - 0.004))
        dark += g * (line(q[:, 1] - 0.0145, 0.0024) + line(q[:, 1] + 0.0065, 0.0024)) * 0.6
        dark += strap * 0.12
    return h, np.clip(dark, 0, 1), np.clip(pale, 0, 1)


def worked(x, k):
    """The leather and the metal of what he wears over the coat, by how far along its nearest edge a texel lies and how far in from it: (its colour's share, a colour laid over it and
    how much of that, height in metres, how dark a line is, how pale a stitch is)."""
    n = len(x.pos)
    along, inn = x.bearing.T
    P = x.pos
    share, over, much = np.ones(n), np.zeros((n, 3)), np.zeros(n)
    h, dark, pale = np.zeros(n), np.zeros(n), np.zeros(n)
    hide = np.isin(x.part, [build.PIECES.index(p) for p in ('strap', 'satchel', 'holster')])
    # a burnished edge, a line of stitches in from it, the middle polished by his arm and the weather
    share *= np.where(hide, 1 - 0.46 * ramp(0.0040, 0.0008, inn) + 0.12 * ramp(0.008, 0.040, inn), 1)
    dark += hide * line(inn - 0.0062, 0.0032) * 0.42
    pale += hide * line(inn - 0.0062, 0.0015) * (np.mod(along, 0.0110) < 0.0072)
    h -= hide * line(inn - 0.0062, 0.0030) * 0.0006
    scuff, soak = ramp(0.55, 0.70, fbm(P, 0.030, 31)), ramp(0.47, 0.32, fbm(P, 0.070, 33))
    share *= np.where(hide, (1 + 0.24 * scuff) * (1 - 0.26 * soak), 1)
    # the holes down the strap's free end
    tail = (x.part == build.PIECES.index('strap')) & (along > 5.0) & (along < 6.0)
    dark += tail * (np.hypot(inn - 0.0186, np.mod(along - 5.038, 0.022) - 0.011) < 0.0026) * 0.95
    # brass gone brown where nothing rubs it, iron with a little rust
    metal, iron = x.part == build.PIECES.index('brass'), x.part == build.PIECES.index('iron')
    share *= np.where(metal, 0.86 + 0.5 * fbm(P, 0.010, 41, 2), 1)
    over[metal], much[metal] = (0.250, 0.180, 0.080), (0.55 * ramp(0.55, 0.36, fbm(P, 0.016, 43)))[metal]
    over[iron], much[iron] = (0.205, 0.112, 0.066), (0.55 * ramp(0.50, 0.66, fbm(P, 0.018, 45)))[iron]
    return share, over, much, h, dark, pale


def _about(P, l, name, skirts):
    """The brightness about each texel: near about on the skirt, whose stains are a hand broad, wider where the drawing's folds are."""
    out = np.zeros(len(P))
    for of, cell in ((skirts, 0.011), (~skirts, 0.022 if name in ('coat', 'wool') else 0.030)):
        if of.any():
            out[of] = evened(P[of], np.repeat(l[of][:, None], 3, 1), cell, 2)[:, 0]
    return out


def coloured(x):
    """The colour of each texel, and what it was made from, which the forms and the sheen are made from too."""
    k = kinds(x)
    P, D = x.pos, x.drawn
    n = len(P)
    # a cuff past where the source's glove begins is the sleeve's cloth, not the glove's
    sleeve = (x.part == build.PIECES.index('upper')) & (x.down > 0.515)
    rgb = x.rgb.copy()
    lum = np.maximum(rgb @ [0.30, 0.55, 0.15], 0.004)
    lum[sleeve] = 0.2
    detail = np.ones(n)
    tint = np.array([MATTER[m][0] for m in KIND])[k]
    gear = np.isin(x.part, [build.PIECES.index(p) for p in GEAR])
    upper = x.part == build.PIECES.index('upper')
    for name, i in KIND.items():
        of = np.flatnonzero((k == i) & ~gear)
        if not len(of):
            continue
        l = np.log(np.maximum(lum[of], 0.012))
        about = _about(P[of], l, name, x.part[of] >= build.PIECES.index('skirtR'))
        mean = np.median(l)
        stain = {'coat': 0.93, 'wool': 0.85, 'felt': 0.9, 'scarf': 0.5, 'skin': 0.10, 'hair': 0.5, 'boot': 0.7, 'belt': 0.95, 'brass': 0.2}.get(name, 0.8)
        d = l - about + (1 - stain) * (about - mean)
        if name == 'felt':
            d = np.minimum(d, 0.22)  # (threads of light the source has along its islands' edges)
        d = d * MATTER[name][1]
        if name == 'coat':  # the folds of his sleeves and his chest are his form's to show: drawn as hard as the Studio drew them they read as stripes
            d = np.where(upper[of], np.clip(0.55 * d, -0.50, 0.24), np.clip(0.55 * d, -0.70, 0.16))
        detail[of] = np.exp(np.clip(d, -1.1, {'belt': 0.34, 'scarf': 0.36}.get(name, 0.75)))
    col = tint * detail[:, None]
    # his buttons: a rim, a worn dome, and the shadow they throw on the cloth
    on = (x.button < 1) & ~gear
    col[on] = np.array(MATTER['brass'][0]) * (1.10 - 0.62 * ramp(0.55, 1.0, x.button) - 0.18 * ramp(0.42, 0.2, x.button))[on][:, None]
    col *= 1 - (0.45 * (x.button >= 1) * ramp(1.35, 1.0, x.button))[:, None]
    bar = x.bar > 0  # and the buckle's bars, round
    col[bar] = np.array(MATTER['brass'][0]) * (0.42 + 0.62 * x.bar[bar] ** 0.7)[:, None]
    # his face keeps the Studio's own colour, a little warmer and clearer than it came
    face = k == KIND['skin']
    col[face] = np.clip(rgb[face] * 1.12 + 0.012, 0, 1) * [1.03, 0.99, 0.95]
    cloth = np.isin(k, [KIND[c] for c in ('coat', 'wool', 'felt', 'scarf')])
    leather = np.isin(k, [KIND[c] for c in ('belt', 'boot', 'glove', 'band', 'tan', 'case')])
    h, dark, pale = drawn_in(x, k)
    h += 0.0016 * np.sqrt(x.bar)
    share, over, much, h2, dark2, pale2 = worked(x, k)
    col[gear] = (col * share[:, None] * (1 - much[:, None]) + over * much[:, None])[gear]
    h, dark, pale = np.where(gear, h2, h), np.where(gear, np.clip(dark2, 0, 1), dark), np.where(gear, pale2, pale)
    coat = k == KIND['coat']
    # wear: pale where an edge rubs, dark where a fold lies in
    out_, in_ = np.clip(x.bump / 0.0010, 0, 1), np.clip(-x.bump / 0.0010, 0, 1)
    up = x.nrm[:, 1]
    grime = fbm(P, 0.16, 1)
    fine = (fbm(P, 0.012, 5, 3) - 0.5) * np.where(x.part >= build.PIECES.index('skirtR'), 0.6, 1)
    f = np.ones(n)
    f *= 1 + 0.34 * out_ * (cloth | leather) * np.where(upper & (k == KIND['coat']), 0.6, 1) - np.where(upper & (k == KIND['coat']), 0.22, 0.42) * in_
    f *= 0.60 + 0.40 * np.clip(x.ao * 1.15, 0, 1)
    f *= 1 + np.where(cloth, 0.20, 0.10) * np.clip(up, -0.6, 1) * np.where(P[:, 1] > 0.7, 1, 0.4)
    f *= 1 + np.where(cloth | leather, 0.26 * (grime - 0.5) + 0.22 * fine, 0)
    col = col * f[:, None]
    # dust on what faces the sky, sun-bleached on the shoulders and the crown
    dust = np.clip(up - 0.45, 0, 1) * 1.2 * (P[:, 1] > 1.36) * np.isin(k, [KIND['coat'], KIND['felt']]) * (0.6 + 0.8 * grime) * np.where(k == KIND['felt'], 0.4, 1)
    col = col * (1 - 0.34 * dust[:, None]) + np.array([0.42, 0.40, 0.36]) * 0.34 * dust[:, None]
    # mud and wet at the hem, on the trousers' ends and the boots
    y = P[:, 1]
    splash = np.clip(ramp(0.64, 0.44, y) * np.isin(x.part, [build.PIECES.index(p) for p in ('skirtR', 'skirtL', 'hemR', 'hemL')]) * (0.35 + 1.3 * (fbm(P, 0.05, 9) - 0.32)), 0, 0.75)
    splash = np.maximum(splash, np.clip(ramp(0.17, 0.0, y) * (0.4 + 1.2 * (fbm(P, 0.03, 11) - 0.35)), 0, 0.7) * np.isin(k, [KIND['boot'], KIND['sole'], KIND['lace']]))
    splash = np.maximum(splash, np.clip(ramp(0.52, 0.34, y) * (0.25 + 1.2 * (fbm(P, 0.05, 13) - 0.4)), 0, 0.5) * (k == KIND['wool']))
    col = col * (1 - splash[:, None]) + np.array([0.205, 0.158, 0.108]) * (0.75 + 0.5 * grime[:, None]) * splash[:, None]
    # the seams and the stitches
    col = col * (1 - 0.62 * dark[:, None])
    col = col * (1 - 0.5 * pale[:, None]) + np.array([0.52, 0.47, 0.37]) * 0.5 * pale[:, None]
    # where a cloth is only ever seen in shadow
    inside = (x.part == build.PIECES.index('upper')) & ((x.nrm * (P - [0, 0, 0])).sum(1) < -9)
    col[inside] *= 0.5
    return SimpleNamespace(col=col, k=k, h=h, dark=dark, detail=detail, fine=fine, cloth=cloth, leather=leather, out_=out_, in_=in_, splash=splash, dust=dust)


def paint(lod, out, size):
    import paint as creature
    keep = os.path.join(out, 'texels.pkl')
    import pickle
    if os.path.exists(keep) and os.path.getmtime(keep) > os.path.getmtime(os.path.join(out, 'mesh.npz')):
        x = pickle.load(open(keep, 'rb'))
    else:
        x = Texels(lod, size)
        pickle.dump(x, open(keep, 'wb'))
    P, n = x.pos, len(x.pos)
    c = coloured(x)
    k, col = c.k, c.col
    # the sheen
    gloss = np.array([MATTER[m][2] for m in KIND])[k]
    gloss = gloss * np.clip(1 + 0.5 * c.out_ - 0.6 * c.in_ + 0.9 * (fbm(P, 0.04, 21) - 0.5), 0.2, 1.7) * (1 - 0.75 * c.splash) * (1 - 0.6 * c.dust)
    oiled = np.clip(1.15 - 0.9 * np.log(np.maximum(c.detail, 0.2)), 0.45, 1.5)  # (his coat is oiled leather: where it is rubbed pale the oil is gone)
    gloss = np.where(k == KIND['coat'], gloss * oiled, gloss)
    wet = np.clip(c.splash * 1.4 - 0.5, 0, 1)
    gloss = np.clip(gloss + 0.25 * wet, 0, 1)
    # the form: the source's, the grain of the cloth pressed in by its drawing, and what was drawn in
    grain = np.array([MATTER[m][3] for m in KIND])[k]
    height = c.h + grain * np.clip(np.log(np.maximum(c.detail, 0.2)) * 1.6, -1.2, 1.2) + np.where(c.leather, 0.00025, 0.00016) * (c.cloth | c.leather) * c.fine * 2
    nrm = x.sloped(x.nrm, height)
    cav = np.clip(0.55 + 0.45 * x.ao - 0.45 * c.in_ - 0.35 * c.dark, 0, 1)
    glow = np.zeros((size, size))
    page, _ = creature.pad_islands(x.page(np.clip(col, 0, 1)), glow, x.mask, rounds=8)
    form, _ = creature.pad_islands(x.page(nrm), glow, x.mask, rounds=8)
    sheen, _ = creature.pad_islands(x.page(np.stack([gloss, cav, np.zeros(n)], 1)), glow, x.mask, rounds=8)
    pal, idx = palette(x, page, k)
    np.savez_compressed(os.path.join(out, 'pages.npz'), palette=pal, texels=idx, normal=octa(form), sheen=np.clip(np.round(sheen[..., :2] * 255), 0, 255).astype(np.uint8), rgb=np.clip(page * 255, 0, 255).astype(np.uint8), form=form.astype(np.float32))
    from PIL import Image
    Image.fromarray(np.clip(page * 255 * 1.0, 0, 255).astype(np.uint8)).save(os.path.join(out, 'page.png'))
    Image.fromarray(np.clip((form * 0.5 + 0.5) * 255, 0, 255).astype(np.uint8)).save(os.path.join(out, 'form.png'))
    Image.fromarray(np.clip(np.repeat(sheen[..., :1], 3, 2) * 255, 0, 255).astype(np.uint8)).save(os.path.join(out, 'sheen.png'))
    print('used', round(x.mask.mean(), 3), {m: int((k == i).sum()) for m, i in KIND.items()})


ENTRIES = {'coat': 50, 'skin': 34, 'felt': 20, 'scarf': 18, 'wool': 16, 'boot': 16, 'glove': 14, 'lining': 8, 'belt': 13, 'brass': 11, 'hair': 8, 'sole': 4, 'lace': 5, 'neck': 4, 'band': 3, 'dark': 1, 'tan': 18, 'case': 10, 'iron': 3}  # (256)


def palette(x, page, k):
    """The page in 256 colours, each cloth with entries of its own (its texels' colours gathered about their nearest means), so none borrows another's hue."""
    from scipy.cluster.vq import kmeans2, vq
    from scipy.ndimage import distance_transform_edt
    pal, idx = [], np.zeros((x.size, x.size), int)
    flat = page[x.at]
    mine = np.zeros(len(flat), int)
    means = {}
    for name, count in ENTRIES.items():
        of = np.flatnonzero(k == KIND[name])
        if not len(of):
            continue
        c = np.sqrt(np.clip(flat[of], 0, 1))
        some = c[:: max(1, len(c) // 9000)]
        centre, _ = kmeans2(some, min(count, len(some)), minit='++', seed=7, iter=14)
        means[name] = (len(pal), centre)
        mine[of] = len(pal) + vq(c, centre)[0]
        pal += list(centre ** 2)
    idx[x.at] = mine
    # past an island's edge, the nearest texel's own
    near = distance_transform_edt(~x.mask, return_distances=False, return_indices=True)
    idx = idx[near[0], near[1]]
    pal = np.clip(np.round(np.array(pal) * 255), 0, 255).astype(np.uint8)
    return np.concatenate([pal, np.zeros((len(pal), 1), np.uint8)], 1), idx.astype(np.uint8)


def octa(n):
    """Unit normals as two bytes, folded on an octahedron (src/render/shaders/playerShade.ts opens them)."""
    n = n / np.maximum(np.abs(n).sum(-1, keepdims=True), 1e-9)
    xy = n[..., :2]
    fold = (1 - np.abs(xy[..., ::-1])) * np.where(xy >= 0, 1, -1)
    xy = np.where(n[..., 2:] < 0, fold, xy)
    return np.clip(np.round((xy * 0.5 + 0.5) * 255), 0, 255).astype(np.uint8)
