"""
The magah birds of the Dreamlands (docs/FAUNA_REALMS.md): "all the magah birds sang blithely as they flashed their seven colours in the sun" ("The Dream-Quest of Unknown Kadath").
A bird of paradise that never was: `magah_perch` as it sits and sings and `magah_fly` on the wing. Made in code (fowl.py). Its tail, four times as long as itself, is the game's own
(src/render/wonders/magahTail.ts), for what it is there for is to come after it: here are only the feathers that it grows out of.

It is as large as a jay, upright, with a fine bent bill, a fan of a crest and, at its breast's sides, the loose plumes that birds of paradise throw up as they sing. Its seven colours go
round it in their order: cold above, from the crown's ultramarine over blue and turquoise to the yellow-green of its rump, warm below, coral at the throat, orange, and gold at the vent, so that at the root of
the tail the two meet. Each feather has the next colour at its rim.
"""

from __future__ import annotations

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
    'body': (0.0, 0.168, -0.026), 'chest': (0.0, 0.206, 0.020), 'breast': (0.0, 0.196, 0.050), 'mantle': (0.0, 0.240, 0.004),
    'neck1': (0.0, 0.240, 0.040), 'neck': (0.0, 0.272, 0.054), 'head': (0.0, 0.300, 0.060), 'jaw': (0.0, 0.299, 0.082),
    'plume1': (0.0, 0.330, 0.046), 'tail1': (0.0, 0.126, -0.090),
    'wingL': (0.040, 0.226, 0.030), 'quillL': (0.042, 0.176, -0.040), 'fanL': (0.044, 0.196, 0.034),
    'legL': (0.022, 0.122, 0.008), 'shankL': (0.022, 0.066, -0.014), 'footL': (0.022, 0.0095, 0.006),
}


class Magah(Fowl):
    """With the loose plumes at the sides of its breast, `fanL`, which the kit's bird has not."""

    def __post_init__(self):
        super().__post_init__()
        joints = [(n, self.sk.names[self.sk.parent[i]] if self.sk.parent[i] >= 0 else None, tuple(self.sk.head[i])) for i, n in enumerate(self.sk.names) if not n.endswith('R')]
        self.sk = small.skeleton(joints + [('fanL', 'chest', self.joints['fanL'])])

    def posed(self, s):
        out = super().posed(s)
        for side, m in (('L', 1.0), ('R', -1.0)):
            pitch, yaw, roll = s['fans'] + s['fan' + side]
            out['fan' + side] = small.euler(pitch, m * yaw, m * roll)
        return out


BIRD = Magah(J, ('neck1', 'neck'), plume=('plume1',), turns=(0.28, 0.66), still=0.8)
EYE = (0.0186, 0.3130, 0.0800)
EYE_R = 0.0056
EASE, DRAWN, TALL = (66.0, 80.0), (34.0, 100.0), (82.0, 90.0)

# Its seven, in their order: the same the tail goes through (src/data/wondersFaunaWing.ts MAGAH.seven).
SEVEN = np.array([(0.155, 0.190, 0.560), (0.190, 0.440, 0.800), (0.200, 0.660, 0.730), (0.640, 0.740, 0.270), (0.940, 0.740, 0.240), (0.930, 0.500, 0.180), (0.850, 0.265, 0.205)])
HORN, LEGS, NIGHT = (0.860, 0.800, 0.620), (0.265, 0.300, 0.420), (0.060, 0.070, 0.180)


def v(*p):
    return np.array(p, float)


def seven(t):
    """Its colours from the first (0) to the last (6), each gone over into the next."""
    t = np.clip(np.asarray(t, float), 0, 6)
    k = np.minimum(t.astype(int), 5)
    f = t - k
    f = f * f * (3 - 2 * f)
    return SEVEN[k] * (1 - f)[:, None] + SEVEN[k + 1] * f[:, None]


