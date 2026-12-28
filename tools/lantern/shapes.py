"""
The pieces the investigator's lantern is put together from (docs/LANTERN.md "The body"): those of the source it keeps, cut and moved, and those made here. A piece is
points with their normals, triangles, a place for each point on a flat sheet (metres, or the source's own page), and, where something is cut into it or wrought on it,
`par`: where on its own surface a point is (skin.py reads it). Everything is in the source's metres, y up from the foot, z ahead, until build.py scales it.
"""
import numpy as np

RAISE = .0116  # how much higher all above the tank stands: the band of glass is that much taller than the source's band of tin was
BAND = (.0139, .0293 + RAISE)  # from the foot ring's upper edge to the shoulder's lower: the glass
FONT = .0440  # the glass's radius at its ends, and how much it swells between
SWELL = .0021
EYE = np.array([.825, 0, .564]) / np.linalg.norm([.825, 0, .564])  # the way the wick's wheel looks
WHEEL = np.array([.0395, .0470 + RAISE, .0232])


class Piece:
    def __init__(self, name, pos, nrm, tris, flat, par=None, src=False, wire=0., group='body', island=0, aux=None):
        n = len(pos)
        self.name, self.group, self.src = name, group, src
        self.pos, self.nrm, self.tris = np.asarray(pos, float), np.asarray(nrm, float), np.asarray(tris, int)
        self.flat = np.asarray(flat, float)
        self.par = np.zeros((n, 2)) if par is None else np.asarray(par, float)
        self.wire = np.broadcast_to(np.asarray(wire, float), (n,)).copy()
        self.island = np.broadcast_to(np.asarray(island), (n,)).copy()
        self.aux = np.zeros(n) if aux is None else np.broadcast_to(np.asarray(aux, float), (n,)).copy()  # a number of its own a point carries for its skin (a tentacle's radius)

    def moved(self, by):
        self.pos = self.pos + np.asarray(by, float)
        return self

    def turned(self, m):
        self.pos, self.nrm = self.pos @ np.asarray(m).T, self.nrm @ np.asarray(m).T
        return self


def joined(name, pieces, group=None):
    """Several of one kind as one piece, each with islands of its own."""
    at = np.cumsum([0] + [len(p.pos) for p in pieces])
    isl, base = [], 0
    for p in pieces:
        isl.append(p.island + base)
        base += int(p.island.max()) + 1
    q = Piece(name, np.concatenate([p.pos for p in pieces]), np.concatenate([p.nrm for p in pieces]), np.concatenate([p.tris + a for p, a in zip(pieces, at)]),
              np.concatenate([p.flat for p in pieces]), np.concatenate([p.par for p in pieces]), pieces[0].src, 0., group or pieces[0].group, np.concatenate(isl), np.concatenate([p.aux for p in pieces]))
    q.wire = np.concatenate([p.wire for p in pieces])
    return q


def about_y(a):
    """A turn by `a` radians from ahead (+z) toward his left (+x)."""
    c, s = np.cos(a), np.sin(a)
    return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])


def kept(name, source, wire=0., where=None, group='body'):
    """A piece of the source, or those of its triangles whose three corners `where` keeps."""
    p, n, uv, t = source[name]
    if where is not None:
        ok = where(p)
        t = t[ok[t].all(1)]
    used, local = np.unique(t, return_inverse=True)
    local = local.reshape(-1, 3)
    n = n[used] / np.maximum(np.linalg.norm(n[used], axis=1, keepdims=True), 1e-9)
    q = Piece(name, p[used], n, local, uv[used], src=True, wire=wire, group=group)
    q.par = np.stack([np.arctan2(q.pos[:, 0], q.pos[:, 2]), q.pos[:, 1]], 1)
    return q


