#!/usr/bin/env python3
"""Draws what is half dreamed in the glowing spheres of the gulf of sleep (2027-01-02; docs/SLUMBER.md; src/data/gulf.ts `halfDreams`, in that order).

    python3 -I tools/gulf/dreams.py [public/wonders/half_dreams.png] [--look sheet.png]

Each dream is a column of two squares. The upper: red, what stands far off in it; green, what stands in the middle of it; blue, what is nearest. The lower: red, its lights; green, its glints on water
or stone; blue, how much of it has been dreamed yet (the rest is mist). The shader lays the three over one another, each moved a little by where the eye is (src/render/shaders/gulf.ts). Needs Pillow, numpy.
"""
import math
import random
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

TILE, OVER = 192, 5
N = TILE * OVER


class Sheet:
    """One layer: shapes in the sphere's own frame, x to the right and y up, its rim at 1."""

    def __init__(self):
        self.im = Image.new('L', (N, N), 0)
        self.d = ImageDraw.Draw(self.im)

    @staticmethod
    def at(x, y):
        return ((x + 1) / 2 * N, (1 - (y + 1) / 2) * N)

    def poly(self, pts, v=255):
        self.d.polygon([self.at(*p) for p in pts], fill=v)

    def box(self, x0, y0, x1, y1, v=255):
        self.poly([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], v)

    def disc(self, x, y, r, v=255, ry=None):
        ry = r if ry is None else ry
        (a, b), (c, d) = self.at(x - r, y + ry), self.at(x + r, y - ry)
        self.d.ellipse([a, b, c, d], fill=v)

    def line(self, pts, w, v=255):
        self.d.line([self.at(*p) for p in pts], fill=v, width=max(1, int(w * N / 2)), joint='curve')

    def out(self, soft=0.0):
        im = self.im.filter(ImageFilter.GaussianBlur(soft * N / 2)) if soft else self.im
        return np.asarray(im.resize((TILE, TILE), Image.LANCZOS), np.float32) / 255


def ridge(s, rng, x0, x1, base, tops, rough=0.02, v=255):
    """A mountain line through `tops` [(x, y)], down to `base`."""
    pts, xs = [], np.linspace(x0, x1, 90)
    tx, ty = zip(*tops)
    for x in xs:
        y = float(np.interp(x, tx, ty)) + rough * (rng.random() - 0.5) * 2
        pts.append((x, y))
    s.poly([(x0, base)] + pts + [(x1, base)], v)


def minaret(s, x, y, w, h, v=255):
    s.box(x - w / 2, y, x + w / 2, y + h * 0.72, v)
    s.box(x - w * 0.95, y + h * 0.55, x + w * 0.95, y + h * 0.59, v)
    s.disc(x, y + h * 0.74, w * 0.72, v)
    s.poly([(x - w * 0.5, y + h * 0.78), (x, y + h), (x + w * 0.5, y + h * 0.78)], v)


def dome(s, x, y, r, v=255):
    s.box(x - r, y - r * 1.3, x + r, y, v)
    s.disc(x, y, r, v, r * 1.12)
    s.poly([(x - r * 0.1, y + r), (x, y + r * 1.7), (x + r * 0.1, y + r)], v)


def house(s, x, y, w, h, roof, lean=0.0, v=255, stack=True):
    s.poly([(x - w / 2, y), (x + w / 2, y), (x + w / 2 + lean, y + h), (x - w / 2 + lean, y + h)], v)
    s.poly([(x - w * 0.58 + lean, y + h), (x + w * 0.58 + lean, y + h), (x + lean * 1.6, y + h + roof)], v)
    if stack:
        s.box(x + w * 0.2 + lean, y + h, x + w * 0.33 + lean, y + h + roof * 0.95, v)


def oak(s, rng, x, y, h, v=255, leaves=True):
    def limb(px, py, a, ln, w, n):
        qx, qy = px + math.sin(a) * ln, py + math.cos(a) * ln
        s.line([(px, py), (qx, qy)], w, v)
        if n:
            for k in (-1, 1):
                limb(qx, qy, a + k * (0.35 + 0.45 * rng.random()), ln * (0.66 + 0.16 * rng.random()), w * 0.62, n - 1)
        elif leaves:
            s.disc(qx, qy, 0.045 + 0.03 * rng.random(), v)
    limb(x, y, 0.05, h * 0.36, h * 0.09, 5)


