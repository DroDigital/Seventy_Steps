"""
The draft horse's harness (docs/MOUNTS.md), of the pattern a one-horse wagon took about 1900: a collar with hames and brass balls, a
saddle with its terrets, the back band and its tugs for the shafts, girths, a back strap to the crupper, breeching with its hip
straps, traces to the swingletree and a blinkered bridle. Every strap is laid on the body's own skin and takes its bones from it.
The horse's frame: +y up, +z ahead, +x its left, metres.
"""
import numpy as np
import bpy  # noqa: F401 (mathutils comes with it)
from mathutils import Vector
from mathutils.bvhtree import BVHTree

LEATHER, COLLAR, BRASS, IRON, PAD, ROPE = range(6)  # what a piece is made of (the page is painted by it)
ROUND, FLAT, BOARD, SAWN = range(4)  # what a piece's edges are: none, a strap's or a bar's, a board's, a board's sawn end
SHAFT = np.array([.47, 1.30, .06])  # where a shaft lies in its tug: the wagon's run through here (src/render/mountWagon.ts)
BIT = np.array([.082, 1.735, 1.315])


def unit(v):
    v = np.asarray(v, float)
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


class Tack:
    def __init__(self, points, tris, bare, names):
        """`bare`: which of the body's triangles are skin; the straps lie under the mane and the tail."""
        self.names = names
        tree = lambda which: BVHTree.FromPolygons([Vector(p) for p in points], [tuple(int(i) for i in t) for t in which])  # noqa: E731
        self.skin, self.whole = tree(tris[bare]), tree(tris)
        self.P, self.T, self.U, self.kind, self.bone = [], [], [], [], []
        self.E = []  # for each point: metres across its piece from the middle, half the piece's width there, what its edges are (ROUND...), the piece's length
        self.count = 0
        self.marks = []  # (name, bone, place): where the game hangs a rein, a trace, a shaft

    # -- the skin -------------------------------------------------------------------------------------------------------------------
    # (the sculpt has no skin under its hair: there the hair's own surface stands for it, a strap's depth in)
    UNDER = .026

    def near(self, p):
        q, n, _, far = self.skin.find_nearest(Vector(p))
        q2, n2, _, far2 = self.whole.find_nearest(Vector(p))
        if far > far2 + .045:
            return np.array(q2) - np.array(n2) * self.UNDER, np.array(n2)
        return np.array(q), np.array(n)

    def hit(self, frm, toward):
        d = unit(toward)
        q, n, _, far = self.skin.ray_cast(Vector(frm), Vector(d))
        q2, n2, _, far2 = self.whole.ray_cast(Vector(frm), Vector(d))
        if q2 is None:
            return None
        if q is None or far > far2 + .10:
            return np.array(q2) + d * self.UNDER, np.array(n2)
        return np.array(q), np.array(n)

    def around(self, centre, up, side, degrees, reach=.9):
        """Places on the skin round `centre` in the plane of `up` and `side`: 0 degrees is up, 90 toward `side`."""
        out = []
        for a in np.radians(degrees):
            d = np.asarray(up) * np.cos(a) + np.asarray(side) * np.sin(a)
            h = self.hit(np.asarray(centre) + d * reach, -d)
            out.append(h[0] if h else np.asarray(centre) + d * .3)
        return np.array(out)

    # -- the pieces -----------------------------------------------------------------------------------------------------------------
    def add(self, p, t, uv, kind, bone=None, edge=None):
        self.P.append(np.asarray(p, float))
        self.E.append(np.zeros((len(p), 4)) if edge is None else np.asarray(edge, float))
        self.T.append(np.asarray(t, int) + self.count)
        self.U.append(np.asarray(uv, float))
        self.kind += [kind] * len(p)
        self.bone += [bone] * len(p)
        self.count += len(p)

    def sweep(self, line, normals, profile, kind, closed=False, bone=None, scale=None):
        """`profile` [(across, out)] carried along `line`; its first point is met again at its end unless it is open."""
        line, normals = np.asarray(line, float), unit(normals)
        n, m = len(line), len(profile)
        ahead = np.roll(line, -1, 0) - np.roll(line, 1, 0) if closed else np.gradient(line, axis=0)
        ahead = unit(ahead)
        normals = unit(normals - (normals * ahead).sum(1, keepdims=True) * ahead)
        across = np.cross(ahead, normals)
        length = np.r_[0, np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))]
        p, uv, edge = [], [], []
        rows = n + (1 if closed else 0)
        wide, deep = np.abs(np.array(profile)[:, 0]).max(), np.ptp(np.array(profile)[:, 1])
        total = length[-1] + (np.linalg.norm(line[0] - line[-1]) if closed else 0)
        for i in range(rows):
            k = i % n
            f = 1 if scale is None else scale[k]
            for j, (a, o) in enumerate(profile):
                p.append(line[k] + across[k] * a * f + normals[k] * o * f)
                uv.append((total if i == n else length[k], j / (m - 1)))
                edge.append((a * f, wide * f, FLAT if wide > deep else ROUND, total))
        x, y = np.array(profile, float).T
        round_ = (x * np.roll(y, -1) - np.roll(x, -1) * y).sum() >= 0  # (which way about the profile is told: a strap's was told the other way from a rod's, and lay inside out until 2026-12-27)
        t = []
        for i in range(rows - 1):
            for j in range(m - 1):
                a, b, c, d = i * m + j, i * m + j + 1, (i + 1) * m + j, (i + 1) * m + j + 1
                t += [(a, c, b), (b, c, d)] if round_ else [(a, b, c), (b, d, c)]
        self.add(p, t, uv, kind, bone, edge=edge)

    def strap(self, guide, width, thick=.009, lift=.004, kind=LEATHER, closed=False, step=.045, bone=None, lay=True, free=None):
        """A strap along `guide`, laid on the skin (`lay`), its two edges lying on it as its middle does. `free`: a guide point's own
        distance off the skin, where the strap leaves it (a tug, a breeching's end)."""
        g = np.asarray(guide, float)
        if closed:
            g = np.vstack([g, g[:1]])
        d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(g, axis=0), axis=1))]
        count = max(3, int(np.ceil(d[-1] / step)) + 1)
        s = np.linspace(0, d[-1], count)
        line = _spline(d, g, s, closed)
        off = np.zeros(count) if free is None else np.interp(s, d, free)
        pts, nrm = [], []
        for p, o in zip(line, off):
            q, n = self.near(p)
            if lay and o < .5:
                pts.append(q + n * (lift + o) if o == 0 else q + n * lift + (p - q) * min(1, o * 20))
                nrm.append(n)
            else:
                pts.append(p)
                nrm.append(unit(p - q) if np.linalg.norm(p - q) > 1e-4 else n)
        pts, nrm = np.array(pts), np.array(nrm)
        if closed:
            pts, nrm = pts[:-1], nrm[:-1]
        for _ in range(2):  # the skin's facets are not the strap's
            inner = slice(None) if closed else slice(1, -1)
            pp, nn = (np.roll(pts, 1, 0) + np.roll(pts, -1, 0)) / 2, (np.roll(nrm, 1, 0) + np.roll(nrm, -1, 0)) / 2
            pts[inner], nrm[inner] = (.6 * pts + .4 * pp)[inner], unit(.5 * nrm + .5 * nn)[inner]
        if lay:
            for i in range(len(pts)):  # not under it
                if off[i] > 0:
                    continue
                q, n = self.near(pts[i])
                sunk = lift - (pts[i] - q) @ n
                if sunk > 0:
                    pts[i] += n * sunk
        w = width / 2
        profile = [(-w, -.006), (-w, thick * .55), (-w * .78, thick), (w * .78, thick), (w, thick * .55), (w, -.006)]
        self.sweep(pts, nrm, profile, kind, closed, bone)
        return pts, nrm

    def rod(self, line, radius, kind, bone, sides=8, closed=False, scale=None, caps=True):
        line = np.asarray(line, float)
        ahead = unit(np.gradient(line, axis=0))
        ref = np.array([1.0, 0, 0]) if abs(ahead[0][0]) < .7 else np.array([0, 1.0, 0])
        normals = np.array([np.cross(np.cross(a, ref), a) for a in ahead])
        a = np.linspace(0, 2 * np.pi, sides + 1)
        self.sweep(line, normals, [(radius * np.cos(x), radius * np.sin(x)) for x in a], kind, closed, bone, scale)
        if caps and not closed:
            for end, way in ((0, -1), (-1, 1)):
                self.ball(line[end], radius * (1 if scale is None else scale[end]) * 1.0, kind, bone, rings=3, sides=sides)

    def ball(self, at, radius, kind, bone, rings=6, sides=10, squash=(1, 1, 1)):
        p, uv, t = [], [], []
        for i in range(rings + 1):
            f = np.pi * i / rings
            for j in range(sides + 1):
                a = 2 * np.pi * j / sides
                p.append(np.asarray(at) + radius * np.array([np.sin(f) * np.cos(a), np.cos(f), np.sin(f) * np.sin(a)]) * squash)
                uv.append((j / sides * radius * 6, i / rings))
        for i in range(rings):
            for j in range(sides):
                a, b, c, d = i * (sides + 1) + j, i * (sides + 1) + j + 1, (i + 1) * (sides + 1) + j, (i + 1) * (sides + 1) + j + 1
                t += [(a, b, c), (b, d, c)]
        self.add(p, t, uv, kind, bone)

    def ring(self, at, normal, radius, wire, kind, bone, around=14, sides=6):
        n = unit(normal)
        u = unit(np.cross(n, [0, 1, 0] if abs(n[1]) < .9 else [1, 0, 0]))
        v = np.cross(n, u)
        a = np.linspace(0, 2 * np.pi, around, endpoint=False)
        line = np.asarray(at) + radius * (np.cos(a)[:, None] * u + np.sin(a)[:, None] * v)
        out = unit(line - np.asarray(at))
        c = np.linspace(0, 2 * np.pi, sides + 1)
        self.sweep(line, out, [(wire * np.cos(x), wire * np.sin(x)) for x in c], kind, True, bone)

    def plate(self, corners, normal, thick, kind, bone):
        """A stiff flat piece: `corners` in order round it, bevelled at its rim."""
        c, n = np.asarray(corners, float), unit(normal)
        mid = c.mean(0)
        inner = mid + (c - mid) * .88
        k = len(c)
        rows = [c - n * thick / 2, c + n * thick / 4, inner + n * thick / 2]
        back = [c - n * thick / 2, inner - n * thick * .7]
        flat = unit(c[1] - c[0])
        other = np.cross(n, flat)
        for ring_, sign in ((rows, 1), (back, -1)):
            p = np.vstack(ring_ + [ring_[-1].mean(0, keepdims=True)])
            uv = np.stack([(p - mid) @ flat + .2, .5 + (p - mid) @ other * 3], 1)
            across = (p - mid) @ other
            edge = np.stack([across, np.full(len(p), np.abs(across).max()), np.full(len(p), ROUND), np.full(len(p), np.ptp((p - mid) @ flat))], 1)
            t = []
            for r in range(len(ring_) - 1):
                for i in range(k):
                    a, b = r * k + i, r * k + (i + 1) % k
                    t += [(a, b, a + k), (b, b + k, a + k)]
            last = (len(ring_) - 1) * k
            t += [(last + i, last + (i + 1) % k, len(p) - 1) for i in range(k)]
            t = np.array(t)
            f = np.cross(p[t[:, 1]] - p[t[:, 0]], p[t[:, 2]] - p[t[:, 0]]).sum(0)
            self.add(p, t if f @ n * sign > 0 else t[:, ::-1], uv, kind, bone, edge=edge)

    def buckle(self, at, normal, along, size, bone, kind=BRASS):
        n, a = unit(normal), unit(along)
        b = np.cross(n, a)
        s = size / 2
        c = np.asarray(at) + n * .008
        line = [c + a * s * x + b * s * y for x, y in ((-1, -1), (0, -1.1), (1, -1), (1.1, 0), (1, 1), (0, 1.1), (-1, 1), (-1.1, 0))]
        out = unit(np.array(line) - c)
        t = np.linspace(0, 2 * np.pi, 5)
        self.sweep(line, out, [(.004 * np.cos(x), .004 * np.sin(x)) for x in t], kind, True, bone)

    def done(self):
        piece = np.repeat(np.arange(len(self.P)), [len(p) for p in self.P])
        return np.concatenate(self.P), np.concatenate(self.T), np.concatenate(self.U), np.array(self.kind), self.bone, np.concatenate(self.E), piece


