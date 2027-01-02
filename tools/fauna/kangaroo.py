"""
The kangaroos of the Great Sandy Desert, over the buried city of the Great Race (docs/FAUNA_REALMS.md): "The Shadow Out of Time" lends them their leap ("the
kangaroo leaps in the grey twilight"). Shapes on the crest of a dune, upright, propped on their tails, listening; then away in long even bounds, the tail going up
as the body goes down. They let nobody near. Made in code (coded.py).

Their measures (a red kangaroo of a hundred pounds, in metres): 1.30 to the crown as it stands at ease, 1.45 when it stands up to listen, the tail 0.85 and at its root as
thick as a neck, the foot from heel to claw 0.44 and flat on the ground. All of the weight is behind: haunches like a sack, a shank longer than the thigh, and before
them a narrow breast, two thin arms, a deer's face and a hare's ears.
"""

from __future__ import annotations

import numpy as np

import fourfoot as ff
import small
from bake import Kind
from coded import Body, Clay, Plate, almond, coat, fbm, hair, mix, ramp
from fourfoot import TAU, Frame, Stance, breath, cyc, flick
from small import beat, held, looks, qrot, wander

V = lambda *p: np.array(p, float)  # noqa: E731

J = {
    'hips': (0.0, 0.545, -0.130), 'spine': (0.0, 0.650, -0.030), 'chest': (0.0, 0.790, 0.085), 'neck': (0.0, 0.905, 0.165), 'head': (0.0, 1.050, 0.235), 'jaw': (0.0, 1.030, 0.292),
    'earL': (0.0290, 1.1120, 0.2450), 'earTipL': (0.0400, 1.1720, 0.2420),
    'thighL': (0.082, 0.515, -0.105), 'shinL': (0.138, 0.420, 0.120), 'hockL': (0.112, 0.062, -0.160), 'footL': (0.112, 0.026, 0.135),
    'armL': (0.078, 0.815, 0.150), 'foreL': (0.118, 0.680, 0.085), 'wristL': (0.092, 0.585, 0.190), 'pawL': (0.086, 0.545, 0.228),
}
ROOT, DOWN = V(0.0, 0.500, -0.235), V(0.0, -0.470, -0.883)
LONG = 0.86
CUTS = (0.0, 0.20, 0.40, 0.60, 0.80)
TAIL = [tuple(ROOT + DOWN * LONG * k) for k in CUTS]
EYE = (0.0385, 1.0830, 0.2960)


def frame():
    return Frame(J, TAIL, poles={'foot': (0.30, 0.40, 1.0), 'paw': (0.55, -0.15, -1.0)}, either=True)


def girth(t):
    """How thick its tail is, `t` of the way along."""
    return 0.082 * (1 - t) ** 0.85 + 0.015 - 0.007 * float(ramp(0.9, 1.0, t))


