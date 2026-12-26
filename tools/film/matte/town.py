"""
The town that is not Arkham (2026-12-26; the opening's last sight: "beyond the windows lay a town I did not know"): a black canal goes from under the windows to a hill of towers that lean together
before the moon, between gambrel houses too tall for their streets; people stand on its bridges, all turned one way. Seen from the reading room's middle window, in four layers.
"""
import math

import numpy as np

SEED = 1928
WATER, STREET = -15.0, -13.0
LAYERS = {'a': (0, 34), 'b': (34, 95), 'c': (95, 250), 'd': (250, 700)}  # metres from the lens


def canal(y):
    return -1.5 + 7.5 * math.sin(y / 52 + 0.35) * min(1, y / 50) + 0.05 * max(0, y - 150)


def ground(x, y):
    off = max(0.0, abs(x - canal(y)) - 11)
    return STREET + 0.3 * off ** 1.04 + 0.035 * max(0, y - 45) + 0.9 * math.sin(x * 0.07 + y * 0.03)


def layer_of(y):
    return next(k for k, (a, b) in LAYERS.items() if a <= y < b)


class House:
    def __init__(self, h, rng, w, d, storeys, fine):
        self.h, self.rng, self.w, self.d, self.n, self.fine = h, rng, w, d, storeys, fine

    def wall(self, side, x0, x1, yf, yb):
        """(u along the wall, up, out of it) to the house's own frame, and how long it is."""
        if side == 'f':
            return lambda u, z, o: (x0 + u, yf - o, z), x1 - x0
        if side == 'l':
            return lambda u, z, o: (x0 - o, yb - u, z), yb - yf
        return lambda u, z, o: (x1 + o, yf + u, z), yb - yf

    def slab(self, stuff, p, u0, u1, z0, z1, o0, o1):
        f = self.h.face
        f(stuff, [p(u0, z0, o1), p(u1, z0, o1), p(u1, z1, o1), p(u0, z1, o1)])
        f(stuff, [p(u0, z0, o0), p(u0, z0, o1), p(u0, z1, o1), p(u0, z1, o0)])
        f(stuff, [p(u1, z0, o1), p(u1, z0, o0), p(u1, z1, o0), p(u1, z1, o1)])
        f(stuff, [p(u0, z1, o1), p(u1, z1, o1), p(u1, z1, o0), p(u0, z1, o0)])
        f(stuff, [p(u0, z0, o0), p(u1, z0, o0), p(u1, z0, o1), p(u0, z0, o1)])

    def window(self, p, u, z, w, tall, lit):
        """Set in a frame that stands out from the wall, glazed in small panes, some with shutters."""
        rng, h = self.rng, self.h
        ident = 0.25 + 0.75 * rng.random() if lit else 0.0
        a, b = u - w / 2, u + w / 2
        h.face('glass', [p(a, z, 0.01), p(b, z, 0.01), p(b, z + tall, 0.01), p(a, z + tall, 0.01)], [(0, 0), (1, 0), (1, 1), (0, 1)], ident)
        t = 0.07
        for q in ((a - t, a, z, z + tall), (b, b + t, z, z + tall), (a - t, b + t, z + tall, z + tall + t * 1.3), (a - 0.14, b + 0.14, z - 0.09, z)):
            self.slab('wood', p, *q, 0, 0.1 if q[2] != z - 0.09 else 0.19)
        if self.fine < 1:
            return
        for k in (1, 2, 3):
            self.slab('wood', p, a, b, z + tall * k / 4 - 0.014, z + tall * k / 4 + 0.014, 0.01, 0.035)
        for k in (1, 2):
            self.slab('wood', p, a + w * k / 3 - 0.014, a + w * k / 3 + 0.014, z, z + tall, 0.01, 0.035)
        if rng.random() < 0.3:
            for s in (a - t - w * 0.52, b + t + 0.02):
                self.slab('wood', p, s, s + w * 0.5, z, z + tall, 0.0, 0.05)

    def gable(self, w, up, tall):
        """Half a gambrel's outline from its eave to its ridge: (across, up)."""
        return [(w / 2, 0), (w / 2 * 0.74, tall * 0.62), (0, tall)]

    def build(self, stuff, roof, lit):
        h, rng, w, d = self.h, self.rng, self.w, self.d
        z = 0.0
        x0, x1, yf, yb = -w / 2, w / 2, 0.0, d
        for i in range(self.n):
            tall = 3.3 if i == 0 else 2.9
            if i:  # each floor a little further out over the street than the one under it
                out = 0.28 if i < 3 else 0.12
                yf, x0, x1 = yf - out, x0 - out * 0.35, x1 + out * 0.35
                h.box('wood', x0, x1, yf, yf + 0.3, z - 0.02, z + 0.16)
                if self.fine:
                    for k in range(int(w / 0.8)):
                        u = x0 + 0.2 + k * (x1 - x0 - 0.4) / max(1, int(w / 0.8) - 1)
                        h.box('wood', u - 0.05, u + 0.05, yf + 0.02, yf + out + 0.25, z - 0.2, z - 0.02)
            h.box(stuff, x0, x1, yf, yb, z, z + tall, 'td')
            for side in 'flr':
                p, long = self.wall(side, x0, x1, yf, yb)
                n = max(1, int((long - 0.5) / (1.75 if side == 'f' else 2.6)))
                for k in range(n):
                    u = long * (k + 0.5) / n + rng.normal(0, 0.05)
                    if i == 0 and side == 'f' and k == n // 2:  # a door under its hood
                        self.slab('wood', p, u - 0.5, u + 0.5, 0, 2.2, 0, 0.08)
                        self.slab('stone', p, u - 0.8, u + 0.8, 0, 0.18, 0, 0.7)
                        h.face(roof, [p(u - 0.85, 2.5, 0.85), p(u + 0.85, 2.5, 0.85), p(u + 0.7, 2.95, 0), p(u - 0.7, 2.95, 0)])
                    elif rng.random() < (0.94 if side == 'f' else 0.6):
                        ww, hh = (0.95, 1.55) if i else (1.05, 1.5)
                        self.window(p, u, z + 0.85, ww, hh, rng.random() < lit)
            z += tall
        # the roof, its gable to the street
        rise = w * (0.95 + 0.35 * rng.random())
        half = self.gable(x1 - x0 + 0.5, z, rise)
        mid = (x0 + x1) / 2
        prof = [(mid - a, b) for a, b in half] + [(mid + a, b) for a, b in half[:-1][::-1]]  # left eave, left break, ridge, right break, right eave
        o = 0.42
        inner = [(mid - a * 0.965, b) for a, b in half] + [(mid + a * 0.965, b) for a, b in half[:-1][::-1]]
        h.face(stuff, [(x, yf, z + b * 0.985) for x, b in inner][::-1])
        for (xa, za), (xb, zb) in zip(prof, prof[1:]):
            run = math.hypot(xb - xa, zb - za)
            for lift, back in ((0.14, False), (0.0, True)):
                q = [(xa, yf - o, z + za + lift), (xa, yb + o, z + za + lift), (xb, yb + o, z + zb + lift), (xb, yf - o, z + zb + lift)]
                uv = [(0, 0), (yb - yf + 2 * o, 0), (yb - yf + 2 * o, run), (0, run)]
                h.face(roof, q if back else q[::-1], uv if back else uv[::-1])
            h.face('wood', [(xa, yf - o, z + za - 0.1), (xb, yf - o, z + zb - 0.1), (xb, yf - o, z + zb + 0.16), (xa, yf - o, z + za + 0.16)])
        p, long = self.wall('f', x0, x1, yf, yb)
        for k, up in ((0, 0.12), (1, 0.55)):
            if rise * (1 - up) > 2:
                self.window(p, long / 2, z + rise * up + 0.3, 0.9, 1.35 if k == 0 else 1.0, rng.random() < lit * 1.4)
        if self.fine and d > 6:  # dormers
            for s in (-1, 1):
                for y in np.arange(yf + 2.2, yb - 1.5, 3.4):
                    if rng.random() < 0.5:
                        self.dormer(mid, s, y, z + 0.5, (x1 - x0) / 2 * 0.86, rise, stuff, roof, lit)
        for _ in range(1 + int(rng.random() * 2)):
            self.chimney(mid + (rng.random() - 0.5) * w * 0.5, yf + (0.25 + 0.6 * rng.random()) * (yb - yf), z + rise * 0.55, rise * 0.75 + 1.2 * rng.random())
        if rng.random() < 0.3:
            h.tube('iron', (mid, yf - o, z + rise), (mid, yf - o, z + rise + 1.6), 0.03, 0.015, 5)
            h.box('iron', mid - 0.35, mid + 0.35, yf - o - 0.01, yf - o + 0.01, z + rise + 1.0, z + rise + 1.12)

    def dormer(self, mid, s, y, z, off, rise, stuff, roof, lit):
        h = self.h
        x = mid + s * off
        a, b = (x - s * 1.5, x) if s > 0 else (x, x - s * 1.5)
        h.box(stuff, a, b, y - 0.65, y + 0.65, z, z + 1.7, 'td')
        for e in (-1, 1):
            h.face(roof, [(a - 0.1, y + e * 0.9, z + 1.55), (b + 0.1, y + e * 0.9, z + 1.55), (b + 0.1, y, z + 2.5), (a - 0.1, y, z + 2.5)][::e])
        h.face(stuff, [(x, y - 0.65, z + 1.7), (x, y + 0.65, z + 1.7), (x, y, z + 2.4)][::s])
        p = (lambda u, zz, o: (x + s * o, y + s * (u - 0.5), zz))
        self.window(p, 0.5, z + 0.35, 0.75, 1.15, self.rng.random() < lit)

    def chimney(self, x, y, z, tall):
        h, rng = self.h, self.rng
        w = 0.42 + 0.15 * rng.random()
        h.box('brick', x - w, x + w, y - w * 0.7, y + w * 0.7, z - 2, z + tall)
        h.box('stone', x - w - 0.08, x + w + 0.08, y - w * 0.7 - 0.08, y + w * 0.7 + 0.08, z + tall, z + tall + 0.14)
        for k in (-0.5, 0.5):
            h.tube('pot', (x + k * w, y, z + tall + 0.14), (x + k * w, y, z + tall + 0.62), 0.13, 0.1, 9)


