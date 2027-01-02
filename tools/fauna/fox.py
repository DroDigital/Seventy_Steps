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
from coded import Body, Clay, Plate, almond, coat, fbm, hair, mix, ramp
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
    for to, r in (((0.0540, 0.4060, 0.2120), 0.0060), ((0.0500, 0.3880, 0.2130), 0.0055), ((0.0370, 0.3740, 0.2200), 0.0055)):  # the cheeks' fur, a fan drawn out to points
        half.cone('head', (0.0190 + 0.10 * to[0], 0.4150, 0.2600), to, 0.0265, r, k=0.016)
    half.ball('head', (0.0105, 0.4050, 0.3250), (0.0088, 0.0092, 0.0175), k=0.006)  # its lips
    half.ball('head', (EYE[0] - 0.0012, EYE[1] - 0.0006, EYE[2] - 0.0020), (0.0076, 0.0076, 0.0084), k=0.002)
    half.cone('head', (0.0130, 0.4470, 0.2760), (0.0290, 0.4415, 0.2720), 0.0066, 0.0052, k=0.006)  # the brow over it
    half.ball('head', (0.0290, 0.4470, 0.2330), (0.0200, 0.0170, 0.0170), k=0.016)
    # the hind leg: a flat broad ham, the gaskin, the sinew standing off it, the long shank
    hip, knee, heel, toe = (V(*J[n]) for n in ('thighL', 'shinL', 'hockL', 'footL'))
    half.cone('thighL', hip + V(0.002, 0.004, 0.004), knee + V(-0.003, 0.004, -0.014), 0.054, 0.034, k=0.024, squash=(0.60, 1.0), across=V(1, 0, 0))
    half.cone('thighL', hip + V(0.002, -0.030, -0.030), knee + V(-0.002, -0.034, -0.044), 0.040, 0.024, k=0.022, squash=(0.60, 1.0), across=V(1, 0, 0))
    half.cone('shinL', knee + V(-0.001, -0.004, -0.006), heel + V(0, 0.006, 0.008), 0.0285, 0.0112, k=0.016, squash=(0.80, 1.0), across=V(1, 0, 0))
    half.cone('shinL', knee + V(0, -0.034, -0.052), heel + V(0, 0.006, -0.005), 0.0130, 0.0066, k=0.010)
    half.ball('hockL', heel + V(0, 0.002, -0.003), (0.0098, 0.0120, 0.0110), k=0.007)
    half.cone('hockL', heel, toe + V(0, 0.010, -0.004), 0.0114, 0.0112, k=0.007, squash=(0.88, 1.0), across=V(1, 0, 0))
    half.ball('footL', toe + V(0, 0.000, 0.004), (0.0165, 0.0135, 0.0215), k=0.008)
    # the fore leg: the blade under the skin, the arm, the elbow, the long thin bone
    sh, el, wr, pw = (V(*J[n]) for n in ('armL', 'foreL', 'wristL', 'pawL'))
    half.cone('chest', (0.030, 0.352, 0.072), sh + V(-0.002, 0.006, -0.002), 0.034, 0.038, k=0.026, squash=(0.55, 1.0), across=V(1, 0, 0))
    half.cone('armL', sh + V(0, 0, -0.004), el + V(-0.002, 0.010, 0.010), 0.0370, 0.0260, k=0.026, squash=(0.66, 1.0), across=V(1, 0, 0))
    half.cone('foreL', el + V(-0.001, 0.004, 0.000), el + V(-0.001, -0.050, 0.004), 0.0208, 0.0140, k=0.018, squash=(0.80, 1.0), across=V(1, 0, 0))
    half.cone('foreL', el + V(-0.001, -0.040, 0.003), wr, 0.0146, 0.0108, k=0.010, squash=(0.86, 1.0), across=V(1, 0, 0))
    half.ball('wristL', wr + V(0, -0.002, 0.001), (0.0122, 0.0155, 0.0128), k=0.010)
    half.cone('wristL', wr, pw + V(0, 0.010, -0.003), 0.0120, 0.0122, k=0.006)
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
    locks(c, ROOT, ROOT + DOWN * LONG, brush, 40, bones, out=1.04, long=0.085, fine=0.021, seed=3, at=(0.10, 0.74))
    for i in range(7):  # its end, drawn together
        turn = i * 0.9
        off = V(np.cos(turn), 0.866 * np.sin(turn), -0.5 * np.sin(turn)) * (0.016 if i else 0.0)
        c.cone('tail5', ROOT + DOWN * LONG * 0.80 + off * 1.6, ROOT + DOWN * LONG * (1.0 + 0.012 * (i % 3)) + off * 0.55, 0.021, 0.0050, k=0.008)
    locks(c, (0, 0.386, 0.196), (0, 0.300, 0.140), 0.056, 30, [(0, 'neck'), (0.55, 'chest')], out=1.03, long=0.050, fine=0.017, seed=8, at=(0.0, 0.8))
    return c


