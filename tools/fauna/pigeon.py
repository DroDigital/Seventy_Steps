"""
The pigeons of Providence (docs/FAUNA_REALMS.md): of the black church on Federal Hill, "even the pigeons and swallows shunned its smoky eaves. Around other
towers and belfries his glass would reveal great flocks of birds, but they never rested here" ("The Haunter of the Dark"). `pigeon_perch` as it sits, walks and bows, `pigeon_fly` on the wing. Made in code (fowl.py).

Its measures, in life: 33 cm from bill to tail, 66 from tip to tip, 300 grams of it breast; a small round head on a neck that is thick below and thin above, the bill a slip of horn with
a white swelling at its root, the legs short and red. Here 1.2 times that, and drawn larger again. Four coats, as they go in any town: the blue with its two black bars, the chequered, the
dusky, and the pale one in twenty.
"""

from __future__ import annotations

from functools import partial
from types import SimpleNamespace

import numpy as np

import fliers
import fowl
import small
from bake import Kind
from coded import Body, Clay, Plate, coat, eye, fbm, hair, leaf, mix, ramp
from fowl import Fowl, Pose
from small import TAU, beat, held, looks, rung, swing, wander

J = {
    'body': (0.0, 0.132, -0.032), 'chest': (0.0, 0.156, 0.030), 'breast': (0.0, 0.142, 0.060), 'mantle': (0.0, 0.188, 0.022),
    'neck1': (0.0, 0.182, 0.062), 'neck2': (0.0, 0.214, 0.082), 'neck': (0.0, 0.242, 0.090), 'head': (0.0, 0.268, 0.094), 'jaw': (0.0, 0.266, 0.116),
    'tail1': (0.0, 0.118, -0.112),
    'wingL': (0.044, 0.178, 0.048), 'quillL': (0.046, 0.140, -0.044),
    'legL': (0.027, 0.098, 0.006), 'shankL': (0.027, 0.054, -0.014), 'footL': (0.027, 0.0095, 0.006),
}
BIRD = Fowl(J, ('neck1', 'neck2', 'neck'), turns=(0.10, 0.34, 0.66), still=0.85)
EYE = (0.0196, 0.2800, 0.1135)
EYE_R = 0.0052

EASE = (58.0, 74.0, 81.0)  # how steeply each piece of its neck rises: as it stands at ease,
DRAWN, SHORT = (46.0, 78.0, 84.0), 0.46  # drawn into its feathers, so that no neck is seen,
TALL = (78.0, 88.0, 92.0)
PECK = (-58.0, -76.0, -64.0)
PUFFED = (34.0, 88.0, 112.0)  # and arched, as he bows

BLUE, SLATE, PALE, DARK = (0.470, 0.500, 0.555), (0.275, 0.305, 0.365), (0.615, 0.635, 0.665), (0.135, 0.140, 0.160)
FEET, HORN, CERE = (0.560, 0.265, 0.245), (0.215, 0.205, 0.215), (0.800, 0.785, 0.760)


def v(*p):
    return np.array(p, float)


def head(c, at=(0, 0, 0)):
    o = np.asarray(at, float)
    c.ball('head', o + (0, 0.2755, 0.1030), (0.0222, 0.0222, 0.0262), k=0.010)
    c.ball('head', o + (0, 0.2820, 0.0960), (0.0195, 0.0165, 0.0220), k=0.010)
    c.cone('head', o + (0, 0.2720, 0.1160), o + (0, 0.2675, 0.1340), 0.0145, 0.0062, k=0.008, squash=(0.9, 1.0))
    c.cone('head', o + (0, 0.2665, 0.1320), o + (0, 0.2610, 0.1560), 0.0056, 0.0026, k=0.003, squash=(0.95, 1.0))
    c.ball('head', o + (0, 0.2715, 0.1365), (0.0056, 0.0042, 0.0070), k=0.003)  # the swelling at its root
    c.cone('jaw', o + (0, 0.2630, 0.1300), o + (0, 0.2590, 0.1510), 0.0046, 0.0022, k=0.003, squash=(0.95, 1.0))
    c.ball('jaw', o + (0, 0.2615, 0.1200), (0.0120, 0.0090, 0.0130), k=0.010)
    for m in (1, -1):
        c.ball('head', o + (m * EYE[0] * 0.93, EYE[1], EYE[2]), (0.0048, 0.0056, 0.0056), k=0.002)


def foot(half, at, bone='footL'):
    a = np.asarray(at, float)
    half.ball(bone, a, 0.0068, k=0.003)
    for out, long in ((-0.50, 0.030), (0.03, 0.036), (0.55, 0.030)):
        w = np.array([np.sin(out), 0.0, np.cos(out)])
        half.cone(bone, a + (0, -0.002, 0), a + w * long + (0, -0.0062, 0), 0.0050, 0.0030, k=0.003)
    half.cone(bone, a + (0, -0.002, 0), a + (0.002, -0.0062, -0.022), 0.0046, 0.0030, k=0.003)


