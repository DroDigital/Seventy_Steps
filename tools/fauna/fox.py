"""
The red fox (docs/FAUNA_REALMS.md): "the usual winter prints of red squirrels, white rabbits, and foxes" ("The Colour Out of Space"), in the country round Arkham
before anything fell there; this one has the university town for its beat. It goes along the walls at a trot with its brush level behind it, each hind foot
in the print of the fore foot of its side, so that it leaves one line; stops with a fore paw lifted; listens at the grass with its head on one side, and comes down
on what it heard with both paws; scratches; sits with the brush about its feet; and looks back once from a corner before it is round it. Made in code (coded.py).

Its measures (a New England fox of eleven pounds, in metres): 0.38 at the withers, 0.47 from breast to rump, the head 0.155 and carried over the back, ears
0.085, the brush 0.38 and as thick as its neck. Its legs are long and thin under it, half its height, and black to the elbow; the trunk is narrow and the fur makes
what is round of it. A trot is 0.80 to the stride, two and a half strides to the second, the diagonal feet together.
"""

from __future__ import annotations

import numpy as np

import fourfoot as ff
import small
from bake import Kind
from coded import Body, Clay, Plate, coat, eye, fbm, hair, leaf, mix, ramp
from fourfoot import TAU, Frame, Leap, Stance, Step, breath, cyc, flick, shake
from small import beat, held, looks, rung, wander

V = lambda *p: np.array(p, float)  # noqa: E731

J = {
    'hips': (0.0, 0.332, -0.160), 'spine': (0.0, 0.345, -0.040), 'chest': (0.0, 0.330, 0.085), 'neck': (0.0, 0.350, 0.155), 'head': (0.0, 0.424, 0.216), 'jaw': (0.0, 0.410, 0.256),
    'earL': (0.0340, 0.4580, 0.2335), 'earTipL': (0.0475, 0.5080, 0.2300),
    'thighL': (0.034, 0.312, -0.172), 'shinL': (0.047, 0.212, -0.126), 'hockL': (0.043, 0.108, -0.226), 'footL': (0.043, 0.017, -0.196),
    'armL': (0.038, 0.274, 0.130), 'foreL': (0.045, 0.203, 0.080), 'wristL': (0.041, 0.083, 0.090), 'pawL': (0.041, 0.016, 0.103),
}
ROOT, DOWN = V(0.0, 0.334, -0.228), V(0.0, -0.50, -0.866)  # the brush as it is modelled: hanging back at half a right angle and straight
LONG = 0.385
TAIL = [tuple(ROOT + DOWN * LONG * k) for k in (0.0, 0.17, 0.36, 0.56, 0.77)]
EYE = (0.0262, 0.4345, 0.2790)
EYE_R = 0.0068


def frame():
    return Frame(J, TAIL, poles={'foot': (0.20, 0.10, 1.0), 'paw': (0.12, 0.05, -1.0)})


def locks(c, a, b, r, n, bones, *, out=1.0, long=0.07, fine=0.016, flat=0.55, seed=0, k=0.010, at=(0.0, 1.0)):
    """
    Long locks of fur laid back along a round limb from `a` to `b` (`r`: how thick it is, or what says so), their ends standing a little off it: they break its
    edge without making it bristle. `bones`: [(how far along, bone)]; `out`: where their ends are, times its thickness.
    """
    a, b = V(*a), V(*b)
    way = (b - a) / np.linalg.norm(b - a)
    side = np.cross(way, (1.0, 0.0, 0.0))
    side /= np.linalg.norm(side)
    other = np.cross(way, side)
    rng = np.random.default_rng(seed)
    for i in range(n):
        t = at[0] + (at[1] - at[0]) * (i + 0.5) / n
        turn = i * 2.39996 + 0.4 * rng.random()
        off = side * np.cos(turn) + other * np.sin(turn)
        thick = (r if callable(r) else lambda _: r)
        far = long * (0.75 + 0.5 * rng.random())
        end = t + far / np.linalg.norm(b - a)
        bone = [name for where, name in bones if t >= where][-1]
        c.cone(bone, a + (b - a) * t + off * (thick(t) - 0.85 * fine * flat), a + (b - a) * end + off * (max(thick(min(1.0, end)), 0.25 * thick(t)) * out + 0.10 * fine * rng.random()), fine, fine * 0.20, k=k,
               squash=(1.0, flat), across=np.cross(way, off))


