"""
The rabbits (docs/FAUNA_REALMS.md): "the usual winter prints of red squirrels, white rabbits, and foxes" ("The Colour Out of Space"). `rabbit` is the one of the
university's lawns: it sits humped with its ears back, nibbles, sits up to listen, washes an ear, goes a hop or two, and bounds away with its white scut up.
`rabbit_far` is the same beast by the Gardner place, where the prints were "not as characteristic of the anatomy and habits of squirrels and rabbits and foxes
as they ought to be": its hind legs are too long, so that its back goes up behind like a hare's on stilts, one ear is longer than the other, and "the leaps of that
rabbit were longer than either Ammi or his horse liked": five metres, and it is in the air a little longer than a thing that falls. Made in code (coded.py).
"""

from __future__ import annotations

import numpy as np

import fourfoot as ff
import small
from bake import Kind
from coded import Body, Clay, Plate, coat, eye, fbm, hair, leaf, mix, ramp
from fourfoot import TAU, Frame, Leap, Stance, breath, cyc, flick, shake
from small import beat, held, looks, rung, wander

EYE = (0.0265, 0.2170, 0.1900)
EYE_R = 0.0088


def joints(far):
    """Its joints as it sits. `far`: how far gone it is (0: a rabbit)."""
    up = 0.055 * far  # its rump stands so much higher on those legs
    return {
        'hips': (0.0, 0.142 + up, -0.085), 'spine': (0.0, 0.166 + 0.75 * up, 0.0), 'chest': (0.0, 0.150 + 0.25 * up, 0.072), 'neck': (0.0, 0.166 + 0.15 * up, 0.108), 'head': (0.0, 0.208, 0.146),
        'jaw': (0.0, 0.192, 0.176), 'earL': (0.017, 0.246, 0.146), 'earTipL': (0.029, 0.300, 0.116),
        'thighL': (0.044, 0.136 + up, -0.088), 'shinL': (0.070, 0.075 + 1.25 * up, -0.022 + 0.030 * far), 'hockL': (0.068, 0.030, -0.142 - 0.050 * far), 'footL': (0.064, 0.013, -0.020),
        'armL': (0.038, 0.126 + 0.25 * up, 0.072), 'foreL': (0.045, 0.072 + 0.10 * up, 0.046), 'wristL': (0.041, 0.022, 0.088), 'pawL': (0.040, 0.010, 0.106),
    }


TAIL = lambda far: [(0.0, 0.132 + 0.05 * far, -0.176)]  # noqa: E731


def frame(far):
    return Frame(joints(far), TAIL(far), poles={'foot': (0.35, 0.15, 1.0), 'paw': (0.25, 0.0, -1.0)})