def head(c, at=(0, 0, 0)):
    o = np.asarray(at, float)
    c.ball('head', o + (0, 0.3080, 0.0690), (0.0218, 0.0215, 0.0265), k=0.010)
    c.cone('head', o + (0, 0.3060, 0.0830), o + (0, 0.3015, 0.1000), 0.0140, 0.0062, k=0.008, squash=(0.9, 1.0))
    c.cone('head', o + (0, 0.3015, 0.0980), o + (0, 0.2965, 0.1200), 0.0060, 0.0042, k=0.003, squash=(0.85, 1.0))
    c.cone('head', o + (0, 0.2965, 0.1200), o + (0, 0.2870, 0.1365), 0.0042, 0.0016, k=0.002, squash=(0.9, 1.0))
    c.cone('jaw', o + (0, 0.2955, 0.0960), o + (0, 0.2905, 0.1180), 0.0044, 0.0030, k=0.003, squash=(0.9, 1.0))
    c.cone('jaw', o + (0, 0.2905, 0.1180), o + (0, 0.2850, 0.1300), 0.0030, 0.0014, k=0.002, squash=(0.9, 1.0))
    c.ball('jaw', o + (0, 0.2945, 0.0860), (0.0115, 0.0085, 0.0130), k=0.010)
    for m in (1, -1):
        c.ball('head', o + (m * EYE[0] * 0.93, EYE[1], EYE[2]), (0.0052, 0.0060, 0.0060), k=0.002)


def crest(at=(0, 0, 0), back=0.0):
    """A fan of five from the crown, laid back."""
    out = []
    o = np.asarray(at, float)
    for k, (x, up, long) in enumerate(((0.0, 0.0, 0.070), (0.010, -0.006, 0.060), (-0.010, -0.006, 0.060), (0.019, -0.014, 0.046), (-0.019, -0.014, 0.046))):
        root = o + (x * 0.35, 0.326 + up * 0.3, 0.058)
        tip = root + v(x * 1.3, 0.030 + up - back * 0.02, -long)
        out.append(Plate(leaf(root, tip, 0.0165, (0.0, 0.8, 0.5), bend=(0, 0.007, 0), cup=0.3, most=0.62, blunt=0.6, foot=0.35, rows=9, across=5), 0.0030, {'plume1': np.ones(9)}, 'crest'))
    return out


def foot(half, at):
    a = np.asarray(at, float)
    half.ball('footL', a, 0.0062, k=0.003)
    for out, long in ((-0.48, 0.026), (0.03, 0.031), (0.52, 0.026)):
        w = np.array([np.sin(out), 0.0, np.cos(out)])
        half.cone('footL', a + (0, -0.002, 0), a + w * long + (0, -0.0064, 0), 0.0044, 0.0028, k=0.003)
    half.cone('footL', a + (0, -0.002, 0), a + (0.002, -0.0064, -0.024), 0.0042, 0.0028, k=0.003)


def standing():
    c = Clay()
    c.cone('body', (0, 0.148, -0.058), (0, 0.178, -0.010), 0.040, 0.052, k=0.02, squash=(1.0, 0.98))
    c.cone('chest', (0, 0.186, -0.004), (0, 0.222, 0.024), 0.053, 0.045, k=0.02)
    c.ball('breast', (0, 0.194, 0.040), (0.043, 0.050, 0.038), k=0.02)
    c.ball('mantle', (0, 0.238, 0.004), (0.038, 0.024, 0.034), k=0.018)
    c.cone('body', (0, 0.142, -0.064), (0, 0.116, -0.110), 0.031, 0.013, k=0.02, squash=(1.1, 0.8))
    pts = [v(*J[n]) for n in ('neck1', 'neck', 'head')]
    for n, a, b, ra, rb in zip(('neck1', 'neck'), pts, pts[1:], (0.040, 0.030), (0.031, 0.0235)):
        c.cone(n, a, b, ra, rb, k=0.016, squash=(0.95, 1.0))
    head(c)
    half = Clay()
    knee, hock, ankle = v(*J['legL']), v(*J['shankL']), v(*J['footL'])
    half.cone('legL', knee + v(-0.002, 0.004, -0.002), hock + v(0, 0.005, 0.001), 0.0200, 0.0078, k=0.012)
    half.cone('shankL', hock, ankle, 0.0056, 0.0050, k=0.003)
    foot(half, ankle)
    sh, q = v(*J['wingL']), v(*J['quillL'])
    half.cone('wingL', sh + v(0.003, -0.016, -0.006), q + v(0.004, 0.004, 0.0), 0.0375, 0.0330, k=0.008, squash=(0.40, 1.0), across=v(1, 0, 0))
    half.cone('quillL', q + v(0.004, 0.004, 0.0), v(0.022, 0.126, -0.104), 0.0320, 0.0120, k=0.010, squash=(0.40, 1.0), across=v(1, 0, 0))
    return c.extend(half).extend(half.mirrored())