def turned(name, profile, n=64, crease=38., group='body', wire=0., lean=.0):
    """What is turned on a lathe: `profile` its (radius, height)s, up the outside and in over the top; a bend sharper than `crease` degrees is an edge."""
    q = np.asarray(profile, float)
    d = np.diff(q, axis=0)
    keep = np.r_[True, np.linalg.norm(d, axis=1) > 1e-9]
    q = q[keep]
    d = np.diff(q, axis=0)
    way = np.stack([d[:, 1], -d[:, 0]], 1) / np.linalg.norm(d, axis=1, keepdims=True)
    runs, start = [], 0
    for i in range(1, len(way)):
        if way[i] @ way[i - 1] < np.cos(np.radians(crease)):
            runs.append((start, i))
            start = i
    runs.append((start, len(way)))
    out = []
    a = np.linspace(-np.pi, np.pi, n + 1)
    ring = np.stack([np.sin(a), np.cos(a)], 1)
    for k, (i, j) in enumerate(runs):
        pts = q[i:j + 1]
        w = way[i:j]
        nn = np.concatenate([w[:1], (w[:-1] + w[1:]), w[-1:]])
        nn /= np.linalg.norm(nn, axis=1, keepdims=True)
        m = len(pts)
        pos = np.stack([pts[:, None, 0] * ring[None, :, 0], np.broadcast_to(pts[:, None, 1], (m, n + 1)), pts[:, None, 0] * ring[None, :, 1]], 2)
        nrm = np.stack([nn[:, None, 0] * ring[None, :, 0], np.broadcast_to(nn[:, None, 1], (m, n + 1)), nn[:, None, 0] * ring[None, :, 1]], 2)
        along = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]
        flatness = np.abs(np.diff(pts[:, 0])).sum() / max(along[-1], 1e-9)
        if flatness > .8:
            flat = pos[:, :, [0, 2]]
        else:
            flat = np.stack(np.broadcast_arrays(a[None] * pts[:, 0].max(), along[:, None]), 2)
        par = np.stack(np.broadcast_arrays(a[None], pts[:, None, 1]), 2)
        f = []
        for r in range(m - 1):
            for c in range(n):
                v = r * (n + 1) + c
                if pts[r, 0] > 1e-9:
                    f.append((v, v + 1, v + n + 2))
                if pts[r + 1, 0] > 1e-9:
                    f.append((v, v + n + 2, v + n + 1))
        out.append(Piece(name, pos.reshape(-1, 3), nrm.reshape(-1, 3), f, flat.reshape(-1, 2), par.reshape(-1, 2), group=group, wire=wire))
    return joined(name, out, group)


def swept(name, path, radius, n=10, out=None, group='body', wire=0., closed=False, caps=True):
    """A round thing drawn along `path`: `radius` a number or one for each place; `out`: which way is outward at each place (its `par` counts its angle from there)."""
    p = np.asarray(path, float)
    m = len(p)
    r = np.broadcast_to(np.asarray(radius, float), (m,))
    t = np.gradient(p, axis=0) if not closed else (np.roll(p, -1, 0) - np.roll(p, 1, 0))
    t /= np.linalg.norm(t, axis=1, keepdims=True)
    if out is None:
        u = np.cross(t[0], [0, 1, 0])
        if np.linalg.norm(u) < .3:
            u = np.cross(t[0], [1, 0, 0])
        ups = []
        for i in range(m):  # carried along the path, so that nothing twists
            u = u - t[i] * (u @ t[i])
            u /= np.linalg.norm(u)
            ups.append(u)
        up = np.array(ups)
        if closed:  # the turn it has gathered when it comes round is given back along the way
            last = up[-1] - t[0] * (up[-1] @ t[0])
            gap = np.arctan2(np.cross(up[0], last) @ t[0], up[0] @ last)
            for i in range(m):
                a = -gap * i / m
                up[i] = up[i] * np.cos(a) + np.cross(t[i], up[i]) * np.sin(a)
    else:
        up = np.asarray(out, float) - t * (np.asarray(out, float) * t).sum(1, keepdims=True)
        up /= np.linalg.norm(up, axis=1, keepdims=True)
    side = np.cross(t, up)
    a = np.linspace(-np.pi, np.pi, n + 1)
    if closed:
        p, r, up, side, t = (np.concatenate([x, x[:1]]) for x in (p, r, up, side, t))
        m += 1
    along = np.r_[0, np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]
    nrm = up[:, None] * np.cos(a)[None, :, None] + side[:, None] * np.sin(a)[None, :, None]
    pos = p[:, None] + nrm * r[:, None, None]
    slope = np.gradient(r, along)
    nrm = nrm - t[:, None] * slope[:, None, None]
    nrm /= np.linalg.norm(nrm, axis=2, keepdims=True)
    flat = np.stack(np.broadcast_arrays(a[None] * r[:, None], along[:, None]), 2)
    par = np.stack(np.broadcast_arrays(a[None], along[:, None]), 2)
    v = np.arange(m * (n + 1)).reshape(m, n + 1)
    q0, q1, q2, q3 = v[:-1, :-1].ravel(), v[:-1, 1:].ravel(), v[1:, 1:].ravel(), v[1:, :-1].ravel()
    f = np.concatenate([np.stack([q0, q1, q2], 1), np.stack([q0, q2, q3], 1)])
    # (outward: the side runs from up toward t x up, so a quad's corners go round it the right way)
    e = np.cross(pos.reshape(-1, 3)[f[:, 1]] - pos.reshape(-1, 3)[f[:, 0]], pos.reshape(-1, 3)[f[:, 2]] - pos.reshape(-1, 3)[f[:, 0]])
    if (e * nrm.reshape(-1, 3)[f[:, 0]]).sum() < 0:
        f = f[:, ::-1]
    parts = [Piece(name, pos.reshape(-1, 3), nrm.reshape(-1, 3), f, flat.reshape(-1, 2), par.reshape(-1, 2), group=group, wire=wire, aux=np.repeat(r, n + 1))]
    if caps and not closed:
        for i, s in ((0, -1), (m - 1, 1)):
            if r[i] < 3e-4:
                continue
            c = np.concatenate([p[i][None], pos[i, :-1]])
            nn = np.broadcast_to(t[i] * s, c.shape)
            k = np.arange(n)
            g = np.stack([np.zeros(n, int), 1 + k, 1 + (k + 1) % n], 1)
            e = np.cross(c[g[:, 1]] - c[g[:, 0]], c[g[:, 2]] - c[g[:, 0]])
            if (e @ (t[i] * s)).sum() < 0:
                g = g[:, ::-1]
            local = np.concatenate([[[0, 0]], np.stack([np.cos(a[:-1]), np.sin(a[:-1])], 1) * r[i]])
            parts.append(Piece(name, c, nn, g, local, np.stack([np.zeros(n + 1), np.full(n + 1, along[i])], 1), group=group, wire=wire, aux=r[i]))
    return joined(name, parts, group)


