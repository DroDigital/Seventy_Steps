"""
The white-tailed deer of Vermont (docs/FAUNA_REALMS.md): the wood that comes down to the roads of "The Whisperer in Darkness" has them still, and they know of what
walks in those hills before the one who plays does. Does, a young one of the spring, now and then a buck. They feed at the wood's edge, every ear on an errand of its
own; a head comes up, and then all of them; one puts her fore foot down hard; then they go, in high bounds, tails up and white. Made in code (coded.py).

Their measures (a northern doe of a hundred and forty pounds, in metres): 0.92 at the withers and a little higher at the croup, 0.98 from breast to rump, the head
0.29 and carried at 1.25, ears 0.17 and as broad as a hand, the tail 0.27. The trunk is deep before and drawn up behind, and hangs in the upper half of her: what is
under it is four legs as thin as canes, with a hock halfway up. A buck is a tenth larger, thick in the neck, and has eight points; the young one is three quarters,
short in the face, all ear and leg.
"""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np

import fourfoot as ff
import small
from bake import Kind
from coded import Body, Clay, Plate, almond, coat, fbm, hair, mix, ramp
from fourfoot import TAU, Frame, Leap, Stance, Step, breath, cyc, flick, shake
from fox import locks
from small import beat, held, looks, rung, wander

V = lambda *p: np.array(p, float)  # noqa: E731


@dataclass(frozen=True)
class Who:
    """How one differs from the doe: how thick its neck and its trunk are, how long its face is, its ears, and whether it has antlers."""
    neck: float = 1.0
    trunk: float = 1.0
    face: float = 1.0
    ear: float = 1.0
    bone: float = 1.0
    antlers: bool = False


WHO = {'deer': Who(), 'deer_buck': Who(neck=1.24, trunk=1.06, bone=1.08, antlers=True), 'deer_young': Who(neck=0.86, trunk=0.90, face=0.80, ear=1.12, bone=0.98)}

J = {
    'hips': (0.0, 0.800, -0.330), 'spine': (0.0, 0.830, -0.080), 'chest': (0.0, 0.790, 0.180), 'neck': (0.0, 0.830, 0.330), 'neck2': (0.0, 1.000, 0.450), 'head': (0.0, 1.158, 0.560), 'jaw': (0.0, 1.128, 0.640),
    'earL': (0.0440, 1.212, 0.598), 'earTipL': (0.1080, 1.268, 0.590),
    'thighL': (0.078, 0.765, -0.390), 'shinL': (0.104, 0.575, -0.245), 'hockL': (0.080, 0.405, -0.485), 'footL': (0.080, 0.110, -0.440),
    'armL': (0.082, 0.690, 0.335), 'foreL': (0.096, 0.565, 0.195), 'wristL': (0.082, 0.325, 0.222), 'pawL': (0.082, 0.106, 0.212),
}
ROOT, DOWN = V(0.0, 0.862, -0.520), V(0.0, -0.955, -0.297)  # the tail as it is modelled: hanging
LONG = 0.270
TAIL = [tuple(ROOT + DOWN * LONG * k) for k in (0.0, 0.34, 0.68)]
EYE = (0.0520, 1.1790, 0.6720)
TOES = V(0.0, -0.106, 0.072)  # from a fetlock to the tip of its hoof


def frame():
    return Frame(J, TAIL, poles={'foot': (0.16, 0.10, 1.0), 'paw': (0.10, 0.05, -1.0)}, either=True, lets=34.0)


BEAM = [(0.032, 1.226, 0.606), (0.050, 1.270, 0.588), (0.096, 1.345, 0.556), (0.150, 1.420, 0.548), (0.184, 1.490, 0.584), (0.180, 1.540, 0.650), (0.150, 1.566, 0.722), (0.112, 1.574, 0.782)]
TINES = [((0.050, 1.268, 0.590), (0.056, 1.300, 0.618), (0.060, 1.352, 0.630)), ((0.124, 1.384, 0.552), (0.140, 1.470, 0.548), (0.140, 1.560, 0.566)), ((0.182, 1.492, 0.590), (0.190, 1.575, 0.606), (0.180, 1.650, 0.634)), ((0.176, 1.546, 0.666), (0.176, 1.604, 0.684), (0.166, 1.650, 0.708))]