def clay():
    c = Clay()
    # the trunk: a sack of a belly and haunches, the back a long bow, the breast narrow
    c.ball('hips', (0, 0.545, -0.130), (0.128, 0.140, 0.140), k=0.05)
    c.cone('hips', (0, 0.560, -0.150), (0, 0.665, -0.030), 0.132, 0.126, k=0.05, squash=(0.92, 1.0))
    c.cone('spine', (0, 0.650, -0.040), (0, 0.775, 0.070), 0.124, 0.104, k=0.045, squash=(0.90, 1.0))
    c.ball('spine', (0, 0.575, 0.020), (0.108, 0.130, 0.110), k=0.05)
    c.ball('chest', (0, 0.795, 0.110), (0.086, 0.105, 0.088), k=0.045)
    c.cone('chest', (0, 0.800, 0.090), (0, 0.890, 0.155), 0.086, 0.066, k=0.04, squash=(0.90, 1.0))
    # the neck, and a long mild face on it
    c.cone('neck', (0, 0.880, 0.148), (0, 1.045, 0.240), 0.064, 0.045, k=0.030, squash=(0.90, 1.06))
    c.ball('head', (0, 1.0790, 0.2640), (0.0440, 0.0430, 0.0530), k=0.022)
    c.cone('head', (0, 1.0720, 0.2960), (0, 1.0300, 0.3930), 0.0385, 0.0245, k=0.022, squash=(0.90, 1.02))
    c.ball('head', (0, 1.0230, 0.4010), (0.0235, 0.0215, 0.0240), k=0.012)
    c.ball('head', (0, 1.0330, 0.4190), (0.0150, 0.0105, 0.0090), k=0.006)
    c.cone('jaw', (0, 1.0350, 0.2900), (0, 1.0060, 0.3900), 0.0290, 0.0150, k=0.010, squash=(0.84, 0.90))
    half = Clay()
    half.ball('head', (0.0200, 1.0480, 0.2960), (0.0190, 0.0310, 0.0360), k=0.018)
    half.ball('head', (EYE[0] - 0.0075, EYE[1], EYE[2] - 0.0010), (0.0120, 0.0120, 0.0145), k=0.005)
    half.cone('head', (0.0260, 1.1000, 0.3060), (0.0330, 1.0995, 0.2780), 0.0085, 0.0085, k=0.010)
    half.cone('head', (0.0180, 1.1000, 0.2500), (0.0300, 1.1160, 0.2450), 0.0190, 0.0150, k=0.016)
    # the hind leg: the thigh a slab that lies along the belly, the long shank, the sinew, the foot like a ski
    hip, knee, heel, ball = (V(*J[k]) for k in ('thighL', 'shinL', 'hockL', 'footL'))
    half.cone('thighL', hip + V(0.006, -0.010, -0.015), knee + V(-0.018, 0.004, -0.040), 0.128, 0.078, k=0.045, squash=(0.56, 1.0), across=V(1, 0, 0))
    half.cone('thighL', hip + V(0.012, -0.050, -0.014), knee + V(-0.014, -0.062, -0.076), 0.082, 0.056, k=0.040, squash=(0.58, 1.0), across=V(1, 0, 0))
    half.ball('shinL', knee + V(-0.006, -0.006, -0.006), (0.040, 0.050, 0.046), k=0.030)
    half.cone('shinL', knee + V(-0.006, -0.020, -0.030), heel + V(0.002, 0.040, 0.026), 0.0590, 0.0240, k=0.030, squash=(0.78, 1.0), across=V(1, 0, 0))
    half.cone('shinL', knee + V(-0.005, -0.062, -0.098), heel + V(0, 0.120, 0.050), 0.0520, 0.0280, k=0.040, squash=(0.80, 1.0), across=V(1, 0, 0))  # (the calf, which fills what the ham leaves as the knee is bent)
    half.cone('shinL', knee + V(-0.004, -0.110, -0.130), heel + V(0, 0.020, -0.014), 0.0330, 0.0150, k=0.022)
    half.ball('hockL', heel + V(0, 0.000, -0.010), (0.0230, 0.0270, 0.0280), k=0.014)
    half.cone('hockL', heel + V(0, -0.006, 0.000), ball + V(0, 0.012, 0.000), 0.0300, 0.0270, k=0.016, squash=(1.05, 0.90), across=V(1, 0, 0))
    half.cone('footL', ball + V(0.002, 0.006, -0.010), ball + V(0.004, -0.008, 0.105), 0.0235, 0.0140, k=0.010)
    half.cone('footL', ball + V(0.004, -0.008, 0.100), ball + V(0.004, -0.017, 0.150), 0.0125, 0.0050, k=0.003)
    half.cone('footL', ball + V(0.026, 0.000, -0.020), ball + V(0.030, -0.014, 0.052), 0.0150, 0.0095, k=0.008)
    half.cone('footL', ball + V(0.030, -0.014, 0.048), ball + V(0.031, -0.018, 0.078), 0.0085, 0.0045, k=0.003)
    # the arm: thin, bent at the breast, a hand with claws
    sh, el, wr, pw = (V(*J[k]) for k in ('armL', 'foreL', 'wristL', 'pawL'))
    half.cone('chest', (0.050, 0.850, 0.110), sh + V(-0.006, 0, -0.004), 0.040, 0.046, k=0.035, squash=(0.70, 1.0), across=V(1, 0, 0))
    half.cone('armL', sh, el + V(-0.002, 0.012, 0.004), 0.0450, 0.0290, k=0.030, squash=(0.80, 1.0), across=V(1, 0, 0))
    half.cone('foreL', el, wr, 0.0295, 0.0160, k=0.016)
    half.cone('wristL', wr, pw, 0.0160, 0.0165, k=0.008)
    for side, far in ((-0.013, 0.030), (-0.0045, 0.036), (0.0045, 0.036), (0.013, 0.029)):
        half.cone('pawL', pw + V(side * 0.7, 0.002, 0.000), pw + V(side * 1.15, -far * 0.72, far * 0.62), 0.0092, 0.0044, k=0.004)
    c.extend(half).extend(half.mirrored())
    # the tail: a fifth leg
    for i, k in enumerate(CUTS):
        end = CUTS[i + 1] if i < 4 else 1.0
        for a, b in ((k, 0.5 * (k + end)), (0.5 * (k + end), end)):
            c.cone(f'tail{i + 1}', ROOT + DOWN * LONG * a, ROOT + DOWN * LONG * b, girth(a), girth(b), k=0.03 if not i else 0.008, squash=(0.90, 1.0))
    return c