WING = ((0.036, 0.246), (0.050, 0.226), (0.044, 0.196), (0.024, 0.172), (-0.012, 0.148), (-0.050, 0.130), (-0.092, 0.110), (-0.126, 0.100), (-0.128, 0.120), (-0.092, 0.160), (-0.050, 0.206), (-0.010, 0.240), (0.016, 0.254))


def on_wing(s):
    soft = 0.003 + 0.006 * ramp(0.01, 0.04, s.p[:, 2])
    return ramp(-1, 1, small.within(WING, s.p[:, [2, 1]]) / soft) * ramp(0.022, 0.032, np.abs(s.p[:, 0]) + 0.30 * np.clip(-0.04 - s.p[:, 2], 0, 1)) * (s.mark == 0) * (1 - s.on('foot', 'shank', 'neck', 'head', 'jaw'))


def folded():
    """The ends of its long feathers; the loose plumes at the sides of its breast, laid back along the wing; and what the tail grows out of."""
    out = []
    one = lambda n, k=11: {n: np.ones(k)}  # noqa: E731
    for k, (a, b, wide) in enumerate((((0.030, 0.150, -0.070), (0.008, 0.094, -0.150), 0.022), ((0.035, 0.164, -0.058), (0.014, 0.106, -0.138), 0.025), ((0.039, 0.176, -0.044), (0.020, 0.118, -0.122), 0.027))):
        p = Plate(leaf(a, b, wide, (0.8, 0.45, 0.0), cup=-0.25, most=0.35, blunt=0.55, foot=0.8), 0.0036, one('quillL'), f'quill{k}')
        out += [p, p.mirrored()]
    for k, (y, tip, wide) in enumerate(((0.206, (0.058, 0.172, -0.116), 0.020), (0.196, (0.055, 0.148, -0.104), 0.021), (0.184, (0.050, 0.126, -0.088), 0.021), (0.172, (0.044, 0.110, -0.068), 0.020))):
        p = Plate(leaf((0.040 - 0.003 * k, y, 0.036), tip, wide, (1.0, 0.2, 0.1), bend=(0.006, -0.006, 0), cup=-0.2, most=0.60, blunt=0.3, foot=0.4), 0.0030, one('fanL'), 'fan')
        out += [p, p.mirrored()]
    for x, long in ((0.0, 0.120), (0.010, 0.108), (-0.010, 0.108), (0.019, 0.090), (-0.019, 0.090)):
        out.append(Plate(leaf((x * 0.6, 0.121, -0.086), (x * 1.5, 0.121 - 0.62 * long, -0.086 - 0.78 * long), 0.026, (0, 0.8, -0.6), cup=-0.2, most=0.6, blunt=0.6, foot=0.6), 0.0036, one('tail1'), 'tail'))
    return out


def plumage(s, along, warm, seed=3):
    """Cold above and warm below, each feather of it with the next colour at its rim: `along` 0..1 from the crown to the tail, `warm` 0..1."""
    lies = fowl.slates(s, (0, 0.24, 0.03), (0, -0.66, -0.75), 0.0150, 0.0120, seed=seed)
    t = np.clip(along, 0, 1) + 0.05 * (lies.own - 0.5)
    step = 0.55 * lies.edge
    cold, hot = seven(0.15 + 3.1 * t + step), seven(6.0 - 2.1 * t - step)
    rgb = mix(cold, hot, warm)
    return rgb * (1 - 0.30 * lies.under + 0.16 * lies.edge - 0.10 * lies.shaft)[:, None]