def clay(who: Who):
    c = Clay()
    n, t, b = who.neck, who.trunk, who.bone
    # the trunk: the withers, a deep chest, the belly drawn up to the flank, the round quarters
    c.ball('chest', (0, 0.722, 0.180), (0.118 * t, 0.190, 0.190), k=0.05)
    c.cone('chest', (0, 0.846, 0.230), (0, 0.852, 0.080), 0.060, 0.070, k=0.05, squash=(0.82, 1.0))
    c.cone('spine', (0, 0.846, 0.060), (0, 0.868, -0.230), 0.070, 0.074, k=0.05, squash=(0.90, 1.0))
    c.cone('spine', (0, 0.742, 0.110), (0, 0.782, -0.190), 0.172 * t, 0.146 * t, k=0.05, squash=(0.80, 1.0))
    c.ball('spine', (0, 0.650, 0.020), (0.116 * t, 0.104, 0.190), k=0.06)
    c.cone('hips', (0, 0.800, -0.200), (0, 0.806, -0.400), 0.138, 0.124, k=0.05, squash=(0.84, 1.04))
    c.ball('hips', (0, 0.800, -0.450), (0.092, 0.118, 0.078), k=0.045)
    c.ball('hips', (0, 0.884, -0.330), (0.060, 0.044, 0.110), k=0.05)
    c.ball('chest', (0, 0.712, 0.318), (0.076 * t, 0.108, 0.078), k=0.05)
    # the neck: broad at the breast, slender under the jaw
    c.cone('neck', (0, 0.795, 0.280), (0, 0.975, 0.430), 0.114 * (1 + 0.6 * (n - 1)), 0.064 * n, k=0.040, squash=(0.78, 1.08))
    c.cone('neck2', (0, 0.985, 0.438), (0, 1.152, 0.566), 0.063 * n, 0.050 * (1 + 0.5 * (n - 1)), k=0.010, squash=(0.80, 1.08))
    c.cone('neck', (0, 0.735, 0.345), (0, 0.985, 0.486), 0.054 * n, 0.032 * n, k=0.050)  # (its windpipe and what hangs there)
    c.cone('neck2', (0, 0.985, 0.486), (0, 1.110, 0.580), 0.032 * n, 0.030 * n, k=0.022)
    # the head: a small skull, a long straight face, a narrow muzzle with a broad wet nose
    far = V(0, 1.158, 0.665)
    face = lambda p: tuple(far + (V(*p) - far) * (1, who.face, who.face) if p[2] > 0.665 else V(*p))  # noqa: E731
    c.ball('head', (0, 1.176, 0.630), (0.0530, 0.0530, 0.0680), k=0.030)
    c.cone('head', (0, 1.166, 0.672), face((0, 1.112, 0.792)), 0.0480, 0.0300, k=0.030, squash=(0.94, 1.06))
    c.cone('head', face((0, 1.112, 0.786)), face((0, 1.090, 0.834)), 0.0285, 0.0250, k=0.016, squash=(1.0, 0.96))
    c.ball('head', face((0, 1.0945, 0.8480)), (0.0205, 0.0165, 0.0130), k=0.008)
    c.cone('jaw', (0, 1.116, 0.648), face((0, 1.074, 0.812)), 0.0360, 0.0165, k=0.014, squash=(0.80, 0.90))
    half = Clay()
    half.ball('head', (0.0250, 1.136, 0.668), (0.0210, 0.0400, 0.0480), k=0.026)  # the cheek
    half.ball('head', face((0.0120, 1.0900, 0.8340)), (0.0120, 0.0135, 0.0190), k=0.010)  # its lips
    half.ball('head', (EYE[0] - 0.0100, EYE[1], EYE[2] - 0.0010), (0.0160, 0.0165, 0.0200), k=0.006)
    half.cone('head', (0.0330, 1.2010, 0.6900), (0.0420, 1.2010, 0.6520), 0.0110, 0.0110, k=0.016)  # the brow over it
    half.cone('head', (0.0260, 1.1980, 0.6100), (0.0480, 1.2170, 0.5970), 0.0230, 0.0165, k=0.022)  # the foot of the ear
    # the hind leg: a great flat ham, the gaskin, the sinew standing off it, the point of the hock, the cannon
    hip, knee, heel, toe = (V(*J[k]) for k in ('thighL', 'shinL', 'hockL', 'footL'))
    half.cone('thighL', hip + V(-0.004, 0.010, 0.030), knee + V(-0.016, 0.050, -0.030), 0.126, 0.080, k=0.055, squash=(0.54, 1.0), across=V(1, 0, 0))
    half.cone('thighL', hip + V(-0.002, -0.040, -0.050), knee + V(-0.012, -0.036, -0.090), 0.092, 0.058, k=0.045, squash=(0.56, 1.0), across=V(1, 0, 0))
    half.cone('thighL', (0.070, 0.690, -0.170), knee + V(-0.010, 0.006, -0.004), 0.050, 0.040, k=0.060, squash=(0.50, 1.0), across=V(1, 0, 0))  # (the fold of the flank)
    half.cone('shinL', knee + V(-0.006, 0.006, -0.020), heel + V(0, 0.022, 0.026), 0.0680, 0.0225, k=0.034, squash=(0.72, 1.0), across=V(1, 0, 0))
    half.cone('shinL', knee + V(-0.006, -0.040, -0.110), heel + V(0, 0.018, -0.012), 0.0330, 0.0130, k=0.024)
    half.ball('hockL', heel + V(0, 0.010, -0.006), (0.0190 * b, 0.0270, 0.0250), k=0.012)
    half.cone('hockL', heel + V(0, -0.006, 0.000), toe + V(0, 0.018, -0.002), 0.0200 * b, 0.0150 * b, k=0.010, squash=(0.86, 1.08), across=V(1, 0, 0))
    # the fore leg: the blade under the skin, the arm, the elbow at the chest's own edge, the forearm, the knee, the cannon
    sh, el, wr, pw = (V(*J[k]) for k in ('armL', 'foreL', 'wristL', 'pawL'))
    half.cone('chest', (0.058, 0.850, 0.170), sh + V(-0.008, 0.020, -0.030), 0.062, 0.070, k=0.055, squash=(0.50, 1.0), across=V(1, 0, 0))
    half.cone('armL', sh + V(-0.008, 0, -0.030), el + V(-0.008, 0.020, 0.020), 0.0690, 0.0520, k=0.055, squash=(0.60, 1.0), across=V(1, 0, 0))
    half.cone('foreL', el + V(-0.010, 0.040, 0.014), el + V(-0.006, -0.110, 0.016), 0.0600, 0.0270, k=0.040, squash=(0.72, 1.0), across=V(1, 0, 0))
    half.cone('foreL', el + V(-0.006, -0.090, 0.014), wr + V(0, 0.012, 0.000), 0.0275, 0.0185, k=0.016, squash=(0.82, 1.0), across=V(1, 0, 0))
    half.ball('wristL', wr + V(0, 0.000, 0.003), (0.0188 * b, 0.0290, 0.0205), k=0.012)
    half.cone('wristL', wr + V(0, -0.020, 0.000), pw + V(0, 0.018, 0.000), 0.0158 * b, 0.0140 * b, k=0.010, squash=(0.90, 1.05), across=V(1, 0, 0))
    for foot, at in (('footL', toe), ('pawL', pw)):  # the fetlock, the pastern, two hoofs, and the two that do not reach the ground
        half.ball(foot, at + V(0, 0.000, -0.002), (0.0190 * b, 0.0230, 0.0200), k=0.010)
        half.cone(foot, at + V(0, -0.006, 0.002), at + V(0, -0.060, 0.026), 0.0170 * b, 0.0190 * b, k=0.010)
        for m in (1.0, -1.0):
            half.cone(foot, at + V(0.0088 * m, -0.066, 0.026), at + V(0.0078 * m, -0.0935, 0.0610), 0.0172, 0.0118, k=0.005, squash=(0.78, 1.0), across=V(1, 0, 0))
            half.cone(foot, at + V(0.0088 * m, -0.074, 0.014), at + V(0.0086 * m, -0.0915, 0.0340), 0.0150, 0.0138, k=0.006, squash=(0.80, 1.0), across=V(1, 0, 0))
            half.cone(foot, at + V(0.0090 * m, -0.014, -0.016), at + V(0.0100 * m, -0.030, -0.021), 0.0074, 0.0062, k=0.004)
    if who.antlers:
        for i, (p, q) in enumerate(zip(BEAM, BEAM[1:])):
            r = [0.0165, 0.0150, 0.0135, 0.0128, 0.0118, 0.0102, 0.0082, 0.0050]
            half.cone('head', p, q, r[i], r[i + 1], k=0.005 if i else 0.008)
        half.ball('head', BEAM[0], (0.0215, 0.0120, 0.0215), k=0.005)
        for a, m, e in TINES:
            half.cone('head', a, m, 0.0105, 0.0088, k=0.006)
            half.cone('head', m, e, 0.0088, 0.0046, k=0.004)
    c.extend(half).extend(half.mirrored())
    # the tail: a flat plume, broad below, its long hairs out past its edges
    bones = [(k, f'tail{i + 1}') for i, k in enumerate((0.0, 0.34, 0.68))]
    wide = lambda t: 0.026 + 0.034 * float(ramp(0.0, 0.45, t)) - 0.044 * float(ramp(0.70, 1.0, t))  # noqa: E731
    for i, (k, bone) in enumerate(bones):
        end = bones[i + 1][0] if i < 2 else 1.0
        for p, q in ((k, 0.5 * (k + end)), (0.5 * (k + end), end)):
            c.cone(bone, ROOT + DOWN * LONG * p, ROOT + DOWN * LONG * q, wide(p), wide(q), k=0.012, squash=(1.0, 0.42), across=V(1, 0, 0))
    rng = np.random.default_rng(4)
    for i in range(22):
        m, t = (1.0 if i % 2 else -1.0), 0.16 + 0.80 * (i // 2) / 10
        at = ROOT + DOWN * LONG * t
        bone = [name for where, name in bones if t >= where][-1]
        reach = 0.050 + 0.020 * rng.random()
        c.cone(bone, at + V(m * (wide(t) - 0.014), 0, 0), at + DOWN * reach + V(m * (wide(min(1, t + 0.15)) * 0.75 + 0.014), 0, 0), 0.0130, 0.0036, k=0.008, squash=(1.0, 0.6), across=V(1, 0, 0))
    return c


def ears(who: Who):
    """Two broad leaves on a narrow foot, cupped, their edges a little in: each out to its side and up."""
    rows, across = 14, 7
    u, v = np.linspace(0, 1, rows), np.linspace(-1, 1, across)
    root, tip = V(0.0440, 1.2140, 0.5960), V(0.1640, 1.3270, 0.5760)
    tip = root + (tip - root) * who.ear
    opens = V(0.16, -0.26, 0.95)
    way = (tip - root) / np.linalg.norm(tip - root)
    opens -= way * (opens @ way)
    opens /= np.linalg.norm(opens)
    side = np.cross(way, opens)
    half = 0.0455 * who.ear * (0.36 + 0.64 * np.sin(np.pi * np.clip(u / 0.92, 0, 1) ** 0.80)) * np.sqrt(np.clip(1.0 - u ** 5, 0.02, 1))
    at = root + (tip - root) * u[:, None] + side * (0.010 * np.sin(np.pi * u))[:, None]
    grid = at[:, None] + side * (half[:, None] * v)[..., None] + opens * ((0.66 + 0.6 * ramp(0.35, 0.0, u))[:, None] * half[:, None] * (v * v - 0.35))[..., None]
    end = ramp(0.36, 0.66, u)
    left = Plate(grid, 0.0095, {'earL': 1 - end, 'earTipL': end}, 'ear')
    return [left, left.mirrored()]


GREY, BACK, TAWNY, WHITE, DARK = (0.465, 0.385, 0.300), (0.300, 0.238, 0.185), (0.545, 0.420, 0.290), (0.875, 0.850, 0.795), (0.060, 0.052, 0.050)
HORN = (0.50, 0.395, 0.275)


def painter(who: Who):
    return lambda s: paint(s, who)


def along(p, a, b):
    a, b = V(*a), V(*b)
    t = np.clip(((p - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)
    return np.linalg.norm(p - a - t[:, None] * (b - a), axis=1)


def paint(s, who: Who):
    """The grey coat of the cold months: brown-grey, darker down the back and the brow, tawny on the legs; white under it from the chin to the tail, on the throat, about the eye and behind the nose."""
    x, y, z = s.p.T
    ax = np.abs(x)
    fine, lock = hair(s, 0.0046, 0.034, 3), hair(s, 0.0120, 0.070, 11, ruffle=0.7)
    hairs = np.clip(0.62 * fine + 0.38 * lock, 0, 1)
    patch = fbm(s.p / 0.16, 5)
    up, ahead = s.n[:, 1], s.n[:, 2]
    rag = 0.05 * (lock - 0.5) + 0.05 * (patch - 0.5)
    trunk = s.on('hips', 'spine', 'chest', 'neck', 'neck2')
    rgb = mix(GREY, TAWNY, 0.45 * ramp(0.35, 0.70, patch))
    rgb = mix(rgb, BACK, trunk * (0.50 * ramp(0.15, 0.95, up) + 0.30 * ramp(0.040, 0.004, ax + 0.3 * rag) * ramp(0.3, 0.8, up)))
    rgb = mix(rgb, (0.57, 0.485, 0.39), 0.35 * trunk * ramp(0.60, 0.88, fine) * ramp(0.95, 0.2, up))  # (each hair of it ringed with pale)
    rgb = mix(rgb, BACK, 0.35 * s.on('chest', 'neck') * ramp(0.05, 0.55, ahead) * ramp(0.90, 0.70, y))  # the breast is the darkest of it
    # the legs: tawny, pale inside; the brow of each darker
    limb = s.on('thigh', 'shin', 'hock', 'arm', 'fore', 'wrist', 'foot', 'paw')
    low = np.where(z < 0, ramp(0.66, 0.50, y), ramp(0.62, 0.48, y))
    rgb = mix(rgb, mix(TAWNY, (0.47, 0.335, 0.215), ramp(0.3, 0.7, patch)), limb * low * 0.85)
    inner = ramp(0.25, -0.35, s.n[:, 0] * np.sign(x) + 1.2 * rag)
    rgb = mix(rgb, WHITE, 0.85 * s.on('thigh', 'arm', 'shin', 'fore') * inner * ramp(0.34, 0.50, y))
    rgb = mix(rgb, (0.150, 0.110, 0.085), 0.62 * s.on('hock', 'shin') * s.near((0.060, 0.412, -0.478), 0.040, 0.014) + 0.62 * s.on('hock', 'shin') * s.near((-0.060, 0.412, -0.478), 0.040, 0.014))  # the dark tuft inside each hock
    # the white under it
    belly = s.on('spine', 'chest', 'hips') * ramp(-0.46, -0.80, up + 2.2 * rag) * ramp(0.34, 0.20, z)
    rgb = mix(rgb, WHITE, 0.95 * belly)
    rump = s.on('hips', 'thigh') * np.maximum(ramp(-0.50, -0.530, z + 0.30 * rag) * ramp(0.052, 0.030, ax + 0.4 * rag), ramp(0.085, 0.055, ax + 0.5 * rag) * ramp(-0.455, -0.485, z) * ramp(0.80, 0.66, y))
    rgb = mix(rgb, WHITE, np.clip(rump, 0, 1))
    throat = s.on('neck2', 'neck') * ramp(0.20, 0.62, ahead - 0.45 * up + 2.0 * rag) * ramp(1.005, 1.045, y + 0.5 * rag)
    rgb = mix(rgb, WHITE, 0.95 * throat)
    # the tail: brown above, its edges and all of its under side white
    tail = s.on('tail1', 'tail2', 'tail3')
    down = (s.p - ROOT) @ DOWN / LONG
    above = ramp(0.02, 0.30, s.n @ V(0.0, 0.297, -0.955))  # (the side that is outward as it hangs)
    edge = ramp(0.030, 0.050, ax + 0.16 * rag + 0.020 * ramp(0.6, 1.05, down))
    rgb = mix(rgb, WHITE, tail * 1.0)
    rgb = mix(rgb, mix((0.44, 0.325, 0.215), BACK, ramp(0.2, 0.9, down)), tail * above * (1 - edge) * ramp(1.02, 0.86, down + 0.5 * rag))
    # the face
    head = s.on('head', 'jaw')
    g = lambda p: V(0, 1.158, 0.665) + (V(*p) - V(0, 1.158, 0.665)) * (1, who.face, who.face)  # noqa: E731
    nose = g((0, 1.0960, 0.8570))
    axis = ramp(0.60, 0.87, (z - 0.60) / max(1e-6, nose[2] - 0.60) * 0.27 + 0.60)
    rgb = mix(rgb, V(*GREY) + 0.42 * (V(*TAWNY) - V(*GREY)), head * 0.85)
    rgb = mix(rgb, BACK, 0.60 * s.on('head') * ramp(0.35, 0.90, up) * ramp(0.80, 0.30, axis) * (0.75 + 0.5 * (patch - 0.5)))
    rgb = mix(rgb, (0.235, 0.175, 0.135), 0.55 * s.on('head') * ramp(0.028, 0.008, ax) * ramp(0.40, 0.80, axis) * ramp(0.0, 0.5, up))  # the bridge of its nose
    rgb = mix(rgb, WHITE, 0.95 * np.clip(s.on('jaw') * ramp(0.35, -0.35, up + rag) + s.on('head') * ramp(-0.35, -0.75, up + rag), 0, 1))  # the chin and the throat under it
    for m in (1.0, -1.0):
        e = V(m * EYE[0], EYE[1], EYE[2])
        rgb = mix(rgb, WHITE, 0.62 * s.on('head') * ramp(0.034, 0.021, np.linalg.norm((s.p - e) * (0.5, 1.15, 0.80), axis=1) + 0.10 * rag))  # the pale ring about the eye
    band = np.abs((s.p - nose) @ V(0, 0.27, 0.96) + 0.030)
    rgb = mix(rgb, WHITE, 0.80 * head * ramp(0.0135, 0.0060, band + 0.05 * rag))  # ...and the one behind the nose
    rgb = mix(rgb, (0.17, 0.125, 0.10), 0.72 * head * ramp(0.0135, 0.0060, np.abs((s.p - nose) @ V(0, 0.27, 0.96) + 0.0135)))
    # the ears: grey behind, dark at the rim; white hair in the hollow about the skin
    ear = s.plate('ear')
    out, wide = s.st[:, 0], np.abs(2 * s.st[:, 1] - 1)
    hollow = ear * ramp(0.05, 0.35, s.n @ V(0.0, -0.20, 1.0))
    rgb = mix(rgb, mix(GREY, BACK, ramp(0.35, 1.0, out)), ear * 1.0)
    tuft = np.clip(0.95 * ramp(0.42, 0.88, wide) * ramp(0.98, 0.70, out) + 0.85 * ramp(0.34, 0.10, out), 0, 1)
    rgb = mix(rgb, mix((0.43, 0.285, 0.245), (0.83, 0.795, 0.735), tuft), 0.96 * hollow)
    rgb = mix(rgb, DARK, 0.75 * ear * ramp(0.90, 0.99, np.maximum(wide, out)))
    rgb = coat(rgb, s, np.where(ear, 0.58, hairs))
    # the hoofs, the horn, the nose, the eyes
    hoof = s.on('foot', 'paw') * ramp(0.052, 0.044, y + 0.10 * (z - np.where(z < 0, J['footL'][2], J['pawL'][2])) * 0.0)
    rgb = mix(rgb, (0.085, 0.072, 0.064), np.clip(hoof, 0, 1))
    if who.antlers:
        d = np.min([along(np.stack([ax, y, z], 1), p, q) for p, q in [*zip(BEAM, BEAM[1:]), *[(a, m) for a, m, _ in TINES], *[(m, e) for _, m, e in TINES]]], axis=0)
        horn = s.on('head') * ramp(0.026, 0.019, d) * ramp(1.222, 1.234, y)
        grain = hair(s, 0.0035, 0.060, 21)
        ends = np.min([np.linalg.norm(np.stack([ax, y, z], 1) - V(*e), axis=1) for _, _, e in TINES] + [np.linalg.norm(np.stack([ax, y, z], 1) - V(*BEAM[-1]), axis=1)], axis=0)
        tone = mix(mix(HORN, (0.30, 0.215, 0.145), ramp(1.42, 1.25, y)), (0.80, 0.735, 0.62), ramp(0.060, 0.008, ends))
        rgb = mix(rgb, tone * (0.74 + 0.40 * grain[:, None]), horn)
    rgb = mix(rgb, (0.050, 0.046, 0.050), head * np.maximum(ramp(0.0235, 0.0185, np.linalg.norm((s.p - nose) * (0.86, 1.0, 1.0), axis=1)), 0))
    lips = np.abs((s.p - g((0, 1.0815, 0.836))) @ V(0, 0.955, 0.0) - 0.34 * (g((0, 0, 0.836))[2] - z))
    rgb = mix(rgb, (0.09, 0.07, 0.065), 0.80 * head * ramp(0.0028, 0.0012, lips) * ramp(g((0, 0, 0.765))[2], g((0, 0, 0.790))[2], z) * (ax > 0.004))
    for m in (1.0, -1.0):
        rgb = almond(rgb, s, (m * (EYE[0] + 0.0060), EYE[1], EYE[2] + 0.0020), (-m * 0.42, -0.36, 0.83), 0.0172, 0.0122, iris=(0.135, 0.075, 0.040), lid=(0.055, 0.042, 0.038), pupil=(1.25, 0.72), rim=0.30, corner=1.1)
    return rgb


def made(name):
    who = WHO[name]
    return lambda: Body(clay(who), painter(who), plates=ears(who), step=0.0060, base=22000, page=1024, soft=0.022, rounds=5, smooth=3,
                        charts={'neck': 'trunk', 'neck2': 'trunk', 'chest': 'trunk', 'spine': 'trunk', 'hips': 'trunk', 'jaw': 'head', 'wrist?': 'fore?', 'paw?': 'fore?', 'foot?': 'hock?', 'tail2': 'tail1', 'tail3': 'tail1'},
                        boost={'head': 1.9, 'jaw': 1.6, 'tail1': 1.2})


# ---- what they do ----

HANGS = (-72, -76, -78)  # its tail, at rest: down along the rump
FLAG = (58, 74, 84)  # ...and up, as they go


def tail_(s, up, aside=(0.0, 0.0, 0.0)):
    for i in range(3):
        s.add(f'way{i + 1}', (aside[i], up[i], 0.0))
    return s


def toe(r):
    """How far a fetlock is carried as its hoof is turned `r` degrees over its tip (above zero: up on the toe; below: let down by the weight on it)."""
    a = np.radians(r)
    y, z = TOES[1], TOES[2]
    return V(0.0, y - (y * np.cos(a) - z * np.sin(a)), z - (y * np.sin(a) + z * np.cos(a)))


def tips(s, foot, r, k=1.0):
    return s.add('roll' + foot, (r * k, 0, 0)).add(foot, toe(r * k))


def goes(s, foot, p, how: Step, pace, own=1.0, give=9.0, leaves=42.0, rise=0.0):
    """One hoofed foot at `p` of its stride (fourfoot.step, with a fetlock that gives under the weight and a toe that leaves last); `rise`: how high the whole animal is off the ground."""
    p = p % 1.0
    half = 0.5 * pace * how.duty
    if foot.startswith('paw'):  # (the blade slides on the ribs as the foot goes before and behind)
        s.add('arm' + foot[-1], (0.0, 0.010, 0.075 * cyc(p, [(0.0, 1.0), (how.duty, -1.0), (0.5 + 0.5 * how.duty, 0.1)])))
    if p < how.duty:
        t = p / how.duty
        s.add(foot, (0.0, 0.0, how.mid + half * (1 - 2 * t))).add('heel' + foot, (how.heel * float(ramp(0.55, 1.0, t)), 0, 0))
        return tips(s, foot, -give * np.sin(np.pi * min(1.0, 1.25 * t)) * float(ramp(0.85, 0.5, t)) + leaves * float(ramp(0.60, 1.0, t)))
    t = (p - how.duty) / (1 - how.duty)
    w = t - 0.16 * np.sin(TAU * t)
    s.add(foot, (0.0, rise + how.lift * own * float(np.sin(np.pi * t ** 0.85)), how.mid + half * (2 * w - 1))).add(foot, toe(leaves) * float(ramp(0.35, 0.0, t)))
    s.add('heel' + foot, (how.heel * float(ramp(0.45, 0.0, t)) + how.fold * small.swing(t * 1.25), 0, 0))
    return s.add('roll' + foot, (leaves * float(ramp(0.35, 0.0, t)) + how.hang * small.swing(t * 1.2) - 7.0 * small.swing((t - 0.62) / 0.38), 0, 0))


def turn_to(s, at, before, neck=0.34):
    """The head brought round to where it looks, the neck ahead of it, and the shoulders a very little."""
    s.add('look', at).add('neck2', (-0.10 * before[1], neck * before[0], 0.0)).add('neck', (0.0, 0.5 * neck * before[0], 0.0)).add('chest', (0.0, 0.05 * before[0], 0.0))


def swish(s, f, at, far=1.0):
    """Its tail flicked from side to side, twice or so, and still."""
    a = [far * 34.0 * small.rung(f - 3 * i, at, 15, 20) for i in range(3)]
    lift = far * 26.0 * small.beat(f, at, 40)
    for i in range(3):
        s.add(f'way{i + 1}', (a[i], lift * (0.5 + 0.3 * i), 0.0))


def chews(s, f, k=1.0):
    """The jaw going round, one side and the other."""
    a = TAU * f / 34.0
    s.add('jaw', (4.5 + 4.0 * np.sin(a), 3.5 * np.sin(a * 0.5) * np.cos(a), 0), k).add('nod', (0.5 * np.sin(a - 0.6), 0, 0), k)


def hears(s, f, turns):
    """Each ear on an errand of its own: `turns` [(frame, which, degrees it is turned, frames it stays)]."""
    for at, ear, far, stays in turns:
        k = held(f, at, at + 9 + stays, 9, 14)
        s.add('ear' + ear, (0.10 * abs(far), far, -0.22 * far), k).add('tip' + ear, (-4.0, 0.22 * far, 0.0), held(f - 3, at, at + 9 + stays, 9, 14))


def shifts(s, f, at, foot, n=52):
    """Its weight let over, and a foot lifted and set down where it was."""
    k = small.swing((f - at) / n)
    s.add('at', ((-0.012 if foot[-1] == 'L' else 0.012), -0.003, 0.0), small.swing((f - at + 12) / (n + 26)))
    s.add(foot, (0.0, 0.030, 0.012), k).add('heel' + foot, (16.0, 0, 0), k).add('roll' + foot, (26.0, 0, 0), k)


STANDS = (('pawL', 0.055), ('pawR', -0.040), ('footL', -0.085), ('footR', 0.050))  # no two of its feet side by side: as it came to stand


def stood(s):
    for foot, z in STANDS:
        s.add(foot, (0.0, 0.0, z))
    return s


STAND = 900
ABOUT = [(0, (3, 6, 0)), (120, (-30, 4, 0)), (260, (-22, 10, 2)), (380, (16, 8, 0)), (520, (52, 2, -2)), (660, (40, 8, 0)), (770, (6, 12, 0))]


def stand(f):
    """Between two mouthfuls: her head half up, chewing, her ears each by itself, and a look about."""
    s = stood(Stance())
    u = f / STAND
    breath(s, f, STAND, 10, 1.6)
    at, before = looks(f, STAND, ABOUT, 22), looks(f + 5, STAND, ABOUT, 34)
    turn_to(s, at, before)
    s.add('neck', (16.0 + 2.0 * wander(u, 0.3), 0, 0)).add('neck2', (4.0, 0, 0))
    chews(s, f, 1.0 - held(f, 100, 250, 14, 20) - held(f, 510, 640, 14, 20))
    tail_(s, HANGS, [2.0 * wander(u, 0.2 + 0.2 * i) for i in range(3)])
    for when, far in ((70, 0.7), (318, 1.0), (596, 0.6), (812, 0.9)):
        swish(s, f, when, far)
    hears(s, f, ((40, 'L', 70, 46), (150, 'R', 95, 70), (236, 'L', 40, 30), (330, 'L', 105, 60), (430, 'R', 60, 34), (548, 'L', -20, 60), (586, 'R', 100, 80), (720, 'L', 84, 52), (800, 'R', 40, 30)))
    flick(s, f, 288, 'R', 0.8)
    flick(s, f, 690, 'R', 1.0)
    shifts(s, f, 410, 'footR')
    shifts(s, f, 740, 'pawL')
    return s


BROWSE = 960
TWIGS = [(0, (10, 26, 4)), (110, (18, 20, -6)), (230, (-6, 30, 8)), (350, (-22, 24, -5)), (470, (-14, 14, 6)), (560, (4, 2, 0)), (690, (8, 6, 0)), (760, (-4, 34, -6)), (860, (12, 30, 6))]


def browse(f):
    """At the twigs at the wood's edge, her nose going from one to the next: a bud taken, a pull, and another; once she has her head up to chew it and hear."""
    s = Stance()
    u = f / BROWSE
    breath(s, f, BROWSE, 11, 1.3)
    up = held(f, 545, 735, 26, 30)
    at, before = looks(f, BROWSE, TWIGS, 20), looks(f + 5, BROWSE, TWIGS, 32)
    turn_to(s, at, before, 0.55)
    low = (1 - up) * (1 + 0.16 * wander(u, 0.4, ((2, 1.0), (5, 0.6))))
    s.add('neck', (40.0 * low + 12.0 * up, 0, 0)).add('neck2', (12.0 * low, 0, 0)).add('chest', (3.0 * low, 0, 0))
    picks = (1 - up) * small.beat(f % 74, 30, 30)
    s.add('nod', (-7.0 * picks, 6.0 * picks * np.sin(f / 74), 9.0 * picks * np.cos(2.0 * (f // 74))), 1.0).add('neck2', (-5.0 * picks, 0, 0)).add('jaw', (11.0 * small.beat(f % 74, 14, 24) * (1 - up), 0, 0))
    chews(s, f, 0.35 + 0.65 * up)
    s.add('pawR', (0.0, 0.0, 0.085)).add('footL', (0.0, 0.0, -0.06)).add('at', (0.006 * wander(u, 0.9), -0.010, 0.008 + 0.006 * wander(u, 0.1)))
    tail_(s, HANGS, [3.0 * wander(u, 0.2 + 0.2 * i) for i in range(3)])
    for when, far in ((60, 1.0), (262, 0.7), (440, 0.9), (640, 0.7), (850, 1.0)):
        swish(s, f, when, far)
    hears(s, f, ((20, 'R', 90, 60), (120, 'L', 80, 90), (210, 'R', 50, 40), (300, 'L', 30, 30), (330, 'R', 110, 90), (480, 'L', 100, 40), (600, 'L', -14, 90), (612, 'R', 70, 60), (760, 'R', 100, 50), (800, 'L', 86, 70)))
    for when, ear in ((180, 'L'), (402, 'R'), (700, 'L')):
        flick(s, f, when, ear, 0.9)
    return s


GRAZE = 960
MOUTHS = [(0, (14, 62, 0)), (150, (4, 66, 4)), (290, (-12, 64, -4)), (430, (-20, 62, 2)), (560, (-4, 14, 0)), (700, (10, 64, -3)), (840, (18, 66, 3))]


def graze(f):
    """Her nose in the grass, a fore foot put out before her; her head up, once, with her mouth full."""
    s = Stance()
    u = f / GRAZE
    breath(s, f, GRAZE, 11, 1.2)
    up = held(f, 540, 660, 30, 34)
    down = 1 - up
    at, before = looks(f, GRAZE, MOUTHS, 24), looks(f + 5, GRAZE, MOUTHS, 36)
    turn_to(s, at, before, 0.6)
    s.add('neck', (76.0 * down + 14.0 * up, 0, 0)).add('neck2', (20.0 * down + 2.0 * up, 0, 0)).add('chest', (10.0 * down, 0, 0)).add('spine', (3.0 * down, 0, 0)).add('hips', (2.0 * down, 0, 0)).add('at', (0.0, -0.050 * down, 0.030 * down))
    pulls = down * small.beat(f % 62, 20, 26)
    s.add('nod', (-6.0 * pulls, 7.0 * pulls * np.cos(1.7 * (f // 62)), 0)).add('jaw', (8.0 * small.beat(f % 31, 6, 18) * down, 0, 0)).add('neck2', (-2.5 * pulls, 0, 0))
    chews(s, f, up)
    s.add('pawL', (0.016, 0.0, 0.150)).add('pawR', (-0.012, 0.0, -0.045)).add('footR', (0.0, 0.0, 0.05)).add('footL', (0.0, 0.0, -0.05))
    tail_(s, HANGS, [3.0 * wander(u, 0.3 + 0.2 * i) for i in range(3)])
    for when, far in ((36, 0.8), (240, 1.0), (410, 0.6), (620, 0.8), (780, 1.0)):
        swish(s, f, when, far)
    hears(s, f, ((10, 'L', 96, 70), (96, 'R', 60, 40), (170, 'R', 110, 100), (250, 'L', 50, 40), (370, 'L', 100, 90), (470, 'R', 40, 40), (590, 'R', -10, 60), (680, 'L', 80, 80), (760, 'R', 96, 90), (880, 'L', 50, 40)))
    flick(s, f, 330, 'R', 1.0)
    flick(s, f, 730, 'R', 0.8)
    return s


ALERT = 660
WATCHED = [(0, (0, -2, 0)), (190, (5, -5, 0)), (330, (-4, -1, 2)), (480, (2, -6, -2))]


def alert(f):
    """Up with her head as high as it goes, both ears at it, one foot not quite put down, and not a hair moves but her nose."""
    s = stood(Stance())
    breath(s, f, ALERT, 9, 0.7)
    at, before = looks(f, ALERT, WATCHED, 7), looks(f + 3, ALERT, WATCHED, 12)
    turn_to(s, at, before)
    bob = small.beat(f, 250, 34) - 0.6 * small.beat(f, 292, 30)  # (the head dropped and thrown up, to see whether it moves)
    s.add('neck', (-9.0 + 16.0 * bob, 0, 0)).add('neck2', (-9.0 + 8.0 * bob, 0, 0)).add('chest', (-2.0, 0, 0)).add('hips', (-1.0, 0, 0)).add('at', (0.0, 0.006, -0.010))
    s.add('nod', (0.5 * np.sin(TAU * f / 11.0), 0, 0))
    s.add('ears', (6.0, -12.0, 0.0))
    hears(s, f, ((130, 'L', 76, 40), (400, 'R', 84, 50), (560, 'L', 60, 30)))
    tail_(s, (-52 + 8.0 * small.beat(f, 170, 50), -50 + 14.0 * small.beat(f, 174, 50), -44 + 18.0 * small.beat(f, 178, 50)))
    k = held(f, 420, 560, 16, 20)
    s.add('pawR', (0.0, 0.052, 0.030), k).add('heelpawR', (30.0, 0, 0), k).add('rollpawR', (44.0, 0, 0), k)
    return s


STAMP = 96


def stamp(f):
    """A fore foot drawn up high and struck down, hard, and again: the others know what it is."""
    s = stood(Stance())
    breath(s, f, STAMP, 1, 0.8)
    s.add('neck', (-9.0, 0, 0)).add('neck2', (-9.0, 0, 0)).add('chest', (-2.0, 0, 0)).add('hips', (-1.0, 0, 0)).add('at', (0.0, 0.006, -0.010)).add('ears', (6.0, -12.0, 0.0)).add('look', (0.0, -2.0, 0.0))
    for at, far in ((6, 1.0), (50, 0.8)):
        k = far * float(ramp(at, at + 15, f) * ramp(at + 26, at + 21, f))
        s.add('pawR', (0.0, 0.190, 0.110), k).add('heelpawR', (58.0, 0, 0), k).add('rollpawR', (62.0, 0, 0), k).add('at', (-0.012, 0.004, -0.014), k)
        hit = far * small.beat(f, at + 25, 18)
        s.add('at', (0.0, -0.010, 0.0), hit).add('chest', (2.2, 0, 0), hit).add('nod', (4.0, 0, 0), hit).add('ears', (7.0, 0, 0), hit)
    tail_(s, (-46, -40, -30), (6.0 * np.sin(f / 9.0), 9.0 * np.sin(f / 9.0 - 0.5), 12.0 * np.sin(f / 9.0 - 1.0)))
    return s


WALK, RUN = (4, 68, 1.05), (4, 44, 9.0)  # strides to the loop, frames to each, metres a second


def _walk(f, n, strides):
    """At a walk, each foot put down as if the ground might speak: the hind foot where the fore one was, the head going with it."""
    p, u = f / n * strides, f / n
    s = Stance()
    hind, fore = Step(0.63, 0.048, 24, 16, 30, -0.020), Step(0.61, 0.046, 12, 10, 34, 0.080)
    pace = WALK[2] * WALK[1] / 60
    for foot, at, how in (('footL', 0.0, hind), ('pawL', 0.25, fore), ('footR', 0.5, hind), ('pawR', 0.75, fore)):
        goes(s, foot, p - at, how, pace)
        s.add(foot, ((-1 if foot.endswith('L') else 1) * 0.034, 0, 0))
    a = TAU * p
    s.add('at', (0.012 * np.sin(a - 0.3), 0.008 * np.cos(2 * a - 1.9) - 0.006, 0.0))
    s.add('hips', (0.8 * np.sin(2 * a), 2.6 * np.sin(a + 0.4), 2.4 * np.cos(a))).add('spine', (0, -2.4 * np.sin(a), -1.2 * np.cos(a))).add('chest', (0.9 * np.sin(2 * a + 1.2), -2.0 * np.sin(a - 0.4), -1.8 * np.cos(a)))
    s.add('neck', (16.0 + 3.0 * np.cos(2 * a - 0.6), 3.0 * wander(u, 0.4), 0)).add('neck2', (4.0 + 1.6 * np.cos(2 * a - 1.2), 0, 0)).add('look', (7.0 * wander(u, 0.35), 10.0 + 1.5 * np.cos(2 * a - 1.0), 0))
    tail_(s, HANGS, [5.0 * np.sin(a - 0.5 * i) for i in range(3)])
    swish(s, f, round(n * 0.55), 0.8)
    hears(s, f, ((20, 'L', 60, 40), (110, 'R', 84, 60), (190, 'L', 90, 44)))
    return s


def _bound(p):
    """How high she is at `p` of a bound, as a share of the leap: the great one from the hind feet to the fore, and the little one from the fore to the hind."""
    if HIND_OFF < p < FORE_ON:
        t = (p - HIND_OFF) / (FORE_ON - HIND_OFF)
        return 4 * t * (1 - t), 0.0
    if p > FORE_OFF:
        t = (p - FORE_OFF) / (1 - FORE_OFF)
        return 0.0, 4 * t * (1 - t)
    return 0.0, 0.0


HIND_OFF, FORE_ON, FORE_OFF = 0.17, 0.58, 0.80
HEIGHTS = (0.23, 0.30, 0.22, 0.44)


def _run(f, n, strides):
    """Away: bound upon bound, off both hind feet and a long while in the air, every fourth of them as high as a fence; the tail straight up and white, beating from side to side."""
    p, u = f / n * strides, f / n
    k = int(p) % strides
    q = p % 1.0
    great, little = _bound(q)
    rise = great * HEIGHTS[k] + little * 0.07
    s = Stance()
    pace = RUN[2] * RUN[1] / 60
    hind, fore = Step(0.12, 0.085, 46, 46, 40, 0.150), Step(0.11, 0.105, 22, 56, 48, 0.115)
    for foot, at, how in (('footL', 0.0, hind), ('footR', 0.035, hind), ('pawL', FORE_ON + 0.005, fore), ('pawR', FORE_ON + 0.075, fore)):
        goes(s, foot, p - at, how, pace, 1.0, 14.0, 46.0, rise)
    bow = cyc(q, [(0.0, 1.0), (0.10, 0.25), (0.22, -0.95), (0.42, -0.70), (0.60, 0.10), (0.82, 0.85)])
    then = cyc(q - 0.04, [(0.0, 1.0), (0.10, 0.25), (0.22, -0.95), (0.42, -0.70), (0.60, 0.10), (0.82, 0.85)])
    nose = cyc(q, [(0.02, 0.35), (0.17, -1.0), (0.38, -0.35), (0.58, 1.0), (0.78, 0.75)])  # up as she leaves, down as she comes
    s.add('at', (0.0, rise - 0.055 * small.swing(q / 0.17) - 0.060 * small.swing((q - 0.58) / 0.22), 0.0))
    s.add('hips', (-13.0 * bow + 9.0 * nose, 0, 2.0 * np.sin(TAU * u))).add('spine', (13.0 * then, 0, 0)).add('chest', (7.0 * then + 2.0 * nose, 0, 0))
    s.add('neck', (10.0 - 9.0 * nose - 5.0 * then, 0, 0)).add('neck2', (2.0 - 5.0 * nose, 0, 0)).add('look', (4.0 * wander(u, 0.5), 2.0 + 5.0 * nose, 0))
    s.add('ears', (-16.0 - 5.0 * cyc(q - 0.1, [(0.02, 0.35), (0.17, -1.0), (0.38, -0.35), (0.58, 1.0), (0.78, 0.75)]), 42.0, 0)).add('tips', (-5.0, 0, 0))
    wag = [26.0 * np.sin(np.pi * p - 0.35 * i - 0.6) for i in range(3)]
    lag = cyc(q - 0.08, [(0.02, 0.35), (0.17, -1.0), (0.38, -0.35), (0.58, 1.0), (0.78, 0.75)])
    return tail_(s, [FLAG[i] - (5.0 + 3.0 * i) * lag for i in range(3)], [(0.6 + 0.35 * i) * w for i, w in enumerate(wag)])


def clips(sk):
    fr = frame()
    out = []
    for name, n, pose, loop in (('stand', STAND, stand, True), ('browse', BROWSE, browse, True), ('graze', GRAZE, graze, True), ('alert', ALERT, alert, True), ('stamp', STAMP, stamp, False)):
        out.append(small.solved(sk, name, n, lambda f, pose=pose: fr.posed(pose(f)), loop=loop))
    for name, (strides, frames, speed), pose in (('walk', WALK, _walk), ('run', RUN, _run)):
        n = strides * frames
        out.append(small.solved(sk, name, n, lambda f, pose=pose, n=n, strides=strides: fr.posed(pose(f, n, strides)), loop=True, stride=round(speed * n / 60, 4)))
    return out


ASIDE, AHEAD, BEHIND = (-1.45, 0.06), (-0.50, 0.10), (2.6, 0.20)


def kind(name):
    row = lambda clip, n, eye: [(clip, round(n * k / 10), eye) for k in range(10)]  # noqa: E731
    sheet = [('stand', 0, ASIDE), ('stand', 200, AHEAD), ('stand', 590, BEHIND), ('browse', 60, ASIDE), ('browse', 240, AHEAD), ('graze', 100, ASIDE), ('graze', 420, AHEAD), ('alert', 20, ASIDE), ('alert', 150, AHEAD), ('alert', 500, BEHIND),
             *row('stamp', STAMP, ASIDE), *row('walk', WALK[1], ASIDE), *row('run', RUN[1], ASIDE), *[('run', RUN[1] * 3 + round(RUN[1] * k / 5), AHEAD) for k in range(5)], *[('run', round(RUN[1] * k / 5), BEHIND) for k in range(5)]]
    return Kind(size=1.0, placed=None, skeleton=lambda: frame().sk, weights=None, clips=clips, sheet=sheet, limits=(9500, 3200, 1000), made=made(name),
                anchors={'eyeL': ('head', EYE), 'eyeR': ('head', (-EYE[0], *EYE[1:]))})
