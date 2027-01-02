"""
The crabs (docs/FAUNA_REALMS.md; that there are any on those shores is invented: no shore is without). `crab` is the rock crab of New England, on Innsmouth's shore: a
shell shaped like a fan, half as broad again as it is long, with nine blunt teeth along each side of its front, eyes on short stalks, two heavy claws that it holds folded
before its mouth, their fingers black, and four legs to a side. It goes sideways, in starts. `crab_pale` is what is on the slabs of R'lyeh: the same beast, without colour,
and it has seven legs to a side, which one sees only when one is near. Drawn a little larger than life: 17 centimetres across the shell, half a metre from point to point.
"""

from __future__ import annotations

import numpy as np

import small
from bake import Kind
from coded import Body, Clay, fbm, mix, noise, ramp
from crawlers import TAU, Crawler, Stance, stepped
from small import beat, held, wander

MID = (0.0, 0.052, 0.0)
EYE = (0.0262, 0.0745, 0.0610)
ARM, WRIST, PINCH = (0.0470, 0.0450, 0.0360), (0.0950, 0.0480, 0.0660), (0.0620, 0.0530, 0.1080)
LEGS = {0: [26, 5, -17, -41], 1: [42, 25, 9, -7, -24, -42, -61]}  # degrees ahead of straight out to its side
PHASE = {0: [0.0, 0.5, 0.25, 0.75], 1: [0.0, 0.43, 0.86, 0.29, 0.71, 0.14, 0.57]}


def legs(far):
    out = {}
    for i, a in enumerate(np.radians(LEGS[far])):
        way = np.array([np.cos(a), 0.0, np.sin(a)])
        long = (1.0 - 0.09 * abs(i - (len(LEGS[far]) - 1) * 0.42)) * (1.08 if far else 1.0)
        hip = np.array([0.050 * np.cos(a), 0.044, -0.004 + 0.040 * np.sin(a)])
        knee = hip + way * 0.060 * long + np.array([0, 0.040 * long, 0])
        tip = hip + way * 0.134 * long
        tip[1] = 0.0015
        out[f'{i + 1}L'] = (tuple(hip), tuple(knee), tuple(tip))
    return out


def crawler(far):
    return Crawler(MID, legs(far), more=[('stalkL', 'body', (0.0200, 0.0640, 0.0520)), ('armL', 'body', ARM), ('palmL', 'armL', WRIST), ('pinchL', 'palmL', PINCH), ('mouthL', 'body', (0.0100, 0.0540, 0.0520))])


