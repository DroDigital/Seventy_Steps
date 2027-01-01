"""
The buopoths of the Dreamlands (docs/FAUNA_REALMS.md). The Dream-Quest of Unknown Kadath: "quaint lumbering buopoths come shyly out of that wood to drink". No tale
says what one looks like, so this is the game's own, chosen of three studies in clay: a stooper. Long before and short behind, so that its back is a hill one could
slide down; its neck goes out from that hill and over, like a shepherd's crook, and a long mild face hangs from the end of it, with ears down to its jaw and a lip too long
for its mouth. From its chin to its breast hangs a curtain of soft skin. What is on its back is moss: it is of that wood, and lying down it is a boulder. Nothing of it is
sharp. It can drink only on its knees.

Its measures, in metres: 2.25 at the hump of its shoulders, 1.60 over its hips, 3.3 from its lip to its tail, a yard and a third across; its face 0.75 long and its ear
0.62. Two tons, and all of it afraid. The young one is made of the same clay, its legs and ears too long for it, its coat in cream stripes and no moss on it yet.
"""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np

import fourfoot as ff
import small
from bake import Kind
from coded import Body, Clay, Plate, almond, coat, fbm, hair, leaf, mix, ramp
from fourfoot import TAU, Frame, Stance, Step, breath, cyc
from small import beat, held, looks, rung, wander

V = lambda *p: np.array(p, float)  # noqa: E731


@dataclass(frozen=True)
class Who:
    """How the young one differs: how stout it is, how big its head is for it, and whether the wood has begun to grow on it."""
    stout: float = 1.0
    face: float = 1.0
    hump: float = 1.0
    mossy: bool = True


WHO = {'buopoth': Who(), 'buopoth_young': Who(stout=0.86, face=1.16, hump=0.72, mossy=False)}

J = {
    'hips': (0.0, 1.100, -0.960), 'spine': (0.0, 1.300, -0.340), 'chest': (0.0, 1.480, 0.300), 'neck': (0.0, 1.620, 0.800), 'neck2': (0.0, 1.880, 1.250), 'head': (0.0, 1.930, 1.620), 'jaw': (0.0, 1.690, 1.730),
    'earL': (0.158, 2.010, 1.670), 'earTipL': (0.285, 1.760, 1.650),
    'thighL': (0.310, 1.040, -1.000), 'shinL': (0.440, 0.730, -0.660), 'hockL': (0.410, 0.310, -1.040), 'footL': (0.410, 0.120, -0.860),
    'armL': (0.400, 1.380, 0.560), 'foreL': (0.520, 1.000, 0.380), 'wristL': (0.480, 0.400, 0.600), 'pawL': (0.470, 0.150, 0.680),
}
ROOT, DOWN = V(0.0, 1.240, -1.370), V(0.0, -0.930, -0.367)
LONG = 0.56
TAIL = [tuple(ROOT + DOWN * LONG * k) for k in (0.0, 0.34, 0.68)]
FACE, HUNG, HANGS = V(0, 1.900, 1.680), V(0, 1.895, 1.750), 11.0  # the head is modelled about the first, and hung at the second, so many degrees further down
MORE = [('lap1', 'neck', (0.0, 1.560, 1.200)), ('lap2', 'lap1', (0.0, 1.250, 1.200)), ('skirtL', 'spine', (0.560, 1.120, -0.200))]


def hung(p, k=1.0):
    """A point of the head as it is modelled, where it is on the beast, the whole of it `k` times as large."""
    d = (np.asarray(p, float) - FACE) * k
    a = np.radians(HANGS)
    y, z = d[..., 1], d[..., 2]
    return HUNG + np.stack([d[..., 0], y * np.cos(a) - z * np.sin(a), y * np.sin(a) + z * np.cos(a)], -1)


def modelled(p, k=1.0):
    """...and back."""
    d = np.asarray(p, float) - HUNG
    a = np.radians(-HANGS)
    y, z = d[..., 1], d[..., 2]
    return FACE + np.stack([d[..., 0], y * np.cos(a) - z * np.sin(a), y * np.sin(a) + z * np.cos(a)], -1) / k


EYE0 = (0.1680, 1.8350, 1.8450)
EYE = tuple(hung(EYE0))


