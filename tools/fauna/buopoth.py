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
    muzzle: float = 1.0  # how long its face is under its brow
    mossy: bool = True


WHO = {'buopoth': Who(), 'buopoth_young': Who(stout=0.90, face=1.20, hump=0.70, muzzle=0.76, mossy=False)}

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


DOWN_IT = V(0.0, -0.80, 0.60)  # from its brow to its lip, as the head is modelled


def hung(p, k=1.0, m=1.0):
    """A point of the head as it is modelled, where it is on the beast, the whole of it `k` times as large, and `m` times as long from the brow down."""
    d = (np.asarray(p, float) - FACE) * k
    d = d - DOWN_IT * ((1 - m) * np.maximum(0.0, d @ DOWN_IT))[..., None]
    a = np.radians(HANGS)
    y, z = d[..., 1], d[..., 2]
    return HUNG + np.stack([d[..., 0], y * np.cos(a) - z * np.sin(a), y * np.sin(a) + z * np.cos(a)], -1)


def modelled(p, k=1.0, m=1.0):
    """...and back."""
    d = np.asarray(p, float) - HUNG
    a = np.radians(-HANGS)
    y, z = d[..., 1], d[..., 2]
    d = np.stack([d[..., 0], y * np.cos(a) - z * np.sin(a), y * np.sin(a) + z * np.cos(a)], -1)
    return FACE + (d + DOWN_IT * ((1 / m - 1) * np.maximum(0.0, d @ DOWN_IT))[..., None]) / k


EYE0 = (0.1680, 1.8350, 1.8450)
EYE = tuple(hung(EYE0))


def frame():
    return Frame(J, TAIL, poles={'foot': (0.35, 0.05, 1.0), 'paw': (0.35, 0.05, -1.0)}, more=MORE, either=True)


def clay(who: Who):
    c = Clay()
    w, hump = who.stout, who.hump
    # the trunk: a hill over the shoulders that falls away behind to low soft quarters, and a belly under it
    c.ball('chest', (0, 1.420, 0.320), (0.560 * w, 0.620, 0.620), k=0.20)
    c.ball('chest', (0, 1.430 + 0.440 * hump, 0.360), (0.440 * w, 0.420, 0.600), k=0.30)
    c.cone('neck', (0, 1.700 + 0.190 * hump, 0.700), (0, 1.890, 1.190), 0.300 * w, 0.205, k=0.18)  # no dip between them: it goes out from the hill's own slope
    c.cone('spine', (0, 1.480, 0.160), (0, 1.090, -0.820), 0.610 * w, 0.470 * w, k=0.24, squash=(0.96, 1.0))
    c.ball('spine', (0, 1.000, -0.200), (0.570 * w, 0.400, 0.760), k=0.22)
    c.ball('hips', (0, 1.020, -0.980), (0.480 * w, 0.430, 0.420), k=0.24)
    c.ball('chest', (0, 1.300, 0.780), (0.330 * w, 0.360, 0.240), k=0.20)
    # the neck goes up out of the breast and over: a crook, with the face hung from it
    c.cone('neck', (0, 1.580, 0.680), (0, 1.865, 1.220), 0.420 * w, 0.240, k=0.20, squash=(0.86, 1.0))
    c.cone('neck2', (0, 1.870, 1.210), (0, 1.930, 1.630), 0.240, 0.205, k=0.10, squash=(0.92, 1.0))
    g = lambda p: tuple(hung(p, who.face, who.muzzle))  # noqa: E731
    r = lambda *v: tuple(np.array(v) * who.face) if len(v) > 1 else v[0] * who.face  # noqa: E731
    c.ball('head', g((0, 1.905, 1.690)), r(0.195, 0.200, 0.225), k=0.09)
    c.cone('head', g((0, 1.850, 1.800)), g((0, 1.450, 2.030)), r(0.165), r(0.125), k=0.08, squash=(0.96, 1.0))
    c.cone('head', g((0, 1.960, 1.800)), g((0, 1.560, 2.075)), r(0.082), r(0.074), k=0.09)  # the long roman nose of it
    c.ball('head', g((0, 1.370, 2.075)), r(0.196, 0.150, 0.146), k=0.09)
    c.cone('jaw', g((0, 1.690, 1.730)), g((0, 1.340, 1.940)), r(0.122), r(0.085), k=0.05, squash=(0.90, 1.0))
    c.ball('jaw', g((0, 1.275, 1.960)), r(0.100, 0.072, 0.082), k=0.05)
    half = Clay()
    half.ball('head', g((0.100, 1.720, 1.790)), r(0.092, 0.165, 0.135), k=0.08)  # the cheek
    half.ball('head', g((0.092, 1.245, 2.110)), r(0.106, 0.160, 0.088), k=0.050)  # the two halves of a lip that hangs over its mouth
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
        x = 0.410 * np.sqrt(max(0.1, 1 - ((z - 0.10) / 1.5) ** 2))
        half.cone('chest' if z > 0.05 else 'spine', (x * 0.66 * w, y - 0.05, z), (x * 1.36 * w, y - 0.46 - 0.12 * rng.random(), z + 0.02), 0.052, 0.030, k=0.085, squash=(0.5, 1.0), across=V(1, 0, 0))
    for k, (x, z) in enumerate(((0.030, 1.800), (0.085, 1.770), (0.020, 1.730))):  # a forelock
        half.cone('head', g((x * 0.6, 2.065, 1.640)), g((x * 1.6, 1.900 - 0.03 * k, z + 0.115)), r(0.052), r(0.014), k=0.022)
    c.extend(half).extend(half.mirrored())
    if who.mossy:  # cushions of it, that have grown one over another
        for i in range(26):
            z = 0.86 - 1.75 * rng.random()
            x = 0.62 * (rng.random() - 0.5)
            hill = 1.430 + 0.440 * hump + 0.420 * np.sqrt(max(0.0, 1 - (x / 0.44) ** 2 - ((z - 0.36) / 0.60) ** 2)) if (x / 0.44) ** 2 + ((z - 0.36) / 0.60) ** 2 < 0.96 else None
            y = hill if hill else 1.98 - 0.58 * float(ramp(0.0, -0.95, z)) - 0.9 * x * x if z < 0.0 else None
            if y is None:
                continue
            big = 0.060 + 0.055 * rng.random()
            c.ball('chest' if z > 0.05 else 'spine' if z > -0.70 else 'hips', (x, y - 0.35 * big, z), (big * 1.25, big * 0.95, big * 1.25), k=0.030)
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
    g = lambda p: hung(p, who.face, who.muzzle)  # noqa: E731
    grid = leaf(g((0.155, 2.020, 1.610)), g((0.375, 1.435, 1.640)), 0.265 * who.face, (-0.55, -0.10, 0.80), bend=(0.075, 0.030, -0.020), cup=0.55, most=0.62, blunt=0.75, foot=0.34, rows=15, across=7)
    u = np.linspace(0, 1, 15)
    end = ramp(0.30, 0.62, u)
    left = Plate(grid, 0.030, {'earL': 1 - end, 'earTipL': end}, 'ear')
    return [left, left.mirrored(), *(ferns(who) if who.mossy else [])]