def ears():
    rows, across = 13, 7
    u, v = np.linspace(0, 1, rows), np.linspace(-1, 1, across)
    root, tip = V(0.0290, 1.1120, 0.2460), V(0.0560, 1.2370, 0.2360)
    opens = V(0.34, 0.02, 0.94)
    way = (tip - root) / np.linalg.norm(tip - root)
    opens -= way * (opens @ way)
    opens /= np.linalg.norm(opens)
    side = np.cross(way, opens)
    half = 0.0270 * (0.50 + 0.50 * np.sin(np.pi * np.clip(u / 0.95, 0, 1) ** 0.85)) * np.sqrt(np.clip(1.0 - u ** 6, 0.02, 1))
    at = root + (tip - root) * u[:, None] + side * (0.004 * np.sin(np.pi * u))[:, None]
    grid = at[:, None] + side * (half[:, None] * v)[..., None] + opens * ((0.72 + 0.4 * ramp(0.3, 0.0, u))[:, None] * half[:, None] * (v * v - 0.35))[..., None]
    end = ramp(0.36, 0.66, u)
    left = Plate(grid, 0.0080, {'earL': 1 - end, 'earTipL': end}, 'ear')
    return [left, left.mirrored()]


RUST, DEEP, SAND, WHITE, GREY, DARK = (0.560, 0.320, 0.190), (0.370, 0.205, 0.130), (0.705, 0.545, 0.395), (0.865, 0.815, 0.735), (0.470, 0.400, 0.350), (0.080, 0.066, 0.062)