def water(g, rng, y0, y1, n, x0=-1, x1=1):
    for _ in range(n):
        t = rng.random() ** 1.6
        y = y0 + (y1 - y0) * t
        ln = (0.02 + 0.13 * t) * (0.5 + rng.random())
        x = x0 + (x1 - x0) * rng.random()
        g.line([(x, y), (x + ln, y)], 0.006 + 0.006 * t, int(90 + 165 * rng.random()))


def minarets(b, m, f, li, g, rng):
    ridge(b, rng, -1, 1, -0.12, [(-1, 0.02), (-0.55, 0.2), (-0.1, 0.44), (0.22, 0.72), (0.34, 0.66), (0.62, 0.3), (1, 0.06)], 0.012, 150)
    g.poly([(0.05, 0.56), (0.22, 0.715), (0.34, 0.655), (0.45, 0.52), (0.35, 0.5), (0.27, 0.56), (0.2, 0.47), (0.13, 0.55)], 150)  # the snow on Aran
    m.box(-0.9, -0.16, 0.72, -0.03)
    for x in np.arange(-0.9, 0.72, 0.06):
        m.box(x, -0.03, x + 0.032, 0.0)
    for x, w, h in [(-0.74, 0.05, 0.42), (-0.5, 0.06, 0.6), (-0.24, 0.05, 0.48), (-0.02, 0.07, 0.74), (0.24, 0.05, 0.5), (0.46, 0.055, 0.38), (0.62, 0.04, 0.3)]:
        minaret(m, x, -0.05, w, h)
    for x, r in [(-0.62, 0.08), (-0.36, 0.1), (-0.12, 0.07), (0.12, 0.09), (0.36, 0.08)]:
        dome(m, x, 0.05, r)
    f.poly([(-1, -1), (1, -1), (1, -0.5), (0.5, -0.42), (0.1, -0.56), (-0.4, -0.52), (-1, -0.36)])
    oak(f, rng, -0.72, -0.42, 0.5)
    for x, y in [(-0.5, 0.3), (-0.02, 0.4), (-0.24, 0.22), (0.24, 0.24), (-0.36, 0.06), (0.12, 0.05), (0.46, 0.14)]:
        li.disc(x, y, 0.014)
    water(g, rng, -0.18, -0.5, 60)


def galley(b, m, f, li, g, rng):
    for x, y, r in [(0.42, 0.34, 0.26), (0.16, 0.24, 0.2), (0.68, 0.24, 0.2), (0.36, 0.2, 0.3), (0.9, 0.28, 0.16)]:
        b.disc(x, y, r, 130, r * 0.5)
    for x, h in [(0.22, 0.2), (0.34, 0.3), (0.46, 0.24), (0.58, 0.16), (0.7, 0.22)]:
        minaret(b, x, 0.36, 0.035, h, 190)
    hull = [(-0.66, -0.16), (-0.6, -0.3), (-0.3, -0.38), (0.16, -0.36), (0.36, -0.24), (0.5, 0.02), (0.4, -0.06), (0.26, -0.14), (-0.3, -0.18), (-0.52, -0.12), (-0.62, 0.06), (-0.7, 0.05)]
    m.poly(hull)
    m.line([(-0.1, -0.16), (-0.08, 0.58)], 0.018)
    m.line([(-0.5, 0.18), (0.34, 0.5)], 0.014)
    m.poly([(-0.48, 0.19), (0.32, 0.49), (0.34, 0.2), (0.2, -0.08), (-0.08, -0.05), (-0.34, 0.02)], 210)
    for k in range(9):
        x = -0.46 + k * 0.085
        m.line([(x, -0.24), (x - 0.12, -0.44)], 0.008)
    f.poly([(-1, -1), (1, -1), (1, -0.72), (0.6, -0.66), (0.3, -0.74), (-0.2, -0.68), (-0.6, -0.76), (-1, -0.7)], 160)
    li.disc(-0.63, 0.1, 0.022)
    li.disc(0.34, 0.5, 0.01)
    water(g, rng, -0.3, -0.72, 90)