def ferns(who: Who):
    """What has seeded itself in the moss of its back: three tufts of hart's tongue."""
    rng, out = np.random.default_rng(5), []
    for x, y, z, n, long in ((0.130, 2.215, 0.290, 6, 0.300), (-0.190, 2.020, -0.080, 5, 0.240), (-0.060, 2.190, 0.640, 4, 0.200)):
        for i in range(n):
            a = TAU * (i + 0.5 * rng.random()) / n
            far = long * (0.75 + 0.45 * rng.random())
            aside = V(np.sin(a), 0, np.cos(a))
            root = V(x, y - 0.03, z) + 0.020 * aside
            grid = leaf(root, root + aside * far * 0.78 + V(0, far * 0.42, 0), 0.062, aside * 0.8 + V(0, 0.8, 0), bend=(0, far * 0.24, 0), cup=-0.35, most=0.45, blunt=0.15, foot=0.35, rows=6, across=3)
            out.append(Plate(grid, 0.010, {'chest' if z > 0 else 'spine': np.ones(6)}, 'fern'))
    return out


DOVE, DEEP, CREAM, FAWN = (0.545, 0.490, 0.445), (0.310, 0.270, 0.262), (0.850, 0.800, 0.715), (0.655, 0.560, 0.455)
ROSE, NAIL = (0.560, 0.415, 0.385), (0.215, 0.185, 0.170)
MOSS, MOSS2, LICHEN = (0.205, 0.225, 0.135), (0.330, 0.350, 0.195), (0.560, 0.585, 0.490)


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
    upper = s.on('arm', 'thigh') * ramp(0.70, 0.90, y + 0.3 * rag)  # (where a limb comes out of it, it is the trunk's own coat)
    trunk = s.on('hips', 'spine', 'chest', 'neck', 'neck2') + upper
    skirt = s.on('skirt')
    rgb = mix(DOVE, FAWN, 0.75 * ramp(0.38, 0.66, patch))
    rgb = mix(rgb, DEEP, 0.55 * trunk * ramp(0.10, 0.90, up + rag))
    rgb = mix(rgb, FAWN, 0.55 * np.clip(trunk + skirt, 0, 1) * ramp(1.35, 0.95, y + rag) * ramp(0.6, 0.0, up))
    rgb = mix(rgb, CREAM, np.clip(skirt + trunk, 0, 1) * ramp(0.98, 0.68, y + 1.1 * rag) * 0.80)  # the ends of its wool
    rgb = mix(rgb, CREAM, 0.85 * trunk * ramp(-0.45, -0.85, up + rag))
    # the limbs: dark trousers, the pads pale with dark nails
    limb = s.on('thigh', 'shin', 'hock', 'arm', 'fore', 'wrist', 'foot', 'paw') - upper
    rgb = mix(rgb, DEEP, 0.62 * limb * ramp(1.00, 0.55, y + rag) * ramp(0.10, 0.34, y + 0.4 * rag))
    rgb = mix(rgb, FAWN, 0.70 * limb * ramp(0.34, 0.14, y + 0.4 * rag))
    nail = np.maximum(s.on('paw') * ramp(0.872, 0.892, z), s.on('foot') * ramp(-0.640, -0.622, z)) * ramp(0.100, 0.082, y)
    # the curtain: the thinnest of its coat, the rose of its skin in the folds
    lap = s.on('lap1', 'lap2')
    rgb = mix(rgb, mix(CREAM, ROSE, 0.55 * ramp(0.62, 0.30, lock)), lap * ramp(1.66, 1.40, y + rag) * 0.90)
    # the tassel
    rgb = mix(rgb, CREAM, s.on('tail3', 'tail2') * ramp(1.02, 0.90, y + 0.4 * rag) * 0.9)
    # the face
    q = modelled(s.p, who.face, who.muzzle)
    head = s.on('head', 'jaw')
    qy, qz, qx = q[:, 1], q[:, 2], np.abs(q[:, 0])
    rgb = mix(rgb, mix(CREAM, FAWN, 0.5 * ramp(0.4, 0.7, patch)), head * ramp(1.66, 1.90, qz + 0.35 * (1.9 - qy) + 0.6 * rag) * 0.95)
    d = np.abs((qy - EYE0[1]) + 0.42 * (qz - EYE0[2]))
    rgb = mix(rgb, DEEP, 0.72 * head * ramp(0.085, 0.030, d + 0.25 * np.abs(rag)) * ramp(1.66, 1.76, qz) * ramp(2.02, 1.90, qz) * ramp(0.070, 0.110, qx))  # the streak through its eye
    rgb = mix(rgb, DEEP, 0.50 * s.on('head') * ramp(0.35, 0.85, up + 0.5 * rag) * ramp(1.96, 1.72, qz))
    muzzle = head * ramp(1.50, 1.36, qy + 0.4 * rag)
    rgb = mix(rgb, mix(ROSE, DEEP, 0.55 * ramp(0.4, 0.75, spot)), muzzle * 0.88)
    for m in (1.0, -1.0):
        nos = np.linalg.norm((q - V(m * 0.090, 1.428, 2.196)) * (1.25, 0.66, 0.66), axis=1)
        rgb = mix(rgb, (0.075, 0.052, 0.052), head * ramp(0.042, 0.018, nos))
    rgb = mix(rgb, (0.10, 0.07, 0.066), 0.8 * head * ramp(0.0140, 0.0050, np.abs(qx)) * ramp(1.40, 1.34, qy) * ramp(2.06, 2.12, qz))  # its lip is in two halves
    # the ears: dusk outside, rose within, a pale rim
    ear = s.plate('ear')
    out, wide = s.st[:, 0], np.abs(2 * s.st[:, 1] - 1)
    hollow = ear * ramp(0.05, 0.40, s.n @ V(-0.55, -0.10, 0.80) * np.sign(x) * np.sign(x) * 0 + (s.n * np.stack([np.sign(x) * -0.55, np.full(len(x), -0.10), np.full(len(x), 0.80)], 1)).sum(1))
    rgb = mix(rgb, mix(DOVE, DEEP, ramp(0.15, 0.85, out)), ear * 1.0)
    rgb = mix(rgb, mix(ROSE, CREAM, ramp(0.55, 0.95, wide)), 0.92 * hollow)
    rgb = mix(rgb, CREAM, 0.60 * ear * ramp(0.86, 0.98, np.maximum(wide, out)))
    if who.mossy:
        strand = hair(s, 0.0520, 0.420, 41, lie=lie, ruffle=1.2)  # it has crept down the long hair in threads
        up_ = up + 0.60 * (patch - 0.5) + 0.35 * (spot - 0.5) + 0.55 * (strand - 0.5)
        top = trunk * ramp(0.34, 0.62, up_) * ramp(1.34, 1.72, y + 0.42 * (strand - 0.5) + 0.20 * (patch - 0.5))
        bare = ramp(0.60, 0.70, fbm(s.p / 0.30, 51))  # and has not come everywhere
        top = top * (1 - 0.85 * bare)
        lump = fbm(s.p / 0.055, 21)
        moss = mix(mix(MOSS, MOSS2, ramp(0.35, 0.70, lump)), LICHEN, 0.85 * ramp(0.55, 0.68, fbm(s.p / 0.17, 33)) * ramp(0.35, 0.6, fbm(s.p / 0.045, 35)))
        rgb = mix(rgb, moss, 0.94 * top)
        hairs = np.where(top > 0.5, 0.40 * hairs + 0.60 * lump, hairs)
        fern = s.plate('fern')
        rgb = mix(rgb, mix(mix(MOSS, MOSS2, 0.4 + 0.5 * out), (0.10, 0.12, 0.07), 0.6 * ramp(0.16, 0.02, wide)), fern * 1.0)
    else:  # the young: cream stripes and drops along its flanks, as what hides in a wood has
        along = z * 0.94 - y * 0.34
        stripe = np.cos(TAU * (y + 0.30 * z + 0.10 * (patch - 0.5)) / 0.235)
        broken = ramp(0.34, 0.60, fbm(np.stack([along / 0.17, y / 0.5, ax / 0.5], 1), 15))
        line = ramp(0.30, 1.05, stripe + 1.1 * (fine - 0.5) + 0.7 * (lock - 0.5))  # (hair by hair, and not as if it had been drawn)
        rgb = mix(rgb, mix(CREAM, FAWN, 0.25 * np.ones(len(x))), 0.66 * trunk * line * broken * ramp(0.95, 1.15, y) * ramp(0.02, 0.22, ax) * ramp(1.15, 0.75, z))
    rgb = coat(rgb, s, np.where(ear, 0.58, hairs), deep=0.44, tips=0.26)
    rgb = mix(rgb, NAIL, nail)
    for m in (1.0, -1.0):
        e = hung((m * (EYE0[0] + 0.0060), EYE0[1], EYE0[2] + 0.0060), who.face, who.muzzle)
        rgb = almond(rgb, s, e, (-m * 0.40, -0.45, 0.80), (0.046 if who.mossy else 0.050) * who.face, (0.032 if who.mossy else 0.037) * who.face, iris=(0.130, 0.080, 0.055), lid=(0.060, 0.044, 0.042), pupil=(1.30, 0.66), rim=0.30, corner=1.0)
    return rgb


