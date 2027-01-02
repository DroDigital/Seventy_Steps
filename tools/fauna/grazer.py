"""
The gardens' grazers of Yuggoth (docs/FAUNA_REALMS.md): the tale gives the Outer Ones "fungoid gardens" and says no more; what feeds along their beds is ours. Low, blind, plated, the size of a cat, and akin
to nothing of Earth. Three were made in clay:
  a  round, seven plates about a middle like a bud's, on a fringe of feelers: a flower that walks. It was the garden's own over again, and one took it for a fungus.
  b  long and low, with no end that is its head: it lies along the kerb and combs the bed beside it with a rake of tines, under five plates hinged along its other side, like louvres, over pale gills.
  c  a hood on three stumps over a ring of tongues. It stood like a stool, and its shutting was a thing one could not see.
It is `b`. It has no fore and hind: a row of them goes along a bed the one way and comes back the other, and never turns. Touched by light the louvres fall to, one plate after the next.
"""

from __future__ import annotations

import numpy as np

import small
from bake import Kind
from coded import Body, Clay, Plate, fbm, leaf, mix, noise, ramp
from small import TAU, Stance, beat, euler, held, wander
from swimmers import sail

one = lambda n: {n: np.ones(11)}  # noqa: E731


# ---- the two that were not taken ----

def study_a():
    sk = small.skeleton([('stand', None, (0, 0, 0)), ('body', 'stand', (0, 0.08, 0))])
    c = Clay()
    c.ball('body', (0, 0.075, 0), (0.155, 0.060, 0.155), k=0.02)
    c.ball('body', (0, 0.120, 0), (0.060, 0.050, 0.060), k=0.03)
    plates = []
    for k in range(7):
        a = TAU * k / 7
        s, o = np.sin(a), np.cos(a)
        plates.append(Plate(leaf((0.055 * s, 0.130, 0.055 * o), (0.245 * s, 0.150, 0.245 * o), 0.215, (-0.3 * s, 1, -0.3 * o), bend=(0, 0.035, 0), cup=0.4, blunt=0.7), 0.016, one('body'), 'plate'))
    for k in range(26):
        a = TAU * k / 26
        c.cone('body', (0.140 * np.sin(a), 0.055, 0.140 * np.cos(a)), (0.195 * np.sin(a), 0.004, 0.195 * np.cos(a)), 0.012, 0.005, k=0.008)
    return sk, c, plates


def study_c():
    sk = small.skeleton([('stand', None, (0, 0, 0)), ('body', 'stand', (0, 0.15, 0))])
    c = Clay()
    c.cone('body', (0, 0.110, 0), (0, 0.215, 0), 0.165, 0.060, k=0.03)
    for k in range(3):
        a = TAU * k / 3 + 0.5
        c.cone('body', (0.095 * np.sin(a), 0.110, 0.095 * np.cos(a)), (0.125 * np.sin(a), 0.020, 0.125 * np.cos(a)), 0.045, 0.036, k=0.03)
    for k in range(11):
        a = TAU * k / 11
        c.cone('body', (0.060 * np.sin(a), 0.090, 0.060 * np.cos(a)), (0.085 * np.sin(a), 0.008, 0.085 * np.cos(a)), 0.013, 0.006, k=0.006)
    plates = []
    for row, (r0, y0, r1, y1, n) in enumerate(((0.030, 0.262, 0.145, 0.200, 5), (0.090, 0.225, 0.205, 0.105, 7))):
        for k in range(n):
            a = TAU * (k + 0.5 * row) / n
            s, o = np.sin(a), np.cos(a)
            plates.append(Plate(leaf((r0 * s, y0, r0 * o), (r1 * s, y1, r1 * o), 1.5 * TAU * r1 / n * 0.8, (-s, -0.6, -o), cup=0.5, blunt=0.9), 0.014, one('body'), 'plate'))
    return sk, c, plates


# ---- the one that was ----

# its plates, from its one end to the other: where each begins and ends along it, how far over it reaches, how high it stands
LOUVRES = [(-0.262, -0.112, 0.118, 0.118), (-0.176, -0.012, 0.150, 0.158), (-0.078, 0.092, 0.162, 0.176), (0.024, 0.186, 0.152, 0.160), (0.124, 0.268, 0.122, 0.122)]
HINGE = -0.098
TINES = np.linspace(-0.205, 0.205, 13)
JOINTS = [('stand', None, (0, 0, 0)), ('body', 'stand', (0, 0.070, 0)), ('endA', 'body', (0, 0.055, -0.120)), ('endB', 'body', (0, 0.055, 0.120)),
          *[(f'lid{k}', 'body', (HINGE, 0.046, 0.5 * (a + b))) for k, (a, b, _, up) in enumerate(LOUVRES)],
          *[(f'rake{k}', 'body', (0.095, 0.072, z)) for k, z in enumerate((-0.150, 0.0, 0.150))], *[(f'tip{k}', f'rake{k}', (0.168, 0.050, z)) for k, z in enumerate((-0.150, 0.0, 0.150))]]