def ears():
    """Two tall triangles, broad at the foot, hollow, black behind: each a little outward, its outer edge the straighter."""
    rows, across = 12, 7
    u = np.linspace(0, 1, rows)
    v = np.linspace(-1, 1, across)
    root, tip = V(0.0275, 0.4430, 0.2340), V(0.0470, 0.5310, 0.2285)
    opens = V(0.34, 0.05, 0.94)
    way = (tip - root) / np.linalg.norm(tip - root)
    opens -= way * (opens @ way)
    opens /= np.linalg.norm(opens)
    side = np.cross(way, opens)
    half = 0.0278 * np.maximum(1 - u ** 1.35, 0.03) ** 0.92 * (0.84 + 0.16 * ramp(0.0, 0.2, u))
    at = root + (tip - root) * u[:, None] + side * (0.0035 * np.sin(np.pi * u))[:, None]
    grid = at[:, None] + side * (half[:, None] * v)[..., None] + opens * ((0.60 + 0.35 * ramp(0.25, 0.0, u))[:, None] * half[:, None] * (v * v - 0.4))[..., None]
    end = ramp(0.40, 0.70, u)
    left = Plate(grid, 0.0060, {'earL': 1 - end, 'earTipL': end}, 'ear')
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
    rgb = mix(rgb, (0.74, 0.58, 0.42), 0.34 * frost)
    rgb = mix(rgb, GREY, 0.45 * s.on('spine') * ramp(0.05, -0.5, up) * ramp(0.4, 0.7, lock))
    # the white: lips, cheeks, throat, breast and belly, with a soft ragged edge
    rag = 0.030 * (lock - 0.5) + 0.020 * (patch - 0.5)
    front = s.on('neck', 'chest') * ramp(-0.02, 0.45, s.n[:, 2] * 0.85 - 0.55 * up + 6.0 * rag - 0.12)
    front = front * ramp(0.050, 0.034, np.abs(x) + 0.4 * rag - 0.010 * ramp(0.32, 0.38, y))
    rgb = mix(rgb, WHITE, np.clip(front, 0, 1))
    rgb = mix(rgb, WHITE, 0.92 * s.on('spine', 'chest', 'hips') * ramp(-0.52, -0.82, up + 3.0 * rag))
    rgb = mix(rgb, (0.30, 0.25, 0.22), 0.13 * s.on('neck', 'chest') * front * ramp(0.50, 0.25, fine))  # (the slate at the roots of the white)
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
    lip = np.clip(head * ramp(0.0030, -0.0030, y - (0.4290 - 0.307 * (z - 0.274)) + 0.0045 + 0.12 * rag) * ramp(0.262, 0.285, z) + s.on('jaw'), 0, 1)
    cheek = head * ramp(0.0165, 0.0260, np.abs(x)) * ramp(0.4300, 0.4190, y + 0.5 * rag) * ramp(0.315, 0.292, z)
    rgb = mix(rgb, mix(RED, GOLD, 0.35 * ramp(0.3, 0.7, patch)), head * 0.8)
    rgb = mix(rgb, DEEP, 0.45 * face * ramp(0.20, 0.75, up) * ramp(0.33, 0.29, z))
    nape = s.on('neck') * np.maximum(s.near((0.046, 0.394, 0.214), 0.040, 0.014), s.near((-0.046, 0.394, 0.214), 0.040, 0.014)) * ramp(0.30, 0.62, lock + 0.25 * (0.40 - y) / 0.03)  # (the cheek's white run out into the red)
    rgb = mix(rgb, WHITE, np.clip(np.maximum(np.maximum(lip, cheek * ramp(0.198, 0.226, z + 0.8 * rag)), 0.9 * nape), 0, 1))
    for m in (1.0, -1.0):  # the dark mark from the eye down to the lip
        a, b = V(m * 0.0195, 0.4300, 0.2890), V(m * 0.0125, 0.4120, 0.3260)
        t = np.clip(((s.p - a) @ (b - a)) / ((b - a) @ (b - a)), 0, 1)
        d = np.linalg.norm(s.p - a - t[:, None] * (b - a), axis=1)
        rgb = mix(rgb, (0.20, 0.110, 0.070), 0.72 * head * ramp(0.0080, 0.0025, d))
    # the ears: black behind, pale hair in the hollow and along the rim
    ear = s.plate('ear')
    out, across = s.st[:, 0], np.abs(2 * s.st[:, 1] - 1)
    before = ear * ramp(0.0, 0.35, s.n @ V(0.0, 0.05, 1.0) + 0.3 * np.abs(s.n[:, 0]) * np.sign(s.n[:, 2]))
    rgb = mix(rgb, mix(BLACK, RED, ramp(0.30, 0.05, out)), ear * 1.0)
    inward = ramp(0.62, 0.98, np.where(x > 0, 1 - s.st[:, 1], s.st[:, 1]))  # the rim nearer the brow, where the long pale hairs grow over the hollow
    tuft = np.maximum(0.95 * inward * ramp(0.95, 0.45, out), 0.75 * ramp(0.42, 0.08, out)) * (0.62 + 0.38 * s.ao)
    rgb = mix(rgb, mix((0.20, 0.145, 0.125), (0.80, 0.735, 0.645), np.clip(tuft, 0, 1)), 0.96 * before)
    rgb = mix(rgb, BLACK, 0.85 * ear * ramp(0.90, 0.99, np.maximum(across, out)))
    rgb = coat(rgb, s, np.where(ear, 0.6, hairs))
    rgb = mix(rgb, (0.050, 0.045, 0.048), np.maximum(s.near((0.0, 0.4150, 0.3560), 0.0098, 0.0078), head * ramp(0.0022, 0.0008, np.abs(x)) * (z > 0.345) * (y < 0.413)))
    lips = np.abs(y - 0.4025 + 0.10 * (z - 0.300)) < 0.0011
    rgb = mix(rgb, (0.07, 0.055, 0.05), 0.80 * np.maximum(head, s.on('jaw')) * lips * ramp(0.292, 0.308, z) * (np.abs(x) > 0.0035))  # (its mouth)
    for m in (1.0, -1.0):
        rgb = almond(rgb, s, (m * (EYE[0] + 0.0052), EYE[1], EYE[2] + 0.0022), (-m * 0.62, -0.42, 0.66), 0.0088, 0.0051, iris=(0.385, 0.215, 0.060), lid=(0.050, 0.038, 0.034), pupil=(0.66, 0.92), rim=0.32, corner=1.5)
    return rgb