# ---- The tank: a foot ring, a band of glass held by eight arms, a shoulder ----------------------------------------------------------------------------------------

def side_of(y):
    """How far from the axis the tank's outside is at a height."""
    y = np.asarray(y, float)
    foot = np.interp(y, [0, .0011, .0022, .0052, .0081, .0109, .0139], [.0478, .0486, .0478, .0478, .0474, .0465, .0454])
    t = np.clip((y - BAND[0]) / (BAND[1] - BAND[0]), 0, 1)
    glass = FONT + SWELL * np.sin(np.pi * t)
    return np.where(y < BAND[0], np.maximum(foot, FONT), np.where(y > BAND[1], .0439, glass))


def arm(k):
    """One of the eight arms that hold the glass: it comes up off the foot ring, thinning, and its tip curls in against the shoulder, toward its neighbour's (they go in pairs)."""
    way = 1. if k % 2 == 0 else -1.
    at = np.radians(22.5 + 45 * k)
    s = np.linspace(0, 1, 30)
    rise_y = .0040 + (.0362 - .0040) * s
    rise_a = way * (-.0052 + .0022 * np.sin(np.pi * s * 1.15) - .0004 * s)  # leaning back before it curls
    start = np.array([rise_a[-1], rise_y[-1]])
    turn = np.linspace(0, 1, 44)[1:]
    big, small, rounds = .0054, .0014, 1.42
    rr = big * (small / big) ** turn
    c = start + np.array([way * big, 0])
    ang = np.pi - turn * rounds * 2 * np.pi  # from its outer side up over the top and in
    curl_a = c[0] + way * rr * np.cos(ang) - way * 0
    curl_y = c[1] + rr * np.sin(ang)
    a = np.r_[rise_a, curl_a]
    y = np.r_[rise_y, curl_y]
    along = np.r_[0, np.cumsum(np.hypot(np.diff(a), np.diff(y)))]
    u = along / along[-1]
    r = .00385 * (1 - u) ** .62 + .00062
    grown = np.clip(1 - u / .13, 0, 1)
    r = r * (1 + .30 * grown ** 2)  # broad where it grows out of the ring
    lift = side_of(y) + r * np.interp(y, [BAND[0] - .002, BAND[0] + .004], [.30, .62]) + .0009 * np.clip((u - .62) / .38, 0, 1)  # its tip stands a little off
    lift = lift - .0072 * grown ** 3  # and it goes down into the ring: no end of it is seen
    y = y - .0010 * grown ** 2
    lift = np.convolve(np.pad(lift, 3, mode='edge'), np.hanning(9)[1:-1] / np.hanning(9)[1:-1].sum(), mode='valid')  # (over the ring's edge, not down it)
    th = at + a / .046
    path = np.stack([lift * np.sin(th), y, lift * np.cos(th)], 1)
    outward = np.stack([np.sin(th), np.zeros_like(th), np.cos(th)], 1)
    p = swept('arm', path, r, n=14, out=outward, caps=False)
    p.par[:, 0] *= way  # (its suckers lie on the inner side of its curl)
    return p