def made(name):
    who = WHO[name]
    return lambda: Body(clay(who), painter(who), plates=ears(who), step=0.0220, base=22000, page=1024, soft=0.065, rounds=6, smooth=3,
                        charts={'neck': 'trunk', 'neck2': 'trunk', 'chest': 'trunk', 'spine': 'trunk', 'hips': 'trunk', 'jaw': 'head', 'lap1': 'lap', 'lap2': 'lap', 'wrist?': 'fore?', 'paw?': 'fore?', 'arm?': 'fore?', 'foot?': 'hock?', 'shin?': 'hock?', 'tail2': 'tail1', 'tail3': 'tail1'},
                        boost={'head': 1.9, 'jaw': 1.6})


def hung_(s, f=None):
    """What hangs on it hangs plumb, whatever it hangs on: the curtain from its bent neck, the ears from its bent head."""
    bent = s['hips'][0] + s['spine'][0] + s['chest'][0] + s['neck'][0]
    s.add('lap1', (-0.46 * bent, 0, 0)).add('lap2', (-0.22 * bent, 0, 0))
    down = s['look'][1] + s['nod'][0]
    return s.add('ears', (-0.72 * down, 0, 0)).add('tips', (-0.16 * down, 0, 0)).add('skirt', (-0.6 * (s['hips'][0] + s['spine'][0]), 0, 0))