def rake(z):
    return int(np.clip(round(z / 0.150) + 1, 0, 2))


def body_b():
    c = Clay()
    c.ball('body', (-0.006, 0.060, 0), (0.108, 0.056, 0.150), k=0.03)
    c.ball('endA', (-0.006, 0.050, -0.150), (0.088, 0.046, 0.108), k=0.05)
    c.ball('endB', (-0.006, 0.050, 0.150), (0.088, 0.046, 0.108), k=0.05)
    c.cone('body', (-0.030, 0.100, -0.110), (-0.030, 0.100, 0.110), 0.034, 0.034, k=0.04)
    for z in np.linspace(-0.215, 0.215, 11):  # what it goes on: a row of blunt feet under either side, such as a wet skirt has
        for x in (-0.090, 0.072):
            c.ball('endA' if z < -0.08 else 'endB' if z > 0.08 else 'body', (x * (1 - 1.6 * z * z / 0.10), 0.016, z), (0.024, 0.017, 0.017), k=0.012)
    for k, z in enumerate(np.linspace(-0.170, 0.170, 15)):  # the gills under its louvres
        high = 0.122 - 0.9 * z * z
        c.ball('body', (0.018, high - 0.022, z), (0.062, 0.030, 0.0042), k=0.003)
    for z in TINES:
        n = rake(z)
        out = 0.235 - 0.75 * z * z
        c.cone(f'rake{n}', (0.070, 0.062, z * 0.94), (0.5 * (0.070 + out), 0.082, z * 1.02), 0.0125, 0.0085, k=0.008)
        c.cone(f'tip{n}', (0.5 * (0.070 + out), 0.082, z * 1.02), (out, 0.014, z * 1.10), 0.0085, 0.0036, k=0.004)
    return c


def plates_b():
    out = []
    for k, (a, b, over, up) in enumerate(LOUVRES):
        mid = 0.5 * (a + b)
        tuck = lambda z, t: mid + (z - mid) * t  # noqa: E731
        lead = [(HINGE - 0.020, 0.030, tuck(a, 0.80)), (HINGE + 0.030, 2 * up - 0.055, tuck(a, 1.10)), (HINGE + over + 0.052, 0.116, tuck(a, 0.62))]
        trail = [(HINGE - 0.020, 0.030, tuck(b, 0.80)), (HINGE + 0.030, 2 * up - 0.040, tuck(b, 1.10)), (HINGE + over + 0.052, 0.122, tuck(b, 0.62))]
        grid = sail(lead, trail, 13, 9)
        v = np.linspace(-1, 1, 9)[None, :]
        u = np.linspace(0, 1, 13)[:, None]
        grid[..., 1] += 0.020 * (1 - v * v) * np.sin(np.pi * u)  # each a little vaulted
        grid[..., 0] += 0.022 * (1 - v * v) * u * u  # and its lip a bow
        out.append(Plate(grid, 0.015, {f'lid{k}': np.ones(13)}, f'plate{k}'))
    return out


SLATE, BLUE, RIM, FLESH, GILL, DEEP = (0.235, 0.230, 0.265), (0.390, 0.405, 0.455), (0.690, 0.640, 0.530), (0.470, 0.410, 0.370), (0.800, 0.720, 0.560), (0.160, 0.120, 0.115)


def coat(s):
    x, y, z = s.p.T
    rgb = mix(FLESH, DEEP, 0.55 * ramp(0.45, 0.70, fbm(s.p / 0.05, 3)))
    rgb = mix(rgb, (0.560, 0.500, 0.440), ramp(0.030, 0.010, y))
    gill = ramp(0.058, 0.085, y) * ramp(-0.055, -0.035, x) * ramp(0.100, 0.085, x) * s.on('body', 'endA', 'endB')
    rgb = mix(rgb, GILL, gill * (0.55 + 0.45 * np.cos(TAU * z / (0.340 / 14))))
    tine = s.on(*[f'rake{k}' for k in range(3)], *[f'tip{k}' for k in range(3)])
    rgb = mix(rgb, mix(np.broadcast_to(DEEP, rgb.shape), GILL, ramp(0.120, 0.215, x)), 0.9 * tine)
    lid = s.plate(*[f'plate{k}' for k in range(len(LOUVRES))])
    u, v = s.st.T
    grown = 0.5 + 0.5 * np.sin(TAU * (u * 6.0 + 0.35 * fbm(s.p / 0.05, 9)))  # it has grown by its lip, a ring to a year of that world
    shell = mix(SLATE, BLUE, 0.7 * grown)
    shell = mix(shell, DEEP, 0.55 * ramp(0.50, 0.72, fbm(s.p / (0.020, 0.040, 0.020), 15)))
    shell = mix(shell, RIM, 0.90 * ramp(0.84, 0.93, u) + 0.60 * ramp(0.90, 0.98, np.abs(2 * v - 1)))
    shell = mix(shell, (0.400, 0.430, 0.330), 0.55 * ramp(0.60, 0.74, fbm(s.p / 0.032, 23)) * ramp(0.75, 0.25, u))  # what of the garden has seeded on it
    inner = s.n[:, 1] < -0.05
    shell = np.where(inner[:, None], mix(np.broadcast_to(FLESH, shell.shape), GILL, 0.5 * np.ones(len(shell))), shell)
    rgb = mix(rgb, shell, lid)
    grain = noise(s.p / 0.0070, 11)
    return np.asarray(rgb) * (0.84 + 0.30 * grain)[:, None] * (0.42 + 0.58 * s.ao)[:, None]