def made():
    return Body(clay(), paint, plates=ears(), step=0.0034, base=18000, page=1024, soft=0.012, rounds=5, smooth=3,
                charts={'neck': 'trunk', 'chest': 'trunk', 'spine': 'trunk', 'hips': 'trunk', 'jaw': 'head', 'wrist?': 'fore?', 'paw?': 'fore?', 'foot?': 'hock?', 'tail1': 'tail', 'tail2': 'tail', 'tail3': 'tail', 'tail4': 'tail', 'tail5': 'tail'},
                boost={'head': 2.0, 'jaw': 1.7})


# ---- what it does ----

def brush_(s, aside, up, sway=0.0, f=0.0, period=90.0, lag=0.55):
    """Its brush laid: `aside` and `up` for each of its pieces, degrees in the world, a slow swing going down it."""
    for i in range(5):
        s.add(f'way{i + 1}', (aside[i] + sway * (0.35 + 0.22 * i) * np.sin(TAU * f / period - lag * i), up[i], 0.0))
    return s


HANGS = ((0, 0, 0, 0, 0), (-40, -52, -54, -44, -30))


STANDS = (('pawL', 0.020), ('pawR', -0.017), ('footL', -0.032), ('footR', 0.019))  # no two of its feet side by side: as it came to stand


def stands(f, n, hang=HANGS, sway=5.0, deep=1.0):
    u = f / n
    s = Stance()
    breath(s, f, n, round(n / 75), deep)
    brush_(s, [3 * wander(u, 0.2 + i * 0.1) for i in range(5)] if hang is HANGS else hang[0], hang[1], sway, f, n / round(n / 130))
    s.add('at', (0.0022 * wander(u, 0.6), 0.0, 0.0016 * wander(u, 1.1)))
    for foot, z in STANDS:
        s.add(foot, (0.0, 0.0, z))
    return s


def turn_to(s, at, before):
    """The head brought round to where it looks, the neck ahead of it and the shoulders a little."""
    s.add('look', at)
    s.add('neck', (-0.15 * before[1], 0.42 * before[0], 0.0)).add('chest', (0.0, 0.10 * before[0], 0.0))


LOOK = 660
GLIMPSES = [(0, (10, 2, 0)), (70, (42, 0, 2)), (172, (48, -3, -3)), (262, (-8, 4, 0)), (330, (-46, 1, -2)), (452, (-40, -5, 4)), (540, (6, 3, 0))]


def look(f):
    """Stopped in its tracks, a fore paw hung in the air: it looks one way, and the other."""
    s = stands(f, LOOK)
    at, before = looks(f, LOOK, GLIMPSES, 11), looks(f + 3, LOOK, GLIMPSES, 20)
    turn_to(s, at, before)
    s.add('neck', (-10.0, 0, 0)).add('at', (-0.006, -0.003, -0.004)).add('chest', (-1.5, 0, -2.0))
    up = 1 - 0.0 * f
    k = 0.5 + 0.5 * wander(f / LOOK, 0.9, ((2, 1.0), (5, 0.4)))
    s.add('pawR', (0.006, 0.062 + 0.008 * k, 0.018 + 0.004 * k), up).add('rollpawR', (58.0 + 6 * k, 0, 0), up).add('heelpawR', (64.0 + 5 * k, 0, 0), up)
    s.add('ears', (4.0, 6.0, 0.0))
    for when, ear, far in ((60, 'L', 0.9), (150, 'R', 0.7), (255, 'R', 1.0), (322, 'R', 0.6), (410, 'L', 0.8), (530, 'L', 1.0), (600, 'R', 0.5)):
        flick(s, f, when, ear, far)
    return s


STAND = 720
ABOUT = [(0, (4, 6, 0)), (96, (-28, 8, 0)), (190, (-20, 20, 3)), (330, (22, 4, 0)), (470, (34, -2, -3)), (610, (0, 14, 0))]