def tail_(s, way=(-70, -74, -76), aside=(0, 0, 0)):
    for i in range(3):
        s.add(f'way{i + 1}', (aside[i], way[i], 0.0))
    return s


def swish(s, f, at, far=1.0):
    for i in range(3):
        s.add(f'way{i + 1}', (far * 30.0 * small.rung(f - 4 * i, at, 26, 34), far * (8.0 + 7.0 * i) * beat(f, at, 60), 0.0))


def turn_to(s, at, before, neck=0.42):
    """The head brought slowly round, the whole crook of its neck ahead of it, and the hill of its shoulders a little."""
    s.add('look', at).add('neck2', (-0.06 * before[1], 0.55 * neck * before[0], 0.0)).add('neck', (-0.10 * before[1], 0.60 * neck * before[0], -0.05 * before[0])).add('chest', (0.0, 0.08 * before[0], 0.0))
    s.add('lap1', (0.0, 0.0, 0.10 * before[0])).add('lap2', (0.0, 0.0, 0.10 * before[0]))


def sways(s, f, n, k=1.0, seed=0.0):
    """All that is loose on it, a little, all the time."""
    u = f / n
    s.add('lap1', (1.2 * wander(u, seed + 0.1), 0, 1.8 * wander(u, seed + 0.3)), k).add('lap2', (1.6 * wander(u - 0.02, seed + 0.1), 0, 2.6 * wander(u - 0.02, seed + 0.3)), k)
    s.add('earL', (1.5 * wander(u, seed + 0.5), 2.0 * wander(u, seed + 0.7), 0), k).add('earR', (1.5 * wander(u, seed + 0.55), 2.0 * wander(u, seed + 0.9), 0), k)


def lifts(s, f, at, ear, far=1.0, stays=40):
    """One ear lifted from its cheek and turned to something, and let fall."""
    k = held(f, at, at + 12 + stays, 12, 16)
    s.add('ear' + ear, (-6.0, -12.0, 24.0), far * k).add('tip' + ear, (-5.0, 0.0, 12.0), far * held(f - 5, at, at + 12 + stays, 12, 16))
    s.add('ear' + ear, (0.0, 0.0, 7.0), far * small.rung(f, at + 30 + stays, 18, 16))


def claps(s, f, at, far=1.0):
    """Both ears flung out and back against its cheeks, as its head is shaken."""
    a = small.rung(f, at, 17, 20) * far
    s.add('nod', (0.0, 5.0 * a, 12.0 * a)).add('neck2', (0.0, 0.0, 4.0 * a)).add('neck', (0.0, 0.0, 2.0 * small.rung(f - 3, at, 17, 22) * far))
    late, later = small.rung(f - 4, at, 17, 22) * far, small.rung(f - 7, at, 17, 24) * far
    s.add('earL', (0.0, 0.0, 30.0 * max(0.0, late) + 22.0 * max(0.0, -late))).add('earR', (0.0, 0.0, 30.0 * max(0.0, -late) + 22.0 * max(0.0, late)))
    s.add('tipL', (0.0, 0.0, 24.0 * later)).add('tipR', (0.0, 0.0, -24.0 * later))
    s.add('lap1', (0.0, 5.0 * late, 10.0 * late)).add('lap2', (0.0, 7.0 * later, 14.0 * later)).add('skirtL', (0, 0, 2.6 * later)).add('skirtR', (0, 0, -2.6 * later))


def eases(s, f, at, foot, n=80):
    """Its weight let over, and a great foot picked up and set down where it was."""
    k = small.swing((f - at) / n)
    s.add('at', ((-0.040 if foot[-1] == 'L' else 0.040), -0.006, 0.0), small.swing((f - at + 20) / (n + 40)))
    s.add(foot, (0.0, 0.060, 0.020), k).add('heel' + foot, (20.0, 0, 0), k).add('roll' + foot, (26.0, 0, 0), k)


STAND = 900
ABOUT = [(0, (4, 0, 0)), (150, (-20, 4, -3)), (330, (-12, 9, 2)), (480, (14, 3, 0)), (640, (30, 6, 4)), (790, (10, 8, 0))]


STANDS = (('pawL', 0.110), ('pawR', -0.085), ('footL', -0.120), ('footR', 0.075))  # no two of its feet side by side: as it came to stand