def person(h, x, y, z, yaw, tall=1.75):
    """A coat, a hat and a head, stood still."""
    h.at(x, y, z, yaw)
    h.tube('black', (0, 0, 0.0), (0, 0, tall * 0.8), 0.25, 0.17, 9)
    h.tube('black', (-0.23, 0, tall * 0.45), (-0.16, 0, tall * 0.8), 0.06, 0.08, 6)
    h.tube('black', (0.23, 0, tall * 0.45), (0.16, 0, tall * 0.8), 0.06, 0.08, 6)
    h.tube('black', (0, 0, tall * 0.8), (0, 0, tall * 0.84), 0.17, 0.07, 9)
    h.tube('skin', (0, 0, tall * 0.84), (0, 0, tall * 0.98), 0.085, 0.09, 9)
    h.tube('black', (0, 0, tall * 0.95), (0, 0, tall * 0.965), 0.19, 0.19, 12)
    h.tube('black', (0, 0, tall * 0.96), (0, 0, tall * 1.05), 0.11, 0.1, 10)


def lamp(h, x, y, z, yaw, lights):
    h.at(x, y, z, yaw)
    h.tube('iron', (0, 0, 0), (0, 0, 0.5), 0.11, 0.07, 8)
    h.tube('iron', (0, 0, 0.5), (0, 0, 3.3), 0.05, 0.035, 8)
    h.tube('iron', (-0.32, 0, 2.95), (0.32, 0, 2.95), 0.018, 0.018, 6)
    h.tube('gas', (0, 0, 3.42), (0, 0, 3.8), 0.09, 0.15, 6)
    h.tube('iron', (0, 0, 3.8), (0, 0, 4.05), 0.2, 0.03, 6)
    h.tube('iron', (0, 0, 3.3), (0, 0, 3.42), 0.04, 0.1, 6)
    lights.append((x, y, z + 3.6))