def paint(s):
    """Rust over the back, sand down the flank; the belly, the limbs and the tail's end pale; the hands, the feet and the muzzle dark, a white stripe along the lip."""
    x, y, z = s.p.T
    ax = np.abs(x)
    fine, lock = hair(s, 0.0042, 0.026, 3), hair(s, 0.0110, 0.055, 11, ruffle=0.9)
    hairs = np.clip(0.60 * fine + 0.40 * lock, 0, 1)
    patch = fbm(s.p / 0.13, 5)
    up, ahead = s.n[:, 1], s.n[:, 2]
    rag = 0.05 * (lock - 0.5) + 0.05 * (patch - 0.5)
    back = s.n @ V(0.0, 0.64, -0.77)  # (its back looks up and behind it)
    trunk = s.on('hips', 'spine', 'chest', 'neck')
    rgb = mix(RUST, GREY, 0.35 * ramp(0.40, 0.75, patch))
    rgb = mix(rgb, DEEP, trunk * 0.62 * ramp(0.1, 0.95, back + rag))
    rgb = mix(rgb, SAND, trunk * 0.80 * ramp(0.05, -0.55, back + 1.5 * rag))
    rgb = mix(rgb, WHITE, trunk * 0.92 * ramp(-0.48, -0.86, back + 2.0 * rag))
    rgb = mix(rgb, SAND, 0.55 * s.on('thigh') * ramp(0.50, 0.38, y + 0.6 * rag))
    rgb = mix(rgb, mix(SAND, WHITE, ramp(0.30, 0.12, y)), 0.90 * s.on('shin') * ramp(0.42, 0.30, y + 0.5 * rag))
    rgb = mix(rgb, mix(SAND, WHITE, ramp(0.4, 0.7, patch)), s.on('hock') * 0.9)
    rgb = mix(rgb, mix(RUST, SAND, ramp(0.76, 0.62, y)), 0.7 * s.on('arm', 'fore'))
    rgb = mix(rgb, DARK, 0.88 * np.clip(s.on('paw') + s.on('wrist') * ramp(0.590, 0.560, y + rag) + s.on('foot') * ramp(0.02, 0.10, z + rag), 0, 1))
    tail = s.on('tail1', 'tail2', 'tail3', 'tail4', 'tail5')
    along = ((s.p - ROOT) @ DOWN) / LONG
    over = s.n @ V(0.0, 0.883, -0.470)
    rgb = mix(rgb, mix(mix(RUST, DEEP, 0.5 * ramp(0.2, 0.9, over)), SAND, ramp(0.2, -0.4, over + rag)), tail * 0.9)
    rgb = mix(rgb, SAND, 0.6 * tail * ramp(0.35, 0.85, along))
    # the face
    head = s.on('head', 'jaw')
    far = ramp(0.30, 0.40, z)
    rgb = mix(rgb, V(*GREY) + 0.45 * (V(*RUST) - V(*GREY)), head * 0.85)
    rgb = mix(rgb, DEEP, 0.45 * s.on('head') * ramp(0.3, 0.9, up) * (1 - far))
    lip = ramp(0.0110, 0.0040, np.abs((y - 1.0300) + 0.34 * (z - 0.33)) + 0.05 * np.abs(rag)) * ramp(0.285, 0.320, z) * ramp(0.408, 0.392, z)
    rgb = mix(rgb, WHITE, 0.90 * head * lip)
    rgb = mix(rgb, WHITE, 0.90 * np.clip(s.on('jaw') * ramp(0.25, -0.45, up + rag), 0, 1))
    rgb = mix(rgb, (0.200, 0.150, 0.130), 0.70 * head * ramp(0.0120, 0.0040, np.abs((y - 1.0470) + 0.34 * (z - 0.33))) * ramp(0.330, 0.370, z))
    ear = s.plate('ear')
    out, wide = s.st[:, 0], np.abs(2 * s.st[:, 1] - 1)
    hollow = ear * ramp(0.05, 0.35, s.n @ V(0.0, 0.0, 1.0))
    rgb = mix(rgb, mix(GREY, DEEP, ramp(0.3, 1.0, out)), ear * 1.0)
    rgb = mix(rgb, mix((0.44, 0.305, 0.265), (0.80, 0.745, 0.675), np.clip(0.9 * ramp(0.35, 0.90, wide) + 0.8 * ramp(0.3, 0.08, out), 0, 1)), 0.95 * hollow)
    rgb = mix(rgb, DARK, 0.65 * ear * ramp(0.90, 0.99, np.maximum(wide, out)))
    rgb = coat(rgb, s, np.where(ear, 0.58, hairs))
    rgb = mix(rgb, (0.050, 0.046, 0.048), np.maximum(s.near((0, 1.0340, 0.4230), 0.0170, 0.0130), 0) * head)
    rgb = mix(rgb, (0.085, 0.070, 0.062), s.on('foot') * np.maximum(ramp(0.250, 0.262, z), ramp(0.190, 0.200, z) * (ax > 0.134)))
    for m in (1.0, -1.0):
        rgb = almond(rgb, s, (m * (EYE[0] + 0.0045), EYE[1], EYE[2] + 0.0020), (-m * 0.40, -0.34, 0.85), 0.0128, 0.0090, iris=(0.150, 0.085, 0.045), lid=(0.055, 0.042, 0.038), pupil=(1.1, 0.78), rim=0.34, corner=1.0)
    return rgb