def stand(f):
    """On its four feet, its nose at work: the air read, the ground read."""
    s = stands(f, STAND)
    at, before = looks(f, STAND, ABOUT, 16), looks(f + 4, STAND, ABOUT, 26)
    turn_to(s, at, before)
    s.add('neck', (4.0 + 0.5 * before[1], 0, 0))
    sniff = held(f, 200, 318, 14, 14) + held(f, 620, 700, 14, 12)
    s.add('nod', (1.3 * np.sin(TAU * f / 9.0), 0, 0), sniff).add('neck', (16.0, 0, 0), sniff)
    for when, ear, far in ((84, 'R', 0.9), (230, 'L', 0.6), (322, 'L', 1.0), (462, 'L', 0.7), (560, 'R', 1.0)):
        flick(s, f, when, ear, far)
    k = small.swing((f - 400) / 26.0)  # (the weight let over)
    s.add('footR', (0.0, 0.016, 0.006), k).add('heelfootR', (16.0, 0, 0), k).add('at', (0.008, -0.002, 0.0), small.swing((f - 390) / 44.0))
    return s


LISTEN = 300
TILTS = [(0, (0, 30, 12)), (48, (14, 32, -14)), (96, (10, 34, 16)), (164, (-12, 33, -10)), (214, (-6, 36, 15)), (262, (0, 32, -6))]


def listen(f):
    """Its head low and on one side and then the other, both ears down at the grass, and nothing else of it moving: it has something there."""
    s = stands(f, LISTEN, ((0, 2, 3, 2, 0), (-22, -24, -20, -12, -4)), 2.0, 0.5)
    at, before = looks(f, LISTEN, TILTS, 6), looks(f + 2, LISTEN, TILTS, 12)
    turn_to(s, at, before)
    s.add('neck', (38.0, 0, 0)).add('chest', (5.0, 0, 0)).add('at', (0.0, -0.014, -0.010)).add('hips', (2.0, 0, 0))
    s.add('ears', (26.0, -6.0, 0.0)).add('tips', (4.0, 0, 0))
    k = held(f, 120, 236, 12, 16)  # (a paw put up, and not put down)
    s.add('pawL', (-0.003, 0.036, 0.022), k).add('rollpawL', (34.0, 0, 0), k).add('heelpawL', (36.0, 0, 0), k)
    return s


POUNCE, GATHER, OFF, DOWN_ = 200, 34, 44, 74  # frames: it is gathered, it leaves the ground, it comes down
LEAP_LONG, LEAP_HIGH = 1.05, 0.33


def pounce(f):
    """Drawn together, its nose up; then off its hind feet in a high arc and down on both fore paws, its nose between them. Nothing. It looks about, and shakes."""
    s = Stance()
    breath(s, f, POUNCE, 4, 0.8)
    draw = float(ramp(0, GATHER * 0.8, f) * ramp(OFF, GATHER, f))
    push = float(ramp(GATHER - 2, OFF, f) * ramp(OFF + 14, OFF, f))
    t = np.clip((f - OFF) / (DOWN_ - OFF), 0.0, 1.0)
    air = OFF < f < DOWN_
    rise = LEAP_HIGH * 4 * t * (1 - t)
    dive = float(ramp(0.25, 0.95, t))
    pin = held(f, DOWN_ - 2, 128, 4, 22)
    over = dive * (1 - float(ramp(DOWN_ + 1, DOWN_ + 15, f)))  # it stands on its hands, its hind end still coming down
    s.add('at', (0.0, rise + push * 0.03 * (1 - t) - 0.055 * draw, -0.035 * draw + 0.030 * push))
    wag = draw * np.sin(TAU * f / 9.0) * ramp(10, 22, f)
    s.add('hips', (6.0 * draw - 30.0 * push - 16.0 * float(small.swing(t * 1.1)) + 44.0 * over + 9.0 * pin, 2.5 * wag, 0.0))
    s.add('spine', (-5.0 * draw + 10.0 * small.swing(t) + 6.0 * pin, 0, 0)).add('chest', (-4.0 * draw - 6.0 * push + 8.0 * dive * (1 - 0.5 * pin), 0, 0))
    s.add('at', (0.0, -0.040 * pin + 0.175 * over, 0.012 * pin + 0.030 * over))
    s.add('neck', (-16.0 * draw - 14.0 * over + 42.0 * pin * (1 - over), 0, 0)).add('chest', (11.0 * pin * (1 - over), 0, 0)).add('at', (0, -0.012 * pin * (1 - over), 0))
    after = ramp(124, 150, f)
    s.add('look', (18.0 * ramp(150, 162, f) * ramp(200, 184, f), 28.0 * draw - 10.0 * push + 60.0 * dive * (1 - after) + 8.0 * after, 0.0))
    s.add('nod', (3.0 * np.sin(TAU * f / 7.0), 5.0 * np.sin(TAU * f / 19.0), 0.0), pin)
    s.add('jaw', (9.0 * abs(np.sin(TAU * f / 14.0)), 0, 0), pin * ramp(DOWN_ + 4, DOWN_ + 10, f))
    s.add('ears', (22.0 * draw - 34.0 * ramp(0, 0.3, t) * (1 - ramp(DOWN_, DOWN_ + 10, f)) + 8.0 * after, 0, 0))
    for side, m in (('L', 1.0), ('R', -1.0)):
        late = 0.0 if m > 0 else 1.5
        # the fore paws: drawn up as it goes, put out together before it, and down
        lift = float(ramp(GATHER - 2, OFF + 2, f - late)) * (1 - float(ramp(DOWN_ - 1, DOWN_, f)))
        y = lift * (rise + 0.075 - 0.060 * dive) if f < DOWN_ else 0.0
        s.add('paw' + side, (-0.016 * m * dive * (1 - after), max(0.0, y), 0.055 * dive * (1 - after) + 0.030 * lift * (1 - dive)))
        s.add('rollpaw' + side, (60.0 * lift * (1 - dive) - 8.0 * dive * lift, 0, 0)).add('heelpaw' + side, (52.0 * lift * (1 - dive), 0, 0))
        # the hind feet: left behind, then drawn up under it and down after the fore
        left = float(ramp(OFF - 1, OFF + 3, f - late)) * (1 - float(ramp(DOWN_ + 5, DOWN_ + 10 + 2 * late, f)))
        swing = float(ramp(0.15, 1.0, (f - OFF) / (DOWN_ + 8 - OFF)))
        high = left * (rise * (1 - 0.1 * (1 - swing)) + 0.150 * over + 0.05 * np.sin(np.pi * np.clip((f - OFF) / (DOWN_ + 9 - OFF), 0, 1)))
        s.add('foot' + side, (0.0, high, left * (-0.115 * (1 - swing) + 0.050 * swing) + 0.050 * pin * (1 - left) * ramp(DOWN_ + 8, DOWN_ + 12, f)))
        s.add('heelfoot' + side, (46.0 * max(push, left * (1 - swing)) + 20.0 * left * swing, 0, 0)).add('rollfoot' + side, (30.0 * left * (1 - 0.6 * swing), 0, 0))
    up = [-20.0 * (1 - draw) - 8.0 * draw, -22.0, -16.0, -8.0, 0.0]
    fling = small.swing(t * 0.95) * 46.0 + 30.0 * dive * (1 - ramp(DOWN_ + 2, DOWN_ + 30, f)) + 16.0 * pin
    brush_(s, [7.0 * wag * (0.4 + 0.3 * i) for i in range(5)], [a + fling * (1 - 0.13 * i) - 24.0 * push * (0.3 + 0.2 * i) for i, a in enumerate(up)])
    shake(s, f, 164, 0.9)
    flick(s, f, 142, 'L', 0.9)
    return s