def ulthar(b, m, f, li, g, rng):
    ridge(b, rng, -1, 1, -0.3, [(-1, 0.1), (-0.3, 0.22), (0.3, 0.12), (1, 0.26)], 0.01, 110)
    for x, w, h, r, ln in [(-0.86, 0.26, 0.28, 0.3, 0.02), (-0.58, 0.24, 0.4, 0.34, -0.03), (-0.28, 0.28, 0.3, 0.36, 0.03), (0.06, 0.24, 0.44, 0.3, 0.02), (0.36, 0.3, 0.32, 0.36, -0.03), (0.68, 0.26, 0.42, 0.34, 0.03), (0.95, 0.24, 0.3, 0.3, 0)]:
        house(m, x, -0.44, w, h, r, ln)
    f.poly([(-1, -1), (1, -1), (1, -0.5), (0.62, -0.38), (0.1, -0.06), (-0.3, -0.34), (-0.62, -0.62), (-1, -0.66)])  # the nearest roof, and its ridge...
    f.box(0.34, -0.3, 0.46, 0.1)
    f.disc(-0.0, 0.0, 0.085, 255, 0.11)  # ...and a cat of Ulthar sitting on it
    f.disc(-0.035, 0.14, 0.058)
    f.poly([(-0.088, 0.155), (-0.078, 0.23), (-0.036, 0.19)])
    f.poly([(-0.03, 0.19), (0.008, 0.23), (0.018, 0.155)])
    f.line([(0.06, -0.06), (0.15, -0.1), (0.2, -0.02), (0.17, 0.05)], 0.026)
    for x, y in [(-0.58, -0.14), (-0.3, -0.24), (0.06, -0.1), (0.08, -0.26), (0.36, -0.2), (0.68, -0.12), (-0.86, -0.26), (0.72, -0.3)]:
        li.box(x - 0.022, y - 0.03, x + 0.022, y + 0.03)
    li.disc(-0.55, 0.62, 0.1, 110)


def pillars(b, m, f, li, g, rng):
    for x, w in [(-0.3, 0.1), (-0.12, 0.08), (0.1, 0.09), (0.3, 0.11)]:
        b.box(x - w / 2, -0.3, x + w / 2, 0.5, 120)
    for x, w, h in [(-0.66, 0.24, 0.86), (0.62, 0.28, 0.94)]:
        for k in range(4):
            u = x - w / 2 + w * k / 4
            m.box(u, -0.5, u + w / 4 - 0.008, h - 0.06 * abs(k - 1.3))
    m.box(-0.28, -0.5, -0.1, -0.1, 0)
    f.poly([(-1, -1), (1, -1), (1, -0.62), (0.5, -0.74), (0, -0.7), (-0.5, -0.78), (-1, -0.58)], 200)
    for k in range(90):  # the cataract past them, where the sea falls away
        x = -0.5 + rng.random() * 0.94
        y = -0.05 - 0.55 * rng.random()
        g.line([(x, y), (x + 0.004, y - 0.1 - 0.14 * rng.random())], 0.007, int(70 + 150 * rng.random()))
    g.line([(-0.5, -0.03), (0.46, -0.03)], 0.014, 230)
    hull = [(-0.08, 0.0), (-0.03, -0.045), (0.09, -0.045), (0.13, 0.01)]
    f.poly(hull)
    f.poly([(0.0, 0.0), (0.02, 0.17), (0.1, 0.02)])


def kadath(b, m, f, li, g, rng):
    ridge(b, rng, -1, 1, -0.4, [(-1, -0.1), (-0.6, 0.08), (-0.2, -0.04), (0.3, 0.12), (0.7, 0.0), (1, 0.1)], 0.02, 110)
    ridge(m, rng, -0.9, 0.9, -1, [(-0.9, -0.9), (-0.5, -0.45), (-0.26, -0.02), (-0.2, 0.08), (0.24, 0.08), (0.3, -0.04), (0.56, -0.5), (0.9, -0.9)], 0.012)
    m.box(-0.22, 0.05, 0.25, 0.22)
    for x, w, h in [(-0.2, 0.07, 0.36), (-0.1, 0.06, 0.5), (0.02, 0.1, 0.82), (0.13, 0.06, 0.56), (0.22, 0.08, 0.4)]:
        m.box(x - w / 2, 0.06, x + w / 2, 0.06 + h * 0.8)
        m.poly([(x - w * 0.7, 0.06 + h * 0.8), (x, 0.06 + h * 1.04), (x + w * 0.7, 0.06 + h * 0.8)])
    f.poly([(-1, -1), (1, -1), (1, -0.66), (0.4, -0.8), (-0.3, -0.74), (-1, -0.6)], 220)
    li.disc(0.02, 0.62, 0.026)
    for _ in range(46):
        li.disc(-0.95 + 1.9 * rng.random(), 0.15 + 0.8 * rng.random(), 0.006, int(60 + 120 * rng.random()))