def brush(t):
    """How thick the brush is, `t` of the way along it."""
    return 0.021 + 0.034 * float(ramp(0.0, 0.45, t)) - 0.0330 * float(ramp(0.62, 1.0, t)) ** 1.4


def clay():
    c = Clay()
    # the trunk: a deep narrow chest, the waist drawn up, the croup
    c.ball('chest', (0, 0.298, 0.066), (0.062, 0.090, 0.105), k=0.03)
    c.cone('spine', (0, 0.312, 0.030), (0, 0.320, -0.100), 0.071, 0.060, k=0.03, squash=(0.90, 1.04))
    c.cone('hips', (0, 0.324, -0.090), (0, 0.318, -0.188), 0.059, 0.055, k=0.03, squash=(0.94, 1.0))
    c.ball('spine', (0, 0.262, -0.020), (0.052, 0.043, 0.095), k=0.03)
    c.ball('hips', (0, 0.314, -0.206), (0.040, 0.046, 0.036), k=0.025)
    # the breast and the ruff
    c.ball('chest', (0, 0.290, 0.140), (0.050, 0.068, 0.046), k=0.03)
    c.cone('neck', (0, 0.322, 0.126), (0, 0.408, 0.210), 0.068, 0.052, k=0.03, squash=(0.92, 1.05))
    c.ball('neck', (0, 0.352, 0.188), (0.052, 0.062, 0.040), k=0.025)
    # the head: a broad brow between the ears, falling to a narrow muzzle
    c.ball('head', (0, 0.4330, 0.2430), (0.0480, 0.0390, 0.0450), k=0.020)
    c.cone('head', (0, 0.4290, 0.2740), (0, 0.4090, 0.3390), 0.0285, 0.0128, k=0.018, squash=(0.92, 0.95))
    c.ball('head', (0, 0.4080, 0.3410), (0.0112, 0.0106, 0.0125), k=0.008)
    c.ball('head', (0, 0.4145, 0.3525), (0.0076, 0.0064, 0.0066), k=0.003)  # (the nose)
    c.cone('jaw', (0, 0.4020, 0.2660), (0, 0.3965, 0.3260), 0.0185, 0.0084, k=0.006, squash=(1.0, 0.75))
    half = Clay()
    half.cone('head', (0.0240, 0.4220, 0.2560), (0.0560, 0.3930, 0.2230), 0.0280, 0.0100, k=0.018)  # the cheek's fur, drawn out to a point
    half.cone('head', (0.0200, 0.4080, 0.2560), (0.0380, 0.3760, 0.2280), 0.0240, 0.0090, k=0.016)
    half.ball('head', (0.0105, 0.4050, 0.3250), (0.0088, 0.0092, 0.0175), k=0.006)  # its lips
    half.ball('head', (EYE[0] - 0.0012, EYE[1] - 0.0006, EYE[2] - 0.0020), (0.0076, 0.0076, 0.0084), k=0.002)
    half.cone('head', (0.0130, 0.4470, 0.2760), (0.0290, 0.4415, 0.2720), 0.0066, 0.0052, k=0.006)  # the brow over it
    half.ball('head', (0.0330, 0.4590, 0.2320), (0.0190, 0.0150, 0.0150), k=0.014)
    # the hind leg: a flat broad ham, the gaskin, the sinew standing off it, the long shank
    hip, knee, heel, toe = (V(*J[n]) for n in ('thighL', 'shinL', 'hockL', 'footL'))
    half.cone('thighL', hip + V(0.002, 0.004, 0.004), knee + V(-0.003, 0.004, -0.014), 0.054, 0.034, k=0.024, squash=(0.60, 1.0), across=V(1, 0, 0))
    half.cone('thighL', hip + V(0.002, -0.030, -0.030), knee + V(-0.002, -0.034, -0.044), 0.040, 0.024, k=0.022, squash=(0.60, 1.0), across=V(1, 0, 0))
    half.cone('shinL', knee + V(-0.001, -0.004, -0.006), heel + V(0, 0.006, 0.008), 0.0285, 0.0112, k=0.016, squash=(0.80, 1.0), across=V(1, 0, 0))
    half.cone('shinL', knee + V(0, -0.034, -0.052), heel + V(0, 0.006, -0.005), 0.0130, 0.0066, k=0.010)
    half.ball('hockL', heel + V(0, 0.002, -0.003), (0.0098, 0.0120, 0.0110), k=0.007)
    half.cone('hockL', heel, toe + V(0, 0.010, -0.004), 0.0102, 0.0102, k=0.007, squash=(0.88, 1.0), across=V(1, 0, 0))
    half.ball('footL', toe + V(0, 0.000, 0.004), (0.0165, 0.0135, 0.0215), k=0.008)
    # the fore leg: the blade under the skin, the arm, the elbow, the long thin bone
    sh, el, wr, pw = (V(*J[n]) for n in ('armL', 'foreL', 'wristL', 'pawL'))
    half.cone('chest', (0.030, 0.352, 0.072), sh + V(-0.002, 0.006, -0.002), 0.034, 0.038, k=0.026, squash=(0.55, 1.0), across=V(1, 0, 0))
    half.cone('armL', sh + V(0, 0, -0.004), el + V(-0.002, 0.010, 0.010), 0.0370, 0.0260, k=0.026, squash=(0.66, 1.0), across=V(1, 0, 0))
    half.cone('foreL', el + V(-0.001, 0.004, 0.000), wr + V(0, 0.030, 0), 0.0208, 0.0122, k=0.018, squash=(0.80, 1.0), across=V(1, 0, 0))
    half.cone('foreL', wr + V(0, 0.034, 0), wr, 0.0122, 0.0108, k=0.008, squash=(0.9, 1.0), across=V(1, 0, 0))
    half.ball('wristL', wr + V(0, 0.0, 0.001), (0.0114, 0.0135, 0.0120), k=0.008)
    half.cone('wristL', wr, pw + V(0, 0.010, -0.003), 0.0104, 0.0110, k=0.006)
    half.ball('pawL', pw + V(0, 0.001, 0.003), (0.0172, 0.0140, 0.0215), k=0.008)
    for foot, at in (('footL', toe), ('pawL', pw)):
        for side, far in ((-0.0106, 0.0225), (-0.0038, 0.0290), (0.0038, 0.0290), (0.0106, 0.0225)):
            half.cone(foot, at + V(side * 0.8, 0.001, 0.006), at + V(side, -0.0060, far), 0.0084, 0.0062, k=0.0026)
    c.extend(half).extend(half.mirrored())
    # the brush, and the ends of the fur
    bones = [(k, f'tail{i + 1}') for i, k in enumerate((0.0, 0.17, 0.36, 0.56, 0.77))]
    for i, (k, bone) in enumerate(bones):
        far = bones[i + 1][0] if i < 4 else 0.97
        for a, b in ((k, 0.5 * (k + far)), (0.5 * (k + far), far)):
            c.cone(bone, ROOT + DOWN * LONG * a, ROOT + DOWN * LONG * b, brush(a), brush(b), k=0.008)
    locks(c, ROOT, ROOT + DOWN * LONG, brush, 46, bones, out=1.04, long=0.085, fine=0.021, seed=3, at=(0.10, 0.84))
    locks(c, (0, 0.386, 0.196), (0, 0.300, 0.140), 0.056, 30, [(0, 'neck'), (0.55, 'chest')], out=1.03, long=0.050, fine=0.017, seed=8, at=(0.0, 0.8))
    return c