def standing():
    c = Clay()
    c.cone('body', (0, 0.124, -0.072), (0, 0.140, -0.010), 0.046, 0.061, k=0.02, squash=(1.02, 0.98))
    c.cone('chest', (0, 0.143, -0.006), (0, 0.166, 0.040), 0.062, 0.054, k=0.02, squash=(1.02, 1.0))
    c.ball('breast', (0, 0.143, 0.050), (0.053, 0.058, 0.048), k=0.02)
    c.ball('mantle', (0, 0.186, 0.022), (0.046, 0.026, 0.042), k=0.018)
    c.cone('body', (0, 0.122, -0.078), (0, 0.108, -0.132), 0.036, 0.014, k=0.02, squash=(1.15, 0.75))
    pts = [v(*J[n]) for n in ('neck1', 'neck2', 'neck', 'head')]
    for n, a, b, ra, rb in zip(('neck1', 'neck2', 'neck'), pts, pts[1:], (0.046, 0.036, 0.029), (0.037, 0.030, 0.0235)):
        c.cone(n, a, b, ra, rb, k=0.016, squash=(0.95, 1.0))
    head(c)
    half = Clay()
    knee, hock, ankle = v(*J['legL']), v(*J['shankL']), v(*J['footL'])
    half.cone('legL', knee + v(-0.003, 0.004, -0.002), hock + v(0, 0.004, 0.001), 0.0240, 0.0092, k=0.014)
    half.cone('shankL', hock, ankle, 0.0066, 0.0060, k=0.003)
    foot(half, ankle)
    sh, q = v(*J['wingL']), v(*J['quillL'])
    half.cone('wingL', sh + v(0.003, -0.016, -0.006), q + v(0.005, 0.004, 0.0), 0.0445, 0.0400, k=0.008, squash=(0.40, 1.0), across=v(1, 0, 0))
    half.cone('quillL', q + v(0.005, 0.004, 0.0), v(0.026, 0.113, -0.128), 0.0385, 0.0140, k=0.010, squash=(0.40, 1.0), across=v(1, 0, 0))
    return c.extend(half).extend(half.mirrored())


# The folded wing's edge, from the side (z, y).
WING = ((0.046, 0.196), (0.064, 0.176), (0.058, 0.148), (0.034, 0.126), (-0.004, 0.106), (-0.050, 0.096), (-0.100, 0.094), (-0.150, 0.092), (-0.150, 0.112), (-0.100, 0.150), (-0.050, 0.182), (0.000, 0.204), (0.030, 0.208))


def on_wing(s):
    soft = 0.003 + 0.008 * ramp(0.01, 0.05, s.p[:, 2])
    return ramp(-1, 1, small.within(WING, s.p[:, [2, 1]]) / soft) * ramp(0.026, 0.038, np.abs(s.p[:, 0]) + 0.30 * np.clip(-0.05 - s.p[:, 2], 0, 1)) * (s.mark == 0) * (1 - s.on('foot', 'shank', 'neck', 'neck2', 'head', 'jaw'))


def folded():
    """The ends of the long feathers, crossed over the rump, and the tail."""
    out = []
    one = lambda n: {n: np.ones(11)}  # noqa: E731
    for k, (a, b, wide) in enumerate((((0.036, 0.128, -0.085), (0.008, 0.101, -0.196), 0.026), ((0.041, 0.137, -0.072), (0.015, 0.106, -0.180), 0.030), ((0.045, 0.144, -0.058), (0.023, 0.112, -0.160), 0.033))):
        p = Plate(leaf(a, b, wide, (0.8, 0.45, 0.0), cup=-0.25, most=0.35, blunt=0.55, foot=0.8), 0.004, one('quillL'), f'quill{k}')
        out += [p, p.mirrored()]
    for x, far in ((0.0, 0.0), (0.010, 0.5), (-0.010, 0.5), (0.019, 1.0), (-0.019, 1.0)):
        out.append(Plate(leaf((x * 0.7, 0.113 - 0.002 * far, -0.110), (x * 1.25, 0.082 + 0.001 * far, -0.222 + 0.004 * far), 0.028, (0, 1, -0.3), cup=-0.15, most=0.75, blunt=0.95, foot=0.75), 0.004, one('tail1'), 'tail'))
    return out


def under(rgb, s, which):
    """What lies on the feathers of every coat: the pale ones have no more than the ghost of it."""
    return mix(rgb, {'pale': (0.80, 0.785, 0.76), 'dusky': (0.205, 0.215, 0.240)}[which], {'pale': 0.86, 'dusky': 0.66}[which] * np.ones(len(s.p))) if which in ('pale', 'dusky') else rgb


def body_of(s, neck, which, hairs, worn):
    """Blue, darker on the head and the neck, and the neck green where it is turned one way and wine-red the other."""
    x, y, z = s.p.T
    rgb = mix(np.array(BLUE), PALE, 0.35 * ramp(0.45, 0.75, worn))
    rgb = mix(rgb, SLATE, neck)
    return rgb