def posed(s):
    out = {n: euler(*s[n]) for n, _, _ in JOINTS if n != 'stand'}
    out['at'] = {n: s[n + '@'] for n, _, _ in JOINTS if n != 'stand' and np.any(s[n + '@'])}
    return out


OPEN = (9.0, 16.0, 20.0, 16.0, 9.0)  # degrees each louvre stands up over how it was made, feeding...
HOME = -10.0  # ...and how far down it goes to be shut


def lids(s, much, breath=None, home=HOME):
    """Its louvres up by `much` (one number, or one to each); `breath`: how each stirs."""
    for k, deg in enumerate(OPEN):
        m = much[k] if np.ndim(much) else much
        s.add(f'lid{k}', (0, 0, home + (deg - HOME) * m + (breath[k] if breath is not None else 0.0)))
    return s


def raking(s, f, period, much=1.0):
    """Its tines go out over the bed, down into it, and are drawn in, a wave from one end of it to the other."""
    for k in range(3):
        p = TAU * (f / period - k / 3.0)
        s.add(f'rake{k}', (0, 0, 11.0 * np.sin(p)), much).add(f'rake{k}@', (0.020 * np.cos(p), 0, 0), much).add(f'tip{k}', (0, 0, -18.0 * np.sin(p - 0.9) - 5.0), much)
    return s


GRAZE = 576


def graze(f):
    s = Stance()
    u = f / GRAZE
    lids(s, 1.0, [3.2 * np.sin(TAU * (4 * u - 0.13 * k)) + 1.5 * wander(u, 0.17 * k) for k in range(5)])
    raking(s, f, 96.0)
    sway = float(np.sin(TAU * 2 * u))
    s.add('body', (1.1 * wander(u, 0.4), 0, -2.4 + 1.6 * np.sin(TAU * 6 * u))).add('body@', (0.006 * np.sin(TAU * 6 * u - 0.6), 0.002 * sway, 0))
    return s.add('endA', (2.2 * sway, 3.0 * wander(u, 0.1), 0)).add('endB', (2.2 * np.sin(TAU * 2 * u + 1.9), 3.0 * wander(u, 0.7), 0))


SIT = 480


def sit(f):
    """Between two mouthfuls: the rake held in, the louvres at half and breathing."""
    s = Stance()
    u = f / SIT
    lids(s, 0.55, [4.0 * np.sin(TAU * (3 * u - 0.16 * k)) for k in range(5)])
    for k in range(3):
        s.add(f'rake{k}', (0, 0, 10.0 + 2.0 * np.sin(TAU * (3 * u - 0.3 * k)))).add(f'tip{k}', (0, 0, -26.0))
    return s.add('endA', (0, 2.0 * np.sin(TAU * u), 0)).add('endB', (0, 2.0 * np.sin(TAU * u + 2.0), 0)).add('body', (0, 0, 0.8 * np.sin(TAU * 3 * u)))


WALK, STRIDE = 84, 0.085


def walk(f):
    """It goes along itself: drawn together from the one end, let out at the other."""
    s = Stance()
    p = f / WALK
    lids(s, 0.7, [5.0 * np.sin(TAU * (p - 0.15 * k)) for k in range(5)])
    w = float(np.sin(TAU * p))
    s.add('endA@', (0, 0.007 * max(0.0, w), 0.020 * w)).add('endB@', (0, 0.007 * max(0.0, -w), 0.020 * np.sin(TAU * p - 1.2))).add('body@', (0, 0.004 * np.sin(TAU * p - 0.8), 0))
    s.add('endA', (-5.0 * max(0.0, w), 0, 0)).add('endB', (5.0 * max(0.0, -w), 0, 0)).add('body', (1.4 * np.sin(TAU * p - 0.6), 0, 0))
    for k in range(3):
        s.add(f'rake{k}', (0, 0, 8.0)).add(f'tip{k}', (0, 0, -20.0 + 4.0 * np.sin(TAU * (p - 0.2 * k))))
    return s