def clay(far):
    J = joints(far)
    up = 0.055 * far
    v = lambda *p: np.array(p, float)  # noqa: E731
    c = Clay()
    c.ball('hips', (0, 0.132 + up, -0.100), (0.070, 0.082, 0.088), k=0.02)
    c.cone('spine', (0, 0.150 + 0.9 * up, -0.060), (0, 0.140 + 0.5 * up, 0.040), 0.079, 0.066, k=0.03, squash=(0.95, 1.0))
    c.ball('spine', (0, 0.098 + 0.7 * up, -0.010), (0.064, 0.056, 0.100), k=0.03)
    c.ball('chest', (0, 0.118 + 0.2 * up, 0.076), (0.053, 0.064, 0.058), k=0.03)
    c.cone('neck', (0, 0.150, 0.096), (0, 0.196, 0.142), 0.046, 0.037, k=0.025)
    # the head: the brow, the long flat nose, the cheeks, the split lip
    c.ball('head', (0, 0.214, 0.158), (0.034, 0.036, 0.040), k=0.012)
    c.cone('head', (0, 0.212, 0.172), (0, 0.196, 0.226), 0.030, 0.0175, k=0.016, squash=(0.92, 1.0))
    c.ball('head', (0, 0.1895, 0.233), (0.0150, 0.0140, 0.0120), k=0.010)
    c.ball('jaw', (0, 0.180, 0.206), (0.0150, 0.0105, 0.024), k=0.008)
    c.ball('head', (0, 0.1985, 0.2430), (0.0062, 0.0048, 0.0050), k=0.004)
    half = Clay()
    half.ball('head', (0.019, 0.193, 0.190), (0.0170, 0.0200, 0.0260), k=0.012)
    half.ball('head', (0.0095, 0.1900, 0.2310), (0.0105, 0.0098, 0.0115), k=0.006)
    half.ball('head', EYE, (0.0085, 0.0098, 0.0100), k=0.0025)
    half.ball('head', (0.0165, 0.242, 0.149), (0.0115, 0.0130, 0.0110), k=0.010)  # (what the ear grows out of)
    # the haunch, the long foot; the fore limb
    hip, knee, heel, toe = (v(*J[n]) for n in ('thighL', 'shinL', 'hockL', 'footL'))
    half.cone('thighL', hip + v(0.004, -0.004, 0.006), knee + v(-0.008, 0.0, -0.008), 0.050 - 0.006 * far, 0.027, k=0.018, squash=(0.72, 1.0), across=v(1, 0, 0))
    half.cone('shinL', knee, heel, 0.0235 - 0.003 * far, 0.0125, k=0.012)
    half.cone('hockL', heel, toe + v(0, 0.003, -0.01), 0.0140, 0.0165, k=0.008, squash=(1.0, 0.80), across=v(1, 0, 0))
    for side, long in ((-0.0085, 0.030), (0.0, 0.037), (0.0085, 0.033)):  # its toes
        half.cone('footL', toe + v(side * 0.5, 0.002, -0.010), toe + v(side, -0.0015, long), 0.0115, 0.0072, k=0.004)
    sh, el, wr, pw = (v(*J[n]) for n in ('armL', 'foreL', 'wristL', 'pawL'))
    half.cone('armL', sh + v(0.0, 0.0, 0.004), el, 0.0300, 0.0175, k=0.018, squash=(0.8, 1.0), across=v(1, 0, 0))
    half.cone('foreL', el, wr, 0.0160, 0.0105, k=0.010)
    half.cone('wristL', wr, pw, 0.0108, 0.0108, k=0.006)
    for side in (-0.0055, 0.0055):
        half.cone('pawL', pw + v(side * 0.5, 0.001, -0.002), pw + v(side, -0.0005, 0.019), 0.0098, 0.0066, k=0.004)
    c.extend(half).extend(half.mirrored())
    t = v(*TAIL(far)[0])
    c.ball('tail1', t + v(0, 0.006, -0.026), (0.0245, 0.0300, 0.0270), k=0.012)
    return c


def ears(far):
    """Two long leaves, hollow before, turned a little outward; by the Gardner place the one has gone on growing."""
    rows = np.linspace(0, 1, 11)
    tip = ramp(0.38, 0.62, rows)
    of = lambda more: leaf((0.0165, 0.243, 0.149), np.array((0.0165, 0.243, 0.149)) + np.array((0.022, 0.118, -0.056)) * (1 + more), 0.042 * (1 + 0.25 * more), (0.50, 0.30, 0.82), bend=(0.004, 0.006, 0.012), cup=0.62,  # noqa: E731
                           most=0.46, blunt=0.35, foot=0.52)
    left = Plate(of(0.34 * far), 0.0052, {'earL': 1 - tip, 'earTipL': tip}, 'ear')
    right = Plate(of(0.0), 0.0052, {'earL': 1 - tip, 'earTipL': tip}, 'ear').mirrored()
    return [left, right]


BROWN, GREY, RUST, CREAM, WHITE = (0.425, 0.355, 0.275), (0.395, 0.37, 0.335), (0.475, 0.345, 0.225), (0.74, 0.68, 0.585), (0.88, 0.86, 0.82)