def _spline(d, g, s, closed):
    from scipy.interpolate import CubicSpline, PchipInterpolator
    if closed:
        return CubicSpline(d, g, bc_type='periodic')(s)
    if len(g) == 2:
        return g[0] + (g[1] - g[0]) * (s / d[-1])[:, None]
    return PchipInterpolator(d, g)(s)


def harness(points, tris, hair, names):
    t = Tack(points, tris, hair[tris].mean(1) < .45, names)
    up, left = np.array([0, 1.0, 0]), np.array([1.0, 0, 0])
    m = np.array([-1.0, 1, 1])

    # -- the collar: a stuffed ring lying at the root of the neck, on the shoulders
    top, foot = np.array([0, 1.875, .43]), np.array([0, 1.265, .805])
    centre, cup = (top + foot) / 2, unit(top - foot)
    ring_at = np.arange(0, 360, 10)
    skin = t.around(centre, cup, left, ring_at)
    fwd = np.cross(left, cup)
    rel = skin - centre
    # it is stiffer than the skin: an even egg, narrow at the top, never inside the body
    a = np.radians(ring_at)
    r = np.linalg.norm(rel, axis=1)
    # it is stiffer than the skin: an egg, narrow above, that gives a little toward the shoulders and never lies far off the neck
    half = np.linalg.norm(top - foot) / 2
    wide = np.median(r[(ring_at > 75) & (ring_at < 115)])
    egg = 1 / np.sqrt((np.cos(a) / half) ** 2 + (np.sin(a) / (wide * (1.0 - .10 * np.cos(a)))) ** 2)
    r = np.clip(r, egg - .012, egg + .022)
    for _ in range(6):
        r = .5 * r + .25 * (np.roll(r, 1) + np.roll(r, -1))
    body = 1 + .16 * (.5 - .5 * np.cos(a))  # stouter toward the breast
    way = np.cos(a)[:, None] * cup + np.sin(a)[:, None] * left
    line = centre + way * (r + .028)[:, None]
    c = np.linspace(-.5 * np.pi, 1.5 * np.pi, 13)
    t.sweep(line, way, [(.075 * np.cos(x), .038 * np.sin(x) + (.012 if np.sin(x) > 0 else 0)) for x in c], COLLAR, True, 'chest', scale=body)
    rim = centre + way * (r + .062)[:, None] - fwd * (.060 * body)[:, None]
    t.sweep(rim, unit(way - .6 * fwd), [(.020 * np.cos(x), .020 * np.sin(x)) for x in np.linspace(0, 2 * np.pi, 8)], COLLAR, True, 'chest')  # its forward roll
    # -- the hames: two bent bars in the collar's groove, brass balls above, strapped top and bottom
    for s in (1, -1):
        flip = np.array([s, 1, 1])
        k = np.radians(np.linspace(166, 17, 17))
        rr = np.interp(np.degrees(k), ring_at, r)
        stem = centre + (np.cos(k)[:, None] * cup + np.sin(k)[:, None] * left) * (rr + .083)[:, None] + fwd * .006
        tip = stem[-1]
        stem = np.vstack([stem, tip + cup * .07 + left * .012, tip + cup * .13 + left * .035]) * flip
        size = np.interp(np.linspace(0, 1, len(stem)), [0, .2, .75, 1], [.75, 1.1, 1, .7])
        t.rod(stem, .0165, IRON, 'chest', sides=8, scale=size)
        t.ball(stem[-1] + np.array([.004 * s, .02, 0]), .030, BRASS, 'chest', rings=8, sides=12)
        t.ball(stem[-1] + np.array([.0, -.012, 0]), .017, BRASS, 'chest', rings=5, sides=10, squash=(1, .5, 1))
        for j in (3, 8, 13):  # clips
            t.rod([stem[j] - (stem[j + 1] - stem[j]) * .3, stem[j] + (stem[j + 1] - stem[j]) * .3], .0215, BRASS, 'chest', sides=8, caps=False)
        out = unit(stem[12] - centre)
        side = 'L' if s > 0 else 'R'
        t.marks.append(('hame' + side, 'chest', stem[12] + out * .045))
        t.ring(stem[12] + out * .045, fwd + .25 * out, .029, .0052, BRASS, 'chest')  # the terret the rein runs through
        t.rod([stem[12], stem[12] + out * .02], .009, BRASS, 'chest', sides=6, caps=False)
        hook = stem[6] + unit(stem[6] - centre) * .024
        t.ball(hook, .026, BRASS, 'chest', rings=6, sides=10)
        # -- the trace: from the hame to the swingletree behind, past the thigh
        start = hook - fwd * .02
        end = np.array([.40 * s, .66, -1.45])
        mid = [start, np.array([.415 * s, 1.24, .22]), np.array([.425 * s, 1.16, -.05]), np.array([.435 * s, .93, -.72]), end]
        d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(mid, axis=0), axis=1))]
        tt = np.linspace(0, d[-1], 26)
        tl = _spline(d, np.array(mid), tt, False)
        nn = np.tile(np.array([s, .05, 0]), (len(tl), 1))
        w, h = .026, .007
        t.sweep(tl, nn, [(-w, -h), (-w, h * .5), (-w * .8, h), (w * .8, h), (w, h * .5), (w, -h), (-w, -h)], LEATHER, False, 'trace' + ('L' if s > 0 else 'R'))
        t.ring(end + [0, 0, -.03], [1, 0, 0], .03, .006, IRON, 'trace' + ('L' if s > 0 else 'R'))
    t.strap([line[1] + way[1] * .055, line[0] + way[0] * .062, line[-1] + way[-1] * .055], .03, .008, kind=LEATHER, bone='chest', lay=False, step=.03)
    low = 18
    t.strap([line[low - 2] + way[low - 2] * .075, line[low] + way[low] * .082, line[low + 2] + way[low + 2] * .075], .03, .008, kind=LEATHER, bone='chest', lay=False, step=.03)

    # -- the saddle: two stuffed panels under a bridge, and its terrets
    c0 = np.array([0, 1.36, .10])
    arch = t.around(c0, up, left, np.arange(-62, 63, 6.2))
    pad = [q + unit(q - c0) * .010 for q in arch]
    pn = [unit(q - c0) for q in arch]
    x = np.linspace(-1, 1, 9)
    lean = np.interp(np.abs(np.arange(-62, 63, 6.2)), [0, 20, 62], [1.0, 1.0, .62])
    t.sweep(pad, pn, [(-.095, -.02)] + [(.095 * v, .030 * (1 - v ** 4)) for v in x] + [(.095, -.02)], PAD, False, None, scale=lean)
    bridge = [q + unit(q - c0) * .036 for q in arch[3:-3]]
    t.sweep(bridge, pn[3:-3], [(-.036, -.004), (-.036, .010), (-.026, .016), (.026, .016), (.036, .010), (.036, -.004)], LEATHER, False, None)
    for s in (1, -1):
        q = arch[10 + s * 3]
        n = unit(q - c0)
        t.rod([q + n * .035, q + n * .07], .009, BRASS, 'trunk', sides=8, caps=False)
        t.ring(q + n * .098, [0, 0, 1], .029, .0055, BRASS, 'trunk')
        t.marks.append(('saddle' + ('L' if s > 0 else 'R'), 'trunk', q + n * .098))
        for g in (-.022, .022):
            t.ball(arch[10 + s * 5] + pn[10 + s * 5] * .052 + np.array([0, 0, g]), .011, BRASS, 'trunk', rings=4, sides=8, squash=(1, .6, 1))
    t.ball(arch[10] + up * .062, .017, BRASS, 'trunk', rings=6, sides=10)
    # -- the back band, from the saddle to the tugs the shafts lie in, and the girths under
    for s in (1, -1):
        band = arch[10 + s * 8]
        tug = SHAFT * [s, 1, 1]
        drop = [band + pn[10 + s * 8] * .035, band + (tug - band) * .45 + np.array([.05 * s, .02, 0]), tug + np.array([.012 * s, .075, 0])]
        d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(drop, axis=0), axis=1))]
        ll = _spline(d, np.array(drop), np.linspace(0, d[-1], 8), False)
        t.sweep(ll, np.tile([s * 1.0, .4, 0], (8, 1)), [(-.022, -.006), (-.022, .004), (-.016, .007), (.016, .007), (.022, .004), (.022, -.006), (-.022, -.006)], LEATHER, False, 'trunk')
        t.buckle(ll[4] + np.array([.004 * s, 0, 0]), [s, .4, 0], [0, 1, 0], .05, 'trunk')
        loop = np.radians(np.arange(0, 360, 24))
        lp = tug + np.stack([.052 * np.sin(loop), .060 * np.cos(loop), 0 * loop], 1)
        t.sweep(lp, unit(lp - tug), [(-.030, -.006), (-.030, .006), (.030, .006), (.030, -.006), (-.030, -.006)], LEATHER, True, 'trunk')
        belly = t.around(np.array([0, 1.30, .09]), up, left * s, [112, 124, 138, 152, 166, 180])
        guide = np.vstack([[tug - [0, .062, 0]], [(tug - [0, .062, 0]) * .5 + belly[0] * .5 + [.02 * s, 0, 0]], belly])
        t.strap(guide, .034, .008, free=[1, .6, 0, 0, 0, 0, 0, 0])
    girth = t.around(np.array([0, 1.30, .165]), up, left, [50, 64, 78, 92, 106, 120, 134, 148, 162, 176, 184, 198, 212, 226, 240, 254, 268, 282, 296, 310])
    t.strap(girth, .062, .010)
    for s in (1, -1):
        q, n = t.near(girth[4] if s > 0 else girth[-5])
        t.buckle(q, n, [0, 1, 0], .075, 'trunk')
    # -- the back strap along the spine to the crupper about the dock
    spine = [t.hit([0, 2.6, z], [0, -1, 0])[0] for z in np.linspace(.02, -.90, 12)]
    t.strap(spine, .036, .009)
    dock = np.array([0, 1.655, -1.005])
    loop = np.radians(np.arange(-150, 151, 25))
    crup = dock + np.stack([.062 * np.sin(loop), .055 * np.cos(loop) - .03, -.02 - .04 * np.cos(loop + np.pi) * 0 + .03 * np.cos(loop)], 1)
    t.rod(np.vstack([[spine[-1] + [.0, .008, 0]], crup[6:7]]), .013, LEATHER, 'pelvis', sides=6)
    t.rod(crup, .013, LEATHER, 'tail1', sides=7)
    # -- breeching: the broad band behind the thighs a horse holds the load back with
    seat = []
    for z, yy, sx in ((-.34, 1.265, 1), (-.50, 1.262, 1), (-.66, 1.255, 1), (-.82, 1.245, 1), (-.95, 1.238, 1)):
        h = t.hit([.9 * sx, yy, z], [-1, 0, 0])
        seat.append(h[0])
    rear = [t.hit([x_, 1.232, -1.6], [0, 0, 1])[0] for x_ in (.22, .11)]
    half = seat + rear
    gap = [np.array([0, 1.232, min(q[2] for q in rear) - .006])]
    around_ = np.array(half + gap + [q * m for q in half[::-1]])
    lift = [0] * len(half) + [.5] + [0] * len(half)
    pts, nrm = t.strap(around_, .070, .013, free=lift)
    t.strap(pts[1:-1] + nrm[1:-1] * .013, .034, .006, lay=False)
    for s in (1, -1):
        flip = np.array([s, 1, 1])
        for z_top, z_low in ((-.54, -.46), (-.66, -.80)):
            path = [t.hit([0.02, 2.6, z_top], [0, -1, 0])[0]]
            for f in np.linspace(.15, 1, 7):
                yy = 1.74 + (1.29 - 1.74) * f
                h = t.hit([.95, yy, z_top + (z_low - z_top) * f], [-1, 0, 0])
                path.append(h[0])
            path = np.array(path) * flip
            t.strap(path, .026, .008)
            q, n = t.near(path[5])
            t.buckle(q, n, path[6] - path[4], .042, None)
        ringat = seat[0] * flip + np.array([.022 * s, 0, .035])
        t.ring(ringat, [1, 0, 0], .034, .0065, BRASS, 'pelvis')
        hold = [ringat + [0.0, 0, .034], ringat + np.array([.035 * s, -.005, .17]), SHAFT * flip + np.array([.0, -.03, -.16])]
        d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(hold, axis=0), axis=1))]
        hl = _spline(d, np.array(hold), np.linspace(0, d[-1], 9), False)
        t.sweep(hl, np.tile([s * 1.0, 0, 0], (9, 1)), [(-.016, -.004), (-.016, .003), (.016, .003), (.016, -.004), (-.016, -.004)], LEATHER, False, 'trunk')
    # -- the bridle
    poll, throat = np.array([0, 2.26, 1.005]), np.array([0, 1.86, 1.06])
    mid = (poll + throat) / 2
    crown = t.around(mid, unit(poll - throat), left, np.arange(0, 360, 20))
    t.strap(crown, .024, .008, closed=True, bone='head', step=.035)
    nose, chin = np.array([0, 1.925, 1.345]), np.array([0, 1.765, 1.105])
    mid = (nose + chin) / 2
    band = t.around(mid, unit(nose - chin), left, np.arange(0, 360, 20), reach=.19)
    t.strap(band, .026, .008, closed=True, bone='head', step=.03)
    brow = [t.hit([sx * .5, 2.185, z], [-sx, 0, 0])[0] if abs(sx) == 1 else t.hit([sx * .2, 2.17, 1.9], [0, 0, -1])[0] for sx, z in ((1, 1.075), (1, 1.12), (.42, 0), (.2, 0), (0, 0), (-.2, 0), (-.42, 0), (-1, 1.12), (-1, 1.075))]
    t.strap(brow, .024, .008, bone='head', step=.03)
    face = [t.hit([0, y_, 1.9], [0, 0, -1])[0] for y_ in (2.15, 2.08, 2.0, 1.95)]
    t.strap(face, .018, .007, bone='head', step=.03)
    for s in (1, -1):
        flip = np.array([s, 1, 1])
        cheek = [t.hit([.5, y_, z_], [-1, 0, 0])[0] for y_, z_ in ((2.185, 1.075), (2.08, 1.100), (1.99, 1.145), (1.90, 1.20), (1.82, 1.255))]
        cheek = np.array(cheek + [BIT + [.004, .03, -.012]]) * flip
        t.strap(cheek, .022, .008, bone='head', step=.035, free=[0, 0, 0, 0, 0, 1])
        ros = t.hit([.5 * s, 2.185, 1.075], [-s, 0, 0])
        t.ball(ros[0] + ros[1] * .012, .024, BRASS, 'head', rings=5, sides=12, squash=(.45, 1, 1))
        t.ring(BIT * flip + [.006 * s, 0, 0], [1, 0, .15], .033, .0055, BRASS, 'head', around=18)
        t.ball(BIT * flip, .012, IRON, 'head', rings=4, sides=8)
        # the blinker: a cupped square of stiff leather on the cheekpiece, standing out behind the eye, whose middle is at 1.20: the glow of it is seen before the leather
        q, n = t.hit([.5 * s, 2.035, 1.115], [-s, 0, 0])
        o = q + np.array([.022 * s, 0, 0])  # (clear of the lock that lies on the cheekpiece)
        aim = unit(np.array([.62 * s, 0, 1]))
        h = .066
        rim = [(-.004, -.75), (.016, -1), (.074, -.9), (.092, -.5), (.095, .35), (.078, .85), (.024, 1), (-.004, .8)]
        t.plate([o + aim * a_ + np.array([.006 * s * abs(b_), b_ * h, 0]) + np.array([0, .0, .0]) for a_, b_ in rim], np.cross(aim, up) * -s, .010, LEATHER, 'head')
        t.ball(o + aim * .045 + unit(np.cross(aim, up) * -s) * (.006 if s > 0 else -.006) * s, .018, BRASS, 'head', rings=5, sides=10, squash=(.4, 1, 1))
    t.rod([BIT * [-1, 1, 1], BIT + [-.08, -.004, .012], BIT], .0075, IRON, 'head', sides=6)
    for s, side in ((1, 'L'), (-1, 'R')):
        flip = np.array([s, 1, 1])
        t.marks += [('bit' + side, 'head', BIT * flip + [.012 * s, 0, 0]), ('tug' + side, 'trunk', SHAFT * flip), ('trace' + side, 'trace' + side, np.array([.40 * s, .66, -1.45]))]
    return t.done(), t.marks