def made():
    return Body(clay(), paint, plates=ears(), step=0.0058, base=18000, page=1024, soft=0.020, rounds=5, smooth=3,
                charts={'neck': 'trunk', 'chest': 'trunk', 'spine': 'trunk', 'hips': 'trunk', 'jaw': 'head', 'wrist?': 'fore?', 'paw?': 'fore?', 'foot?': 'hock?', 'tail2': 'tail1', 'tail3': 'tail1', 'tail4': 'tail1', 'tail5': 'tail1'},
                boost={'head': 1.9, 'jaw': 1.6})


# ---- what they do ----

FR = frame()
LENGTHS = [LONG * 0.2] * 5


def arms(s, low=0.0, apart=0.0, k=1.0):
    """Its arms carried before its breast, the hands let hang."""
    for side, m in (('L', 1.0), ('R', -1.0)):
        s.add('bornepaw' + side, (1, 0, 0), k).add('paw' + side, (m * (-0.012 + apart), 0.012 - low, -0.012), k).add('rollpaw' + side, (24.0, 0, 0), k)
    return s


def root_of(s):
    """Where the root of its tail is, as the hips are now."""
    q = small.euler(*s['hips'])
    return FR.at('hips') + s['at'] + qrot(q, ROOT - FR.at('hips'))


def drape(s, angles, aside=(0, 0, 0, 0, 0), ground=0.0):
    """Its tail laid in the world: each piece at the angle it is told, unless the ground is in the way: then along that."""
    y = float(root_of(s)[1]) - ground
    for i in range(5):
        r = girth(min(1.0, (i + 1) * 0.2)) * 0.96
        least = np.degrees(np.arcsin(np.clip((r - y) / LENGTHS[i], -0.98, 0.98)))
        up = max(float(angles[i]), float(least))
        y += LENGTHS[i] * np.sin(np.radians(up))
        s.add(f'way{i + 1}', (aside[i], up, 0.0))
    return s


def turn_to(s, at, before):
    s.add('look', at).add('neck', (-0.12 * before[1], 0.40 * before[0], 0.0)).add('chest', (0.0, 0.14 * before[0], 0.0)).add('spine', (0.0, 0.06 * before[0], 0.0))


def hears(s, f, turns):
    for at, ear, far, stays in turns:
        k = held(f, at, at + 8 + stays, 8, 13)
        s.add('ear' + ear, (0.10 * abs(far), far, -0.15 * far), k).add('tip' + ear, (-3.0, 0.2 * far, 0.0), held(f - 3, at, at + 8 + stays, 8, 13))


STAND = 900
ABOUT = [(0, (6, 4, 0)), (130, (-34, 2, 0)), (270, (-20, 10, 2)), (400, (24, 2, 0)), (560, (48, 0, -2)), (700, (14, 12, 0)), (800, (4, 2, 0))]
PROP = (-56, -52, -38, -14, 0)