def clay(far):
    v = lambda *p: np.array(p, float)  # noqa: E731
    c = Clay()
    # the shell: a fan, low and domed, its middle and its two sides swollen with the grooves between them
    c.ball('body', (0, 0.0560, 0.0060), (0.0800, 0.0200, 0.0440), k=0.008)
    c.ball('body', (0, 0.0540, -0.0260), (0.0520, 0.0190, 0.0300), k=0.014)
    c.ball('body', (0, 0.0680, 0.0160), (0.0240, 0.0110, 0.0240), k=0.005)
    c.ball('body', (0, 0.0655, -0.0250), (0.0170, 0.0100, 0.0180), k=0.005)
    c.ball('body', (0, 0.0430, -0.0020), (0.0560, 0.0170, 0.0420), k=0.008)
    half = Clay()
    half.ball('body', (0.0430, 0.0645, -0.0040), (0.0270, 0.0125, 0.0270), k=0.005)
    half.ball('body', (0.0310, 0.0650, 0.0300), (0.0150, 0.0085, 0.0120), k=0.004)
    for k in range(7):  # the teeth along the front of its side, the last the broadest
        a = np.radians(66 - 11.5 * k)
        at = v(0.0810 * np.cos(a), 0.0560, 0.0060 + 0.0455 * np.sin(a))
        half.cone('body', at * (0.93, 1, 0.93), at * (1.07, 1, 1.07) + v(0.0035, 0.0022, 0.0030), 0.0056, 0.0012, k=0.0015)
    half.cone('body', (0.0075, 0.0585, 0.0480), (0.0078, 0.0590, 0.0560), 0.0040, 0.0020, k=0.003)
    half.cone('stalkL', (0.0200, 0.0630, 0.0500), (0.0258, 0.0725, 0.0595), 0.0046, 0.0044, k=0.003)
    half.ball('stalkL', EYE, (0.0048, 0.0052, 0.0048), k=0.002)
    half.ball('mouthL', (0.0098, 0.0440, 0.0500), (0.0090, 0.0140, 0.0050), k=0.002)
    half.cone('body', (0.0130, 0.0560, 0.0530), (0.0190, 0.0620, 0.0780), 0.0022, 0.0011, k=0.002)  # a feeler
    for name, (hip, knee, tip) in legs(far).items():
        hip, knee, tip = v(*hip), v(*knee), v(*tip)
        out = (tip - hip) * (1, 0, 1)
        out /= np.linalg.norm(out)
        across = np.cross(out, (0, 1, 0))
        thin = 0.86 if far else 1.0
        half.cone('hip' + name, hip * (0.86, 1, 0.9), hip + (knee - hip) * 0.22, 0.0105 * thin, 0.0085 * thin, k=0.004)
        half.cone('hip' + name, hip + (knee - hip) * 0.16, knee, 0.0092 * thin, 0.0078 * thin, k=0.003, squash=(0.68, 1.1), across=across)
        bend = knee + (tip - knee) * 0.50 + out * 0.0135
        half.cone('leg' + name, knee, knee + (bend - knee) * 0.40, 0.0082 * thin, 0.0074 * thin, k=0.003, squash=(0.75, 1.05), across=across)
        half.cone('leg' + name, knee + (bend - knee) * 0.36, bend, 0.0066 * thin, 0.0066 * thin, k=0.002, squash=(0.70, 1.1), across=across)
        half.cone('leg' + name, bend, tip, 0.0056 * thin, 0.0011, k=0.002, squash=(0.8, 1.0), across=across)
    c.extend(half).extend(half.mirrored())
    for m, big in ((1.0, 1.16), (-1.0, 0.92)):  # the claws: one to crush and one to cut
        side = Clay()
        arm, wr, pin = v(*ARM), v(*WRIST), v(*PINCH)
        side.cone('armL', arm * (0.8, 1, 0.9), arm + (wr - arm) * 0.5, 0.0110, 0.0125 * big, k=0.005)
        side.cone('armL', arm + (wr - arm) * 0.5, wr - v(0.004, 0, 0.004), 0.0125 * big, 0.0110 * big, k=0.004)
        side.ball('palmL', wr + v(0.001, 0.001, 0.006), (0.0125 * big, 0.0125 * big, 0.0120 * big), k=0.004)
        root, tip = wr + v(-0.006, 0.000, 0.014), v(0.0560, 0.0455, 0.1060)
        side.cone('palmL', root, tip, 0.0135 * big, 0.0165 * big, k=0.005, squash=(0.80, 1.18), across=v(0.7, 0, 0.7))
        side.cone('palmL', tip + v(-0.004, -0.006, 0.002), v(0.0245, 0.0370, 0.1210), 0.0092 * big, 0.0030, k=0.005)  # the finger that is of the hand
        side.cone('pinchL', pin + v(0.001, 0.003, -0.004), v(0.0400, 0.0590, 0.1190), 0.0088 * big, 0.0068 * big, k=0.003)
        side.cone('pinchL', v(0.0400, 0.0590, 0.1190), v(0.0225, 0.0455, 0.1225), 0.0066 * big, 0.0026, k=0.003)
        c.extend(side if m > 0 else side.mirrored())
    return c


BRICK, RUST, CREAM, DARK, STRAW = (0.345, 0.205, 0.155), (0.430, 0.300, 0.200), (0.740, 0.680, 0.560), (0.120, 0.080, 0.070), (0.640, 0.545, 0.375)
BONE, ASH, VEIN = (0.680, 0.665, 0.590), (0.520, 0.525, 0.490), (0.330, 0.365, 0.370)