def paint(s):
    x, y, z = s.p.T
    hairs = np.clip(0.6 * hair(s, 0.0028, 0.013, 3) + 0.4 * hair(s, 0.007, 0.024, 9, ruffle=0.8), 0, 1)
    along = (v(0, 0.326, 0.070) - s.p) @ v(0, 0.80, 0.60) / 0.285
    side = np.interp(z, [-0.11, -0.05, 0.0, 0.04, 0.06, 0.10], [0.118, 0.138, 0.178, 0.226, 0.268, 0.300])  # (the line along its side under which it is warm)
    warm = ramp(0.007, -0.007, y - side - 0.10 * (np.abs(x) - 0.03)) * (1 - s.on('head', 'neck') * ramp(0.302, 0.306, y))
    rgb = plumage(s, along, warm)
    wing = on_wing(s) * ramp(0.02, 0.38, s.n[:, 0] * np.sign(x))  # (and not on its back between them)
    way = np.array([0.0, -0.66, -0.75])
    d = s.p - v(0, 0.238, 0.036)
    far = d @ way
    a = fowl.slates(s, (0, 0.238, 0.036), way, 0.0135, 0.0110, across=(0, 0.75, -0.66), seed=4)
    b = fowl.slates(s, (0, 0.238, 0.036), way, 0.0300, 0.0120, across=(0, 0.75, -0.66), seed=8)
    size = ramp(0.066, 0.084, far)
    pick = lambda n: getattr(a, n) * (1 - size) + getattr(b, n) * size  # noqa: E731
    cover = seven(1.9 - 1.9 * ramp(0.0, 0.110, far) + 1.5 * pick('edge') * (0.55 + 0.45 * size) + 0.25 * (pick('own') - 0.5)) * (1 - 0.30 * pick('under') - 0.12 * pick('shaft'))[:, None]
    rgb = mix(rgb, cover, wing)
    for k in range(3):
        rim = np.abs(2 * s.st[:, 1] - 1)
        g = seven(0.2 + 2.2 * ramp(0.78, 1.0, rim) + 3.6 * ramp(0.90, 1.0, s.st[:, 0]))
        rgb = mix(rgb, g * (1 - 0.35 * ramp(0.10, 0.02, rim))[:, None], s.plate(f'quill{k}') * 1.0)
    rgb = mix(rgb, seven(6.1 - 2.4 * ramp(0.15, 1.0, s.st[:, 0])) * (0.92 + 0.14 * ramp(0.5, 1.0, s.st[:, 0]))[:, None], s.plate('fan') * 1.0)
    rgb = mix(rgb, seven(3.1 + 1.6 * ramp(0.2, 1.0, s.st[:, 0])), s.plate('tail') * 1.0)
    rgb = mix(rgb, seven(0.1 + 2.3 * ramp(0.35, 1.0, s.st[:, 0])), s.plate('crest') * 1.0)
    rgb, hairs = face(rgb, s, hairs, v(0, 0, 0))
    bare = np.clip(s.on('shank', 'foot') * 1.0 + s.on('leg') * ramp(0.076, 0.068, y), 0, 1)
    ring = 0.5 + 0.5 * np.sin(y * TAU / 0.0042)
    rgb = coat(rgb, s, hairs * (1 - bare) + 0.55 * bare, deep=0.18, tips=0.12)
    rgb = mix(rgb, np.array(LEGS) * (0.72 + 0.20 * s.ao + 0.12 * ring)[:, None], bare)
    return eyes(rgb, s, v(0, 0, 0))


def face(rgb, s, hairs, o):
    """A mask as dark as the night behind the eye, and a bill of old ivory."""
    x, y, z = (s.p - o).T
    bill = s.on('head', 'jaw') * ramp(0.0950, 0.0985, z)
    mask = s.on('head', 'neck', 'jaw') * ramp(0.0085, 0.0055, np.abs(y - (0.3115 - 0.10 * (0.085 - z)))) * ramp(0.030, 0.050, z)
    mask = np.maximum(mask, s.on('head') * ramp(0.088, 0.094, z))
    rgb = mix(rgb, NIGHT, mask)
    rgb = mix(rgb, HORN, bill)
    gape = bill * ramp(0.0017, 0.0002, np.abs(y - (0.2962 - 0.24 * (z - 0.098) - 2.4 * np.clip(z - 0.117, 0, 1) ** 1.3 * 0.25)))
    return mix(rgb, (0.34, 0.25, 0.16), 0.65 * gape), hairs * (1 - bill) + 0.55 * bill


def eyes(rgb, s, o):
    for m in (1.0, -1.0):
        rgb = eye(rgb, s, (m * EYE[0] * 1.10 + o[0], EYE[1] + o[1], EYE[2] + 0.0006 + o[2]), EYE_R, iris=(0.50, 0.33, 0.12), lid=(0.62, 0.66, 0.72))
    return rgb


# ---- as it sits ----

def _breath(s, f, n, count, far=1.0):
    a = 0.5 - 0.5 * np.cos(TAU * ((count * f / n) % 1.0) ** 0.85)
    b = 0.5 - 0.5 * np.cos(TAU * ((count * f / n - 0.10) % 1.0) ** 0.85)
    s.add('breast', (0, 0.0006, 0.0024), a * far).add('chest', (-0.9, 0, 0), b * far).add('wings', (0.3, -0.3, 1.2), b * far).add('tail1', (1.2, 0, 0), b * far).add('fans', (0, 0, 2.0), b * far)