def sunset(b, m, f, li, g, rng):
    b.disc(0.0, -0.02, 0.2, 150)
    for x, r in [(-0.7, 0.12), (-0.34, 0.16), (0.36, 0.18), (0.72, 0.12)]:
        dome(b, x, 0.08, r, 150)
    for k, (y, w) in enumerate([(-0.02, 0.98), (-0.2, 0.9), (-0.4, 1)]):  # its terraces, one under another, with their balustrades
        sh = m if k < 2 else f
        sh.box(-w, y - 0.16, w, y - 0.045)
        sh.box(-w, y, w, y + 0.016)
        for x in np.arange(-w, w, 0.055 + 0.02 * k):
            sh.box(x, y - 0.05, x + 0.02 + 0.008 * k, y + 0.01)
    f.box(-1, -1, 1, -0.44)
    for x in (-0.74, 0.74):  # urns, and an arch of the colonnade
        f.disc(x, -0.26, 0.07, 255, 0.055)
        f.box(x - 0.025, -0.36, x + 0.025, -0.28)
        f.box(x - 0.055, -0.22, x + 0.055, -0.2)
    for x in (-0.5, -0.16, 0.16, 0.5):
        m.box(x - 0.028, -0.06, x + 0.028, 0.42)
    m.box(-0.56, 0.42, 0.56, 0.5)
    for cx in (-0.33, 0.0, 0.33):
        for a in np.linspace(0, math.pi, 30):
            m.disc(cx + 0.145 * math.cos(a), 0.3 + 0.13 * math.sin(a), 0.02)
    for k in range(60):  # a fountain
        a = rng.random() * math.pi
        t = rng.random()
        g.disc(0.18 * math.cos(a) * t, -0.38 + 0.4 * t * math.sin(a) * (1.15 - t * 0.5), 0.009, int(120 + 130 * rng.random()))


def ivyhouse(b, m, f, li, g, rng):
    ridge(b, rng, -1, 1, -0.3, [(-1, 0.0), (-0.4, 0.1), (0.2, 0.0), (1, 0.14)], 0.015, 100)
    m.box(-0.6, -0.5, 0.5, 0.16)
    for x, w, h in [(-0.42, 0.36, 0.3), (0.28, 0.4, 0.34)]:
        m.poly([(x - w / 2, 0.15), (x + w / 2, 0.15), (x, 0.15 + h)])
    for x in (-0.58, -0.1, 0.02, 0.47):
        m.box(x - 0.035, 0.1, x + 0.035, 0.5)
        m.box(x - 0.05, 0.47, x + 0.05, 0.5)
    for _ in range(260):  # the ivy over it
        x, y = -0.66 + 1.2 * rng.random(), -0.5 + 0.72 * rng.random() ** 1.3
        m.disc(x, y, 0.02 + 0.03 * rng.random())
    oak(f, rng, 0.74, -0.6, 0.95)
    f.poly([(-1, -1), (1, -1), (1, -0.56), (0.3, -0.62), (-0.2, -0.54), (-1, -0.6)])
    f.box(-1, -0.58, -0.66, -0.34)
    f.box(-0.7, -0.6, -0.62, -0.22)
    f.disc(-0.66, -0.19, 0.045)
    for x, y in [(-0.42, 0.18), (-0.42, -0.12), (-0.14, -0.12), (0.1, -0.12), (0.28, 0.2), (0.3, -0.12)]:
        li.poly([(x - 0.032, y - 0.06), (x + 0.032, y - 0.06), (x + 0.032, y + 0.04), (x, y + 0.075), (x - 0.032, y + 0.04)])