def paint(far):
    def coat(s):
        x, y, z = s.p.T
        ax = np.abs(x)
        up = s.n[:, 1]
        broad = fbm(s.p / 0.030, 3)
        grain = noise(s.p / 0.0019, 9)
        spots = ramp(0.60, 0.72, noise(s.p / 0.0046, 13))
        back, leg, claw = s.on('body'), np.zeros(len(x)), s.on('arm', 'palm', 'pinch')
        for i in range(len(LEGS[far])):
            leg = leg + s.on(f'hip{i + 1}', f'leg{i + 1}')
        if far:
            rgb = mix(BONE, ASH, ramp(0.40, 0.68, broad))
            net = np.abs(fbm(s.p / 0.016, 21, 3) - 0.5)
            rgb = mix(rgb, VEIN, 0.50 * ramp(0.040, 0.008, net) * np.clip(back + 0.6 * claw, 0, 1))
            rgb = mix(rgb, (0.56, 0.44, 0.42), 0.45 * leg * ramp(0.040, 0.075, y))
            tips = (0.36, 0.34, 0.33)
        else:
            rgb = mix(BRICK, RUST, ramp(0.40, 0.66, broad))
            rgb = mix(rgb, DARK, 0.55 * back * ramp(0.58, 0.72, fbm(s.p / 0.018, 21)))
            rgb = mix(rgb, STRAW, 0.72 * spots * np.clip(back + 0.7 * claw + 0.5 * leg, 0, 1))
            tips = (0.055, 0.045, 0.045)
            bars = ramp(0.35, 0.8, 0.5 + 0.5 * np.cos(TAU * np.hypot(x, z) / 0.030))
            rgb = mix(rgb, DARK, 0.40 * leg * bars)
            rgb = mix(rgb, STRAW, 0.45 * leg * (1 - bars))
        # the grooves of the shell, its edge, what is under it
        mark = np.minimum(np.abs(ax - 0.0235 - 0.006 * np.sin(z * 90)), 9.0)
        rgb = mix(rgb, np.array(rgb) * 0.62, 0.8 * back * ramp(0.0035, 0.0010, mark) * ramp(0.2, 0.7, up) * ramp(0.045, 0.035, z))
        under = ramp(0.05, -0.45, up + 0.25 * (broad - 0.5))
        rgb = mix(rgb, CREAM if not far else (0.72, 0.70, 0.64), 0.90 * under * np.clip(back + claw + 0.5 * leg, 0, 1))
        rgb = mix(rgb, CREAM if not far else (0.60, 0.56, 0.50), 0.75 * s.on('mouth'))
        rgb = mix(rgb, tips, 0.95 * claw * ramp(0.1140, 0.1185, z + 0.25 * np.maximum(0.0, 0.040 - ax)))
        rgb = mix(rgb, tips, 0.85 * leg * ramp(0.020, 0.008, y))
        rgb = np.asarray(rgb) * (0.84 + 0.28 * grain)[:, None] * (0.60 + 0.40 * s.ao)[:, None]
        rgb = mix(rgb, (0.72, 0.74, 0.72), 0.26 * ramp(0.55, 0.95, up) * ramp(0.60, 0.80, noise(s.p / 0.0070, 31)) * (back + 0.6 * claw))  # wet
        ball = ramp(0.0066, 0.0058, np.linalg.norm(np.stack([ax, y, z], 1) - EYE, axis=1))
        rgb = mix(rgb, (0.020, 0.018, 0.022), ball)
        return mix(rgb, (0.66, 0.68, 0.70), 0.9 * ball * ramp(0.0024, 0.0012, np.linalg.norm(np.stack([ax, y, z], 1) - np.array(EYE) - (0.0015, 0.0038, 0.0034), axis=1)))
    return coat


def made(far):
    return lambda: Body(clay(far), paint(far), step=0.0021, base=17000, page=1024, soft=0.0035, rounds=1, smooth=3, charts={'mouthL': 'body', 'mouthR': 'body', 'stalkL': 'body', 'stalkR': 'body'}, boost={'stalk': 2.0})


# ---- what it does ----

def _mouth(s, f, far=1.0):
    """The plates before its mouth, that are never still."""
    s.add('mouthL', (0, 9.0 * np.sin(TAU * f / 9.0), 0), far).add('mouthR', (0, 9.0 * np.sin(TAU * f / 9.0 + 2.1), 0), far)