def _sits(f, n):
    s = Pose(EASE)
    s.add('body', (-8.0, 0, 0)).add('at', (0, -0.050, 0.002)).add('breast', (0, 0.002, 0.003)).add('plume1', (6.0, 0, 0))
    _breath(s, f, n, round(n / 64))
    return s


REST = 720


def sit(f):
    """It looks about, its crest up and down with what it thinks of it; draws a feather of its breast through its bill; hops round where it is."""
    u = f / REST
    s = _sits(f, REST)
    turn = looks(f, REST, [(44, (30, -2, 0)), (96, (48, 4, -9)), (150, (-22, -4, 0)), (206, (-44, 2, 9)), (262, (0, 0, 0)), (470, (26, -6, 0)), (520, (-14, 2, 6)), (580, (-36, -4, 0)), (660, (0, 0, 0))], 5)
    s.add('look', turn).add('look', (1.2 * wander(u, 0.3, ((3, 1.0), (7, 0.6))), 0.8 * wander(u, 1.9, ((2, 1.0), (9, 0.5))), 0))
    for at in (40, 146, 466, 576):
        s.add('plume1', (-30.0, 0, 0), beat(f, at, 46))
        s.add('tail1', (-9.0, 0, 0), beat(f, at + 4, 22))
    preens = held(f, 300, 420, 20, 24)
    s.necks((96.0, 30.0), preens).to('look', (16.0, 84.0, 0.0), preens).add('reach', (0.004, -0.008, 0.012), preens)
    s.add('reach', (0, 0.010 * (0.5 + 0.5 * np.sin(TAU * f / 22.0)), 0.004 * np.sin(TAU * f / 22.0)), preens).add('jaw', (8.0, 0, 0), preens * (0.5 + 0.5 * np.sin(TAU * f / 11.0))).add('breast', (0, 0.002, 0.006), preens)
    s.add('wings', (1.0, -4.0, 7.0), held(f, 426, 462, 10, 20)).add('chest', (0, 0, 7.0), rung(f, 430, 7, 10)).add('look', (0, 0, 18.0), rung(f, 428, 7, 10)).add('tail1', (0, 12.0, 0), rung(f, 434, 8, 12)).add('fans', (0, -6.0, 16.0), held(f, 426, 462, 8, 22))
    return s


SONG = 460


def sing(f):
    """
    It leans out, throws up the plumes at its breast, lets its wings fall half open and shivering, and sings with its whole body: three phrases, each higher than the last, its throat going, its crest
    up, its tail beating time; and between them it is still, and hears whether another answers.
    """
    s = _sits(f, SONG)
    up = held(f, 18, 420, 30, 34)
    s.add('body', (20.0, 0, 0), up).add('chest', (-4.0, 0, 0), up).add('at', (0, 0.018, 0.012), up).necks((74.0, 72.0), up).add('look', (0, -20.0, 0), up).add('plume1', (-46.0, 0, 0), up)
    s.add('wings', (6.0, -14.0, 20.0), up).add('quills', (4.0, -10.0, 5.0), up).add('fans', (10.0, -46.0, 58.0), up).add('tail1', (-20.0, 0, 0), up)
    shiver = up * np.sin(TAU * f / 5.0)
    s.add('wings', (0, 0, 3.0), shiver).add('fans', (0, 3.0, 4.0), up * np.sin(TAU * f / 5.0 - 1.0))
    for at, long, far, notes in ((52, 84, 0.8, 7), (166, 92, 0.9, 9), (288, 118, 1.0, 13)):
        k = held(f, at, at + long, 10, 16)
        t = (f - at) / long
        note = k * (0.5 - 0.5 * np.cos(TAU * notes * np.clip(t, 0, 1)))
        s.add('jaw', (17.0 * far, 0, 0), 0.35 * k + 0.65 * note).add('look', (9.0 * np.sin(TAU * 1.5 * t), -8.0 * far, 0), k).add('look', (0, -5.0, 0), note)
        s.add('breast', (0, 0.003, 0.008), 0.5 * k + 0.5 * note).add('reach', (0, 0.008, 0.002), 0.6 * k + 0.4 * note).add('tail1', (-9.0 * np.cos(TAU * notes * 0.5 * t), 0, 0), k).add('chest', (-4.0, 0, 0), k * far)
        s.add('at', (0, 0.003, 0), note)
    for at, turn in ((146, 26.0), (266, -30.0)):
        s.add('look', (turn, 10.0, 6.0), held(f, at, at + 18, 7, 9))
    return s