def stood(s, left=0.0, right=0.0):
    """...each fore foot so far (0..1) from there as its knee is bent."""
    for foot, z in STANDS:
        s.add(foot, (0.0, 0.0, z * (1.0 - (left if foot == 'pawL' else right if foot == 'pawR' else 0.0))))
    return s


def stand(f):
    """Where it is, in no hurry to be elsewhere: the wind in its ears, its jaw going on something it ate an hour ago."""
    s = stood(Stance())
    breath(s, f, STAND, 7, 2.0)
    turn_to(s, looks(f, STAND, ABOUT, 60), looks(f + 12, STAND, ABOUT, 80))
    a = TAU * f / 60.0
    s.add('jaw', (3.0 + 3.0 * np.sin(a), 4.0 * np.sin(a) * np.cos(0.5 * a), 0)).add('nod', (0.6 * np.sin(a - 0.7), 0, 0))
    s.add('at', (0.016 * wander(f / STAND, 0.4), 0, 0))
    sways(s, f, STAND, 1.0)
    lifts(s, f, 210, 'R')
    lifts(s, f, 560, 'L', 0.8, 60)
    tail_(s)
    for at, far in ((90, 0.8), (420, 1.0), (700, 0.7)):
        swish(s, f, at, far)
    eases(s, f, 380, 'footR')
    eases(s, f, 740, 'pawL', 90)
    return hung_(s)


PEER = 960
SHY = [(0, (0, -4, 0)), (70, (-34, -2, 3)), (230, (-52, 2, 6)), (370, (-8, -8, 0)), (490, (36, -4, -4)), (620, (58, 0, -6)), (770, (16, 4, 0)), (880, (0, -6, 0))]


def peer(f):
    """It looks about before it will drink, a long time: to one side as far as its neck goes, and to the other, and back, an ear lifted to each; once it lifts a fore foot to go, and thinks better of it."""
    s = stood(Stance())
    breath(s, f, PEER, 9, 1.6)
    turn_to(s, looks(f, PEER, SHY, 52), looks(f + 14, PEER, SHY, 74), 0.62)
    high = 1.0 + 0.30 * wander(f / PEER, 0.2)
    s.add('neck', (-7.0 * high, 0, 0)).add('neck2', (-4.0 * high, 0, 0))
    s.add('nod', (0.7 * np.sin(TAU * f / 15.0) * held(f, 130, 330, 20, 30), 0, 0)).add('nod', (0.7 * np.sin(TAU * f / 15.0) * held(f, 540, 740, 20, 30), 0, 0))
    sways(s, f, PEER, 0.8, 0.3)
    lifts(s, f, 96, 'R', 1.0, 150)
    lifts(s, f, 300, 'L', 0.7, 60)
    lifts(s, f, 510, 'L', 1.0, 170)
    lifts(s, f, 800, 'R', 0.8, 50)
    k = held(f, 400, 560, 40, 50)
    s.add('at', (0.050, -0.012, -0.030), k).add('pawR', (0.0, 0.110, 0.070), k).add('heelpawR', (34.0, 0, 0), k).add('rollpawR', (40.0, 0, 0), k).add('hips', (-1.0, 0, 1.6), k)
    tail_(s, (-74, -80, -84))
    swish(s, f, 250, 0.6)
    swish(s, f, 820, 0.9)
    return hung_(s)


ALERT = 600
CAUGHT = [(0, (0, -3, 0)), (210, (5, -1, 3)), (400, (-4, -5, -2))]


def alert(f):
    """It is seen. Its whole neck goes up, both ears stand off its cheeks, and it is a boulder with a face, that breathes very small."""
    s = stood(Stance())
    breath(s, f, ALERT, 11, 0.9)
    turn_to(s, looks(f, ALERT, CAUGHT, 26), looks(f + 8, ALERT, CAUGHT, 40))
    s.add('neck', (-17.0, 0, 0)).add('neck2', (-10.0, 0, 0)).add('chest', (-2.0, 0, 0)).add('hips', (-2.0, 0, 0)).add('at', (0.0, 0.010, -0.050))
    s.add('nod', (0.8 * np.sin(TAU * f / 12.0), 0, 0)).add('ears', (-6.0, -14.0, 27.0)).add('tips', (-6.0, 0.0, 9.0)).add('skirt', (0, 0, 0.7 * np.sin(TAU * f / 12.0)))
    for at, ear in ((120, 'L'), (330, 'R'), (470, 'L')):
        s.add('ear' + ear, (0.0, 18.0, -9.0), beat(f, at, 50))
    tail_(s, (-80, -86, -88))
    return hung_(s)


# on its knees
LOW = {'hips': (8.0, 0, 0), 'spine': (4.5, 0, 0), 'chest': (4.0, 0, 0), 'at': (0.0, -0.045, 0.050)}
KNEE = (-0.315, 98.0)  # how far back its foot goes as its knee comes down where the foot was, and how far that turns it
SIPS = {'neck': (34.0, 0, 0), 'neck2': (15.0, 0, 0), 'look': (0.0, -4.0, 0.0)}  # its lip at the water


def knees(s, left, right, down):
    """Each fore leg folded so far (0..1), and the fore part of it let down so far."""
    stood(s, left, right)
    for side, k in (('L', left), ('R', right)):
        m = 1.0 if side == 'L' else -1.0
        s.add('paw' + side, (-0.030 * m * k, 0.130 * np.sin(np.pi * k) + 0.078 * k, KNEE[0] * k)).add('heelpaw' + side, (KNEE[1] * k, 0, 0)).add('rollpaw' + side, (KNEE[1] * k, 0, 0))
    for part, v in LOW.items():
        s.add(part, v, down)
    return s