def _stalks(s, f, n, seed=0.0):
    for side, late in (('L', 0.0), ('R', 0.37)):
        s.add('stalk' + side, (10.0 * wander(f / n, seed + late), 9.0 * wander(f / n, seed + late + 0.5), 0))
    for when, side in ((88, 'L'), (300, 'R'), (510, 'L')):
        s.add('stalk' + side, (52.0, 0, 10.0), beat(f, when % n, 18))  # one laid down into its groove, and up again


def _pick(s, f, when, side, long=54):
    """A claw put out and down to the mud, closed on something, and brought back to the mouth."""
    k = f - when
    out = held(k, 0, 0.34 * long, 9, 9)
    eat = held(k, 0.46 * long, 0.86 * long, 8, 10)
    s.add('arm' + side, (14.0 * out - 5.0 * eat, -26.0 * out + 12.0 * eat, 0)).add('palm' + side, (22.0 * out - 10.0 * eat, -34.0 * out + 20.0 * eat, 0))
    s.add('pinch' + side, (-26.0 * held(k, 0, 0.24 * long, 7, 4) - 9.0 * eat * abs(np.sin(TAU * k / 11.0)), 0, 0))
    s.add('body', (2.2 * out, 0, (-1.5 if side == 'L' else 1.5) * out))


REST = 600


def sit(f):
    s = Stance()
    _mouth(s, f)
    _stalks(s, f, REST)
    u = f / REST
    s.add('at', (0.0015 * wander(u, 0.3), -0.004 + 0.0012 * wander(u, 0.1), 0.0)).add('body', (1.2 * wander(u, 0.6), 0, 1.0 * wander(u, 0.9)))
    _pick(s, f, 210, 'R', 60)
    for when, leg in ((60, '2L'), (150, '4R'), (372, '3L'), (380, '1R'), (520, '2R')):  # a leg put down elsewhere
        s.add('leg' + leg, (0.0, 0.016, 0.006), small.swing((f - when) / 14.0))
    return s


def graze(f):
    """It picks over the mud with one claw and the other, and goes a hand's breadth aside as it does."""
    s = Stance()
    _mouth(s, f, 1.3)
    _stalks(s, f, REST, 0.3)
    u = f / REST
    s.add('at', (0.006 * np.sin(TAU * u), -0.005, 0.0)).add('body', (3.0, 0, 1.2 * wander(u, 0.2)))
    for when, side, long in ((10, 'L', 50), (52, 'R', 46), (112, 'L', 56), (176, 'R', 50), (236, 'R', 52), (300, 'L', 48), (338, 'R', 54), (420, 'L', 50), (470, 'R', 48), (530, 'L', 54)):
        _pick(s, f, when, side, long)
    for k, leg in enumerate(('1L', '3R', '2L', '4R', '3L', '1R', '4L', '2R')):
        s.add('leg' + leg, (0.0, 0.013, 0.0), small.swing((f - 40 - 68 * k) / 13.0))
    return s


WARY = 240


def alert(f):
    """Up on the points of its legs and back, its two claws flung wide and open at whoever it is, and shaken at them."""
    s = Stance()
    u = f / WARY
    _mouth(s, f, 0.3)
    sway = np.sin(TAU * 2 * u)
    s.add('at', (0.004 * np.sin(TAU * u), 0.018 + 0.002 * sway, -0.006)).add('body', (-21.0 + 1.5 * sway, 0, 2.5 * np.sin(TAU * u)))
    for side, m, late in (('L', 1, 0.0), ('R', -1, 0.9)):
        t = np.sin(TAU * 3 * u - late)
        s.add('arm' + side, (-34.0 + 4.0 * t, 20.0 + 3.0 * t, 0)).add('palm' + side, (-10.0 + 5.0 * t, 56.0 + 5.0 * np.sin(TAU * 2 * u - late), 0)).add('pinch' + side, (-30.0 - 6.0 * t, 0, 0))
    snap = beat(f, 92, 12) + beat(f, 196, 12)
    s.add('pinchL', (27.0, 0, 0), snap).add('pinchR', (27.0, 0, 0), beat(f, 150, 12))
    s.add('stalk', (-8.0, 0, 0))
    return s