def paint(s):
    """Agouti: each hair dark at its root, rust in its middle and black at its tip, so that the back is no one colour; rust at the nape and the legs, cream below."""
    x, y, z = s.p.T
    fine = hair(s, 0.0032, 0.026, 3)
    lock = hair(s, 0.0075, 0.050, 11, ruffle=0.9)
    hairs = np.clip(0.62 * fine + 0.38 * lock, 0, 1)
    patch = fbm(s.p / 0.06, 5)
    rgb = mix(BROWN, GREY, ramp(0.38, 0.66, patch))
    rgb = mix(rgb, (0.135, 0.105, 0.085), 0.52 * ramp(0.52, 0.16, fine) * ramp(0.35, 0.8, s.n[:, 1] * 0.5 + 0.5))  # the black tips, along the back
    nape = ramp(0.060, 0.030, np.hypot(y - 0.196, z - 0.105)) * ramp(-0.2, 0.5, s.n[:, 1] - 0.4 * s.n[:, 2])
    rgb = mix(rgb, RUST, 0.62 * np.clip(nape, 0, 1))
    rgb = mix(rgb, RUST, 0.50 * (s.on('fore', 'wrist', 'paw') + 0.6 * s.on('hock', 'foot', 'shin')))
    low = ramp(-0.15, -0.72, s.n[:, 1]) * (s.on('hips', 'spine', 'chest', 'jaw') + 0.0) + 0.8 * s.on('jaw')
    rgb = mix(rgb, CREAM, np.clip(0.9 * low, 0, 1))
    rgb = mix(rgb, CREAM, 0.55 * s.on('hock', 'foot') * ramp(0.2, 0.9, s.n[:, 1]))
    rgb = mix(rgb, CREAM, 0.55 * s.on('thigh') * ramp(-0.110, -0.165, z) * ramp(0.16, 0.10, y))
    scut = s.on('tail1')
    rgb = mix(rgb, WHITE, scut * ramp(0.02, -0.25, s.n[:, 1] + 0.9 * (z + 0.200) / 0.03))
    # the ears: pink skin in the hollow with the veins in it, dark along the rim
    ear = s.plate('ear')
    out, across = s.st[:, 0], np.abs(2 * s.st[:, 1] - 1)
    before = ear * ramp(0.05, 0.35, s.n @ np.array([0.0, 0.30, 0.95]))
    rgb = mix(rgb, mix(GREY, BROWN, patch), ear * 1.0)
    rgb = mix(rgb, mix(np.array((0.53, 0.375, 0.315)), (0.60, 0.50, 0.42), ramp(0.5, 0.95, across)), 0.9 * before)
    rgb = mix(rgb, (0.43, 0.255, 0.22), 0.6 * before * ramp(0.60, 0.72, hair(s, 0.005, 0.05, 23, lie=(0.25, 0.85, -0.45))) * ramp(0.8, 0.5, across))
    rgb = mix(rgb, (0.15, 0.115, 0.095), 0.75 * ear * np.maximum(ramp(0.82, 0.97, out), 0.5 * ramp(0.86, 1.0, across) * ramp(0.3, 0.7, out)))
    # the face: a pale ring at the eye, pale lips, a dark pink nose
    rgb = mix(rgb, CREAM, 0.6 * np.maximum(s.near((0.0, 0.184, 0.238), 0.020, 0.010), 0.0))
    rgb = mix(rgb, (0.43, 0.27, 0.24), s.near((0.0, 0.1995, 0.2465), 0.0085, 0.0050))
    rgb = coat(rgb, s, hairs)
    for m in (1.0, -1.0):
        rgb = eye(rgb, s, (m * EYE[0] * 1.14, EYE[1] + 0.001, EYE[2] + 0.001), EYE_R, pale=(0.53, 0.455, 0.36))
    return rgb


def made(far):
    return lambda: Body(clay(far), paint, plates=ears(far), step=0.0034, base=15000, page=1024, soft=0.013, rounds=5, smooth=3,
                        charts={'neck': 'trunk', 'chest': 'trunk', 'spine': 'trunk', 'hips': 'trunk', 'jaw': 'head', 'wrist?': 'fore?', 'paw?': 'fore?', 'foot?': 'hock?'},
                        boost={'head': 1.7, 'jaw': 1.5})


# ---- at rest ----

SIT = 900
TURNS = [(40, (16, 4, 0)), (118, (-10, 8, 3)), (196, (-34, -2, -4)), (290, (0, 6, 0)), (560, (10, 6, 2)), (640, (38, 2, 5)), (742, (-14, 6, -3)), (860, (0, 5, 0))]