def tree(h, rng, x, y, z, tall):
    h.at(x, y, z, rng.random() * 6)

    def branch(p, way, long, r, n):
        q = p + way * long
        h.tube('bark', p, q, r, r * 0.66, 6 if n > 2 else 4, False)
        if n:
            for _ in range(3 if n > 1 else 4):
                w = way + rng.normal(0, 0.45, 3) + np.array([0, 0, 0.12])
                branch(q, w / np.linalg.norm(w), long * (0.62 + 0.2 * rng.random()), r * 0.62, n - 1)
    branch(np.zeros(3), np.array([0.08, 0, 1.0]), tall * 0.28, tall * 0.022, 5)


def tower(h, rng, x, y, z, w, tall, lean, spire, lit):
    """A shaft of black stone, stepped and buttressed, windows up it in lines, and what it ends in."""
    n = 8
    h.at(x, y, z, rng.random() * 0.7, lean)
    up, r = 0.0, w / 2
    steps = 3 + int(rng.random() * 3)
    for k in range(steps):
        t = tall * (0.36 if k == 0 else 0.64 / (steps - 1))
        for i in range(n):
            a0, a1 = 2 * math.pi * (i + 0.5) / n, 2 * math.pi * (i + 1.5) / n
            p = lambda a, z_, q=1.0: (q * r * math.cos(a), q * r * math.sin(a), z_)
            h.face('tower', [p(a0, up), p(a1, up), p(a1, up + t, 0.95), p(a0, up + t, 0.95)])
            am = (a0 + a1) / 2
            side = np.array([-math.sin(am), math.cos(am), 0])
            face = np.array([math.cos(am), math.sin(am), 0]) * r * math.cos(math.pi / n)
            h.tube('tower', p(a0, up), p(a0, up + t * 1.06, 0.97), r * 0.075, r * 0.05, 5)  # a rib up each edge
            if am % (2 * math.pi) > math.pi:  # (toward us)
                rows = int(t / 7)
                for j in range(rows):
                    c = face * (1 - 0.05 * (j + 0.5) / rows) + [0, 0, up + t * (j + 0.35) / rows]
                    ww, hh = r * 0.13, 1.6 + r * 0.16
                    q = [c - side * ww, c + side * ww, c + side * ww + [0, 0, hh], c + [0, 0, hh * 1.3], c - side * ww + [0, 0, hh]]
                    out = face / np.linalg.norm(face) * 0.12
                    h.face('glass', [a + out for a in q], [(0, 0), (1, 0), (1, 0.8), (0.5, 1), (0, 0.8)], 0.25 + 0.75 * rng.random() if rng.random() < lit else 0.0)
        up += t
        h.tube('tower', (0, 0, up - 0.6), (0, 0, up + 0.5), r * 1.08, r * 1.1, n)
        r *= 0.78
    if spire:
        h.tube('slate', (0, 0, up), (0, 0, up + tall * 0.42), r * 1.25, 0.05, n, False)
        h.tube('iron', (0, 0, up + tall * 0.42), (0, 0, up + tall * 0.5), 0.12, 0.03, 5)
        for i in range(n):
            a = 2 * math.pi * (i + 0.5) / n
            h.tube('tower', (r * 1.2 * math.cos(a), r * 1.2 * math.sin(a), up), (r * 1.15 * math.cos(a), r * 1.15 * math.sin(a), up + r * 1.5), r * 0.1, 0.02, 5)