ALERT = 300


def alert(f):
    s = Pose(TALL)
    u = f / ALERT
    s.add('body', (-16.0, 0, 0)).add('at', (0, -0.014, 0)).add('breast', (0, 0, -0.004)).add('wings', (0, 1.0, -1.0)).add('plume1', (-34.0, 0, 0))
    turn = looks(f, ALERT, [(30, (34, -2, 0)), (74, (48, 0, -9)), (118, (-28, -4, 0)), (170, (-46, 0, 8)), (226, (12, -5, 0)), (276, (0, -2, 0))], 4)
    s.add('look', turn).add('chest', (0, 0.08 * turn[0], 0))
    for at in (28, 116, 224):
        s.add('tail1', (-14.0, 0, 0), beat(f, at, 18)).add('plume1', (-10.0, 0, 0), beat(f, at, 24))
    _breath(s, f, ALERT, 6, 0.7)
    return s


SPRING = 11


def spring(f):
    s = _sits(0, REST)
    down, push = float(ramp(0, 5, f) * ramp(9, 5.5, f)), float(np.clip((f - 5.0) / 6.0, 0, 1)) ** 1.5
    opens, trails = float(ramp(2, 10, f)), float(ramp(5, 11, f))
    s.to('look', (0, -6.0, 0), float(ramp(0, 5, f)))
    s.add('at', (0, 0.034, 0), float(ramp(0, 7, f))).add('reach', (0, 0.030, 0.030), push)
    s.add('at', (0, -0.030, 0), down).add('at', (0, 0.070, 0.060), push).add('body', (22.0, 0, 0), down).add('body', (26.0, 0, 0), push)
    s.add('wings', (6.0, -18.0, 46.0), opens).add('quills', (4.0, -16.0, 14.0), trails).add('tail1', (-12.0, 0, 0), push).add('fans', (0, -6.0, 10.0), opens)
    return s


def still_clips(sk):
    made = lambda fn: (lambda f: BIRD.posed(fn(f)))  # noqa: E731
    return [small.solved(sk, 'sit', REST, made(sit), loop=True), small.solved(sk, 'sing', SONG, made(sing), loop=True), small.solved(sk, 'alert', ALERT, made(alert), loop=True), small.solved(sk, 'spring', SPRING, made(spring))]


# ---- on the wing ----

SPAN = 0.64
AIR = SimpleNamespace(span=SPAN, beat=13, beats=6, lift=46.0, level=8.0, fold=46.0, twist=18.0, heave=0.030, uneven=0.14, bending=1.0, hind=None, glide=(14, 2, 4))
O = v(0, -0.284, 0.022)
ROWS = [('armL', 0.0, 0.0), ('foreL', 0.085, 0.026), ('handL', 0.160, 0.026), ('endsL', 0.235, 0.040)]
FJ = [('body', None, (0, 0, 0)), ('tail', 'body', (0, 0.002, -0.088)), ('neck', 'body', (0, 0.008, 0.052)), ('head', 'neck', (0, 0.014, 0.078)), ('jaw', 'head', (0, 0.014, 0.104)), ('plume1', 'head', (0, 0.046, 0.068)),
      ('armL', 'body', (0.030, 0.014, 0.036)), ('foreL', 'armL', (0.085, 0.020, 0.018)), ('handL', 'foreL', (0.160, 0.022, 0.044)), ('endsL', 'handL', (0.235, 0.018, 0.016))]


def flying():
    c = Clay()
    c.cone('body', (0, -0.002, 0.034), (0, -0.002, -0.028), 0.043, 0.042, k=0.02, squash=(1.0, 0.94))
    c.cone('body', (0, -0.002, -0.028), (0, 0.000, -0.102), 0.039, 0.014, k=0.02, squash=(1.05, 0.85))
    c.cone('neck', (0, 0.002, 0.044), (0, 0.014, 0.086), 0.034, 0.0230, k=0.02)
    head(c, O)
    half = Clay()
    sh, el, wr = (v(*j[2]) for j in FJ[-4:-1])
    half.cone('armL', sh + v(-0.006, -0.004, -0.008), el + v(0, 0, 0.008), 0.0170, 0.0100, k=0.02, squash=(1.0, 0.62), across=v(0, 0, 1))
    half.cone('foreL', el + v(0, 0, 0.008), wr + v(0, 0, 0.003), 0.0100, 0.0078, k=0.008, squash=(1.0, 0.7), across=v(0, 0, 1))
    half.cone('handL', wr + v(0, 0, 0.003), v(0.210, 0.021, 0.040), 0.0078, 0.0038, k=0.007, squash=(1.0, 0.7), across=v(0, 0, 1))
    half.cone('body', (0.011, -0.028, -0.056), (0.011, -0.018, -0.104), 0.0060, 0.0040, k=0.005)
    return c.extend(half).extend(half.mirrored())