def _nose(s, f, far=1.0):
    """It never rests: five times a second, and now and then it stops to listen."""
    on = 1 - 0.85 * held(f % 300, 120, 168, 6, 10)
    t = np.sin(TAU * f / 11.0)
    s.add('jaw', (-1.6 * t, 0, 0), far * on).add('nod', (0.9 * t, 0, 0), far * on)


def _humped(s, u, f, n):
    breath(s, f, n, round(n / 42), 1.5)
    s.add('ears', (-34.0 + 3 * wander(u, 0.5), 6.0, 0.0)).add('tips', (-9.0, 0.0, 0.0))  # laid back along the neck


def sit(f):
    """Sitting humped, looking about a little; it washes its face with both paws, and an ear drawn down between them."""
    u = f / SIT
    s = Stance()
    _humped(s, u, f, SIT)
    _nose(s, f)
    at = looks(f, SIT, TURNS, 12)
    s.add('look', at).add('neck', (0.0, 0.35 * looks(f - 4, SIT, TURNS, 24)[0], 0.0)).add('chest', (0.0, 0.08 * at[0], 0.0))
    for when, ear, far in ((52, 'L', 1.0), (124, 'R', 0.8), (205, 'L', 0.7), (652, 'R', 1.0), (664, 'L', 0.6), (780, 'L', 0.9)):
        flick(s, f, when, ear, far)
    # washing: up on its haunches, the paws licked and drawn down over the face, then the ear
    w = held(f, 330, 520, 26, 24)
    s.add('hips', (-24.0, 0, 0), w).add('spine', (-16.0, 0, 0), held(f, 334, 516, 26, 24)).add('chest', (-8.0, 0, 0), w).add('neck', (26.0, 0, 0), w).add('at', (0.0, 0.006, -0.018), w)
    rub = np.sin(TAU * (f - 340) / 20.0)
    pull = held(f, 440, 500, 14, 12)
    s.to('look', (10.0 * pull * rub, 24.0 + 9.0 * rub * (1 - pull), 24.0 * pull), w)
    for side, m, late in (('L', 1, 0.0), ('R', -1, 1.1)):
        h = held(f, 336 + 3 * (m < 0), 512 - 3 * (m < 0), 20, 20)
        r = np.sin(TAU * (f - 340) / 20.0 - late)
        s.add('paw' + side, (-0.022 * m, 0.136 + 0.030 * r, 0.082 + 0.012 * r), h).add('rollpaw' + side, (60.0 + 24.0 * r, 0, 0), h).add('heelpaw' + side, (40.0 + 20.0 * r, 0, 0), h)
    s.add('earL', (46.0 + 14.0 * rub, -14.0, -32.0), pull).add('tipL', (30.0, 0, 0), pull)
    shake(s, f, 528, 1.0)
    # the weight let over, a hind foot put right
    for when, side in ((230, 'L'), (700, 'R')):
        k = small.swing((f - when) / 16.0)
        s.add('foot' + side, (0.0, 0.020, 0.010), k).add('at', (0.006 * (-1 if side == 'L' else 1), 0.004, 0.0), small.swing((f - when + 6) / 28.0))
    s.add('tail1', (6.0 * wander(u, 0.9) - 16.0 * (beat(f, 702, 12) + beat(f, 232, 12)), 0, 0))
    return s


GRAZE = 720