def frame():
    return Frame(J, TAIL, poles={'foot': (0.35, 0.05, 1.0), 'paw': (0.35, 0.05, -1.0)}, more=MORE, either=True)


def clay(who: Who):
    c = Clay()
    w, hump = who.stout, who.hump
    # the trunk: a hill over the shoulders that falls away behind to low soft quarters, and a belly under it
    c.ball('chest', (0, 1.420, 0.320), (0.560 * w, 0.620, 0.620), k=0.20)
    c.ball('chest', (0, 1.440 + 0.500 * hump, 0.330), (0.350 * w, 0.430, 0.540), k=0.28)
    c.cone('spine', (0, 1.480, 0.160), (0, 1.090, -0.820), 0.610 * w, 0.470 * w, k=0.24, squash=(0.96, 1.0))
    c.ball('spine', (0, 1.000, -0.200), (0.570 * w, 0.400, 0.760), k=0.22)
    c.ball('hips', (0, 1.020, -0.980), (0.480 * w, 0.430, 0.420), k=0.24)
    c.ball('chest', (0, 1.300, 0.780), (0.330 * w, 0.360, 0.240), k=0.20)
    # the neck goes up out of the breast and over: a crook, with the face hung from it
    c.cone('neck', (0, 1.580, 0.680), (0, 1.865, 1.220), 0.420 * w, 0.240, k=0.20, squash=(0.86, 1.0))
    c.cone('neck2', (0, 1.870, 1.210), (0, 1.930, 1.630), 0.240, 0.205, k=0.10, squash=(0.92, 1.0))
    g = lambda p: tuple(hung(p, who.face))  # noqa: E731
    r = lambda *v: tuple(np.array(v) * who.face) if len(v) > 1 else v[0] * who.face  # noqa: E731
    c.ball('head', g((0, 1.905, 1.690)), r(0.195, 0.200, 0.225), k=0.09)
    c.cone('head', g((0, 1.850, 1.800)), g((0, 1.450, 2.030)), r(0.165), r(0.125), k=0.08, squash=(0.96, 1.0))
    c.cone('head', g((0, 1.960, 1.800)), g((0, 1.560, 2.075)), r(0.082), r(0.074), k=0.09)  # the long roman nose of it
    c.ball('head', g((0, 1.365, 2.070)), r(0.190, 0.140, 0.140), k=0.09)
    c.cone('jaw', g((0, 1.690, 1.730)), g((0, 1.340, 1.940)), r(0.122), r(0.085), k=0.05, squash=(0.90, 1.0))
    c.ball('jaw', g((0, 1.275, 1.960)), r(0.100, 0.072, 0.082), k=0.05)
    half = Clay()
    half.ball('head', g((0.100, 1.720, 1.790)), r(0.092, 0.165, 0.135), k=0.08)  # the cheek
    half.ball('head', g((0.088, 1.270, 2.115)), r(0.100, 0.135, 0.085), k=0.055)  # the two halves of a lip that hangs over its mouth
    half.ball('head', g((EYE0[0] - 0.050, EYE0[1], EYE0[2] - 0.010)), r(0.064, 0.060, 0.070), k=0.03)
    half.cone('head', g((0.110, 1.925, 1.900)), g((0.165, 1.915, 1.800)), r(0.042), r(0.045), k=0.05)  # a heavy mild brow
    half.cone('head', g((0.100, 2.000, 1.620)), g((0.170, 2.015, 1.610)), r(0.085), r(0.052), k=0.07)
    # the fore leg: long, a pillar in wool, that hangs over a broad soft pad turned in a little
    half.cone('chest', (0.300 * w, 1.820, 0.300), (0.420 * w, 1.340, 0.540), 0.270, 0.245, k=0.26, squash=(0.74, 1.0), across=V(1, 0, 0))
    half.cone('armL', (0.410, 1.380, 0.550), (0.515, 1.010, 0.400), 0.225, 0.196, k=0.16)
    half.cone('foreL', (0.515, 1.020, 0.390), (0.482, 0.430, 0.592), 0.196, 0.136, k=0.08)
    half.cone('wristL', (0.482, 0.460, 0.584), (0.470, 0.170, 0.672), 0.136, 0.172, k=0.07)
    half.ball('pawL', (0.462, 0.085, 0.710), (0.188, 0.088, 0.205), k=0.05)
    for dx, dz, k in ((-0.082, 0.125, 0.074), (0.078, 0.118, 0.074)):
        half.ball('pawL', (0.458 + dx, 0.060, 0.710 + dz), (k, 0.059, k * 1.15), k=0.030)
    # the hind leg: short and bent under it
    half.cone('thighL', (0.300 * w, 1.000, -0.980), (0.430, 0.750, -0.720), 0.330, 0.235, k=0.20, squash=(0.82, 1.0), across=V(1, 0, 0))
    half.cone('shinL', (0.435, 0.740, -0.690), (0.410, 0.330, -1.020), 0.214, 0.146, k=0.10)
    half.cone('hockL', (0.410, 0.350, -1.020), (0.410, 0.140, -0.900), 0.146, 0.160, k=0.08)
    half.ball('footL', (0.405, 0.082, -0.880), (0.176, 0.084, 0.180), k=0.05)
    for dx, dz, k in ((-0.072, 0.108, 0.070), (0.070, 0.102, 0.070)):
        half.ball('footL', (0.402 + dx, 0.056, -0.880 + dz), (k, 0.055, k * 1.15), k=0.028)
    rng = np.random.default_rng(12)
    for at, top, out, bone, n in (((0.476, 0.630), 0.400, 0.175, 'wristL', 9), ((0.410, -0.960), 0.380, 0.165, 'hockL', 8)):  # the wool over its feet, longest behind
        for i in range(n):
            a = TAU * (i + 0.3) / n
            x, z = np.sin(a), np.cos(a)
            low = 0.135 + 0.040 * z + 0.03 * rng.random()
            half.cone(bone, (at[0] + 0.095 * x, top, at[1] + 0.095 * z), (at[0] + out * x, low, at[1] + (0.05 if 'wrist' in bone else 0.06) + out * 1.06 * z), 0.066, 0.018, k=0.030)
    # the long wool that hangs from its flanks in locks: a skirt all along it, longest under the shoulder
    for row, (n, up, x0, off) in enumerate(((23, 0.0, 0.985, 0.0), (20, 0.17, 1.045, 0.4))):  # (two rows of it, the upper over the lower)
        for i in range(n):
            z = 0.74 - 2.06 * (i + off) / (n - 1) + 0.04 * (rng.random() - 0.5)
            x = x0 * 0.590 * w * np.sqrt(max(0.05, 1 - ((z + 0.22) / 1.34) ** 2 * 0.86))
            top = 1.20 + up + 0.12 * float(ramp(-0.3, 0.7, z)) - 0.12 * float(ramp(-0.6, -1.3, z)) + 0.10 * (rng.random() - 0.5)
            low = 0.44 + 1.10 * up + 0.120 * rng.random() + 0.16 * float(ramp(0.3, 0.75, z)) + 0.14 * float(ramp(-0.85, -1.3, z))
            middle = 0.5 * (top + low)
            body = 'chest' if z > 0.20 else 'spine' if z > -0.70 else 'hips'
            half.cone(body, (x * 0.72, top, z + 0.03), (x * 0.975, middle, z - 0.01), 0.075, 0.072, k=0.09, squash=(0.60, 1.0), across=V(1, 0, 0))
            half.cone('skirtL' if -0.95 < z < 0.42 else body, (x * 0.975, middle + 0.02, z - 0.01), (x * 1.00, low, z - 0.05 - 0.05 * rng.random()), 0.078, 0.034, k=0.040, squash=(0.66, 1.0), across=V(1, 0, 0))
    for i in range(5):  # ...and round behind, under its tail
        x = 0.06 + 0.085 * i
        half.cone('hips', (x * 0.8, 1.20 - 0.02 * i, -1.26 + 0.05 * i), (x * 1.05, 0.66 + 0.10 * rng.random(), -1.395 + 0.030 * i), 0.080, 0.030, k=0.06, squash=(1.0, 0.7), across=V(1, 0, 0))
    for i in range(11):  # and over its shoulders and its sides, lying on them
        z = 0.72 - 1.55 * i / 10
        y = 2.02 - 0.30 * abs(z - 0.25) ** 1.3 - 0.26 * float(ramp(-0.1, -0.8, z)) + 0.10 * (i % 2)
        x = 0.385 * np.sqrt(max(0.1, 1 - ((z - 0.10) / 1.5) ** 2))
        half.cone('chest' if z > 0.05 else 'spine', (x * 0.84 * w, y, z), (x * 1.36 * w, y - 0.44 - 0.12 * rng.random(), z + 0.02), 0.070, 0.030, k=0.075, squash=(0.5, 1.0), across=V(1, 0, 0))
    for k, (x, z) in enumerate(((0.030, 1.800), (0.085, 1.770), (0.020, 1.730))):  # a forelock
        half.cone('head', g((x * 0.6, 2.065, 1.640)), g((x * 1.6, 1.900 - 0.03 * k, z + 0.115)), r(0.052), r(0.014), k=0.022)
    c.extend(half).extend(half.mirrored())
    # the mane on its crook
    for i in range(7):
        t = i / 6
        y, z = (2.02 + 0.05 * np.sin(np.pi * t)) - 0.06 * (1 - t) ** 2, 0.92 + 0.64 * t
        m = 1.0 if i % 2 else -1.0
        c.cone('neck2' if t > 0.55 else 'neck', (0.03 * m, y, z), (0.185 * m, y - 0.300, z - 0.05), 0.070, 0.020, k=0.05, squash=(0.6, 1.0), across=V(1, 0, 0))
    # the curtain from its chin to its breast
    c.cone('lap1', (0, 1.720, 1.590), (0, 1.360, 0.900), 0.110, 0.230, k=0.12, squash=(0.44, 1.0), across=V(1, 0, 0))
    c.cone('lap1', (0, 1.540, 1.440), (0, 1.240, 0.980), 0.120, 0.190, k=0.10, squash=(0.30, 1.0), across=V(1, 0, 0))
    for i in range(8):
        t = i / 7
        z = 1.560 - 0.590 * t
        y = 1.560 - 0.320 * t
        c.cone('lap2', (0, y, z), (0.014 * (-1) ** i, y - 0.230 - 0.120 * np.sin(np.pi * min(1.0, t + 0.10)), z - 0.030), 0.074, 0.024, k=0.055, squash=(0.44, 1.0), across=V(1, 0, 0))
    # the tail: short, a tassel
    c.cone('tail1', ROOT, ROOT + DOWN * LONG * 0.36, 0.080, 0.056, k=0.06)
    c.cone('tail2', ROOT + DOWN * LONG * 0.34, ROOT + DOWN * LONG * 0.70, 0.056, 0.078, k=0.02)
    c.cone('tail3', ROOT + DOWN * LONG * 0.66, ROOT + DOWN * LONG * 1.00, 0.082, 0.030, k=0.02)
    for a in range(5):
        side = V(np.cos(a * 1.257), 0, np.sin(a * 1.257))
        c.cone('tail3', ROOT + DOWN * LONG * 0.62 + side * 0.035, ROOT + DOWN * LONG * (0.96 + 0.06 * (a % 2)) + side * 0.060, 0.040, 0.012, k=0.016)
    return c