def tank(source):
    foot = kept('tank', source, where=lambda p: p[:, 1] <= .01395)
    foot.name = 'foot'
    shoulder = kept('tank', source, where=lambda p: p[:, 1] >= .02925).moved((0, RAISE, 0))
    shoulder.name = 'shoulder'
    shoulder.par[:, 1] = np.hypot(shoulder.pos[:, 0], shoulder.pos[:, 2])
    floor = turned('floor', [(.0452, .0128), (.0445, .0134), (.030, .0128), (.0, .0125)], n=48)
    return [foot, shoulder, floor, joined('arm', [arm(k) for k in range(8)])]


# ---- The wick's wheel, whose face is a shut eye -----------------------------------------------------------------------------------------------------------------

def wheel():
    """Turned about y, its face up; then laid the way it looks, at the end of its rod."""
    face = [(.0072, -.0016), (.0083, -.0014), (.0088, -.0008), (.0088, .0010), (.0083, .0016), (.0077, .00175), (.0071, .00165), (.0062, .0017), (.0045, .0021), (.0022, .0024), (.0, .0025)]
    front = turned('wheel', face, n=56, crease=60)
    back = turned('wheelback', [(.0, -.0018), (.0024, -.0018), (.0030, -.0016), (.0072, -.0016)], n=40, crease=60)
    hub = turned('hub', [(.0019, -.0062), (.0024, -.0056), (.0024, -.0018)], n=20)
    m = np.stack([np.cross([0, 1, 0], EYE), EYE, np.cross(np.cross([0, 1, 0], EYE), EYE)], 1)  # its x across, its y along the rod, its z down
    for p in (front, back, hub):
        p.par = p.pos[:, [0, 2]] * [1, -1]  # across the eye, and up it
        if np.linalg.det(m) < 0:
            m[:, 0] *= -1
        p.turned(m).moved(WHEEL)
    return [front, back, hub]


# ---- The crown: what sits on the cap, its arms run out over it ----------------------------------------------------------------------------------------------------

def crown():
    y = .2066 + RAISE
    bud = turned('bud', [(.0074, y - .0002), (.0078, y + .0010), (.0066, y + .0024), (.0054, y + .0032), (.0062, y + .0050), (.0070, y + .0075), (.0066, y + .0105), (.0052, y + .0132), (.0030, y + .0152), (.0008, y + .0162), (0, y + .0163)], n=36, crease=50)
    arms = []
    for k in range(8):
        at = np.radians(45 * k + (4 if k % 2 else -3))
        s = np.linspace(0, 1, 22)
        way = 1 if k % 2 else -1
        reach = .0058 + .0150 * s
        a = at + way * (.10 * np.sin(np.pi * 1.6 * s) + .22 * s ** 3)
        top = np.interp(reach, [0, .0194, .0215, .0222, .0278, .0291], [.2067, .2067, .2041, .2041, .2023, .2016]) + RAISE
        r = .00185 * (1 - s) ** .7 + .0005
        h = top + r * .55 + .0016 * np.exp(-((s - 0) / .18) ** 2) + .0030 * np.clip((s - .80) / .20, 0, 1) ** 1.5
        path = np.stack([reach * np.sin(a), h, reach * np.cos(a)], 1)
        arms.append(swept('crownarm', path, r, n=9, out=np.tile([0, 1., 0], (len(s), 1)), caps=False))
    return [bud, joined('crownarm', arms)]


# ---- What it hangs by --------------------------------------------------------------------------------------------------------------------------------------------

BAIL_TOP = .2478
PIVOT = .347 / 1.2  # where the belt has it, over its foot (src/render/lanternSwing.ts `reach`; build.py SCALE)


def bail():
    """Its feet are pinned to the tubes' shoulders; it goes up beside the hood and comes together in the little rise its link rides in."""
    t = np.linspace(0, np.pi, 96)
    foot_y, wide = .1660, .0532
    out = wide + .0046 * np.sin(t) ** .8 * np.abs(np.cos(t)) ** .6  # drawn out a little past the hood on its way up
    x = out * np.sign(np.cos(t)) * np.abs(np.cos(t)) ** .80
    h = np.abs(np.sin(t)) ** .80
    y = foot_y + (BAIL_TOP - .0062 - foot_y) * h + .0062 * np.exp(-(np.abs(x) / .0085) ** 1.5)
    z = .0016 * np.sin(np.pi * x / wide)
    r = .00185 + .0007 * np.exp(-((y - foot_y) / .006) ** 2)
    arch = swept('bail', np.stack([x, y, z], 1), r, n=10, out=np.tile([0, 0, 1.], (len(t), 1)), wire=1, caps=True)
    pins = []
    for s in (-1, 1):
        ear = turned('ear', [(.0030, -.0060), (.0030, .0016), (.0043, .0020), (.0050, .0030), (.0044, .0042), (.0024, .0048), (0, .0050)], n=20)
        ear.turned(np.array([[0, s, 0], [-s, 0, 0], [0, 0, 1.]]))
        pins.append(ear.moved((s * .0520, foot_y, 0)))
    return [arch, joined('ear', pins)]