def drawn(s, f, at=0):
    """Its rake in under it and its louvres to, one after the next, each striking home and lifting once by a hair; the whole of it pressed down."""
    shut = []
    for k in range(5):
        t = (f - at - 4.0 * k) / 9.0
        down = float(ramp(0.0, 1.0, t)) ** 1.7
        shut.append((1 - down) + 0.10 * beat(f, at + 4.0 * k + 15.0, 5))
    lids(s, np.array(shut) - 0.16 * (1 - np.array(shut).clip(0, 1)))
    into = float(ramp(0.0, 1.0, (f - at) / 13.0))
    for k in range(3):
        s.add(f'rake{k}@', (-0.112, -0.012, 0), into).add(f'rake{k}', (0, 0, -6.0), into).add(f'tip{k}', (0, 0, -40.0), into)
    low = float(ramp(0.0, 1.0, (f - at - 5) / 16.0))
    return s.add('body@', (0, -0.016, 0), low).add('endA@', (0, 0.0, 0.018), low).add('endB@', (0, 0.0, -0.018), low).add('body', (0, 0, -2.0 * beat(f, at + 10, 8)))


SHUT = 54


def shut(f):
    return drawn(Stance(), f)


OPENS = 210


def opens(f):
    """A louvre lifts by a finger's breadth, and waits; then the others; the rake feels its way out last of all."""
    s = drawn(Stance(), 200.0 + f)
    ajar = np.array([ramp(0.0, 1.0, (f - 14.0 - 17.0 * abs(k - 3)) / 30.0) for k in range(5)])
    wide = np.array([ramp(0.0, 1.0, (f - 96.0 - 11.0 * abs(k - 2)) / 52.0) for k in range(5)])
    lids(s, 0.22 * ajar + 0.94 * wide, [1.5 * np.sin(TAU * f / 40.0 - 0.8 * k) * ajar[k] for k in range(5)], home=0.0)
    up = float(ramp(0.0, 1.0, (f - 90.0) / 50.0))
    s.add('body@', (0, 0.016, 0), up).add('endA@', (0, 0, -0.018), up).add('endB@', (0, 0, 0.018), up)
    for k in range(3):
        out = float(ramp(0.0, 1.0, (f - 132.0 - 9.0 * k) / 52.0))
        s.add(f'rake{k}@', (0.112, 0.012, 0), out).add(f'rake{k}', (0, 0, 6.0), out).add(f'tip{k}', (0, 0, 40.0 - 5.0), out)
    return s


def clips(sk):
    make = lambda name, n, fn, **k: small.solved(sk, name, n, lambda f: posed(fn(f)), **k)  # noqa: E731
    return [make('graze', GRAZE, graze, loop=True), make('sit', SIT, sit, loop=True), make('walk', WALK, walk, loop=True, stride=STRIDE), make('shut', SHUT, shut), make('open', OPENS, opens)]


def still(sk):
    return [small.solved(sk, 'sit', 2, lambda f: {}, loop=True)]


def kind(name):
    if name in ('grazer_a', 'grazer_c'):
        sk, c, plates = (study_a if name == 'grazer_a' else study_c)()
        return Kind(size=1.0, placed=None, skeleton=lambda: sk, weights=None, clips=still, limits=(3000, 1000, 300), sheet=[('sit', 0, (-0.7, 0.35))], made=lambda: Body(c, lambda s: np.where(s.plate('plate')[:, None] > 0.5, SLATE, FLESH), plates=plates, step=0.006, base=9000, page=256, soft=0.02, rounds=3, smooth=3))
    along, over, back = (-1.5708, 0.25), (-0.9, 0.5), (1.9, 0.4)
    return Kind(size=1.0, placed=None, skeleton=lambda: small.skeleton(JOINTS), weights=None, clips=clips, limits=(5200, 1900, 520),
                sheet=[('graze', 0, over), ('graze', 32, over), ('graze', 64, over), ('graze', 0, (0.0, 0.1)), ('graze', 0, back), ('sit', 0, over), ('walk', 0, along), ('walk', 28, along), ('walk', 56, along), *[('shut', k, over) for k in (4, 10, 16, 24, 54)], *[('open', k, over) for k in (50, 90, 130, 170, 210)]],
                made=lambda: Body(body_b(), coat, plates=plates_b(), step=0.0052, base=14000, page=1024, soft=0.02, rounds=4, smooth=3, charts={'endA': 'body', 'endB': 'body'}))