def snakeden(b, m, f, li, g, rng):
    ridge(b, rng, -1, 1, -0.6, [(-1, 0.2), (-0.5, 0.42), (0.0, 0.5), (0.5, 0.36), (1, 0.16)], 0.012, 120)
    for x in np.arange(-0.95, 1, 0.16):
        oak(b, rng, x + 0.04 * rng.random(), 0.18 + 0.2 * (1 - abs(x)), 0.34, 130, False)
    m.disc(0.06, -0.3, 0.72, 255, 0.5)
    m.poly([(-0.2, -0.62), (-0.24, -0.3), (-0.1, -0.06), (0.05, 0.0), (0.2, -0.1), (0.3, -0.34), (0.26, -0.62)], 0)  # the cave's mouth
    oak(f, rng, -0.72, -0.62, 1.0, 255, False)
    oak(f, rng, 0.84, -0.66, 0.84, 255, False)
    f.poly([(-1, -1), (1, -1), (1, -0.6), (0.4, -0.66), (-0.3, -0.6), (-1, -0.58)])
    # a key hangs in the mouth of it, and shines
    g.disc(0.03, -0.2, 0.06)
    g.disc(0.03, -0.2, 0.034, 0)
    g.box(0.018, -0.47, 0.042, -0.25)
    g.box(0.042, -0.46, 0.085, -0.435)
    g.box(0.042, -0.4, 0.075, -0.38)
    li.disc(0.03, -0.3, 0.2, 60)


DREAMS = [minarets, galley, ulthar, pillars, kadath, sunset, ivyhouse, snakeden]


def dreamed(rng, k):
    """How much of it has been dreamed: whole about its heart, and torn away to nothing on one side."""
    nr = np.random.default_rng(900 + k)
    y, x = np.mgrid[1:-1:TILE * 1j, -1:1:TILE * 1j]
    n = np.zeros((TILE, TILE), np.float32)
    for o, a in ((3, 1.0), (6, 0.55), (12, 0.3), (24, 0.16)):
        small = Image.fromarray(nr.random((o + 3, o + 3)).astype(np.float32)).resize((TILE, TILE), Image.BICUBIC)
        n += a * (np.asarray(small) - 0.5)
    a = nr.random() * 2 * math.pi
    gone = 0.62 + 0.5 * (x * math.cos(a) + y * 0.5 * math.sin(a)) - 0.5 * (x * x + y * y) + 0.42 * n
    return np.clip((gone - 0.1) / 0.4, 0, 1)


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    look = sys.argv[sys.argv.index('--look') + 1] if '--look' in sys.argv else None
    out = next((a for a in args if a != look), 'public/wonders/half_dreams.png')
    sheet = np.zeros((TILE * 2, TILE * len(DREAMS), 3), np.float32)
    for k, draw in enumerate(DREAMS):
        rng = random.Random(40 + k)
        b, m, f, li, g = (Sheet() for _ in range(5))
        draw(b, m, f, li, g, rng)
        u = slice(k * TILE, (k + 1) * TILE)
        sheet[:TILE, u] = np.stack([b.out(0.006), m.out(0.001), f.out(0.004)], -1)
        sheet[TILE:, u] = np.stack([li.out(0.002), g.out(0.001), dreamed(rng, k)], -1)
    Image.fromarray((sheet * 255 + 0.5).astype(np.uint8), 'RGB').save(out, optimize=True)
    print(out, sheet.shape[1], 'x', sheet.shape[0])
    if look:
        tiles = []
        for k in range(len(DREAMS)):
            top, low = sheet[:TILE, k * TILE:(k + 1) * TILE], sheet[TILE:, k * TILE:(k + 1) * TILE]
            y = np.linspace(1, 0, TILE)[:, None, None]
            c = np.array([0.2, 0.3, 0.42]) * y + np.array([0.7, 0.58, 0.44]) * (1 - y)
            for i, v in ((0, 0.45), (1, 0.14), (2, 0.05)):
                c = c * (1 - top[..., i:i + 1]) + np.array([v, v, v * 1.2]) * top[..., i:i + 1]
            c = c + low[..., 0:1] * np.array([0.9, 0.7, 0.4]) + low[..., 1:2] * 0.5
            tiles.append(np.clip(c * (0.25 + 0.75 * low[..., 2:3]), 0, 1))
        im = np.concatenate([np.concatenate(tiles[:4], 1), np.concatenate(tiles[4:], 1)], 0)
        Image.fromarray((im * 255).astype(np.uint8)).resize((im.shape[1] * 2, im.shape[0] * 2), Image.LANCZOS).save(look)


if __name__ == '__main__':
    main()