def sheen(rgb, s, on, seed=7):
    """The green and the wine of its neck: a feather of the one beside a feather of the other, more the one toward the throat."""
    lies = fowl.slates(s, (0, 0.25, 0.06), (0, -0.8, -0.35), 0.010, 0.009, seed=seed)
    wine = np.clip(0.35 + 0.9 * (lies.own - 0.5) + 6.0 * (s.p[:, 2] - 0.085), 0, 1)
    gloss = mix(np.array((0.235, 0.395, 0.345)), (0.420, 0.270, 0.385), wine)
    return mix(rgb, gloss * (1 - 0.25 * lies.under + 0.20 * lies.edge)[:, None], on)


def paint(s, which='blue'):
    x, y, z = s.p.T
    hairs = np.clip(0.6 * hair(s, 0.0028, 0.013, 3) + 0.4 * hair(s, 0.007, 0.024, 9, ruffle=0.8), 0, 1)
    worn = fbm(s.p / 0.032, 4)
    up = s.n[:, 1]
    dark = np.clip(s.on('head', 'jaw', 'neck', 'neck2') + s.on('neck1') * ramp(0.176, 0.200, y) + 0.55 * s.on('breast', 'chest', 'mantle') * ramp(0.140, 0.178, y + 0.3 * (z - 0.05)) * ramp(0.030, 0.052, z), 0, 1)
    rgb = body_of(s, dark, which, hairs, worn)
    rump = s.on('body') * ramp(0.2, 0.6, up) * ramp(-0.050, -0.066, z) * ramp(-0.126, -0.112, z)
    rgb = mix(rgb, (0.78, 0.785, 0.785), rump)
    wing = on_wing(s)
    way = np.array([0.0, -0.50, -0.866])
    d = s.p - v(0, 0.190, 0.056)
    along = d @ way
    cov = fowl.slates(s, (0, 0.190, 0.056), way, 0.0155, 0.0125, across=(0, 0.866, -0.50), seed=3)
    far = fowl.slates(s, (0, 0.190, 0.056), way, 0.034, 0.0135, across=(0, 0.866, -0.50), seed=8)
    size = ramp(0.088, 0.112, along)
    pick = lambda n: getattr(cov, n) * (1 - size) + getattr(far, n) * size  # noqa: E731
    shield = mix(np.array(PALE), BLUE, 0.25 * ramp(0.4, 0.7, worn)) * (0.97 + 0.10 * (pick('own') - 0.5) - 0.16 * pick('under') + 0.08 * pick('edge'))[:, None]
    low = d @ np.array([0.0, 0.866, -0.50])
    for at, wide in ((0.098, 0.0085), (0.133, 0.0095)):  # the two bars, each across the whole wing and broken where one feather ends
        at = at + 0.28 * (low + 0.030) * 0.5 + 0.004 * (pick('own') - 0.5)
        shield = mix(shield, DARK, 0.94 * ramp(wide + 0.002, wide - 0.001, np.abs(along - at)))
    if which == 'chequered':
        dabs = ramp(0.15, 0.45, cov.edge + 0.9 * (cov.own - 0.35)) * ramp(0.010, 0.030, along) * ramp(0.100, 0.086, along)
        shield = mix(shield, (0.165, 0.175, 0.205), 0.88 * dabs)
    rgb = mix(rgb, shield, wing)
    rgb = mix(rgb, 0.25 * np.array(BLUE) + 0.75 * np.array(DARK), wing * ramp(0.160, 0.176, along))
    for k in range(3):
        rim = np.abs(2 * s.st[:, 1] - 1)
        g = mix(np.array(DARK) * (1.25 + 0.15 * k), BLUE, 0.55 * ramp(0.45, 0.05, s.st[:, 0]))
        rgb = mix(rgb, mix(g, (0.36, 0.38, 0.42), 0.5 * ramp(0.84, 1.0, rim)), s.plate(f'quill{k}') * 1.0)
    tail = np.array(BLUE) * (0.92 + 0.10 * (1 - ramp(0.12, 0.03, np.abs(2 * s.st[:, 1] - 1))))[:, None]
    rgb = mix(rgb, mix(tail, DARK, 0.92 * ramp(0.70, 0.76, s.st[:, 0]) * ramp(0.965, 0.945, s.st[:, 0])), s.plate('tail') * 1.0)
    rgb = under(rgb, s, which)
    rgb = sheen(rgb, s, {'pale': 0.35, 'dusky': 0.7}.get(which, 0.85) * (s.on('neck', 'neck2') * ramp(0.258, 0.246, y) + s.on('neck1') * ramp(0.174, 0.192, y)))
    rgb, hairs = face(rgb, s, hairs, v(0, 0, 0))
    bare = np.clip(s.on('shank', 'foot') * 1.0 + s.on('leg') * ramp(0.062, 0.055, y), 0, 1)
    ring = 0.5 + 0.5 * np.sin(y * TAU / 0.0042)
    rgb = coat(rgb, s, hairs * (1 - bare) + 0.55 * bare, deep=0.20, tips=0.12)
    rgb = mix(rgb, np.array(FEET) * (0.72 + 0.20 * s.ao + 0.10 * ring)[:, None], bare)
    return eyes(rgb, s, v(0, 0, 0))