def bridge(h, y, broad=3.2, people=()):
    """One arch over the water, with a parapet, and who stands on it."""
    x, half = canal(y), 7.6
    h.at(x, y, 0)
    n = 22
    top = lambda t: STREET + 0.1 + 2.3 * math.cos(t * math.pi / 2)
    under = lambda t: WATER - 0.3 + (3.5) * math.sqrt(max(0, 1 - (t / 0.82) ** 2)) if abs(t) < 0.82 else WATER - 0.3
    ts = np.linspace(-1, 1, n + 1)
    for a, b in zip(ts, ts[1:]):
        for yy, turn in ((-broad / 2, 1), (broad / 2, -1)):
            q = [(a * half, yy, under(a)), (b * half, yy, under(b)), (b * half, yy, top(b) + 0.95), (a * half, yy, top(a) + 0.95)]
            h.face('stone', q[::turn])
        h.face('flags', [(a * half, -broad / 2, top(a)), (b * half, -broad / 2, top(b)), (b * half, broad / 2, top(b)), (a * half, broad / 2, top(a))])
        h.face('stone', [(a * half, broad / 2, under(a)), (b * half, broad / 2, under(b)), (b * half, -broad / 2, under(b)), (a * half, -broad / 2, under(a))])
        for yy in (-broad / 2, broad / 2):
            h.box('stone', a * half, b * half, yy - 0.14, yy + 0.14, top((a + b) / 2) + 0.9, top((a + b) / 2) + 1.02)
    for t in people:
        person(h, x + t * half, y - broad / 2 + 0.55, top(t), 0.05 * t, 1.72 + 0.12 * math.sin(t * 40))