def link(y, turn, long=.0163, wide=.0088, r=.00135):
    """A link of chain, its middle at height `y`: two round ends and two straight sides."""
    e = wide / 2 - r
    half = long / 2 - r - e
    a = np.linspace(0, np.pi, 11)
    ends = np.concatenate([np.stack([e * np.cos(a), half + e * np.sin(a)], 1), np.stack([-e * np.cos(a), -half - e * np.sin(a)], 1)])
    path = np.stack([ends[:, 0], ends[:, 1] + y, np.zeros(len(ends))], 1)
    return swept('link', path, r, n=8, closed=True, wire=1, group='chain').turned(about_y(turn))


def chain():
    """Three links from his belt to the bail."""
    top, foot = PIVOT, BAIL_TOP + .0004
    step = (top - foot) / 3
    return [joined('link', [link(foot + step * (i + .5), np.radians(90 * ((i + 1) % 2) + 7 * (i - 1)), long=step + 2 * .00135 + .0012) for i in range(3)], 'chain')]


# ---- The shutter: a drum that waits in the chimney and is let down about the flame ----------------------------------------------------------------------------------------

SHUTTER = {'r': .0162, 'tall': .0610, 'low': .0608 + RAISE, 'high': .1392 + RAISE}


def shutter():
    r, h, w = SHUTTER['r'], SHUTTER['tall'], .0005
    drum = turned('shutter', [(r - w, .0006), (r + .0002, .0), (r + .0007, .0008), (r + .0002, .0018), (r, .0022), (r, h - .0022), (r + .0002, h - .0018), (r + .0007, h - .0008), (r + .0002, h), (r - w, h - .0006)], n=72, crease=75, group='shutter')
    inside = turned('shutterin', [(r - w, h - .0006), (r - w, .0006)], n=72, group='shutter')
    return [drum, inside]


# ---- The glass ------------------------------------------------------------------------------------------------------------------------------------------------

def font_glass():
    y = np.linspace(BAND[0] - .0006, BAND[1] + .0006, 15)
    t = np.clip((y - BAND[0]) / (BAND[1] - BAND[0]), 0, 1)
    return turned('font', np.stack([FONT + SWELL * np.sin(np.pi * t), y], 1), n=72, group='font')


def globe(source):
    p = source['glass'][0]
    r = np.hypot(p[:, 0], p[:, 2])
    heights = np.unique(np.round(p[:, 1], 4))
    outer = [(r[np.abs(p[:, 1] - h) < 1e-4].max(), h) for h in heights]
    outer = [q for i, q in enumerate(outer) if q[0] >= max(np.interp(q[1], [a[1] for a in outer[:i] + outer[i + 1:]], [a[0] for a in outer[:i] + outer[i + 1:]]) - 2e-4, 0)]
    prof = np.array(outer)
    y = np.linspace(prof[0, 1], prof[-1, 1], 27)
    return turned('globe', np.stack([np.interp(y, prof[:, 1], prof[:, 0]), y + RAISE], 1), n=72, group='globe')


def assembled(source):
    """Every piece of brass, and the two of glass."""
    up = (0, RAISE, 0)
    body = tank(source)
    for name in ('tubes', 'neck', 'filler', 'collar', 'plate', 'chimney', 'hood', 'cap'):
        body.append(kept(name, source).moved(up))
    body.append(swept('rod', np.array([[.0050, .0470 + RAISE, .0034]]) + np.linspace(0, 1, 6)[:, None] * (WHEEL - EYE * .0058 - [.0050, .0470 + RAISE, .0034]), .0012, n=10, caps=False))
    for name in ('lift', 'hooks', 'guards'):
        body.append(kept(name, source, wire=-1).moved(up))
    for p in body:
        if p.src and p.name not in ('shoulder',):
            p.par[:, 1] = p.pos[:, 1]
    body += wheel() + crown() + bail()
    wick = kept('wick', source, group='wick').moved(up)
    return body + [wick] + chain() + shutter(), [globe(source), font_glass()]