def face(rgb, s, hairs, o):
    x, y, z = (s.p - o).T
    bill = s.on('head', 'jaw') * ramp(0.1290, 0.1325, z)
    rgb = mix(rgb, HORN, bill)
    rgb = mix(rgb, CERE, s.on('head') * ramp(0.0088, 0.0062, np.linalg.norm((s.p - o - v(0, 0.2725, 0.1365)) * (1, 1.15, 0.9), axis=1)) * ramp(0.2685, 0.2700, y))
    gape = bill * ramp(0.0012, 0.0004, np.abs(y - (0.2635 - 0.22 * (z - 0.132))))
    return mix(rgb, (0.06, 0.05, 0.05), 0.8 * gape), hairs * (1 - bill) + 0.55 * bill


def eyes(rgb, s, o):
    for m in (1.0, -1.0):
        rgb = eye(rgb, s, (m * EYE[0] * 1.10 + o[0], EYE[1] + o[1], EYE[2] + 0.0006 + o[2]), EYE_R, iris=(0.560, 0.235, 0.090), lid=(0.46, 0.45, 0.45))
    return rgb


# ---- as it sits ----

def _breath(s, f, n, count, far=1.0):
    a = 0.5 - 0.5 * np.cos(TAU * ((count * f / n) % 1.0) ** 0.85)
    b = 0.5 - 0.5 * np.cos(TAU * ((count * f / n - 0.10) % 1.0) ** 0.85)
    s.add('breast', (0, 0.0006, 0.0028), a * far).add('chest', (-0.9, 0, 0), b * far).add('wings', (0.3, -0.3, 1.2), b * far).add('tail1', (0.9, 0, 0), b * far)


def _roosts(f, n):
    """A ball of feathers on a ledge: its head drawn in, its feet under its breast, its tail hanging."""
    s = Pose(DRAWN, SHORT)
    s.add('body', (-6.0, 0, 0)).add('chest', (2.0, 0, 0)).add('at', (0, -0.060, 0.002)).add('breast', (0, 0.010, 0.012)).add('tail1', (-7.0, 0, 0)).add('wings', (1.5, -2.0, 6.0)).add('mantle', (0, 0.020, 0.022))
    s.add('reach', (0, 0.004, -0.008))
    _breath(s, f, n, round(n / 84))
    return s


REST = 900


def sit(f):
    """It sits among the others: looks out with one eye and then the other, in jerks, as they do; puts its bill into the feathers of its shoulder; shakes itself out; and is a ball again."""
    u = f / REST
    s = _roosts(f, REST)
    turn = looks(f, REST, [(60, (34, 6, 0)), (132, (22, 2, -7)), (210, (-30, 5, 0)), (266, (-42, 3, 6)), (330, (0, 8, 0)), (640, (46, 2, 0)), (690, (28, -4, -8)), (790, (-16, 6, 0)), (860, (0, 8, 0))], 7)
    s.add('look', turn).add('look', (1.2 * wander(u, 0.3, ((3, 1.0), (7, 0.6))), 0.8 * wander(u, 1.9, ((2, 1.0), (9, 0.5))), 0))
    s.add('at', (0.002 * wander(u, 0.8), 0, 0)).add('body', (0, 0, -1.2 * wander(u, 0.8)))
    preens = held(f, 372, 536, 26, 30)  # the bill goes into the shoulder of its left wing, and works there
    s.necks((20.0, 96.0, 140.0), preens).to('look', (104.0, 40.0, 14.0), preens).add('reach', (0.014, -0.004, -0.022), preens)
    s.add('look', (5.0 * np.sin(TAU * f / 13.0), 6.0 * np.sin(TAU * f / 9.5), 0), preens).add('jaw', (7.0, 0, 0), preens * (0.5 + 0.5 * np.sin(TAU * f / 9.5))).add('wingL', (4.0, -6.0, 12.0), preens)
    full = held(f, 560, 602, 16, 34)
    s.add('breast', (0, 0.003, 0.012), full).add('wings', (3.0, -5.0, 12.0), full).add('chest', (-4.0, 0, 0), full).add('reach', (0, 0.012, 0.004), full)
    s.add('look', (0, 0, 22.0), rung(f, 572, 7, 10)).add('chest', (0, 0, 8.0), rung(f, 575, 7, 10)).add('body', (0, 4.0, 0), rung(f, 577, 7, 9)).add('tail1', (0, 16.0, 0), rung(f, 580, 7, 10))
    return s


FEEDS = 540