def boat(h, x, y, yaw, lights):
    h.at(x, y, WATER + 0.05, yaw)
    n = 12
    for i in range(n):
        a, b = -1 + 2 * i / n, -1 + 2 * (i + 1) / n
        w = lambda t: 0.75 * (1 - abs(t) ** 2.6)
        for s in (-1, 1):
            h.face('wood', [(s * w(a), a * 2.6, 0.55 + 0.25 * a * a), (s * w(b), b * 2.6, 0.55 + 0.25 * b * b), (s * w(b) * 0.6, b * 2.4, 0), (s * w(a) * 0.6, a * 2.4, 0)][::s])
    h.tube('iron', (0, -2.1, 0.5), (0, -2.1, 1.9), 0.025, 0.025, 5)
    h.tube('flame', (0, -2.1, 1.62), (0, -2.1, 1.84), 0.07, 0.07, 6)
    lights.append((x + 2.1 * math.sin(yaw), y - 2.1 * math.cos(yaw), WATER + 1.75))


def compose(h):
    rng = np.random.default_rng(SEED)
    lights, boats = [], []
    # the water and its walls, a stretch at a time; each layer's goes on under the next
    for i, (name, (a, b)) in enumerate(LAYERS.items()):
        h.layer = name
        far = min(b * 1.7, 700) if name != 'd' else 700
        ys = np.arange(max(a * 0.92, 4), far, 6.0)
        for y0, y1 in zip(ys, ys[1:]):
            c0, c1 = canal(y0), canal(y1)
            h.at(0, 0, -0.04 * i)
            h.face('water', [(c0 - 6.6, y0, WATER), (c0 + 6.6, y0, WATER), (c1 + 6.6, y1, WATER), (c1 - 6.6, y1, WATER)])
            for s in (-1, 1):
                q = [(c0 + s * 6.4, y0, WATER - 1), (c1 + s * 6.4, y1, WATER - 1), (c1 + s * 6.4, y1, STREET + 0.03 * max(0, y1 - 45)), (c0 + s * 6.4, y0, STREET + 0.03 * max(0, y0 - 45))]
                h.face('stone', q[::-s])
                e0, e1 = STREET + 0.03 * max(0, y0 - 45), STREET + 0.03 * max(0, y1 - 45)
                for (xa, xb, za, zb) in ((6.4, 12.5, 0, 0.1),) + tuple((12.5 + 14 * k, 26.5 + 14 * k, None, None) for k in range(16)):
                    g = lambda x, y, e, base: e + base if base is not None else ground(x, y) - 0.6
                    q = [(c0 + s * xa, y0, g(c0 + s * xa, y0, e0, za)), (c0 + s * xb, y0, g(c0 + s * xb, y0, e0, zb)), (c1 + s * xb, y1, g(c1 + s * xb, y1, e1, zb)), (c1 + s * xa, y1, g(c1 + s * xa, y1, e1, za))]
                    h.face('flags', q[::s])
    # the houses
    stuffs = ['brick', 'plaster', 'stone', 'brick', 'timber']
    y = 29.0
    while y < 262:
        step = 8.2 + 0.018 * y
        for s in (-1, 1):
            off, k = 13.4, 0
            while off < min(1.25 * y + 26, 190):
                w = 6.0 + 2.8 * rng.random()
                d = 8 + 4 * rng.random()
                yy = y + rng.normal(0, 1.1) + (4 if k % 2 else 0)
                x = canal(yy) + s * off
                h.layer = layer_of(yy)
                turn = (1.02 - 0.2 * k if k < 3 else 0.35) * (0.86 + 0.3 * rng.random())
                yaw = -s * turn
                fine = 2 if yy < 60 else 1 if yy < 130 else 0
                low = yy < 52 and abs(x) < 0.62 * yy  # (what stands under the windows does not stand before them)
                storeys = 1 if low and yy < 38 else 2 if low else int(rng.integers(3, 6)) if k else int(rng.integers(3, 5))
                h.at(x, yy, ground(x, yy) - 0.5 if k else STREET + 0.03 * max(0, yy - 45), yaw + rng.normal(0, 0.06), (rng.normal(0, 0.022), rng.normal(0, 0.012)), 0.004 * rng.random())
                g = 0.75 + 0.4 * rng.random()
                h.tint = (g * (1 + 0.08 * rng.normal()), g, g * (1 + 0.08 * rng.normal()))
                House(h, rng, w, d, storeys, fine).build(stuffs[int(rng.random() * 5)], 'slate' if rng.random() < 0.7 else 'tiles', 0.2 if low else 0.36)
                off += w * 0.8 + 3.2 + (3.4 if k == 0 else 1.0)
                k += 1
        y += step
    h.tint = (1, 1, 1)
    # what is on the quays
    for y in np.arange(20, 240, 15):
        for s in (-1, 1):
            h.layer = layer_of(y)
            lamp(h, canal(y) + s * 7.1, y, STREET + 0.03 * max(0, y - 45), 0, lights)
            if rng.random() < 0.55:
                person(h, canal(y + 5) + s * (7.6 + 2 * rng.random()), y + 5, STREET + 0.03 * max(0, y - 40), rng.normal(0, 0.12))
            if rng.random() < 0.4:
                tree(h, rng, canal(y + 8) + s * 8.4, y + 8, STREET + 0.03 * max(0, y - 40), 9 + 4 * rng.random())
    for y, who in ((47, (-0.55, -0.32, -0.05, 0.2, 0.31, 0.62)), (112, (-0.4, -0.1, 0.05, 0.5)), (190, (0.0, 0.3))):
        h.layer = layer_of(y)
        bridge(h, y, 3.2, who)
    h.layer = 'b'
    boat(h, canal(70) + 1.4, 70, 0.15, boats)
    person(h, canal(70) + 1.35, 70.6, WATER + 0.25, 0.1, 1.8)
    # the hill, and the towers
    h.layer = 'd'
    h.at(0, 0, 0)
    for i in range(26):
        for j in range(60):
            top = lambda x, y: -4 + 0.035 * (y - 250) * 1.0 + 46 * math.exp(-((x - 22) / 105) ** 2 - ((y - 470) / 130) ** 2) + 34 * math.exp(-((x + 190) / 90) ** 2 - ((y - 520) / 120) ** 2) + 30 * math.exp(-((x - 260) / 100) ** 2 - ((y - 500) / 130) ** 2)
            xa, xb, ya, yb = -480 + 16 * j, -464 + 16 * j, 255 + 17 * i, 272 + 17 * i
            h.face('flags', [(xa, ya, top(xa, ya)), (xb, ya, top(xb, ya)), (xb, yb, top(xb, yb)), (xa, yb, top(xa, yb))])
    for _ in range(330):
        x, y = rng.uniform(-420, 460), rng.uniform(262, 560)
        w, tall = rng.uniform(7, 12), rng.uniform(9, 19)
        g = 0.7 + 0.4 * rng.random()
        h.tint = (g, g, g)
        h.at(x, y, top(x, y) - 1.5, rng.normal(0, 0.5), (rng.normal(0, 0.03), 0), 0.004)
        House(h, rng, w, 10, int(tall / 3.2), 0).build(stuffs[int(rng.random() * 5)], 'slate', 0.4)
    h.tint = (1, 1, 1)
    for x, y, w, tall, lx in ((8, 455, 24, 92, 0.05), (-16, 440, 16, 64, 0.1), (36, 448, 19, 74, -0.07), (58, 470, 15, 58, -0.12), (-38, 462, 14, 50, 0.13), (21, 480, 17, 108, -0.015), (-70, 480, 12, 38, 0.06), (92, 486, 14, 44, -0.09),
                              (-196, 520, 17, 60, 0.05), (-214, 540, 13, 44, 0.12), (-172, 512, 12, 40, -0.05), (262, 505, 18, 58, -0.06), (240, 520, 13, 70, 0.04), (286, 500, 12, 36, -0.1), (-120, 420, 11, 34, 0.02), (150, 430, 11, 36, 0.05)):
        tower(h, rng, x, y, top(x, y) - 3, w, tall, (lx, 0), rng.random() < 0.8, 0.3)
    # arches from one to another, high up
    for (xa, za), (xb, zb), y in (((-10, 62), (8, 78), 447), ((14, 92), (34, 74), 458), ((40, 60), (56, 52), 460), ((-14, 44), (-36, 38), 452)):
        n = 14
        h.at(0, y, 42)
        for i in range(n):
            a, b = i / n, (i + 1) / n
            p = lambda t, up: (xa + (xb - xa) * t, 0, za + (zb - za) * t - 7 * (1 - math.sin(math.pi * t)) * (0 if up else 1) + (1.6 if up else 0) - (0 if up else 1.0))
            h.face('tower', [p(a, False), p(b, False), p(b, True), p(a, True)])
            h.face('tower', [(q[0], 3, q[2]) for q in (p(a, True), p(b, True), p(b, False), p(a, False))])
            h.face('tower', [p(a, True), p(b, True), (p(b, True)[0], 3, p(b, True)[2]), (p(a, True)[0], 3, p(a, True)[2])])
    return lights, boats