def ears():
    rows = np.linspace(0, 1, 11)
    tip = ramp(0.40, 0.70, rows)
    root = V(0.0325, 0.4500, 0.2340)
    grid = leaf(root, root + V(0.0260, 0.0960, -0.0060), 0.0600, (0.40, 0.05, 0.92), bend=(0.004, 0.0, -0.004), cup=0.66, most=0.16, blunt=0.0, foot=0.96)
    left = Plate(grid, 0.0060, {'earL': 1 - tip, 'earTipL': tip}, 'ear')
    return [left, left.mirrored()]


RED, DEEP, GOLD, WHITE, GREY, BLACK = (0.66, 0.325, 0.135), (0.50, 0.205, 0.085), (0.74, 0.49, 0.265), (0.87, 0.84, 0.78), (0.56, 0.50, 0.44), (0.085, 0.072, 0.070)


def paint(s):
    """Red along the back, yellower down the flank, frosted on the haunch; white from the lips down the throat to the belly; black stockings, ears' backs and the brush's guard hairs; the brush's end white."""
    x, y, z = s.p.T
    fine, lock = hair(s, 0.0032, 0.030, 3), hair(s, 0.0085, 0.055, 11, ruffle=0.8)
    hairs = np.clip(0.60 * fine + 0.40 * lock, 0, 1)
    patch = fbm(s.p / 0.07, 5)
    up = s.n[:, 1]
    trunk = s.on('hips', 'spine', 'chest', 'neck')
    rgb = mix(RED, DEEP, ramp(0.45, 0.72, patch) * 0.55 + 0.45 * ramp(0.35, 0.95, up) * trunk)
    rgb = mix(rgb, GOLD, 0.60 * trunk * ramp(0.15, -0.45, up) + 0.35 * s.on('thigh') * ramp(0.35, 0.75, lock))
    frost = s.on('hips', 'thigh') * ramp(-0.10, -0.19, z) * ramp(0.56, 0.84, fine)
    rgb = mix(rgb, (0.78, 0.68, 0.55), 0.55 * frost)
    rgb = mix(rgb, GREY, 0.45 * s.on('spine') * ramp(0.05, -0.5, up) * ramp(0.4, 0.7, lock))
    # the white: lips, cheeks, throat, breast and belly, with a soft ragged edge
    rag = 0.030 * (lock - 0.5) + 0.020 * (patch - 0.5)
    front = s.on('neck', 'chest') * ramp(-0.02, 0.45, s.n[:, 2] * 0.85 - 0.55 * up + 6.0 * rag - 0.12)
    front = front * ramp(0.046, 0.030, np.abs(x) + 0.4 * rag)
    rgb = mix(rgb, WHITE, np.clip(front, 0, 1))
    rgb = mix(rgb, WHITE, 0.92 * s.on('spine', 'chest', 'hips') * ramp(-0.52, -0.82, up + 3.0 * rag))
    rgb = mix(rgb, (0.30, 0.25, 0.22), 0.30 * s.on('neck', 'chest') * front * ramp(0.50, 0.25, fine))  # (the slate at the roots of the white)
    rgb = mix(rgb, WHITE, 0.75 * s.on('thigh', 'shin') * ramp(0.0, -0.030, (x - np.sign(x) * 0.040) * np.sign(x)) * ramp(0.18, 0.28, y))
    # the stockings
    sock = np.maximum(s.on('fore') * ramp(0.208, 0.160, y + 1.2 * rag), np.maximum(s.on('wrist', 'paw'), np.maximum(s.on('foot') * 1.0, s.on('hock') * ramp(-0.2, 0.55, s.n[:, 2] + 8 * rag + 1.2 * ramp(0.075, 0.03, y)))))
    sock = np.maximum(sock, 0.85 * s.on('shin') * ramp(0.150, 0.115, y + rag) * ramp(-0.3, 0.4, s.n[:, 2]))
    rgb = mix(rgb, BLACK, 0.96 * np.clip(sock, 0, 1))
    # the brush: red, its long hairs tipped with black, more so below and toward the end; the end white
    tail = s.on('tail1', 'tail2', 'tail3', 'tail4', 'tail5')
    along = ((s.p - ROOT) @ DOWN) / LONG
    rgb = mix(rgb, mix(RED, GOLD, ramp(0.35, 0.7, patch)), tail * 0.7)
    rgb = mix(rgb, BLACK, 0.80 * tail * ramp(0.62, 0.30, fine) * ramp(0.10, 0.45, along))
    rgb = mix(rgb, BLACK, 0.75 * tail * ramp(0.05, 0.0, np.abs(along - 0.20) - 0.02) * ramp(0.3, 0.9, up))
    rgb = mix(rgb, WHITE, tail * ramp(0.80, 0.90, along + 2.2 * rag))
    # the face
    head = s.on('head')
    face = head * ramp(0.404, 0.424, y - 0.27 * (0.36 - z) * 0.0 + 0.30 * (z - 0.30))  # above a line from the lip back to the cheek
    lip = np.clip(head * ramp(0.4185, 0.4110, y + 0.20 * (z - 0.300) + 0.35 * rag) + s.on('jaw'), 0, 1)
    cheek = head * ramp(0.0165, 0.0260, np.abs(x)) * ramp(0.4330, 0.4220, y + 0.5 * rag) * ramp(0.315, 0.292, z)
    rgb = mix(rgb, mix(RED, GOLD, 0.35 * ramp(0.3, 0.7, patch)), head * 0.8)
    rgb = mix(rgb, DEEP, 0.45 * face * ramp(0.20, 0.75, up) * ramp(0.33, 0.29, z))
    rgb = mix(rgb, WHITE, np.clip(np.maximum(lip, cheek), 0, 1))
    for m in (1.0, -1.0):  # the dark mark from the eye down to the lip
        a, b = V(m * 0.0190, 0.4400, 0.3030), V(m * 0.0118, 0.4185, 0.3420)
        t = np.clip(((s.p - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)
        d = np.linalg.norm(s.p - a - t[:, None] * (b - a), axis=1)
        rgb = mix(rgb, (0.20, 0.110, 0.070), 0.72 * head * ramp(0.0085, 0.0030, d))
    # the ears: black behind, pale hair in the hollow and along the rim
    ear = s.plate('ear')
    out, across = s.st[:, 0], np.abs(2 * s.st[:, 1] - 1)
    before = ear * ramp(0.0, 0.35, s.n @ V(0.0, 0.05, 1.0) + 0.3 * np.abs(s.n[:, 0]) * np.sign(s.n[:, 2]))
    rgb = mix(rgb, mix(BLACK, RED, ramp(0.30, 0.05, out)), ear * 1.0)
    rgb = mix(rgb, mix((0.33, 0.235, 0.20), (0.80, 0.73, 0.64), np.maximum(ramp(0.45, 0.95, across), ramp(0.55, 0.15, out)) * ramp(0.25, 0.75, hair(s, 0.0035, 0.05, 23, lie=(0.25, 0.95, 0.0)))), 0.95 * before)
    rgb = mix(rgb, BLACK, 0.8 * ear * ramp(0.90, 0.99, np.maximum(across, out)))
    rgb = coat(rgb, s, hairs)
    rgb = mix(rgb, (0.055, 0.050, 0.052), s.near((0.0, 0.4225, 0.3775), 0.0100, 0.0066))
    rgb = mix(rgb, (0.07, 0.055, 0.05), 0.85 * head * (np.abs(y - 0.4085 - 0.10 * (0.345 - z)) < 0.0013) * ramp(0.285, 0.305, z))  # (its mouth)
    for m in (1.0, -1.0):
        rgb = eye(rgb, s, (m * (EYE[0] + 0.0052), EYE[1] + 0.0004, EYE[2] + 0.0022), EYE_R, iris=(0.56, 0.32, 0.085), lid=(0.07, 0.05, 0.045), pale=(0.70, 0.52, 0.33))
    return rgb


def made():
    return Body(clay(), paint, plates=ears(), step=0.0034, base=18000, page=1024, soft=0.012, rounds=5, smooth=3,
                charts={'neck': 'trunk', 'chest': 'trunk', 'spine': 'trunk', 'hips': 'trunk', 'jaw': 'head', 'wrist?': 'fore?', 'paw?': 'fore?', 'foot?': 'hock?', 'tail1': 'tail', 'tail2': 'tail', 'tail3': 'tail', 'tail4': 'tail', 'tail5': 'tail'},
                boost={'head': 2.0, 'jaw': 1.7})