def graze(f):
    """On the stones it pecks: three, a look, two more with a step between, a look round; each peck down and up in a fifth of a second, and the eye still between them."""
    u = f / FEEDS
    s = Pose(EASE)
    s.add('body', (2.0, 0, 0)).add('at', (0, -0.006, 0))
    _breath(s, f, FEEDS, 8, 0.8)
    low = max(held(f, 40, 150, 22, 24), held(f, 262, 372, 20, 26), held(f, 436, 500, 20, 26))
    s.add('body', (19.0, 0, 0), low).add('chest', (7.0, 0, 0), low).add('at', (0, -0.006, -0.006), low).necks((6.0, 4.0, 8.0), low).to('look', (0, 44.0, 0), low)
    for at, aside in ((58, 0), (84, 9), (112, -8), (284, 12), (312, 2), (340, -10), (456, 4), (480, -4)):
        k = beat(f, at, 15)
        s.necks(PECK, k).add('reach', (0, -0.022, 0.006), k).add('body', (15.0, 0, 0), k).add('chest', (8.0, 0, 0), k).add('at', (0, -0.014, 0.010), k).add('look', (aside, 24.0, 0), k).add('jaw', (14.0, 0, 0), beat(f, at + 3, 9)).add('tail1', (-5.0, 0, 0), k)
    s.add('look', looks(f, FEEDS, [(172, (38, 0, -6)), (214, (-34, 2, 5)), (250, (0, 0, 0)), (390, (-40, -2, 6)), (418, (14, 0, 0)), (516, (0, 0, 0))], 6))
    for at, side, out in ((98, 'L', 0.0), (326, 'R', 0.0), (400, 'L', 0.0), (412, 'R', 0.0)):
        s.add('foot' + side, (0, 0.016, 0.004), swing((f - at) / 12.0)).add('toes' + side, (34.0, 0, 0), swing((f - at) / 12.0))
    return s


ALERT = 360


def alert(f):
    """Up on its legs, thin, its neck out of its feathers: the head goes from one eye to the other."""
    u = f / ALERT
    s = Pose(TALL)
    s.add('body', (-7.0, 0, 0)).add('at', (0, 0.006, 0)).add('breast', (0, 0, -0.004)).add('wings', (0, 1.0, -1.0)).add('tail1', (4.0, 0, 0))
    turn = looks(f, ALERT, [(34, (30, -4, 0)), (78, (44, -2, -8)), (126, (-24, -5, 0)), (170, (-40, -3, 7)), (232, (-12, -6, 0)), (286, (26, -4, -5)), (336, (0, -4, 0))], 5)
    s.add('look', turn).add('chest', (0, 0.08 * turn[0], 0)).add('reach', (0, 0.006 * np.sin(TAU * 3 * u) ** 8, 0))
    _breath(s, f, ALERT, 6, 0.7)
    return s


WALK, STRIDE = 26, 0.17


def _steps(s, p, stride, lift, duty=0.60):
    for side, off, m in (('L', 0.0, 1), ('R', 0.5, -1)):
        q = (p + off) % 1.0
        if q < duty:
            z, y, toes = stride * duty * (0.5 - q / duty), 0.0, 24.0 * float(ramp(0.80, 1.0, q / duty))
        else:
            t = (q - duty) / (1 - duty)
            z, y, toes = stride * duty * (-0.5 + float(ramp(0.0, 1.0, t))), lift * np.sin(np.pi * t ** 0.85), 24.0 + 30.0 * np.sin(np.pi * t) - 24.0 * t
        s.add('foot' + side, (-0.006 * m * (q >= duty), y, z + 0.006)).add('toes' + side, (toes, 0, 0))
    over = np.cos(TAU * (p - duty / 2))
    s.add('at', (0.008 * over, -0.005 - 0.004 * np.cos(2 * TAU * (p - duty / 2)), 0)).add('body', (0, 0, -3.0 * over)).add('chest', (0, 0, 2.2 * over)).add('tail1', (0, 4.0 * over, 0))


def walk(f):
    """It walks as if it had somewhere to be, and its head goes with its feet: left behind, and thrown forward."""
    p = f / WALK
    s = Pose(EASE)
    s.add('body', (3.0 + 1.2 * np.cos(2 * TAU * p), 2.0 * np.sin(TAU * p), 0))
    _steps(s, p, STRIDE, 0.026)
    q = (2 * p + 0.22) % 1.0
    s.add('reach', (0, 0.002 * np.sin(TAU * q), 0.036 * (0.5 - q / 0.66 if q < 0.66 else -0.5 + float(ramp(0.66, 1.0, q)))))
    s.add('look', (0, 2.0 * np.sin(2 * TAU * p), 0))
    return s


BOW = 232