def sipping(s, k):
    for part, v in SIPS.items():
        s.add(part, v, k)
    return s


KNEEL = 128


def kneel(f):
    """Down: it puts its weight on the one side, finds the ground with the one knee, grunts, and comes down on the other; and only then does its long neck go over."""
    s = Stance()
    breath(s, f, KNEEL, 1, 1.0)
    left, right = float(ramp(12, 50, f)), float(ramp(54, 90, f))
    down = 0.60 * float(ramp(8, 52, f)) + 0.40 * float(ramp(52, 92, f))
    knees(s, left, right, down)
    lean = small.swing((f - 2) / 60) - 0.8 * small.swing((f - 46) / 56)
    s.add('at', (-0.060 * lean, 0, 0)).add('hips', (0, 0, -2.4 * lean)).add('chest', (0, 0, 3.0 * lean))
    for at, k in ((50, 1.0), (90, 0.8)):  # each knee as it comes to the ground goes up through the whole of it
        j = k * small.rung(f, at, 26, 14)
        s.add('at', (0, -0.012 * j, 0)).add('nod', (3.0 * j, 0, 0)).add('lap1', (-5.0 * j, 0, 0)).add('lap2', (-8.0 * small.rung(f - 4, at, 26, 16) * k, 0, 0)).add('ears', (5.0 * j, 0, 4.0 * abs(j))).add('skirt', (2.5 * j, 0, 0))
    over = float(ramp(66, KNEEL - 2, f))
    sipping(s, over)
    s.add('neck', (-7.0 * (1 - over), 0, 0)).add('neck2', (-4.0 * (1 - over), 0, 0)).add('look', (0.0, 9.0 * small.swing((f - 6) / 110), 0.0))
    tail_(s, (-74 + 16 * small.swing(f / 120), -80 + 22 * small.swing((f - 4) / 120), -84 + 26 * small.swing((f - 8) / 120)))
    return hung_(s)


DRINK = 720
SWALLOWS = [k * 72 + 20 for k in range(10) if not 372 <= k * 72 + 20 < 590]  # where its lip draws rings on the water (the marks the game looks for)
AT_IT = [(0, (0, 0, 0)), (200, (4, 0, 2)), (372, (-3, -34, 0)), (420, (-26, -30, 4)), (500, (20, -32, -3)), (556, (0, 0, 0))]


def drink(f):
    """Its lip laid on the water, and a swallow every second or so going up the whole of that neck; once it lifts its face, streaming, and looks one way and the other, and goes back to it."""
    s = Stance()
    breath(s, f, DRINK, 8, 1.3)
    knees(s, 1.0, 1.0, 1.0)
    up = held(f, 372, 552, 34, 46)
    sipping(s, 1.0)
    at, before = looks(f, DRINK, AT_IT, 34), looks(f + 8, DRINK, AT_IT, 46)
    turn_to(s, at, before, 0.5)
    s.add('neck', (-22.0 * up, 0, 0)).add('neck2', (-10.0 * up, 0, 0))
    q = (f % 72) / 72.0
    gulp = (1 - up) * small.swing(q / 0.5)
    s.add('jaw', (1.0 + 5.0 * small.swing((q - 0.35) / 0.4) * (1 - up), 0, 0)).add('neck2', (1.6 * gulp, 0, 0)).add('nod', (-1.6 * gulp, 0, 0))
    s.add('lap1', (-4.0 * (1 - up) * small.swing((q - 0.20) / 0.5), 0, 0)).add('lap2', (-7.0 * (1 - up) * small.swing((q - 0.38) / 0.5), 0, 0))
    s.add('jaw', (4.0 * small.swing((f - 404) / 30) + 3.0 * small.swing((f - 446) / 34), 5.0 * small.rung(f, 404, 22, 30), 0))
    sways(s, f, DRINK, 0.7, 0.6)
    lifts(s, f, 120, 'L', 0.8, 50)
    lifts(s, f, 396, 'R', 1.0, 90)
    lifts(s, f, 440, 'L', 0.9, 60)
    lifts(s, f, 630, 'R', 0.7, 30)
    tail_(s, (-66, -72, -76))
    for when, far in ((60, 0.9), (300, 0.7), (580, 1.0)):
        swish(s, f, when, far)
    return hung_(s)


RISE = 112


def rise(f):
    """Up: its face first, then a foot got under it, a heave, and the other; and it is a moment before all of it has stopped."""
    s = Stance()
    breath(s, f, RISE, 1, 1.0)
    right, left = float(ramp(44, 14, f)), float(ramp(78, 46, f))
    down = 1.0 - 0.45 * float(ramp(26, 56, f)) - 0.55 * float(ramp(52, 84, f))
    knees(s, left, right, down)
    over = float(ramp(34, 0, f))
    sipping(s, over)
    s.add('neck', (-13.0 * (1 - over), 0, 0)).add('neck2', (-7.0 * (1 - over), 0, 0)).add('look', (0.0, -6.0 * (1 - over), 0.0))
    lean = small.swing((f - 8) / 50) - small.swing((f - 44) / 50)
    s.add('at', (0.060 * lean, 0, 0)).add('hips', (0, 0, 2.6 * lean)).add('chest', (-2.5 * small.swing((f - 40) / 40), 0, -3.0 * lean))
    j = small.rung(f, 82, 24, 13)
    s.add('at', (0, 0.014 * j, 0)).add('nod', (-3.0 * j, 0, 0)).add('lap1', (6.0 * j, 0, 0)).add('lap2', (9.0 * small.rung(f - 4, 82, 24, 15), 0, 0)).add('ears', (-4.0 * j, 0, 5.0 * abs(j))).add('skirt', (-3.0 * j, 0, 0))
    lag = small.swing((f - 30) / 70)
    s.add('lap1', (8.0 * lag, 0, 0)).add('lap2', (10.0 * lag, 0, 0))
    tail_(s, (-74, -80, -84))
    return hung_(s)