def wings():
    lead = [(0.0, (0.018, 0.016, 0.048)), (0.25, (0.088, 0.022, 0.036)), (0.48, (0.160, 0.024, 0.056)), (0.72, (0.236, 0.020, 0.044)), (0.90, (0.298, 0.016, 0.004)), (1.0, (0.318, 0.013, -0.030))]
    trail = [(0.0, (0.020, 0.008, -0.086)), (0.25, (0.082, 0.013, -0.104)), (0.48, (0.152, 0.016, -0.104)), (0.72, (0.226, 0.016, -0.100)), (0.90, (0.288, 0.014, -0.086)), (1.0, (0.314, 0.012, -0.056))]
    w = fowl.sail(lead, trail, ROWS, rows=46, across=9, camber=0.08, fringe=((0.06, 0.50, 7, 0.006), (0.50, 0.98, 7, 0.018)), thick=0.0062)
    out = [w, w.mirrored(), *crest(O, back=1.0)]
    for x, long in ((0.0, 0.120), (0.012, 0.110), (-0.012, 0.110), (0.024, 0.094), (-0.024, 0.094)):
        out.append(Plate(leaf((x * 0.5, 0.001, -0.084), (x * 1.9, 0.000, -0.084 - long), 0.028, (0, 1, 0), cup=-0.15, most=0.6, blunt=0.6, foot=0.6), 0.0034, {'tail': np.ones(11)}, 'tail'))
    for k, (z, tip, wide) in enumerate((((0.016), (0.052, -0.022, -0.130), 0.020), ((0.006), (0.040, -0.032, -0.120), 0.020))):  # (its breast's plumes, blown back along it)
        p = Plate(leaf((0.034 - 0.006 * k, -0.014 - 0.008 * k, z), tip, wide, (0.8, -0.4, 0.0), bend=(0.008, -0.008, 0), cup=-0.2, most=0.6, blunt=0.3, foot=0.4), 0.0030, {'body': np.ones(11)}, 'fan')
        out += [p, p.mirrored()]
    return out