def bow(f):
    """He makes himself large for her: his neck a ruff, his tail a fan on the stones, he bows and comes up and treads round (the game turns him as he treads)."""
    u = f / BOW
    s = Pose(PUFFED)
    s.add('body', (-4.0, 0, 0)).add('breast', (0, 0.006, 0.014)).add('tail1', (6.0, 0, 0)).add('wings', (2.0, -2.0, 4.0)).add('look', (0, 12.0, 0))
    _steps(s, (u * 8) % 1.0, 0.030, 0.016)
    for at in (14, 72, 130, 188):
        k = beat(f, at, 40)
        s.add('body', (27.0, 0, 0), k).necks((-12.0, 30.0, 40.0), k * 0.9).to('look', (0, 42.0, 0), k).add('breast', (0, 0.004, 0.010), k).add('tail1', (16.0, 0, 0), k).add('wings', (2.0, -3.0, 6.0), k).add('at', (0, -0.008, 0), k)
        s.add('neck2', (0, 0, 0))
    return s


CALL = 72


def call(f):
    """It coos where it sits: the breast fills, the neck swells and sinks with each of the three."""
    s = _roosts(0, REST)
    s.add('look', (0, 8.0, 0))
    for at, long in ((4, 20), (22, 18), (38, 28)):
        k = beat(f, at, long)
        s.add('breast', (0, 0.005, 0.012), k).add('reach', (0, 0.008, 0.002), k).add('look', (0, 7.0, 0), k).add('chest', (-3.0, 0, 0), k).add('wings', (0.5, -1.0, 2.5), k).add('tail1', (-3.0, 0, 0), k)
    return s


SPRING = 11


def spring(f):
    s = _roosts(0, REST)
    s.add('look', (0, 8.0, 0))
    down, push = float(ramp(0, 5, f) * ramp(9, 5.5, f)), float(np.clip((f - 5.0) / 6.0, 0, 1)) ** 1.5
    opens, trails = float(ramp(2, 10, f)), float(ramp(5, 11, f))
    s.add('mantle', (0, -0.020, -0.022), float(ramp(0, 6, f)))
    s.necks(EASE, float(ramp(0, 6, f))).to('look', (0, -6.0, 0), float(ramp(0, 5, f))).add('reach', (0, 0.052, 0.046), push)
    s.add('at', (0, 0.040, 0), float(ramp(0, 5, f))).add('at', (0, -0.020, 0), down).add('at', (0, 0.088, 0.050), push).add('body', (12.0, 0, 0), down).add('body', (-8.0, 0, 0), push)
    s.add('wings', (6.0, -18.0, 46.0), opens).add('quills', (4.0, -16.0, 14.0), trails).add('tail1', (-12.0, 0, 0), push)
    return s


def still_clips(sk):
    made = lambda fn: (lambda f: BIRD.posed(fn(f)))  # noqa: E731
    return [small.solved(sk, 'sit', REST, made(sit), loop=True), small.solved(sk, 'graze', FEEDS, made(graze), loop=True), small.solved(sk, 'alert', ALERT, made(alert), loop=True),
            small.solved(sk, 'walk', WALK, made(walk), loop=True, stride=STRIDE), small.solved(sk, 'bow', BOW, made(bow), loop=True), small.solved(sk, 'call', CALL, made(call)), small.solved(sk, 'spring', SPRING, made(spring))]


# ---- on the wing ----

SPAN = 0.80
AIR = SimpleNamespace(span=SPAN, beat=11, beats=8, lift=44.0, level=7.0, fold=44.0, twist=18.0, heave=0.016, uneven=0.14, bending=1.0, hind=None, glide=(24, 6, 3))
O = v(0, -0.262, 0.010)
ROWS = [('armL', 0.0, 0.0), ('foreL', 0.100, 0.030), ('handL', 0.190, 0.030), ('endsL', 0.300, 0.050)]
FJ = [('body', None, (0, 0, 0)), ('tail', 'body', (0, 0.002, -0.100)), ('neck', 'body', (0, 0.006, 0.062)), ('head', 'neck', (0, 0.012, 0.092)), ('jaw', 'head', (0, 0.004, 0.126)),
      ('armL', 'body', (0.034, 0.016, 0.044)), ('foreL', 'armL', (0.100, 0.022, 0.022)), ('handL', 'foreL', (0.190, 0.024, 0.056)), ('endsL', 'handL', (0.300, 0.020, 0.018))]


def flying():
    c = Clay()
    c.cone('body', (0, -0.002, 0.040), (0, -0.002, -0.030), 0.052, 0.050, k=0.02, squash=(1.0, 0.92))
    c.ball('body', (0, -0.014, 0.034), (0.046, 0.044, 0.050), k=0.02)
    c.cone('body', (0, -0.002, -0.030), (0, 0.000, -0.118), 0.046, 0.016, k=0.02, squash=(1.1, 0.8))
    c.cone('neck', (0, 0.002, 0.052), (0, 0.010, 0.098), 0.040, 0.0240, k=0.02)
    head(c, O)
    half = Clay()
    sh, el, wr = (v(*j[2]) for j in FJ[-4:-1])
    half.cone('armL', sh + v(-0.006, -0.004, -0.008), el + v(0, 0, 0.010), 0.0200, 0.0115, k=0.02, squash=(1.0, 0.62), across=v(0, 0, 1))
    half.cone('foreL', el + v(0, 0, 0.010), wr + v(0, 0, 0.004), 0.0115, 0.0090, k=0.008, squash=(1.0, 0.7), across=v(0, 0, 1))
    half.cone('handL', wr + v(0, 0, 0.004), v(0.262, 0.023, 0.050), 0.0090, 0.0042, k=0.007, squash=(1.0, 0.7), across=v(0, 0, 1))
    for x in (0.012,):  # its feet, laid back under the tail
        half.cone('body', (x, -0.030, -0.066), (x, -0.020, -0.122), 0.0068, 0.0046, k=0.005)
    return c.extend(half).extend(half.mirrored())