SHAKE = 120


def shakes(f):
    """The water flung off its face: its head goes round, its ears clap, and what is loose on it goes on a while after."""
    s = Stance()
    breath(s, f, SHAKE, 1, 1.2)
    k = held(f, 4, 84, 16, 30)
    s.add('neck', (9.0 * k - 7.0 * (1 - k), 0, 0)).add('neck2', (4.0 * k - 4.0 * (1 - k), 0, 0)).add('look', (0.0, 8.0 * k - 4.0 * (1 - k), 0.0))
    claps(s, f, 18, 1.25)
    a = small.rung(f, 26, 17, 22)
    s.add('chest', (0, 0, 1.6 * a)).add('spine', (0, 0, -1.2 * small.rung(f - 5, 26, 17, 24)))
    tail_(s, (-74, -80, -84))
    swish(s, f, 50, 1.0)
    return hung_(s)


WALK, RUN = (4, 104, 0.80), (4, 42, 4.9)  # strides to the loop, frames to each, metres a second


def _walk(f, n, strides):
    """Slowly, and as if it were sorry to be so large: each foot felt for and laid down, the hill of it rolling to the side that bears it, and its head going down with every fore foot."""
    p, u = f / n * strides, f / n
    s = Stance()
    hind, fore = Step(0.69, 0.085, 26, 14, 26, 0.02), Step(0.67, 0.115, 16, 34, 30, 0.03)
    pace = WALK[2] * WALK[1] / 60
    for foot, at, how in (('footL', 0.0, hind), ('pawL', 0.23, fore), ('footR', 0.5, hind), ('pawR', 0.73, fore)):
        ff.step(s, foot, p - at, how, pace)
        m = 1 if foot.endswith('L') else -1
        air = small.swing((((p - at) % 1.0) - how.duty) / (1 - how.duty))
        s.add(foot, (-m * (0.085 if foot.startswith('foot') else 0.105), 0, 0)).add(foot, (m * 0.075, 0, 0), air).add('roll' + foot, (0, -9.0 + 7.0 * air, 0))  # (they swing a little round each other, and are laid down near one line)
        if foot.startswith('paw'):
            s.add('arm' + foot[-1], (0.0, 0.016, 0.060 * cyc((p - at) % 1.0, [(0.0, 1.0), (how.duty, -1.0), (0.5 + 0.5 * how.duty, 0.1)])))
    a = TAU * p
    s.add('at', (0.046 * np.sin(a - 0.5), 0.016 * np.cos(2 * a - 1.9) - 0.022, 0.0))
    s.add('hips', (1.2 * np.sin(2 * a), 2.6 * np.sin(a + 0.4), 3.4 * np.cos(a - 0.1))).add('spine', (0, -2.6 * np.sin(a), -1.0 * np.cos(a))).add('chest', (1.3 * np.sin(2 * a + 1.1), -2.2 * np.sin(a - 0.4), -4.6 * np.cos(a - 1.3)))
    nods = np.cos(2 * a - 0.4)
    s.add('neck', (4.0 + 3.4 * nods, 3.0 * np.sin(a - 1.0), 2.0 * np.cos(a - 1.3))).add('neck2', (1.0 + 2.2 * np.cos(2 * a - 1.0), 2.0 * np.sin(a - 1.5), 0))
    s.add('look', (6.0 * wander(u, 0.35) + 2.5 * np.sin(a - 1.4), 5.0 + 3.0 * np.cos(2 * a - 1.2), 2.0 * np.sin(a - 1.2)))
    for side, m in (('L', 1.0), ('R', -1.0)):
        s.add('ear' + side, (4.0 * np.cos(2 * a - 2.0), 0, 5.0 + 5.0 * np.sin(a * 2 - 2.2) + 3.0 * m * np.sin(a - 1.6))).add('tip' + side, (5.0 * np.cos(2 * a - 2.7), 0, 5.0 * np.sin(2 * a - 2.9)))
        s.add('skirt' + side, (3.0 * np.sin(2 * a - 0.8), 0, 2.0 + 2.6 * m * np.cos(a - 0.9)))
    s.add('lap1', (3.0 * np.cos(2 * a - 1.6), 0, 7.0 * np.sin(a - 1.5))).add('lap2', (5.0 * np.cos(2 * a - 2.4), 0, 9.0 * np.sin(a - 2.2)))
    tail_(s, aside=[(9.0 + 3.0 * i) * np.sin(a - 0.5 * i) for i in range(3)])
    return hung_(s)