SIT = 900
SAT = ((16, 62, 104, 138, 160), (-10, -3, -1, -1, 3))  # the brush brought round on the ground about its feet
SEEN = [(0, (0, 4, 0)), (80, (34, 2, 0)), (196, (22, 8, 4)), (300, (-30, 0, 0)), (420, (-38, 6, -4)), (500, (0, 20, 0)), (640, (10, -12, 6)), (742, (-12, 3, 0)), (850, (0, 4, 0))]


def seated(s, k=1.0, feet=None):
    """Sat down: the rump on the ground, the fore legs straight, the hind feet flat under it (each come as far as `feet` has it, if they are not there yet)."""
    come = dict(zip('LR', feet or (k, k)))
    s.add('at', (0.0, -0.218, 0.040), k).add('hips', (-43.0, 0, 0), k).add('spine', (-3.0, 0, 0), k).add('chest', (10.0, 0, 0), k).add('neck', (12.0, 0, 0), k)
    for side, m in (('L', 1.0), ('R', -1.0)):
        c = come[side]
        s.add('foot' + side, (0.026 * m, 0.000, 0.176), c).add('heelfoot' + side, (-50.0, 0, 0), c).add('rollfoot' + side, (0.0, 14.0, 0.0), c)
        s.add('paw' + side, (-0.018 * m, 0.0, 0.002), k)
    return s


def sit(f):
    """Sitting with its brush about its feet: it looks over what there is to be looked over, and yawns."""
    u = f / SIT
    s = seated(Stance())
    breath(s, f, SIT, 12, 1.3)
    tip = 10.0 * (beat(f, 250, 46) + beat(f, 610, 40)) + 4.0 * wander(u, 0.4)
    brush_(s, [a + (0, 0, 0.2, 0.6, 1.0)[i] * tip for i, a in enumerate(SAT[0])], [a + (0, 0, 0, 2, 9)[i] * 0.1 * max(0.0, tip) for i, a in enumerate(SAT[1])])
    at, before = looks(f, SIT, SEEN, 13), looks(f + 3, SIT, SEEN, 24)
    turn_to(s, at, before)
    yawn = held(f, 520, 556, 18, 20)
    s.add('look', (0, -26.0, 5.0), yawn).add('jaw', (36.0, 0, 0), yawn).add('ears', (-34.0, 8.0, 0), yawn).add('neck', (-10.0, 0, 0), yawn).add('chest', (-4.0, 0, 0), yawn)
    lick = held(f, 580, 604, 6, 8)
    s.add('jaw', (6.0 * abs(np.sin(TAU * f / 16.0)), 0, 0), lick)
    for when, ear, far in ((70, 'L', 1.0), (150, 'R', 0.7), (290, 'R', 1.0), (380, 'L', 0.6), (436, 'L', 0.9), (632, 'R', 0.7), (700, 'L', 1.0), (835, 'R', 0.8)):
        flick(s, f, when, ear, far)
    k = small.swing((f - 455) / 24.0)
    s.add('pawL', (0.0, 0.014, 0.006), k).add('at', (-0.004, 0, 0), small.swing((f - 447) / 40.0))
    return s