def wings():
    lead = [(0.0, (0.020, 0.018, 0.058)), (0.25, (0.104, 0.024, 0.044)), (0.47, (0.190, 0.026, 0.070)), (0.72, (0.288, 0.022, 0.050)), (0.90, (0.368, 0.017, -0.008)), (1.0, (0.398, 0.014, -0.046))]
    trail = [(0.0, (0.022, 0.010, -0.094)), (0.25, (0.098, 0.015, -0.108)), (0.47, (0.182, 0.018, -0.096)), (0.72, (0.276, 0.018, -0.088)), (0.90, (0.356, 0.015, -0.078)), (1.0, (0.394, 0.013, -0.062))]
    w = fowl.sail(lead, trail, ROWS, rows=48, across=9, camber=0.08, fringe=((0.06, 0.50, 9, 0.005), (0.50, 0.98, 8, 0.013)), thick=0.007)
    out = [w, w.mirrored()]
    for k, a in enumerate((-27, 27, -18, 18, -9, 9, 0)):
        t = np.radians(a)
        out.append(Plate(leaf((0.006 * np.sign(a), 0.001 + 0.0006 * k, -0.096), (0.118 * np.sin(t), 0.003, -0.098 - 0.116 * np.cos(t)), 0.030, (0, 1, 0), cup=-0.12, most=0.75, blunt=0.95, foot=0.6), 0.0035, {'tail': np.ones(11)}, 'tail'))
    return out


def paint_wing(s, which='blue'):
    x, y, z = s.p.T
    hairs = np.clip(0.6 * hair(s, 0.0028, 0.013, 3) + 0.4 * hair(s, 0.007, 0.024, 9, ruffle=0.8), 0, 1)
    worn = fbm(s.p / 0.032, 4)
    up = s.n[:, 1]
    dark = np.clip(s.on('head', 'jaw', 'neck') + 0.7 * s.on('body') * ramp(0.034, 0.060, z), 0, 1)
    rgb = body_of(s, dark, which, hairs, worn)
    rgb = mix(rgb, (0.80, 0.805, 0.805), s.on('body') * ramp(0.1, 0.5, up) * ramp(-0.040, -0.056, z) * ramp(-0.112, -0.096, z))
    above = ramp(-0.05, 0.10, up)
    wing = s.plate('wing') * 1.0
    arm = s.on('arm', 'fore', 'hand') * 1.0
    u, c = s.st[:, 0], s.st[:, 1]
    at, own = fowl.quills(s, 20)
    cov = fowl.slates(s, (0, 0, 0), (0, 0, -1), 0.019, 0.015, across=(1, 0, 0), seed=3)
    near = mix(np.array(PALE), BLUE, 0.25 * ramp(0.4, 0.7, worn)) * (0.98 + 0.10 * (cov.own - 0.5) + 0.08 * cov.edge - 0.16 * cov.under)[:, None]
    if which == 'chequered':
        near = mix(near, (0.165, 0.175, 0.205), 0.88 * ramp(0.15, 0.45, cov.edge + 0.9 * (cov.own - 0.35)) * ramp(0.14, 0.22, c) * ramp(0.62, 0.55, u))
    far = np.array(PALE) * (1.0 - 0.24 * ramp(0.86, 0.99, at))[:, None]
    hand = ramp(0.44, 0.60, u + 0.12 * c)  # (the long feathers of the hand darken to their ends)
    far = mix(far, np.array(DARK) * 1.5, hand * (0.35 + 0.60 * ramp(0.35, 0.95, c)))
    top = mix(far, near, ramp(0.56, 0.50, c + 0.20 * np.clip(u - 0.5, 0, 1)))
    inner = ramp(0.53, 0.46, u)
    for mid, wide, ends in ((0.50, 0.052, 0.40), (0.76, 0.058, 0.53)):
        top = mix(top, DARK, 0.94 * ramp(wide + 0.018, wide - 0.006, np.abs(c - mid - 0.02 * (own - 0.5))) * ramp(ends, ends - 0.05, u) * inner)
    lit = mix(np.array((0.79, 0.795, 0.80)), (0.55, 0.57, 0.60), 0.55 * ramp(0.55, 0.98, c) + 0.35 * hand * ramp(0.3, 0.9, c))  # (under it he is nearly white: a flock that turns together flashes)
    both = top * above[:, None] + lit * (1 - above)[:, None]
    rgb = mix(rgb, both, wing)
    rgb = mix(rgb, mix(near, (0.79, 0.795, 0.80), ramp(0.05, -0.10, up)), arm)
    mantle = np.clip((s.on('body') + wing * ramp(0.052, 0.034, np.abs(x))) * ramp(0.1, 0.4, up) * ramp(-0.046, -0.030, z) * ramp(0.062, 0.040, z), 0, 1)
    rgb = mix(rgb, near, mantle)
    tail = np.array(BLUE) * (0.92 + 0.10 * (1 - ramp(0.12, 0.03, np.abs(2 * s.st[:, 1] - 1))))[:, None]
    rgb = mix(rgb, mix(tail, DARK, 0.92 * ramp(0.70, 0.76, s.st[:, 0]) * ramp(0.965, 0.945, s.st[:, 0])), s.plate('tail') * 1.0)
    rgb = under(rgb, s, which)
    rgb = sheen(rgb, s, {'pale': 0.35, 'dusky': 0.7}.get(which, 0.85) * s.on('neck') * ramp(0.094, 0.082, z))
    rgb, hairs = face(rgb, s, hairs, O)
    feet = s.on('body') * ramp(-0.022, -0.026, y - 0.10 * (z + 0.07)) * ramp(-0.064, -0.074, z) * ramp(0.020, 0.018, np.abs(x))
    rgb = coat(rgb, s, hairs * (1 - 0.7 * wing) + 0.55 * 0.7 * wing, deep=0.18, tips=0.12)
    rgb = mix(rgb, np.array(FEET) * 0.95, feet)
    return eyes(rgb, s, O)