def ears(who: Who):
    """Long soft leaves that hang, their hollow sides to the cheek, a fold in each at the root."""
    g = lambda p: hung(p, who.face)  # noqa: E731
    grid = leaf(g((0.155, 2.020, 1.610)), g((0.375, 1.435, 1.640)), 0.265 * who.face, (-0.55, -0.10, 0.80), bend=(0.075, 0.030, -0.020), cup=0.55, most=0.62, blunt=0.75, foot=0.34, rows=15, across=7)
    u = np.linspace(0, 1, 15)
    end = ramp(0.30, 0.62, u)
    left = Plate(grid, 0.030, {'earL': 1 - end, 'earTipL': end}, 'ear')
    return [left, left.mirrored()]


DOVE, DEEP, CREAM, FAWN = (0.545, 0.490, 0.445), (0.310, 0.270, 0.262), (0.850, 0.800, 0.715), (0.655, 0.560, 0.455)
ROSE, NAIL = (0.560, 0.415, 0.385), (0.215, 0.185, 0.170)
MOSS, MOSS2, LICHEN = (0.235, 0.285, 0.120), (0.375, 0.420, 0.170), (0.640, 0.680, 0.520)


def painter(who: Who):
    return lambda s: paint(s, who)


def paint(s, who: Who):
    """Dove grey and fawn, in long soft hair, paler to the ends of it; a cream face with a dark streak through each eye; moss on all of it that is up."""
    x, y, z = s.p.T
    ax = np.abs(x)
    down = V(0.0, -0.94, -0.34)
    lie = np.where((s.on('head', 'jaw', 'foot', 'paw') > 0)[:, None], s.flow, down)
    fine, lock = hair(s, 0.0140, 0.130, 3, lie=lie), hair(s, 0.0360, 0.260, 11, lie=lie, ruffle=0.9)
    hairs = np.clip(0.55 * fine + 0.45 * lock, 0, 1)
    patch, spot = fbm(s.p / 0.42, 5), fbm(s.p / 0.13, 9)
    up, ahead = s.n[:, 1], s.n[:, 2]
    rag = 0.10 * (lock - 0.5) + 0.10 * (patch - 0.5)
    trunk = s.on('hips', 'spine', 'chest', 'neck', 'neck2')
    skirt = s.on('skirt')
    rgb = mix(DOVE, FAWN, 0.75 * ramp(0.38, 0.66, patch))
    rgb = mix(rgb, DEEP, 0.55 * trunk * ramp(0.10, 0.90, up + rag))
    rgb = mix(rgb, FAWN, 0.55 * trunk * ramp(1.35, 0.95, y + rag) * ramp(0.6, 0.0, up))
    rgb = mix(rgb, CREAM, np.clip(skirt + trunk, 0, 1) * ramp(0.98, 0.68, y + 1.1 * rag) * 0.80)  # the ends of its wool
    rgb = mix(rgb, CREAM, 0.85 * trunk * ramp(-0.45, -0.85, up + rag))
    # the limbs: dark trousers, the pads pale with dark nails
    limb = s.on('thigh', 'shin', 'hock', 'arm', 'fore', 'wrist', 'foot', 'paw')
    rgb = mix(rgb, DEEP, 0.62 * limb * ramp(1.00, 0.55, y + rag) * ramp(0.10, 0.34, y + 0.4 * rag))
    rgb = mix(rgb, FAWN, 0.70 * limb * ramp(0.34, 0.14, y + 0.4 * rag))
    nail = np.maximum(s.on('paw') * ramp(0.872, 0.892, z), s.on('foot') * ramp(-0.640, -0.622, z)) * ramp(0.100, 0.082, y)
    # the curtain: the thinnest of its coat, the rose of its skin in the folds
    lap = s.on('lap1', 'lap2')
    rgb = mix(rgb, mix(CREAM, ROSE, 0.55 * ramp(0.62, 0.30, lock)), lap * ramp(1.66, 1.40, y + rag) * 0.90)
    # the tassel
    rgb = mix(rgb, CREAM, s.on('tail3', 'tail2') * ramp(1.02, 0.90, y + 0.4 * rag) * 0.9)
    # the face
    q = modelled(s.p, who.face)
    head = s.on('head', 'jaw')
    qy, qz, qx = q[:, 1], q[:, 2], np.abs(q[:, 0])
    rgb = mix(rgb, mix(CREAM, FAWN, 0.5 * ramp(0.4, 0.7, patch)), head * ramp(1.66, 1.90, qz + 0.35 * (1.9 - qy) + 0.6 * rag) * 0.95)
    d = np.abs((qy - EYE0[1]) + 0.42 * (qz - EYE0[2]))
    rgb = mix(rgb, DEEP, 0.72 * head * ramp(0.085, 0.030, d + 0.25 * np.abs(rag)) * ramp(1.66, 1.76, qz) * ramp(2.02, 1.90, qz) * ramp(0.070, 0.110, qx))  # the streak through its eye
    rgb = mix(rgb, DEEP, 0.50 * s.on('head') * ramp(0.35, 0.85, up + 0.5 * rag) * ramp(1.96, 1.72, qz))
    muzzle = head * ramp(1.50, 1.36, qy + 0.4 * rag)
    rgb = mix(rgb, mix(ROSE, DEEP, 0.55 * ramp(0.4, 0.75, spot)), muzzle * 0.88)
    for m in (1.0, -1.0):
        nos = np.linalg.norm((q - V(m * 0.088, 1.428, 2.196)) * (1.0, 0.62, 0.62), axis=1)
        rgb = mix(rgb, (0.075, 0.052, 0.052), head * ramp(0.042, 0.024, nos))
    rgb = mix(rgb, (0.10, 0.07, 0.066), 0.8 * head * ramp(0.0140, 0.0050, np.abs(qx)) * ramp(1.40, 1.34, qy) * ramp(2.06, 2.12, qz))  # its lip is in two halves
    # the ears: dusk outside, rose within, a pale rim
    ear = s.plate('ear')
    out, wide = s.st[:, 0], np.abs(2 * s.st[:, 1] - 1)
    hollow = ear * ramp(0.05, 0.40, s.n @ V(-0.55, -0.10, 0.80) * np.sign(x) * np.sign(x) * 0 + (s.n * np.stack([np.sign(x) * -0.55, np.full(len(x), -0.10), np.full(len(x), 0.80)], 1)).sum(1))
    rgb = mix(rgb, mix(DOVE, DEEP, ramp(0.15, 0.85, out)), ear * 1.0)
    rgb = mix(rgb, mix(ROSE, CREAM, ramp(0.55, 0.95, wide)), 0.92 * hollow)
    rgb = mix(rgb, CREAM, 0.60 * ear * ramp(0.86, 0.98, np.maximum(wide, out)))
    if who.mossy:
        top = (trunk + 0.0) * ramp(0.30, 0.78, up + 0.55 * (patch - 0.5) + 0.30 * (spot - 0.5)) * ramp(1.42, 1.66, y + rag)
        top = np.maximum(top, trunk * ramp(0.60, 0.72, spot) * ramp(0.0, 0.4, up) * ramp(1.36, 1.60, y))
        lump = fbm(s.p / 0.055, 21)
        moss = mix(mix(MOSS, MOSS2, ramp(0.35, 0.70, lump)), LICHEN, 0.75 * ramp(0.66, 0.76, fbm(s.p / 0.10, 33)))
        rgb = mix(rgb, moss, 0.92 * top)
        hairs = np.where(top > 0.5, 0.35 * hairs + 0.65 * lump, hairs)
    else:  # the young: cream stripes and drops along its flanks, as what hides in a wood has
        along = z * 0.94 - y * 0.34
        stripe = np.cos(TAU * (y + 0.30 * z + 0.10 * (patch - 0.5)) / 0.235)
        broken = ramp(0.40, 0.56, fbm(np.stack([along / 0.17, y / 0.5, ax / 0.5], 1), 15))
        rgb = mix(rgb, CREAM, 0.90 * np.clip(trunk + s.on('thigh') + s.on('arm'), 0, 1) * ramp(0.45, 0.82, stripe) * broken * ramp(0.95, 1.15, y) * ramp(0.02, 0.18, ax) * ramp(1.2, 0.9, z))
    rgb = coat(rgb, s, np.where(ear, 0.58, hairs), deep=0.44, tips=0.26)
    rgb = mix(rgb, NAIL, nail)
    for m in (1.0, -1.0):
        e = hung((m * (EYE0[0] + 0.0060), EYE0[1], EYE0[2] + 0.0060), who.face)
        rgb = almond(rgb, s, e, (-m * 0.40, -0.45, 0.80), 0.046 * who.face, 0.032 * who.face, iris=(0.130, 0.080, 0.055), lid=(0.060, 0.044, 0.042), pupil=(1.30, 0.66), rim=0.30, corner=1.0)
    return rgb


def made(name):
    who = WHO[name]
    return lambda: Body(clay(who), painter(who), plates=ears(who), step=0.0190, base=24000, page=1024, soft=0.065, rounds=6, smooth=3,
                        charts={'neck': 'trunk', 'neck2': 'trunk', 'chest': 'trunk', 'spine': 'trunk', 'hips': 'trunk', 'jaw': 'head', 'lap1': 'lap', 'lap2': 'lap', 'wrist?': 'fore?', 'paw?': 'fore?', 'arm?': 'fore?', 'foot?': 'hock?', 'shin?': 'hock?', 'tail2': 'tail1', 'tail3': 'tail1'},
                        boost={'head': 1.9, 'jaw': 1.6})


def clips(sk):
    return []


def kind(name):
    return Kind(size=1.0, placed=None, skeleton=lambda: frame().sk, weights=None, clips=clips, sheet=[], limits=(9000, 3000, 900), made=made(name), anchors={'eyeL': ('head', EYE), 'eyeR': ('head', (-EYE[0], *EYE[1:]))})