def graze(f):
    """Its nose in the grass: it nibbles, chews with its head a little up, creeps on a step of its forepaws and brings the hind end after."""
    u = f / GRAZE
    s = Stance()
    _humped(s, u, f, GRAZE)
    ups = [held(f, 150, 236, 14, 16), held(f, 430, 540, 14, 18)]
    up = max(ups)
    nip = np.sin(TAU * f / 15.0) * (1 - up)
    s.add('look', (9.0 * wander(u, 0.3), 50.0 - 42.0 * up + 3.5 * nip, 4.0 * wander(u, 1.3)))
    s.add('neck', (40.0 - 36.0 * up + 2.0 * nip, 7.0 * wander(u, 0.3), 0.0)).add('chest', (11.0 - 8.0 * up, 0, 0)).add('spine', (4.0, 0, 0)).add('at', (0.0, -0.002, 0.006))
    s.add('jaw', (2.5 + 3.0 * np.sin(TAU * f / 12.0), 2.5 * np.sin(TAU * f / 24.0), 0.0))
    s.add('ears', (10.0 * up, 0.0, 0.0))
    for when, ear, far in ((20, 'R', 0.8), (168, 'L', 1.0), (180, 'R', 0.8), (330, 'L', 0.7), (455, 'R', 1.0), (640, 'L', 0.9)):
        flick(s, f, when, ear, far)
    # the creep: paws, then haunches; taken back over the rest of the loop so that it closes
    for when in (270, 590):
        for side, late in (('L', 0), ('R', 9)):
            k = small.swing((f - when - late) / 14.0)
            s.add('paw' + side, (0.0, 0.016, 0.0), k).add('rollpaw' + side, (24.0, 0, 0), k)
        k = small.swing((f - when - 20) / 20.0)
        s.add('at', (0.0, 0.012, 0.012), k).add('hips', (7.0, 0, 0), k).add('footL', (0.0, 0.014, 0.0), k).add('footR', (0.0, 0.012, 0.0), small.swing((f - when - 22) / 20.0))
    s.add('tail1', (5.0 * wander(u, 0.2) - 14.0 * beat(f, 300, 12), 0, 0))
    return s


ALERT = 480


def alert(f):
    """Bolt upright on its haunches, the forepaws hanging at its breast, the ears up: it has heard something, and does not breathe where one can see it."""
    u = f / ALERT
    s = Stance()
    breath(s, f, ALERT, 9, 0.7)
    sway = wander(u, 0.4)
    s.add('hips', (-48.0 + 1.2 * sway, 0, 1.0 * sway)).add('spine', (-17.0, 0, 0)).add('chest', (-4.0, 0, 0)).add('neck', (42.0, 0, 0)).add('at', (0.003 * sway, 0.016, -0.030))
    turn = looks(f, ALERT, [(60, (14, -4, 0)), (170, (-20, -6, 0)), (290, (-6, -2, 2)), (380, (26, -5, 0)), (460, (0, -4, 0))], 9)
    s.add('look', turn).add('neck', (0.0, 0.3 * turn[0], 0.0))
    s.add('ears', (24.0, 4.0, 0.0)).add('tips', (5.0, 0, 0))
    for when, ear, far in ((64, 'L', 0.8), (176, 'R', 1.0), (186, 'L', 0.5), (386, 'L', 1.0)):
        flick(s, f, when, ear, far)
    for side, m in (('L', 1), ('R', -1)):
        s.add('paw' + side, (-0.010 * m, 0.128 + 0.002 * sway, 0.008)).add('rollpaw' + side, (78.0, 0, 0)).add('heelpaw' + side, (72.0, 0, 0))
    _nose(s, f, 0.8)
    s.add('tail1', (4.0, 0, 0))
    return s


# ---- going along ----