DOWN_TO_SIT, UP_AGAIN = 48, 36


def sits_down(f):
    """Down on its haunches: a hind foot drawn up under it and then the other, the rump let down between them, the brush brought round last of all."""
    u = f / DOWN_TO_SIT
    return _between(u, ramp(0.10, 0.86, u), (ramp(0.02, 0.42, u), ramp(0.30, 0.70, u)), ramp(0.34, 1.0, u), ramp(0.04, 0.56, u))


def gets_up(f):
    """...and up off them, its weight thrown forward first."""
    u = f / UP_AGAIN
    return _between(u, ramp(0.80, 0.04, u), (ramp(0.74, 0.30, u), ramp(1.0, 0.56, u)), ramp(0.90, 0.10, u), ramp(0.96, 0.40, u))


def _between(u, k, feet, round_, flat):
    """Partly sat: the rump as far down as `k`, each hind foot as far under it, the brush as far round, and as far up off what it would lie in."""
    s = seated(Stance(), float(k), tuple(float(c) for c in feet))
    for side, c in zip('LR', feet):
        s.add('foot' + side, (0.0, 0.030 * np.sin(np.pi * c), 0.0))
    lean = float(np.sin(np.pi * k))
    s.add('at', (0.0, 0.0, 0.016), lean).add('neck', (9.0, 0, 0), lean).add('ears', (-10.0, 0, 0), lean)
    return brush_(s, [a + (b - a) * float(round_) for a, b in zip(HANGS[0], SAT[0])], [a + (b - a) * float(flat) for a, b in zip(HANGS[1], SAT[1])])


SCRATCH = 360


def scratch(f):
    """Sat askew, its head let down to one side, and a hind foot going at the back of its ear: a burst, a stop to think, and another."""
    s = seated(Stance())
    breath(s, f, SCRATCH, 5, 1.3)
    on = held(f, 24, 140, 16, 10) + held(f, 196, 286, 12, 14)
    rest = held(f, 20, 300, 20, 24)
    a = np.sin(TAU * f / 7.5)
    s.add('hips', (4.0, 0.0, -13.0), rest).add('spine', (0.0, 5.0, -6.0), rest).add('chest', (6.0, 8.0, 0.0), rest).add('at', (-0.016, 0.004, 0.0), rest)
    s.add('neck', (10.0, 10.0, -8.0), rest).add('look', (34.0, 14.0, -40.0), rest).add('nod', (1.5 * a, 1.5 * a, 3.5 * a), on)
    s.add('footL', (0.026 + 0.004 * a, 0.255 + 0.016 * a, 0.060 + 0.012 * a), on).add('footL', (0.03, 0.12, 0.05), max(0.0, rest - on))
    s.add('heelfootL', (70.0 + 10.0 * a, 0, 0), rest).add('rollfootL', (24.0 + 14.0 * a, 20.0, 0), rest)
    s.add('pawL', (0.014, 0, 0.0), rest).add('pawR', (-0.006, 0, 0.0), rest)
    s.add('earL', (-20.0 + 9.0 * a, 0.0, -24.0), on).add('ears', (-16.0, 0, 0), on)
    s.add('jaw', (5.0, 0, 0), on)
    brush_(s, [12, 34, 52, 62, 70], [-8, -3, -1, -1, 4 + 3 * on * np.sin(TAU * f / 15.0)])
    shake(s, f, 308, 1.0)
    return s


# ---- going along ----

def _gait(s, p, f, n, pace, feet, bob, sway, own):
    """The feet of a gait, and what they do to the trunk. `feet`: {foot: (where in the stride it is set down, Step)}; `bob`: (metres, times to the stride, when)."""
    for foot, (at, how) in feet.items():
        side = 1.0 if foot.endswith('L') else -1.0
        ff.step(s, foot, p - at, how, pace, own)
        s.add(foot, (-side * sway[0], 0, 0))  # (one line of prints)
    a = TAU * p
    s.add('at', (sway[1] * np.sin(a), bob[0] * np.cos(bob[1] * a - TAU * bob[2]), 0.0))
    s.add('hips', (0.0, sway[2] * np.sin(a + 0.4), sway[3] * np.cos(a))).add('spine', (0.0, -sway[2] * np.sin(a + 0.2), -0.5 * sway[3] * np.cos(a))).add('chest', (0.0, -0.9 * sway[2] * np.sin(a), -0.8 * sway[3] * np.cos(a)))