COATS = ('chequered', 'dusky', 'pale')
ASIDE, OVER, AHEAD, BEHIND = (-1.35, 0.10), (-0.7, 0.75), (-0.45, 0.12), (2.6, 0.25)


def fly_clips(sk):
    strokes = fliers.flap(AIR, sk)
    return [strokes, fliers.glide(AIR, sk), fliers.rise(AIR, sk, strokes)]


def kind(name):
    if name == 'pigeon_fly':
        b = AIR.beat
        sheet = [('flap', round(b * k), AHEAD) for k in (0, 0.2, 0.4, 0.56, 0.75)] + [('flap', 0, OVER), ('flap', round(b * 0.3), ASIDE), ('flap', round(b * 0.7), OVER), ('glide', 0, AHEAD), ('glide', 100, OVER),
                 ('glide', 60, ASIDE), ('glide', 60, (0.4, -0.6)), ('glide', 60, OVER, 'chequered'), ('glide', 60, OVER, 'dusky'), ('glide', 60, OVER, 'pale')]
        return Kind(size=1.0, placed=None, skeleton=lambda: small.skeleton(FJ), weights=None, clips=fly_clips, sheet=sheet, limits=(4200, 1500, 480), height=round(SPAN / 2, 3), grounded=False,
                    made=lambda: Body(flying(), paint_wing, coats={w: partial(paint_wing, which=w) for w in COATS}, plates=wings(), step=0.0030, base=9000, page=512, soft=0.009, rounds=4, charts={'body': 'trunk', 'neck': 'trunk'}, boost={'head': 1.5, 'jaw': 1.3}))
    sheet = [('sit', 0, ASIDE), ('sit', 0, AHEAD), ('sit', 150, AHEAD), ('sit', 450, AHEAD), ('sit', 590, ASIDE), ('graze', 10, ASIDE), ('graze', 30, AHEAD), ('graze', 50, ASIDE), ('graze', 65, ASIDE), ('graze', 65, AHEAD),
             ('alert', 0, ASIDE), ('alert', 90, AHEAD), *[('walk', round(WALK * k / 4), ASIDE) for k in range(4)], ('bow', 0, ASIDE), ('bow', 34, ASIDE), ('bow', 34, AHEAD), ('call', 14, ASIDE),
             ('spring', 5, ASIDE), ('spring', 8, ASIDE), ('spring', 11, ASIDE), ('sit', 0, BEHIND), ('graze', 10, BEHIND), ('graze', 10, ASIDE, 'chequered'), ('graze', 10, ASIDE, 'dusky'), ('graze', 10, ASIDE, 'pale'), ('sit', 0, ASIDE, 'chequered')]
    return Kind(size=1.0, placed=None, skeleton=lambda: BIRD.sk, weights=None, clips=still_clips, sheet=sheet, limits=(4400, 1500, 480),
                made=lambda: Body(standing(), paint, coats={w: partial(paint, which=w) for w in COATS}, plates=folded(), step=0.0028, base=10000, page=512, soft=0.009, rounds=5,
                                  charts={'breast': 'trunk', 'chest': 'trunk', 'mantle': 'trunk', 'body': 'trunk', 'neck1': 'trunk', 'neck2': 'neck', 'quill?': 'wing?'}, boost={'head': 1.7, 'jaw': 1.4}),
                anchors={'eyeL': ('head', EYE), 'eyeR': ('head', (-EYE[0], *EYE[1:]))})