def paint_wing(s):
    x, y, z = s.p.T
    hairs = np.clip(0.6 * hair(s, 0.0028, 0.013, 3) + 0.4 * hair(s, 0.007, 0.024, 9, ruffle=0.8), 0, 1)
    worn = fbm(s.p / 0.03, 4)
    up = s.n[:, 1]
    along = (0.092 - z) / 0.19
    warm = ramp(0.006, -0.006, y - np.interp(z, [-0.10, 0.0, 0.05, 0.09], [-0.004, -0.008, 0.002, 0.016]))
    lies = fowl.slates(s, (0, 0.05, 0.09), (0, 0, -1), 0.0150, 0.0120, across=(1, 0, 0), seed=3)
    t = np.clip(along, 0, 1) + 0.05 * (lies.own - 0.5)
    rgb = mix(seven(0.15 + 3.1 * t + 0.55 * lies.edge), seven(6.0 - 2.1 * t - 0.55 * lies.edge), warm) * (1 - 0.28 * lies.under + 0.14 * lies.edge)[:, None]
    above = ramp(-0.05, 0.10, up)
    wing = s.plate('wing') * 1.0
    arm = s.on('arm', 'fore', 'hand') * 1.0
    u, c = s.st[:, 0], s.st[:, 1]
    at, own = fowl.quills(s, 17)
    cov = fowl.slates(s, (0, 0, 0), (0, 0, -1), 0.0165, 0.0130, across=(1, 0, 0), seed=3)
    near = seven(1.9 - 1.2 * ramp(0.05, 0.50, c) + 1.5 * cov.edge + 0.25 * (cov.own - 0.5)) * (1 - 0.30 * cov.under)[:, None]
    far = seven(0.25 + 1.7 * ramp(0.72, 0.99, at) + 0.3 * (own - 0.5) + 4.1 * ramp(0.90, 0.985, c)) * (1 - 0.30 * ramp(0.16, 0.05, np.abs(at - 0.42)))[:, None]
    top = mix(far, near, ramp(0.52, 0.46, c + 0.12 * (u - 0.5)))
    below = seven(5.9 - 1.9 * ramp(0.02, 0.60, c) - 0.5 * ramp(0.72, 0.99, at)) * (0.95 - 0.16 * ramp(0.45, 0.95, c) + 0.06 * (worn - 0.5))[:, None]  # (under them it is coral and gold: with each stroke it is another bird)
    both = top * above[:, None] + below * (1 - above)[:, None]
    rgb = mix(rgb, both, wing)
    rgb = mix(rgb, mix(near, seven(np.full(len(x), 5.9)), ramp(0.05, -0.10, up)), arm)
    rgb = mix(rgb, seven(3.1 + 1.6 * ramp(0.2, 1.0, s.st[:, 0])), s.plate('tail') * 1.0)
    rgb = mix(rgb, seven(6.1 - 2.4 * ramp(0.15, 1.0, s.st[:, 0])), s.plate('fan') * 1.0)
    rgb = mix(rgb, seven(0.1 + 2.3 * ramp(0.35, 1.0, s.st[:, 0])), s.plate('crest') * 1.0)
    rgb, hairs = face(rgb, s, hairs, O)
    feet = s.on('body') * ramp(-0.020, -0.024, y - 0.10 * (z + 0.06)) * ramp(-0.054, -0.064, z) * ramp(0.019, 0.017, np.abs(x))
    rgb = coat(rgb, s, hairs * (1 - 0.7 * wing) + 0.55 * 0.7 * wing, deep=0.16, tips=0.12)
    rgb = mix(rgb, np.array(LEGS) * 0.95, feet)
    return eyes(rgb, s, O)


ASIDE, OVER, AHEAD, BEHIND = (-1.35, 0.10), (-0.7, 0.75), (-0.45, 0.12), (2.6, 0.25)


def fly_clips(sk):
    strokes = fliers.flap(AIR, sk)
    return [strokes, fliers.glide(AIR, sk), fliers.rise(AIR, sk, strokes)]


def kind(name):
    if name == 'magah_fly':
        b = AIR.beat
        sheet = [('flap', round(b * k), AHEAD) for k in (0, 0.2, 0.4, 0.56, 0.75)] + [('flap', 0, OVER), ('flap', round(b * 0.3), ASIDE), ('flap', round(b * 0.7), OVER), ('glide', 100, OVER), ('glide', 60, (0.4, -0.6))]
        return Kind(size=1.0, placed=None, skeleton=lambda: small.skeleton(FJ), weights=None, clips=fly_clips, sheet=sheet, limits=(5200, 1900, 620), height=round(SPAN / 2, 3), grounded=False,
                    made=lambda: Body(flying(), paint_wing, plates=wings(), step=0.0026, base=10000, page=1024, soft=0.008, rounds=4, charts={'body': 'trunk', 'neck': 'trunk'}, boost={'head': 1.5, 'jaw': 1.3}))
    sheet = [('sit', 0, ASIDE), ('sit', 0, AHEAD), ('sit', 90, AHEAD), ('sit', 360, ASIDE), ('sit', 0, BEHIND), ('sing', 90, ASIDE), ('sing', 200, AHEAD), ('sing', 340, ASIDE), ('sing', 340, AHEAD), ('sing', 340, BEHIND),
             ('alert', 0, ASIDE), ('alert', 74, AHEAD), ('spring', 5, ASIDE), ('spring', 8, ASIDE), ('spring', 11, ASIDE)]
    return Kind(size=1.0, placed=None, skeleton=lambda: BIRD.sk, weights=None, clips=still_clips, sheet=sheet, limits=(5600, 2000, 640),
                made=lambda: Body(standing(), paint, plates=folded() + crest(), step=0.0026, base=11000, page=1024, soft=0.008, rounds=5,
                                  charts={'breast': 'trunk', 'chest': 'trunk', 'mantle': 'trunk', 'body': 'trunk', 'neck1': 'trunk', 'quill?': 'wing?'}, boost={'head': 1.7, 'jaw': 1.4}),
                anchors={'eyeL': ('head', EYE), 'eyeR': ('head', (-EYE[0], *EYE[1:]))})