def _walk(f, n, strides):
    """At a walk, nosing along: the hind foot, the fore foot after it, the other side."""
    p, u = f / n * strides, f / n
    s = Stance()
    hind, fore = Step(0.62, 0.030, 30, 22, 34, -0.012), Step(0.60, 0.034, 26, 46, 40, 0.014)
    _gait(s, p, f, n, 0.50, {'footL': (0.0, hind), 'pawL': (0.27, fore), 'footR': (0.5, hind), 'pawR': (0.77, fore)}, (0.0035, 2, 0.30), (0.022, 0.006, 4.0, 3.0), 1.0)
    low = 0.5 + 0.5 * wander(u, 0.15, ((1, 1.0), (2, 0.5)))
    s.add('neck', (16.0 + 20.0 * low + 2.0 * np.cos(2 * TAU * p), 9.0 * wander(u, 0.8, ((1, 0.6), (3, 1.0))), 0)).add('look', (16.0 * wander(u, 0.75, ((1, 0.6), (3, 1.0))), 18.0 + 24.0 * low, 3.0 * wander(u, 0.1)))
    s.add('nod', (1.2 * np.sin(TAU * f / 9.0), 0, 0), low)
    brush_(s, [5.0 * np.sin(TAU * (p - 0.06 * i)) * (0.5 + 0.25 * i) for i in range(5)], [-30 + 1.5 * np.cos(2 * TAU * p), -36, -32, -22, -10])
    flick(s, f, round(n * 0.3), 'L', 0.9)
    flick(s, f, round(n * 0.72), 'R', 0.8)
    return s


def _trot(f, n, strides):
    """Its own gait: a trot light as if the ground were hot, the diagonal feet together, each hind one set where the fore one of its side was; the head level, the brush borne out behind."""
    p, u = f / n * strides, f / n
    own = 1 + 0.10 * wander(u, 0.3, ((1, 1.0), (2, 0.8)))
    s = Stance()
    hind, fore = Step(0.40, 0.046, 42, 30, 46, -0.030), Step(0.40, 0.052, 34, 58, 50, 0.030)
    _gait(s, p, f, n, 0.72, {'footL': (0.0, hind), 'pawR': (0.02, fore), 'footR': (0.5, hind), 'pawL': (0.52, fore)}, (0.0085 * own, 2, 0.70), (0.030, 0.003, 4.5, 3.0), own)
    nod = np.cos(2 * TAU * p - 2.6)
    s.add('hips', (-1.2 * nod, 0, 0)).add('spine', (1.6 * np.cos(2 * TAU * p - 1.9), 0, 0)).add('neck', (17.0 + 2.2 * nod, 3.0 * wander(u, 0.5), 0.0)).add('look', (6.0 * wander(u, 0.5), 7.0 + 1.0 * nod + 3.0 * wander(u, 0.9), 0.0))
    s.add('ears', (3.0 * np.cos(2 * TAU * p - 3.4) - 4.0, 0, 0)).add('tips', (-5.0 * np.cos(2 * TAU * p - 4.2), 0, 0))
    flick(s, f, round(n * 0.34), 'R', 0.9)
    flick(s, f, round(n * 0.80), 'L', 0.7)
    wave = [5.0 * np.sin(TAU * (p - 0.05 - 0.085 * i)) * (0.4 + 0.3 * i) for i in range(5)]
    brush_(s, wave, [(-14, -15, -11, -5, 2)[i] + (1.0 + 0.9 * i) * np.cos(2 * TAU * (p - 0.06 * i) - 2.6) for i in range(5)])
    return s


def _run(f, n, strides):
    """Off: a canter with its back in it, hind feet, fore feet, and a moment in the air; ears back, the brush straight out."""
    p, u = f / n * strides, f / n
    own = 1 + 0.10 * wander(u, 0.6, ((1, 1.0), (2, 0.8)))
    s = Stance()
    hind, fore = Step(0.27, 0.075, 50, 40, 52, 0.030), Step(0.26, 0.080, 34, 60, 46, 0.000)
    pace = RUN[2] * RUN[1] / 60
    for foot, at, how in (('footL', 0.0, hind), ('footR', 0.11, hind), ('pawL', 0.43, fore), ('pawR', 0.56, fore)):
        ff.step(s, foot, p - at, how, pace, own)
        s.add(foot, ((-1 if foot.endswith('L') else 1) * 0.022, 0, 0))
    a = TAU * p
    bow = cyc(p, [(0.0, 0.95), (0.16, 0.25), (0.34, -0.85), (0.52, -0.55), (0.72, 0.30), (0.88, 1.0)])  # drawn together as the hind feet come under, let out as they push
    nose = cyc(p, [(0.05, 0.1), (0.30, -1.0), (0.52, 0.2), (0.70, 1.0), (0.90, 0.4)])
    then = cyc(p - 0.04, [(0.0, 0.95), (0.16, 0.25), (0.34, -0.85), (0.52, -0.55), (0.72, 0.30), (0.88, 1.0)])
    s.add('at', (0.0, 0.016 * np.cos(a - TAU * 0.94) - 0.016, 0.012 * bow))
    s.add('hips', (-17.0 * bow + 5.0 * nose + 3.0, 2.0 * np.sin(a), 1.5 * np.cos(a))).add('spine', (17.0 * then, 0, 0)).add('chest', (9.0 * then + 3.0 * nose, -2.0 * np.sin(a), 0))
    s.add('neck', (24.0 - 5.0 * nose - 8.0 * then, 0, 0)).add('look', (3.0 * wander(u, 1.4), 7.0 + 4.0 * nose, 0.0))
    lag = cyc(p - 0.12, [(0.05, 0.1), (0.30, -1.0), (0.52, 0.2), (0.70, 1.0), (0.90, 0.4)])
    s.add('ears', (-30.0 - 6.0 * lag, 4.0, 0)).add('tips', (-9.0 - 7.0 * lag, 0, 0))
    brush_(s, [6.0 * np.sin(TAU * (0.5 * p - 0.07 * i)) * (0.4 + 0.25 * i) for i in range(5)], [(-4, -6, -4, -1, 3)[i] + (3.0 + 2.6 * i) * cyc(p - 0.10 - 0.07 * i, [(0.05, 0.1), (0.30, -1.0), (0.52, 0.2), (0.70, 1.0), (0.90, 0.4)]) for i in range(5)])
    return s