def stand(f):
    """At ease, sat back on its tail, its hands before it: it looks about, and scratches its breast."""
    s = Stance()
    u = f / STAND
    breath(s, f, STAND, 9, 1.8)
    s.add('hips', (-12.0, 0, 0)).add('spine', (-3.0, 0, 0)).add('at', (0.006 * wander(u, 0.3), 0.010, -0.010))
    at, before = looks(f, STAND, ABOUT, 20), looks(f + 5, STAND, ABOUT, 32)
    turn_to(s, at, before)
    arms(s, 0.012 * wander(u, 0.8))
    k = held(f, 300, 384, 16, 18)
    a = np.sin(TAU * f / 9.0)
    s.add('pawR', (0.055, 0.020 + 0.022 * a, 0.030), k).add('chest', (3.0, 4.0, 0), k).add('armR', (0.0, 0.004 * a, 0.0), k)
    hears(s, f, ((40, 'L', 60, 50), (160, 'R', 80, 70), (300, 'L', -24, 60), (420, 'R', 70, 40), (520, 'L', 84, 80), (680, 'R', 50, 40), (780, 'L', 60, 40)))
    flick(s, f, 232, 'L', 0.9)
    flick(s, f, 640, 'R', 1.0)
    return drape(s, PROP, [2.0 * wander(u, 0.1 + 0.1 * i) for i in range(5)])


ALERT = 720
WATCHED = [(0, (0, 2, 0)), (200, (7, 0, 0)), (360, (-8, 1, 2)), (520, (2, -2, -2))]


def alert(f):
    """Up on its toes and its tail, as tall as it can make itself, its hands drawn in: it listens, and its ears go round after what it hears."""
    s = Stance()
    breath(s, f, ALERT, 9, 1.0)
    u = f / ALERT
    s.add('hips', (-27.0, 0, 0)).add('spine', (-7.0, 0, 0)).add('chest', (-5.0, 0, 0)).add('neck', (12.0, 0, 0)).add('at', (0.004 * wander(u, 0.2), 0.120, 0.045))
    at, before = looks(f, ALERT, WATCHED, 8), looks(f + 3, ALERT, WATCHED, 13)
    turn_to(s, at, before)
    arms(s, 0.0, -0.014)
    for side in 'LR':
        s.add('heelfoot' + side, (20.0, 0, 0)).add('rollfoot' + side, (-2.0, 3.0, 0))
    s.add('ears', (3.0, -8.0, 0.0))
    hears(s, f, ((90, 'L', 70, 50), (210, 'R', 86, 60), (350, 'L', -14, 50), (430, 'R', 44, 40), (540, 'L', 80, 60)))
    s.add('nod', (0.5 * np.sin(TAU * f / 12.0), 0, 0))
    return drape(s, (-72, -70, -56, -26, 0), [1.5 * wander(u, 0.1 + 0.1 * i) for i in range(5)])


GRAZE = 900
MOUTHS = [(0, (10, 58, 0)), (150, (4, 62, 4)), (300, (-12, 58, -4)), (440, (-4, 10, 0)), (600, (8, 60, 2)), (760, (14, 62, 3))]


def crouched(s, k=1.0):
    """Down on its hands: the haunches the highest of it."""
    s.add('hips', (62.0, 0, 0), k).add('spine', (12.0, 0, 0), k).add('chest', (-4.0, 0, 0), k).add('neck', (20.0, 0, 0), k).add('at', (0.0, -0.045, -0.080), k)
    for side, m in (('L', 1.0), ('R', -1.0)):
        s.add('paw' + side, (m * 0.012, -0.508, 0.086), k).add('rollpaw' + side, (-34.0, 0, 0), k).add('heelpaw' + side, (-14.0, 0, 0), k)
    return s