GAITS = {'walk': (26, 0.100, 0.014), 'run': (18, 0.168, 0.020)}  # frames to a step of every leg, metres it goes in that, and how high a point is lifted


def going(far, name):
    n, pace, lift = GAITS[name]

    def pose(f):
        s = Stance()
        u = f / n
        for i, p in enumerate(PHASE[far]):
            stepped(s, f'{i + 1}L', u + p, (pace, 0.0), lift=lift)
            stepped(s, f'{i + 1}R', u + p + 0.5, (pace, 0.0), lift=lift)
        quick = name == 'run'
        b = np.sin(TAU * 2 * u)
        s.add('at', (0.002 * np.cos(TAU * 2 * u), (0.008 if quick else 0.002) + 0.0022 * b, 0.0)).add('body', (-4.0 if quick else -1.0, 1.5 * np.sin(TAU * u), (4.0 if quick else 1.5) + 1.3 * np.cos(TAU * 2 * u)))
        for side, m, late in (('L', 1, 0.0), ('R', -1, 0.6)):
            s.add('arm' + side, (-7.0 + 2.5 * np.sin(TAU * 2 * u - late), 5.0, 0)).add('palm' + side, (3.0 * np.sin(TAU * 2 * u - late - 0.8), 4.0, 0))
        s.add('stalk', (-6.0, 0, 0))
        return s
    return pose, n, pace


DIG = 66


def dig(f):
    """It lets itself down into what it is on: its legs working under it, the shell rocked from side to side, hind end first, till the mud is over it."""
    s = Stance()
    u = f / DIG
    down = float(ramp(0.04, 1.0, u)) ** 1.15
    rock = np.sin(TAU * f / 13.0) * float(ramp(0.0, 0.12, u))
    s.add('at', (0.006 * rock, -0.150 * down, -0.018 * down)).add('body', (-16.0 * float(ramp(0.0, 0.35, u)) * (1 - 0.5 * down), 7.0 * np.sin(TAU * f / 26.0) * (1 - down), 8.0 * rock * (1 - 0.4 * down)))
    for i in range(7):
        for side, m in (('L', 1), ('R', -1)):
            a = np.sin(TAU * (f / 13.0 + 0.27 * i) + (0 if m > 0 else np.pi))
            s.add(f'leg{i + 1}{side}', (-m * (0.030 * down + 0.008 * a), -0.118 * down + 0.008 * max(0.0, a) * (1 - down), 0.006 * a))
    for side in 'LR':
        s.add('arm' + side, (-22.0 * down, -6.0, 0)).add('palm' + side, (-8.0 * down, -10.0 * down, 0))
    s.add('stalk', (34.0 * float(ramp(0.5, 0.9, u)), 0, 0))
    return s


def clips(far):
    def them(sk):
        cr = crawler(far)
        held_ = lambda pose: lambda f: cr.posed(pose(f))  # noqa: E731
        out = [small.solved(sk, name, n, held_(pose), loop=True) for name, n, pose in (('sit', REST, sit), ('graze', REST, graze), ('alert', WARY, alert))]
        for name in GAITS:
            pose, n, pace = going(far, name)
            out.append(small.solved(sk, name, n, held_(pose), loop=True, stride=pace))
        out.append(small.solved(sk, 'dig', DIG, held_(dig)))
        return out
    return them


def kind(name):
    far = 1 if name == 'crab_pale' else 0
    a, o = (-0.6, 0.35), (-0.4, 0.9)
    sheet = [('sit', 0, a), ('sit', 0, (0.0, 0.1)), ('sit', 0, o), ('sit', 0, (2.6, 0.4)), ('graze', 24, a), ('alert', 0, a), ('alert', 60, (0.0, 0.1)), ('alert', 0, (-1.4, 0.1)), *[('run', k * 3, (0.0, 0.25)) for k in range(6)], *[('dig', k, a) for k in (0, 12, 24, 36, 50, 62)]]
    return Kind(size=1.0, placed=None, skeleton=lambda: crawler(far).sk, weights=None, clips=clips(far), sheet=sheet, limits=(7600, 2600, 760), made=made(far), anchors={'eyeL': ('stalkL', EYE), 'eyeR': ('stalkR', (-EYE[0], *EYE[1:]))})