def _bound(far, hops, frames, pace, how, bend, slow):
    """A hop, or a bound: the back bowed as the hind feet come through under it, and let out straight as they push."""
    n = frames * hops

    def at(f):
        p, u = f / frames, f / n
        own = 1 + 0.13 * wander(u, 0.35 + far, ((1, 1.0), (2, 0.8)))
        s = Stance()
        ff.leap(s, p, how, pace, own)
        mid = 0.5 * (how.push + how.land)
        bow = cyc(p, [(0.0, 0.85), (how.push * 0.55, 0.35), (how.push, -0.55), (mid, -0.75), (how.land, 0.05), (how.off, 0.95)])
        then = cyc(p - 0.03, [(0.0, 0.85), (how.push * 0.55, 0.35), (how.push, -0.55), (mid, -0.75), (how.land, 0.05), (how.off, 0.95)])
        nose = cyc(p, [(0.0, 0.1), (how.push, -1.0), (mid, -0.25), (how.land, 0.9), (how.off, 0.7)])
        s.add('hips', (-bend * 0.9 * bow + 15.0 * slow * nose + 4.0, 1.5 * wander(u, 0.7), 1.5 * np.sin(TAU * p))).add('spine', (bend * 0.95 * then, 0, 0)).add('chest', (bend * 0.5 * then + 5.0 * nose * slow, 0, 0))
        s.add('at', (0.0, -0.016 - 0.020 * slow * max(0.0, bow) + 0.010 * max(0.0, -bow), 0.016 * bow))
        s.add('neck', (-8.0 - 7.0 * nose * slow - 0.45 * bend * then, 0, 0)).add('look', (4.0 * wander(u, 1.4), 3.0 + 6.0 * nose, 0.0))
        lag = cyc(p - 0.09, [(0.0, 0.2), (how.push, -1.0), (mid, 0.1), (how.land, 1.0), (how.off, 0.3)])
        s.add('ears', (-30.0 - 9.0 * lag, 2.0, 0.0)).add('tips', (-8.0 - 12.0 * cyc(p - 0.14, [(0.0, 0.2), (how.push, -1.0), (mid, 0.1), (how.land, 1.0), (how.off, 0.3)]), 0, 0))
        s.add('tail1', (-30.0 - 10.0 * lag, 0, 0))  # (the scut up: the white of it is what one sees go)
        _nose(s, f, 0.3)
        return s
    return at, n


HOPS = {  # the clip: (hops to the loop, frames to each, metres a second, how it leaps, how far its back bends, how much its whole body tips)
    0: {'walk': (4, 30, 0.80, Leap(0.34, 0.62, 0.86, 0.035, 0.050, 0.055, 0.020, 0.02), 13.0, 0.5),
        'run': (4, 19, 4.6, Leap(0.20, 0.62, 0.80, 0.105, 0.110, 0.135, 0.050, 0.045), 30.0, 1.0)},
    1: {'walk': (3, 46, 1.35, Leap(0.27, 0.72, 0.90, 0.100, 0.060, 0.070, 0.030, 0.02), 16.0, 0.7),
        'run': (3, 62, 5.3, Leap(0.13, 0.84, 0.93, 0.62, 0.130, 0.160, 0.070, 0.030), 27.0, 1.0)},
}


def clips(far):
    fr = frame(far)

    def them(sk):
        out = [small.solved(sk, name, n, lambda f, pose=pose: fr.posed(pose(f)), loop=True) for name, n, pose in (('sit', SIT, sit), ('graze', GRAZE, graze), ('alert', ALERT, alert))]
        for name, (hops, frames, speed, how, bend, slow) in HOPS[far].items():
            pose, n = _bound(far, hops, frames, speed * frames / 60, how, bend, slow)
            out.append(small.solved(sk, name, n, lambda f, pose=pose: fr.posed(pose(f)), loop=True, stride=round(speed * n / 60, 4)))
        return out
    return them


ASIDE, OVER, AHEAD, BEHIND = (-1.4, 0.10), (-0.7, 0.65), (-0.45, 0.12), (2.5, 0.35)


def kind(name):
    far = 1 if name == 'rabbit_far' else 0
    step = HOPS[far]['run'][1]
    sheet = [('sit', 0, ASIDE), ('sit', 0, AHEAD), ('sit', 400, ASIDE), ('sit', 470, AHEAD), ('sit', 0, BEHIND), ('graze', 60, ASIDE), ('graze', 60, AHEAD), ('graze', 200, ASIDE), ('alert', 0, ASIDE), ('alert', 180, AHEAD),
             *[('run', round(step * k / 10), ASIDE) for k in range(10)], ('run', round(step * 0.4), AHEAD), ('run', round(step * 0.05), AHEAD), ('run', round(step * 0.3), BEHIND),
             *[('walk', round(HOPS[far]['walk'][1] * k / 7), ASIDE) for k in range(7)]]
    return Kind(size=1.0, placed=None, skeleton=lambda: frame(far).sk, weights=None, clips=clips(far), sheet=sheet, limits=(6400, 2200, 720), made=made(far),
                anchors={'eyeL': ('head', EYE), 'eyeR': ('head', (-EYE[0], *EYE[1:]))})