def graze(f):
    """On all fours and its tail, its mouth in the dry grass; its head up, once, while its hands hang."""
    s = Stance()
    u = f / GRAZE
    breath(s, f, GRAZE, 10, 1.5)
    up = held(f, 420, 550, 34, 36)
    crouched(s, 1 - up)
    s.add('hips', (-4.0, 0, 0), up)
    arms(s, 0.0, 0.0, up)
    at, before = looks(f, GRAZE, MOUTHS, 26), looks(f + 5, GRAZE, MOUTHS, 38)
    turn_to(s, at, before)
    pulls = (1 - up) * small.beat(f % 58, 20, 24)
    s.add('nod', (-6.0 * pulls, 6.0 * pulls * np.cos(1.7 * (f // 58)), 0)).add('jaw', (7.0 * abs(np.sin(TAU * f / 26.0)), 0, 0))
    hears(s, f, ((20, 'L', 80, 60), (110, 'R', 60, 50), (230, 'L', 70, 90), (360, 'R', 84, 40), (480, 'L', 50, 50), (610, 'R', 80, 80), (740, 'L', 70, 60)))
    flick(s, f, 690, 'L', 0.9)
    return drape(s, [a + 16.0 * (1 - up) for a in PROP], [3.0 * wander(u, 0.1 + 0.1 * i) for i in range(5)])


WALK, RUN = (3, 84, 0.52), (4, 32, 8.0)  # strides to the loop, frames to each, metres a second


def _walk(f, n, strides):
    """Going on a little: its weight on its hands and its tail, both great feet swung past them together; then on those, and the hands put out again."""
    p, u = f / n * strides, f / n
    q = p % 1.0
    s = Stance()
    crouched(s)
    pace = WALK[2] * WALK[1] / 60
    for side, m in (('L', 1.0), ('R', -1.0)):
        ff.step(s, 'foot' + side, p, ff.Step(0.62, 0.050, 24, 6, 22, 0.02), pace)
        ff.step(s, 'paw' + side, p - 0.585 - 0.03 * (m < 0), ff.Step(0.44, 0.045, 10, 24, 30, -0.170), pace)  # (its arms are short: they bear it only while its shoulders go over them)
    over = small.swing((q - 0.60) / 0.43)  # (the feet off the ground: borne by hands and tail, the haunches heaved up and the shoulders kept down)
    s.add('at', (0.0, 0.092 * over + 0.010, 0.020 * np.sin(TAU * q))).add('hips', (15.0 * over, 0, 0)).add('spine', (-1.0 * over, 0, 0)).add('neck', (-10.0 - 9.0 * over, 0, 0))
    s.add('look', (5.0 * wander(u, 0.3), 26.0 + 5.0 * np.sin(TAU * q), 0))
    hears(s, f, ((30, 'L', 60, 60), (140, 'R', 70, 50)))
    return drape(s, [-62 + 22.0 * (1 - over), -50 + 16.0 * (1 - over), -24, -6, 0])


OFF = 0.23  # of a bound: when its feet leave the ground


def _run(f, n, strides):
    """Away: both feet down together and off again, and the long float between; the tail goes down as it rises and up as it lands, the body all but level, the hands held in."""
    p, u = f / n * strides, f / n
    q = p % 1.0
    s = Stance()
    pace = RUN[2] * RUN[1] / 60
    own = (1.0, 1.12, 0.94, 1.18)[int(p) % strides]
    t = np.clip((q - OFF) / (1 - OFF), 0, 1)
    rise = 0.30 * own * 4 * t * (1 - t)
    # the feet: set down flat well ahead, run back under it, off the toe; behind it in the air, then drawn up and swung forward
    half = 0.5 * pace * OFF * 0.90
    for side, late in (('L', 0.0), ('R', 0.012)):
        v = (q - late) % 1.0
        if v < OFF:
            k = v / OFF
            z, y, heel, roll = 0.03 + half * (1 - 2 * k), 0.0, 6.0 + 62.0 * float(ramp(0.40, 1.0, k)), 20.0 * float(ramp(0.7, 1.0, k))
        else:
            k = (v - OFF) / (1 - OFF)
            w = float(ramp(0.10, 0.98, k))
            z = 0.03 - half - 0.10 * small.swing(k * 2.2) + 2 * half * w
            y = rise * 0.96 + 0.05 * np.sin(np.pi * k) ** 1.2
            heel = 68.0 * (1 - float(ramp(0.12, 0.80, k))) + 6.0 * float(ramp(0.12, 0.80, k))
            roll = 20.0 + 32.0 * small.swing(k * 1.7) - 20.0 * float(ramp(0.5, 0.95, k)) - 12.0 * small.swing((k - 0.55) / 0.5)
        s.add('foot' + side, (0.0, y, z)).add('heelfoot' + side, (heel, 0, 0)).add('rollfoot' + side, (roll, 0, 0))
    keys = [(0.0, 0.55), (0.14, 1.0), (0.32, 0.1), (0.52, -1.0), (0.78, -0.35)]  # down as it lands, up as it floats
    bob, lag = cyc(q, keys), cyc(q - 0.10, keys)
    press = small.swing(((q + 0.07) % 1.0) / (OFF + 0.12))
    s.add('at', (0.0, 0.140 + rise - 0.095 * press, 0.0)).add('hips', (29.0 + 7.0 * bob, 0, 0)).add('spine', (5.0 - 4.0 * lag, 0, 0)).add('chest', (2.0 - 3.0 * lag, 0, 0))
    s.add('neck', (-4.0 - 5.0 * bob, 0, 0)).add('look', (3.0 * wander(u, 0.5), 8.0 + 3.0 * bob, 0))
    s.add('ears', (-10.0 - 9.0 * lag, 6.0, 0)).add('tips', (-4.0 - 6.0 * lag, 0, 0))
    arms(s, -0.020 - 0.018 * lag, -0.008)
    whip = [cyc(q - 0.05 - 0.055 * i, keys) for i in range(5)]
    return drape(s, [(-4, 0, 4, 9, 14)[i] + (13.0 + 4.5 * i) * whip[i] for i in range(5)], [0.0] * 5, -9.0)


def clips(sk):
    out = []
    for name, n, pose, loop in (('stand', STAND, stand, True), ('alert', ALERT, alert, True), ('graze', GRAZE, graze, True)):
        out.append(small.solved(sk, name, n, lambda f, pose=pose: FR.posed(pose(f)), loop=loop))
    for name, (strides, frames, speed), pose in (('walk', WALK, _walk), ('run', RUN, _run)):
        n = strides * frames
        out.append(small.solved(sk, name, n, lambda f, pose=pose, n=n, strides=strides: FR.posed(pose(f, n, strides)), loop=True, stride=round(speed * n / 60, 4)))
    return out


ASIDE, AHEAD, BEHIND = (-1.45, 0.06), (-0.50, 0.10), (2.6, 0.20)


def kind(name):
    row = lambda clip, n, eye: [(clip, round(n * k / 10), eye) for k in range(10)]  # noqa: E731
    sheet = [('stand', 0, ASIDE), ('stand', 200, AHEAD), ('stand', 340, AHEAD), ('stand', 590, BEHIND), ('alert', 20, ASIDE), ('alert', 120, AHEAD), ('alert', 260, BEHIND), ('graze', 100, ASIDE), ('graze', 200, AHEAD), ('graze', 480, ASIDE),
             *row('walk', WALK[1], ASIDE), *row('run', RUN[1], ASIDE), *[('run', RUN[1] + round(RUN[1] * k / 5), AHEAD) for k in range(5)]]
    return Kind(size=1.0, placed=None, skeleton=lambda: frame().sk, weights=None, clips=clips, sheet=sheet, limits=(7600, 2600, 800), made=made,
                anchors={'eyeL': ('head', EYE), 'eyeR': ('head', (-EYE[0], *EYE[1:]))})