def _run(f, n, strides):
    """Away, all of it at once and each part in its own time: a rocking canter, the hind feet thrown past the fore, its back bending like a full sack; its ears fly and its curtain slaps from side to side."""
    p, u = f / n * strides, f / n
    s = Stance()
    pace = RUN[2] * RUN[1] / 60
    hind, fore = Step(0.27, 0.150, 42, 26, 34, 0.10), Step(0.25, 0.200, 26, 52, 40, 0.08)
    lead = {'footL': 0.0, 'footR': 0.13, 'pawL': 0.44, 'pawR': 0.61}
    for foot, at in lead.items():
        how = fore if foot.startswith('paw') else hind
        ff.step(s, foot, p - at, how, pace)
        m = 1 if foot.endswith('L') else -1
        s.add(foot, (-m * 0.060, 0, 0))
        if foot.startswith('paw'):
            s.add('arm' + foot[-1], (0.0, 0.020, 0.085 * cyc((p - at) % 1.0, [(0.0, 1.0), (how.duty, -1.0), (0.5 + 0.5 * how.duty, 0.2)])))
    a = TAU * p
    high = np.sin(a - 5.2)  # the fore part of it, up as the hind feet take the weight
    bow = np.cos(a - 0.35)  # its back: round as the hind feet come under, and stretched after
    s.add('at', (0.055 * np.sin(a - 1.0), -0.065 + 0.066 * np.cos(2 * a - 5.0) + 0.034 * np.cos(a - 5.6), 0.0))
    nose = cyc(p, [(0.02, 0.30), (0.22, -1.0), (0.44, -0.10), (0.66, 1.0), (0.86, 0.75)])
    late = cyc(p - 0.10, [(0.02, 0.30), (0.22, -1.0), (0.44, -0.10), (0.66, 1.0), (0.86, 0.75)])
    later = cyc(p - 0.19, [(0.02, 0.30), (0.22, -1.0), (0.44, -0.10), (0.66, 1.0), (0.86, 0.75)])
    roll = np.sin(a - 0.6)
    s.add('hips', (-10.0 * bow + 9.5 * nose, 3.0 * roll, 7.0 * roll)).add('spine', (11.0 * np.cos(a - 0.7), -2.0 * roll, -1.0 * roll)).add('chest', (5.0 * np.cos(a - 1.0) + 1.5 * nose, -2.0 * np.sin(a - 1.2), -8.5 * np.sin(a - 1.4)))
    s.add('neck', (4.0 + 9.0 * late, 2.0 * np.sin(a - 1.6), 2.5 * np.sin(a - 1.6))).add('neck2', (-3.0 + 6.0 * later, 0, 0)).add('look', (4.0 * wander(u, 0.5), -10.0 + 8.0 * late, 4.0 * np.sin(a - 1.7)))
    for side, m in (('L', 1.0), ('R', -1.0)):
        s.add('ear' + side, (-16.0 + 15.0 * later, 0, 24.0 - 20.0 * later + 5.0 * m * np.sin(a - 2.0))).add('tip' + side, (-8.0 + 16.0 * cyc(p - 0.28, [(0.02, 0.30), (0.22, -1.0), (0.44, -0.10), (0.66, 1.0), (0.86, 0.75)]), 0, 9.0 - 14.0 * later))
        s.add('skirt' + side, (-9.0 + 9.0 * late, 0, 8.0 - 8.0 * later + 3.0 * m * np.sin(a - 1.8)))
    s.add('lap1', (-5.0 + 9.0 * late, 0, 13.0 * np.sin(a - 2.0))).add('lap2', (-6.0 + 14.0 * later, 0, 17.0 * np.sin(a - 2.8))).add('jaw', (3.0 + 3.0 * later, 0, 0))
    tail_(s, (-34 - 14 * late, -22 - 20 * later, -12 - 24 * later), [16.0 * np.sin(a - 0.5 * i) for i in range(3)])
    return hung_(s)


def clips(sk):
    fr = frame()
    out = []
    for name, n, pose, loop in (('stand', STAND, stand, True), ('peer', PEER, peer, True), ('alert', ALERT, alert, True), ('kneel', KNEEL, kneel, False), ('drink', DRINK, drink, True), ('rise', RISE, rise, False), ('shake', SHAKE, shakes, False)):
        out.append(small.solved(sk, name, n, lambda f, pose=pose: fr.posed(pose(f)), loop=loop, markers={'sip': SWALLOWS} if name == 'drink' else None))
    for name, (strides, frames, speed), pose in (('walk', WALK, _walk), ('run', RUN, _run)):
        n = strides * frames
        out.append(small.solved(sk, name, n, lambda f, pose=pose, n=n, strides=strides: fr.posed(pose(f, n, strides)), loop=True, stride=round(speed * n / 60, 4)))
    return out


ASIDE, AHEAD, BEHIND = (-1.45, 0.06), (-0.50, 0.10), (2.6, 0.20)


def kind(name):
    row = lambda clip, n, eye, k=10: [(clip, round(n * i / (k - 1)), eye) for i in range(k)]  # noqa: E731
    who = WHO[name]
    eye = tuple(hung(EYE0, who.face, who.muzzle))
    sheet = [('stand', 0, ASIDE), ('stand', 250, AHEAD), ('stand', 600, BEHIND), ('peer', 200, AHEAD), ('peer', 480, ASIDE), ('alert', 20, ASIDE), ('alert', 150, AHEAD), ('drink', 60, AHEAD), ('drink', 430, AHEAD), ('shake', 24, AHEAD),
             *row('kneel', KNEEL, ASIDE), *row('rise', RISE, ASIDE), *[('walk', round(WALK[1] * k / 10), ASIDE) for k in range(10)], *[('run', round(RUN[1] * k / 10), ASIDE) for k in range(10)]]
    return Kind(size=1.0, placed=None, skeleton=lambda: frame().sk, weights=None, clips=clips, sheet=sheet, limits=(9500, 3200, 1000), made=made(name),
                anchors={'eyeL': ('head', eye), 'eyeR': ('head', (-eye[0], *eye[1:]))})