GLANCE = 150


def glance(f):
    """At the corner: it has stopped with its way before it, and looks back over its shoulder to see whether it is come after."""
    s = stands(f, GLANCE, ((4, 7, 8, 6, 2), (-26, -32, -28, -18, -6)), 3.0, 1.5)
    at = looks(f, GLANCE, [(0, (128, -2, 3)), (70, (134, -4, -4)), (112, (126, 0, 2))], 8)
    s.add('look', at).add('hips', (0, 5.0, 0)).add('spine', (0, 13.0, 0)).add('chest', (0, 18.0, 3.0)).add('neck', (-9.0, 52.0, 6.0))
    s.add('at', (0.006, -0.006, 0.0))
    s.add('pawL', (0.004, 0.046, 0.026)).add('rollpawL', (48.0, 0, 0)).add('heelpawL', (50.0, 0, 0))
    s.add('ears', (6.0, 4.0, 0))
    flick(s, f, 56, 'R', 0.8)
    return s


WALK, TROT, RUN = (6, 40, 0.75), (6, 23, 1.88), (4, 18, 5.2)  # strides to the loop, frames to each, metres a second


def clips(sk):
    fr = frame()
    out = []
    for name, n, pose, loop in (('stand', STAND, stand, True), ('look', LOOK, look, True), ('listen', LISTEN, listen, True), ('pounce', POUNCE, pounce, False), ('sit', SIT, sit, True), ('scratch', SCRATCH, scratch, True), ('down', DOWN_TO_SIT, sits_down, False), ('up', UP_AGAIN, gets_up, False),
                                ('glanceL', GLANCE, glance, True), ('glanceR', GLANCE, lambda f: ff.mirrored(glance(f)), True)):
        out.append(small.solved(sk, name, n, lambda f, pose=pose: fr.posed(pose(f)), loop=loop))
    for name, (strides, frames, speed), pose in (('walk', WALK, _walk), ('trot', TROT, _trot), ('run', RUN, _run)):
        n = strides * frames
        out.append(small.solved(sk, name, n, lambda f, pose=pose, n=n, strides=strides: fr.posed(pose(f, n, strides)), loop=True, stride=round(speed * n / 60, 4)))
    return out


ASIDE, OVER, AHEAD, BEHIND = (-1.45, 0.08), (-0.7, 0.55), (-0.45, 0.12), (2.5, 0.30)


def kind(name):
    row = lambda clip, n, eye: [(clip, round(n * k / 10), eye) for k in range(10)]  # noqa: E731
    sheet = [('stand', 0, ASIDE), ('stand', 250, AHEAD), ('look', 100, ASIDE), ('look', 380, AHEAD), ('stand', 0, BEHIND), ('listen', 20, ASIDE), ('listen', 120, AHEAD), ('sit', 0, ASIDE), ('sit', 110, AHEAD), ('sit', 540, AHEAD),
             ('scratch', 90, (1.2, 0.1)), ('scratch', 93, AHEAD), ('glanceL', 20, ASIDE), ('glanceR', 20, AHEAD), ('glanceL', 20, BEHIND),
             *row('trot', TROT[1], ASIDE), *row('run', RUN[1], ASIDE), *row('walk', WALK[1], ASIDE), ('trot', 4, (0.0, 0.05)), ('trot', 9, BEHIND), ('run', 2, AHEAD), ('run', 9, AHEAD), ('walk', 12, AHEAD),
             *[('down', f, ASIDE) for f in range(0, 49, 8)], *[('up', f, ASIDE) for f in range(0, 37, 9)],
             *[('pounce', f, ASIDE) for f in (20, 32, 40, 46, 54, 62, 70, 74, 80, 95, 120, 140, 156, 170, 196)]]
    return Kind(size=1.0, placed=None, skeleton=lambda: frame().sk, weights=None, clips=clips, sheet=sheet, limits=(8200, 2800, 900), made=made,
                anchors={'eyeL': ('head', EYE), 'eyeR': ('head', (-EYE[0], *EYE[1:]))})
