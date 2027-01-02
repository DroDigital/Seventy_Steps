"""
The night-herons of Innsmouth's marsh (docs/FAUNA_REALMS.md): "Against a pink sky where the herons hover" (Fungi from Yuggoth, "The Port") and "wide salt marshes,
desolate and unpeopled" ("The Shadow over Innsmouth"). The black-crowned night-heron, `heron_perch` as it stands and `heron_fly` as it rows away. Made in code (fowl.py).

Its measures, in life: 62 cm from bill to tail, 115 cm from tip to tip, 45 cm tall as it hunches and 60 as it stretches; a bill of 7.5 cm, as deep as a finger; the
leg under the ankle as long as the bill, and short for a heron's. Here 1.3 times that, as the gull beside it is. A thick body, a head too great for it, and no neck at all until it
has need of one: then it is as long as the body. Cap and mantle black with a gloss of green, the wings and the tail the grey of the mud's light, all below white, and two
or three white plumes as thin as wire behind the head.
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
from small import TAU, beat, held, looks, rung, wander

NECK = ('neck1', 'neck2', 'neck3', 'neck')
J = {
    'body': (0.0, 0.285, -0.050), 'chest': (0.0, 0.352, 0.018), 'breast': (0.0, 0.345, 0.075), 'mantle': (0.0, 0.432, 0.004),
    'neck1': (0.0, 0.392, 0.062), 'neck2': (0.0, 0.420, 0.132), 'neck3': (0.0, 0.492, 0.156), 'neck': (0.0, 0.565, 0.137), 'head': (0.0, 0.628, 0.146), 'jaw': (0.0, 0.630, 0.196),
    'tail1': (0.0, 0.232, -0.148), 'plume1': (0.0, 0.672, 0.126), 'plume2': (0.0, 0.612, 0.058),
    'wingL': (0.066, 0.418, 0.045), 'quillL': (0.060, 0.322, -0.080),
    'legL': (0.046, 0.234, 0.026), 'shankL': (0.046, 0.128, -0.022), 'footL': (0.046, 0.017, 0.012),
}
BIRD = Fowl(J, NECK, plume=('plume1', 'plume2'), turns=(0.04, 0.12, 0.34, 0.62))
EYE = (0.0268, 0.6525, 0.2000)
EYE_R = 0.0092

# How steeply each piece of its neck rises:
HUNCH, SHORT = (46.0, 84.0, 96.0, 54.0), 0.34  # drawn into its shoulders: no more than a thick throat is to be seen of it
WATCH = (-16.0, 42.0, 142.0, 14.0)  # over the water, all of it folded like a spring and the head low before it
WADE = (8.0, 72.0, 128.0, 48.0)
TALL = (52.0, 84.0, 98.0, 84.0)
STRIKE = (-24.0, -40.0, -48.0, -50.0)
GULP = (48.0, 74.0, 70.0, 62.0)

CAP, GREY, PALE, WHITE = (0.085, 0.105, 0.105), (0.435, 0.455, 0.475), (0.66, 0.665, 0.655), (0.845, 0.835, 0.80)
HORN, LEGS = (0.075, 0.078, 0.075), (0.60, 0.53, 0.27)


def v(*p):
    return np.array(p, float)


def head(c, at, tip=True):
    """A great flat-browed head, a bill like a pickaxe: the same on both its bodies. `at` moves it there."""
    o = np.asarray(at, float)
    c.ball('head', o + (0, 0.646, 0.178), (0.0325, 0.0325, 0.0450), k=0.014)
    c.ball('head', o + (0, 0.658, 0.152), (0.0300, 0.0265, 0.0400), k=0.014)
    c.cone('head', o + (0, 0.645, 0.192), o + (0, 0.637, 0.226), 0.0285, 0.0170, k=0.014, squash=(0.90, 1.0))
    c.cone('head', o + (0, 0.6385, 0.220), o + (0, 0.6285, 0.278), 0.0164, 0.0108, k=0.006, squash=(0.80, 1.0))
    c.cone('head', o + (0, 0.6285, 0.278), o + (0, 0.6130, 0.320), 0.0108, 0.0052, k=0.004, squash=(0.90, 1.0))
    c.cone('jaw', o + (0, 0.6245, 0.214), o + (0, 0.6155, 0.276), 0.0120, 0.0078, k=0.004, squash=(0.84, 1.0))
    c.cone('jaw', o + (0, 0.6155, 0.276), o + (0, 0.6095, 0.308), 0.0078, 0.0046, k=0.004, squash=(0.90, 1.0))
    c.ball('jaw', o + (0, 0.621, 0.196), (0.0200, 0.0170, 0.0270), k=0.014)
    for m in (1, -1):
        c.ball('head', o + (m * EYE[0] * 0.93, EYE[1], EYE[2]), (0.0085, 0.0098, 0.0100), k=0.003)


def foot(half, at, bone='footL', open_=1.0):
    """Long thin toes, three before and one behind."""
    a = np.asarray(at, float)
    half.ball(bone, a + (0, -0.002, 0), 0.0088, k=0.004)
    for out, long in ((-0.42, 0.072), (0.02, 0.082), (0.46, 0.070)):
        w = np.array([np.sin(out * open_), 0.0, np.cos(out * open_)])
        mid, end = a + w * long * 0.55 + (0, -0.0075, 0), a + w * long + (0, -0.0120, 0)
        half.cone(bone, a + (0, -0.003, 0), mid, 0.0058, 0.0050, k=0.003)
        half.cone(bone, mid, end, 0.0050, 0.0030, k=0.002)
    half.cone(bone, a + (0, -0.004, 0), a + (0.006, -0.0115, -0.042), 0.0055, 0.0030, k=0.003)


def standing():
    c = Clay()
    c.cone('body', (0, 0.262, -0.105), (0, 0.314, -0.020), 0.070, 0.094, k=0.03, squash=(0.96, 1.0))
    c.cone('chest', (0, 0.318, -0.016), (0, 0.386, 0.036), 0.095, 0.085, k=0.03, squash=(0.98, 1.0))
    c.ball('chest', (0, 0.402, 0.052), (0.056, 0.060, 0.058), k=0.03)  # what its neck folds against
    c.ball('breast', (0, 0.332, 0.062), (0.070, 0.086, 0.063), k=0.03)
    c.ball('mantle', (0, 0.436, 0.000), (0.070, 0.050, 0.086), rot=small_turn(38), k=0.03)  # heaped at the shoulders
    c.cone('body', (0, 0.258, -0.110), (0, 0.208, -0.185), 0.050, 0.018, k=0.03, squash=(1.1, 0.75))
    pts = [v(*J[n]) for n in (*NECK, 'head')]
    for n, a, b, ra, rb in zip(NECK, pts, pts[1:], (0.060, 0.050, 0.045, 0.041), (0.050, 0.045, 0.041, 0.036)):
        c.cone(n, a, b, ra, rb, k=0.022, squash=(0.88, 1.0))
    head(c, (0, 0, 0))
    half = Clay()
    knee, hock, ankle = v(*J['legL']), v(*J['shankL']), v(*J['footL'])
    half.cone('legL', knee + v(-0.006, 0.006, -0.008), knee + 0.50 * (hock - knee), 0.034, 0.0135, k=0.024)
    half.cone('legL', knee + 0.45 * (hock - knee), hock, 0.0098, 0.0080, k=0.008)
    half.ball('shankL', hock, 0.0098, k=0.005)
    half.cone('shankL', hock, ankle, 0.0076, 0.0076, k=0.003)
    foot(half, ankle)
    # the folded wing: a shell over the flank, from the shoulder to the ends of its quills
    sh, q = v(*J['wingL']), v(*J['quillL'])
    half.cone('wingL', sh + v(0.004, -0.030, -0.012), q + v(0.008, 0.0, 0.0), 0.068, 0.066, k=0.010, squash=(0.42, 1.0), across=v(1, 0, 0))
    half.cone('quillL', q + v(0.008, 0.0, 0.0), v(0.034, 0.226, -0.176), 0.064, 0.026, k=0.014, squash=(0.42, 1.0), across=v(1, 0, 0))
    return c.extend(half).extend(half.mirrored())


# The folded wing's edge, from the side (z, y): up its front from the breast's feathers over it, along its foot, and back along the top.
WING = ((0.062, 0.440), (0.086, 0.400), (0.074, 0.350), (0.036, 0.305), (-0.020, 0.262), (-0.085, 0.226), (-0.140, 0.202), (-0.200, 0.170), (-0.215, 0.200), (-0.160, 0.290), (-0.090, 0.372), (-0.030, 0.436), (0.020, 0.462))


def on_wing(s):
    """0..1: how much of the folded wing each texel is: its foot sharp, its front lost under the feathers of the breast."""
    soft = 0.004 + 0.014 * ramp(0.02, 0.07, s.p[:, 2])
    return ramp(-1, 1, small.within(WING, s.p[:, [2, 1]]) / soft) * ramp(0.040, 0.055, np.abs(s.p[:, 0]) + 0.30 * np.clip(-0.10 - s.p[:, 2], 0, 1)) * (s.mark == 0) * (1 - s.on('foot', 'shank', 'neck2', 'neck3', 'neck', 'head', 'jaw'))


def small_turn(degrees):
    """An ellipsoid's axes, pitched up before by so much."""
    a = np.radians(degrees)
    return np.array([[1, 0, 0], [0, np.cos(a), np.sin(a)], [0, -np.sin(a), np.cos(a)]])


def plumes(at=(0, 0, 0), to=((0.011, 0.452, -0.052), (-0.010, 0.470, -0.040), (0.002, 0.520, -0.010)), mid=0.5):
    """Two long and one shorter: as thin as wire, and white."""
    out = []
    for k, tip in enumerate(to):
        rows = np.linspace(0, 1, 13)
        far = ramp(0.28, 0.60, rows)
        out.append(Plate(leaf(v(0.002 * (1 - k), 0.676, 0.128) + at, v(*tip) + at, 0.0190 if k < 2 else 0.015, (0.0, 0.6, -0.8), bend=(0.002 * (1 - k), 0.012, -0.030), cup=0.3, most=0.3, blunt=0.2, foot=0.6, rows=13, across=3),
                         0.0042, {'plume1': 1 - far, 'plume2': far}, 'plume'))
    return out


def folded():
    """What sticks out of the folded wing: the ends of its long feathers over the tail; and the tail."""
    one = lambda n: {n: np.ones(11)}  # noqa: E731
    out = []
    for k, (a, b, wide) in enumerate((((0.050, 0.292, -0.098), (0.014, 0.172, -0.226), 0.052), ((0.056, 0.318, -0.084), (0.022, 0.190, -0.206), 0.058), ((0.060, 0.338, -0.068), (0.032, 0.212, -0.184), 0.060))):
        p = Plate(leaf(a, b, wide, (0.9, 0.35, -0.1), cup=-0.30, most=0.35, blunt=0.6, foot=0.75), 0.005, one('quillL'), f'quill{k}')
        out += [p, p.mirrored()]
    for x, far in ((0.0, 0.0), (0.017, 0.5), (-0.017, 0.5), (0.030, 1.0), (-0.030, 1.0)):
        out.append(Plate(leaf((x * 0.5, 0.236 - 0.003 * far, -0.140), (x * 1.15, 0.142 + 0.006 * far, -0.246), 0.034, (0, 0.8, -0.6), cup=-0.2, most=0.7, blunt=0.9, foot=0.7), 0.005, one('tail1'), 'tail'))
    return out


def face(rgb, s, hairs, o):
    """The cap down to the eye and over the nape, a white brow, white cheeks; the bill black, its gape a dark line."""
    x, y, z = (s.p - o).T
    on = s.on('head', 'jaw', 'neck') * 1.0
    ahead = z - 0.196
    low = 0.6555 + 0.10 * np.clip(0.196 - z, 0.0, 0.10) * -1.0 + 0.10 * np.clip(ahead, 0, 1)  # (the line of the cap: through the eye's top, and down behind it)
    cap = on * ramp(-0.003, 0.004, y - low) * ramp(0.095, 0.120, z)
    brow = on * ramp(0.205, 0.216, z) * ramp(0.2315, 0.2255, z)
    rgb = mix(rgb, CAP, cap * (1 - 0.85 * brow * ramp(0.659, 0.650, y)))
    horn = ramp(0.2235, 0.2290, z) * s.on('head', 'jaw')
    lore = s.on('head') * s.near((0.018 * 1.0, 0.643, 0.219), 0.014, 0.006) + s.on('head') * s.near((-0.018, 0.643, 0.219), 0.014, 0.006) if not np.any(o) else 0.0 * y
    rgb = mix(rgb, (0.34, 0.37, 0.31), np.clip(0.8 * lore, 0, 1))
    rgb = mix(rgb, mix(np.array(HORN), (0.21, 0.22, 0.18), s.on('jaw') * ramp(0.285, 0.235, z)), horn)
    gape = horn * ramp(0.0028, 0.0008, np.abs(y - (0.6265 - 0.16 * (z - 0.222) - 1.1 * np.clip(z - 0.262, 0, 1) ** 2)))
    return mix(rgb, (0.03, 0.03, 0.03), 0.8 * gape)


def skins(s, o=(0.0, 0.0, 0.0)):
    """What both bodies share: white below, grey at the sides and the hind neck; the black of cap and mantle is laid by each."""
    hairs = np.clip(0.6 * hair(s, 0.0045, 0.022, 3) + 0.4 * hair(s, 0.011, 0.040, 9, ruffle=0.8), 0, 1)
    worn = fbm(s.p / 0.05, 4)
    white = mix(np.array(WHITE), (0.74, 0.735, 0.71), ramp(0.45, 0.75, worn))
    grey = mix(np.array(GREY), PALE, 0.45 * ramp(0.4, 0.7, worn))
    return hairs, worn, white, grey


def paint(s):
    x, y, z = s.p.T
    hairs, worn, white, grey = skins(s)
    up = s.n[:, 1]
    rgb = white.copy()
    neck = s.on(*NECK) * 1.0
    rgb = mix(rgb, grey, 0.75 * neck * ramp(-0.05, -0.65, s.n[:, 2] - 0.2 * up))  # the hind neck
    rgb = mix(rgb, grey, 0.4 * s.on('chest') * ramp(0.2, 0.8, np.abs(s.n[:, 0])) * ramp(0.10, 0.02, z))
    # all that is behind the wing's front and over its foot is grey, and the black lies on that
    foot_ = np.interp(z, [-0.215, -0.140, -0.085, -0.020, 0.036, 0.074], [0.165, 0.202, 0.226, 0.262, 0.305, 0.350])
    over = s.on('chest', 'mantle', 'body', 'wing', 'quill') * ramp(-0.004, 0.006, y - foot_) * ramp(0.072, 0.052, z - 0.25 * np.clip(y - 0.40, 0, 1))
    rgb = mix(rgb, grey, over)
    # the mantle: from the nape over the back, and hanging over the top of the wings
    back = s.on('chest', 'mantle', 'body', 'wing', 'quill', 'neck1') * ramp(-0.15, 0.25, up - 0.55 * s.n[:, 2] - 0.25) * ramp(0.255, 0.300, y + 0.25 * np.abs(x)) * ramp(0.095, 0.060, z)
    mantle = np.clip(back * ramp(0.078, 0.060, np.abs(x) + 0.10 * np.clip(0.36 - y, 0, 1)), 0, 1)
    wing = on_wing(s)
    way = np.array([0.0, -0.66, -0.75])
    cov = fowl.slates(s, (0, 0.43, 0.05), way, 0.026, 0.020, across=(0, 0.75, -0.66), seed=3)
    far = fowl.slates(s, (0, 0.43, 0.05), way, 0.052, 0.022, across=(0, 0.75, -0.66), seed=8)
    size = ramp(0.14, 0.20, (s.p - v(0, 0.43, 0.05)) @ way)
    pick = lambda n: getattr(cov, n) * (1 - size) + getattr(far, n) * size  # noqa: E731
    quill = grey * (0.90 + 0.16 * (pick('own') - 0.5))[:, None] * (1 - 0.17 * pick('under') + 0.13 * pick('edge'))[:, None]
    rgb = mix(rgb, quill, wing)
    gloss = fowl.slates(s, (0, 0.45, 0.05), way, 0.030, 0.024, across=(1, 0, 0), seed=5)
    black = np.array(CAP) * (0.85 + 0.55 * gloss.edge - 0.25 * gloss.under + 0.25 * (gloss.own - 0.5))[:, None] + np.array((0.0, 0.016, 0.014)) * gloss.edge[:, None]
    rgb = mix(rgb, black, mantle)
    rgb = mix(rgb, grey * 0.95, s.on('body') * ramp(0.1, 0.5, up - 0.5 * s.n[:, 2]) * (1 - mantle) * ramp(0.02, -0.06, z))
    for k in range(3):  # the folded quills, each darker toward its end, with its shaft
        on = s.plate(f'quill{k}') * 1.0
        rim = np.abs(2 * s.st[:, 1] - 1)
        g = np.array(GREY) * (1.0 - 0.34 * ramp(0.35, 1.0, s.st[:, 0]) + 0.05 * k)[:, None]
        g = mix(g, PALE, 0.5 * ramp(0.86, 1.0, rim))
        rgb = mix(rgb, mix(g, (0.20, 0.21, 0.22), 0.5 * ramp(0.10, 0.03, rim)), on)
    tail = s.plate('tail') * 1.0
    rgb = mix(rgb, mix(np.array(GREY) * 1.02, (0.20, 0.21, 0.22), 0.45 * ramp(0.12, 0.03, np.abs(2 * s.st[:, 1] - 1))), tail)
    rgb = mix(rgb, (0.90, 0.89, 0.85), s.plate('plume') * 1.0)
    rgb = face(rgb, s, hairs, v(0, 0, 0))
    bare = s.on('shank', 'foot') * 1.0 + s.on('leg') * ramp(0.184, 0.176, y)
    ring = 0.5 + 0.5 * np.sin(s.p[:, 1] * TAU / 0.0075)
    skin = mix(np.array(LEGS), (0.42, 0.37, 0.20), 0.45 * ring + 0.35 * ramp(0.5, 0.7, worn))
    rgb = coat(rgb, s, hairs * (1 - bare) + 0.55 * bare, deep=0.20, tips=0.14)
    rgb = mix(rgb, skin * (0.75 + 0.25 * s.ao)[:, None], np.clip(bare, 0, 1))
    return eyes(rgb, s, v(0, 0, 0))


def eyes(rgb, s, o):
    for m in (1.0, -1.0):
        rgb = eye(rgb, s, (m * EYE[0] * 1.10 + o[0], EYE[1] + o[1], EYE[2] + 0.001 + o[2]), EYE_R, iris=(0.34, 0.075, 0.045), lid=(0.20, 0.215, 0.18))
    return rgb


# ---- as it stands ----

REST = 1020


def _breath(s, f, n, count, far=1.0):
    a = 0.5 - 0.5 * np.cos(TAU * ((count * f / n) % 1.0) ** 0.85)
    b = 0.5 - 0.5 * np.cos(TAU * ((count * f / n - 0.10) % 1.0) ** 0.85)
    s.add('breast', (0, 0.001, 0.0055), a * far).add('chest', (-0.9, 0, 0), b * far).add('wings', (0.3, -0.4, 1.0), b * far).add('tail1', (0.7, 0, 0), b * far)


def _plumes(s, f, n, lag=0.0, far=1.0):
    u = f / n
    s.add('plume1', (1.2 * wander(u, 0.4, ((2, 1.0), (5, 0.7))), 1.6 * wander(u, 1.1, ((3, 1.0), (7, 0.6))), 0), far)
    s.add('plume2', (2.4 * wander(u - 0.02, 0.4, ((2, 1.0), (5, 0.7))) + lag, 3.5 * wander(u - 0.02, 1.1, ((3, 1.0), (7, 0.6))), 0), far)


def _hunched(f, n):
    """Upright and drawn in, its bill on its breast, one foot gone into its feathers."""
    s = Pose(HUNCH, SHORT)
    s.add('body', (-12.0, 0, 0)).add('at', (-0.032, 0.004, 0.006)).add('chest', (4.0, 0, 0)).add('tail1', (9.0, 0, 0))
    s.add('reach', (0.030, -0.012, -0.010)).add('mantle', (0, 0.026, 0.026)).add('breast', (0, 0.026, 0.020))
    s.add('footL', (-0.018, 0.186, 0.034)).add('toesL', (82.0, -18.0, 0))
    s.add('plume1', (-3.0, 0, 0)).add('plume2', (-16.0, 0, 0))
    _breath(s, f, n, round(n / 105))
    _plumes(s, f, n)
    return s


def sit(f):
    """It stands on one leg and is asleep, or nearly: the head goes slowly round and comes back, it sways a little over the foot, shakes its feathers out once and sinks into them again."""
    u = f / REST
    s = _hunched(f, REST)
    at = looks(f, REST, [(120, (16, 24, 0)), (300, (38, 15, -5)), (470, (30, 19, -3)), (700, (-26, 17, 5)), (900, (0, 22, 0))], 46)
    s.add('look', at).add('look', (1.0 * wander(u, 0.3, ((3, 1.0), (5, 0.6))), 0.8 * wander(u, 1.9, ((2, 1.0), (7, 0.5))), 0))
    s.add('chest', (0, 0.10 * looks(f - 14, REST, [(120, (16, 0, 0)), (300, (38, 0, 0)), (700, (-26, 0, 0)), (900, (0, 0, 0))], 60)[0], 0))
    sway = wander(u, 0.8, ((1, 1.0), (2, 0.5), (5, 0.25)))
    s.add('at', (0.0045 * sway, 0, 0.002 * wander(u, 2.2))).add('body', (0.5 * wander(u, 2.2), 0, -1.5 * sway)).add('wings', (0, 0, 0.8 * sway))
    # it shakes itself out, and is smaller again after it
    t = f - 590
    full = held(t, 0, 44, 20, 46)
    s.add('breast', (0, 0.004, 0.020), full).add('wings', (3.0, -5.0, 10.0), full).add('chest', (-4.0, 0, 0), full).add('reach', (0, 0.020, 0.008), full).add('look', (0, -7.0, 0), full)
    s.add('look', (0, 0, 20.0), rung(t, 14, 8, 11)).add('chest', (0, 0, 7.0), rung(t, 17, 8, 11)).add('body', (0, 4.0, 0), rung(t, 20, 8, 10)).add('tail1', (0, 12.0, 0), rung(t, 24, 8, 12))
    s.add('plume2', (18.0 * rung(t, 18, 10, 14), 22.0 * rung(t, 16, 9, 14), 0)).add('wings', (0, -4.0, 5.0), abs(rung(t, 17, 10, 11)))
    # the foot in its feathers is stretched a little, and drawn in
    k = small.swing((f - 790) / 70.0)
    s.add('footL', (0.004, -0.030, 0.016), k).add('toesL', (-22.0, 0, 0), k)
    return s


FISH = 1260


def graze(f):
    """
    Over the water on both feet, its neck folded like a spring; lower, and lower, and nothing moves; then the neck goes out its whole length in the time of a blink. What it has
    taken is tossed round, and goes down in two gulps; it shakes its bill, and folds itself up, and looks again.
    """
    u = f / FISH
    s = Pose(WADE)
    watch = max(held(f, 90, 470, 120, 1), held(f, 820, 1120, 110, 90))
    lean = float(ramp(90, 440, f)) * held(f, 0, 474, 1, 30)
    s.necks(WATCH, watch)
    s.add('body', (6.0 + 8.0 * watch + 9.0 * lean, 0, 0)).add('at', (0.004 * wander(u, 0.4), -0.006 - 0.016 * lean - 0.006 * watch, 0.012 * lean)).add('tail1', (4.0 - 5.0 * watch, 0, 0))
    s.add('look', (4.0 * wander(u, 0.7) * (1 - 0.8 * watch), 14.0 + 22.0 * watch + 4.0 * lean, 0)).add('reach', (0, -0.028 * lean, 0.020 * lean))
    s.add('look', looks(f, FISH, [(660, (-24, -10, 0)), (730, (20, -6, -4)), (800, (0, 0, 0)), (905, (-15, 2, -8)), (1010, (12, 0, 6)), (1200, (0, 0, 0))], 16))
    _breath(s, f, FISH, 14, 0.7)
    s.add('plume1', (-20.0, 0, 0)).add('plume2', (-4.0, 0, 0))
    _plumes(s, f, FISH)
    # the strike: a hair drawn back, out in five frames, under the water for a moment, and back
    back = small.swing((f - 462) / 18.0)
    s.add('reach', (0, 0.006, -0.018), back)
    out = float(ramp(472, 477.5, f) * ramp(497, 482, f))
    s.necks(STRIKE, out)
    s.to('look', (2.0, 50.0, 0.0), out).add('body', (14.0, 0, 0), float(ramp(471, 478, f) * ramp(520, 484, f))).add('at', (0, -0.030, 0.030), float(ramp(471, 478, f) * ramp(524, 486, f)))
    s.add('jaw', (13.0, 0, 0), float(ramp(472, 476, f) * ramp(481, 479, f))).add('tail1', (-16.0, 0, 0), beat(f, 473, 26)).add('wings', (2.0, -5.0, 9.0), beat(f, 474, 34))
    s.add('plume1', (-30.0, 0, 0), beat(f, 473, 16)).add('plume2', (34.0 * rung(f, 482, 22, 20), 0, 0))
    # tossed, and swallowed
    up = held(f, 496, 596, 16, 34)
    s.necks(GULP, up)
    s.to('look', (0.0, -28.0, 0.0), up).add('body', (-8.0, 0, 0), up)
    for at, far in ((504, 1.0), (522, 0.8), (540, 0.9)):
        s.add('jaw', (15.0, 0, 0), beat(f, at, 12) * far).add('look', (0, -11.0, 0), beat(f, at, 13) * far).add('reach', (0, 0.008, 0.012), beat(f, at, 13) * far)
    for at in (556, 578):  # (the gulps run down its neck)
        k = beat(f, at, 24)
        s.add('reach', (0, 0.022, -0.004), k).add('look', (0, -6.0, 0), k).add('breast', (0, 0.004, 0.010), beat(f, at + 8, 26)).add('chest', (-2.0, 0, 0), beat(f, at + 6, 24))
    for part, late, far in (('look', 612, (0, 0, 24.0)), ('chest', 616, (0, 0, 5.0)), ('plume2', 616, (0, 20.0, 0))):
        s.add(part, far, rung(f, late, 7, 10))
    s.add('jaw', (5.0, 0, 0), abs(rung(f, 613, 14, 8))).add('plume1', (46.0, 0, 0), up)
    # a foot put right
    k = small.swing((f - 764) / 46.0)
    s.add('footR', (0, 0.040, 0.012), k).add('toesR', (44.0, 0, 0), small.swing((f - 758) / 46.0)).add('at', (0.016, 0, 0), small.swing((f - 752) / 72.0)).add('body', (0, 0, 3.0), small.swing((f - 752) / 72.0))
    return s


ALERT = 600


def alert(f):
    """It has heard somebody: as thin and as tall as a reed, and only the head moves."""
    u = f / ALERT
    s = Pose(TALL)
    s.add('body', (-16.0, 0, 0)).add('chest', (-3.0, 0, 0)).add('at', (0.003 * wander(u, 0.2), 0.016, 0.0)).add('breast', (0, 0, -0.010)).add('wings', (0, 1.0, -2.0)).add('tail1', (10.0, 0, 0))
    turn = looks(f, ALERT, [(70, (22, -7, 0)), (190, (-16, -9, 3)), (330, (-34, -5, 0)), (452, (10, -8, -4)), (560, (0, -7, 0))], 14)
    s.add('look', turn).add('chest', (0, 0.08 * turn[0], 0)).add('plume1', (-12.0, 0, 0)).add('plume2', (-8.0, -0.2 * turn[0], 0))
    _breath(s, f, ALERT, 9, 0.5)
    _plumes(s, f, ALERT)
    return s


WALK, STRIDE = 104, 0.34


def walk(f):
    """It wades: each foot is drawn up out of the water with its toes shut, held, carried on and let down without a ring; the head stays where it is, and then goes after."""
    p = f / WALK
    s = Pose(WADE)
    s.add('body', (9.0 + 1.5 * np.cos(2 * TAU * p), 2.0 * np.sin(TAU * p), 0)).add('tail1', (1.5 * np.sin(2 * TAU * p), 2.0 * np.sin(TAU * p), 0))
    duty = 0.62
    for side, off, m in (('L', 0.0, 1), ('R', 0.5, -1)):
        q = (p + off) % 1.0
        if q < duty:
            z, y, toes = STRIDE * duty * (0.5 - q / duty), 0.0, 0.0
        else:
            t = (q - duty) / (1 - duty)
            z = STRIDE * duty * (-0.5 + float(ramp(0.10, 0.96, t)))
            y = 0.082 * np.sin(np.pi * t ** 0.8) ** 1.3
            toes = 66.0 * float(ramp(0.0, 0.28, t) * ramp(0.94, 0.60, t))
        s.add('foot' + side, (-0.012 * m * (q >= duty) * np.sin(np.pi * (q - duty) / (1 - duty)), y, z + 0.016)).add('toes' + side, (toes, 0, 0))
    over = np.cos(TAU * (p - duty / 2))  # (which foot bears it: the left's at 1)
    s.add('at', (0.016 * over, -0.010 - 0.006 * np.cos(2 * TAU * (p - duty / 2)), 0)).add('body', (0, 0, -2.6 * over)).add('chest', (0, 0, 2.2 * over))
    for k in (0.0, 0.5):  # its head: held, while the body goes on under it, and then quickly on
        q = (p + k + 0.16) % 1.0
        s.add('reach', (0, 0, 0.030 * (0.5 - q / 0.72 if q < 0.72 else -0.5 + float(ramp(0.72, 1.0, q)))) if k == 0 else (0, 0, 0.0))
    q = (2 * p + 0.3) % 1.0
    s.add('reach', (0, 0.003 * np.sin(TAU * q), 0.034 * (0.5 - q / 0.7 if q < 0.7 else -0.5 + float(ramp(0.7, 1.0, q)))))
    s.add('look', (2.5 * np.sin(TAU * p), 16.0, 0)).add('plume1', (-16.0, 0, 0)).add('plume2', (5.0 * np.sin(2 * TAU * p - 1.0), 3.0 * np.sin(TAU * p), 0))
    _breath(s, f, WALK, 1, 0.5)
    return s


CALL = 56


def call(f):
    """One croak, thrown out with its whole neck."""
    s = _hunched(0, REST)
    s.add('look', (0, 22.0, 0))
    draws, cries = small.swing((f - 2) / 12.0), beat(f, 9, 34)
    s.add('reach', (0, -0.010, -0.018), draws)
    s.necks((10.0, 58.0, 96.0, 40.0), cries).to('look', (0, -4.0, 0), cries).add('jaw', (22.0, 0, 0), beat(f, 10, 20)).add('body', (7.0, 0, 0), cries).add('breast', (0, 0.006, 0.014), cries)
    s.add('wings', (1.0, -3.0, 5.0), beat(f, 11, 30)).add('tail1', (-9.0, 0, 0), beat(f, 12, 30)).add('plume2', (16.0 * rung(f, 14, 16, 14), 0, 0))
    return s


SPRING = 16


def spring(f):
    """The other foot is down, the neck is thrown out ahead, a crouch, and it is off with its legs hanging."""
    s = _hunched(0, REST)
    s.add('look', (0, 22.0, 0))
    both = float(ramp(0, 5, f))
    s.to('footL', (0, 0, 0), both).to('toesL', (0, 0, 0), both).add('at', (0.030, 0, 0), both)
    down = float(ramp(0, 7, f) * ramp(13, 8, f))
    push = float(np.clip((f - 7.0) / 9.0, 0, 1)) ** 1.5
    opens, trails = float(ramp(4, 15, f)), float(ramp(7, 16, f))
    s.necks((14.0, 50.0, 70.0, 42.0), float(ramp(1, 10, f))).to('look', (0, -6.0, 0), float(ramp(0, 6, f)))
    s.add('at', (0, -0.070, -0.004), down).add('at', (0, 0.145, 0.135), push).add('body', (26.0, 0, 0), down).add('body', (34.0, 0, 0), push)
    s.add('wings', (8.0, -18.0, 38.0), opens).add('quills', (4.0, -16.0, 10.0), trails).add('tail1', (-10.0, 0, 0), push)
    s.add('plume1', (46.0, 0, 0), float(ramp(1, 10, f))).add('mantle', (0, -0.020, -0.020), float(ramp(1, 10, f)))
    return s


def still_clips(sk):
    made = lambda fn: (lambda f: BIRD.posed(fn(f)))  # noqa: E731
    return [small.solved(sk, 'sit', REST, made(sit), loop=True), small.solved(sk, 'graze', FISH, made(graze), loop=True, markers={'strike': [478], 'ring': [778]}), small.solved(sk, 'alert', ALERT, made(alert), loop=True),
            small.solved(sk, 'walk', WALK, made(walk), loop=True, stride=STRIDE, markers={'ring': [1, 53]}), small.solved(sk, 'call', CALL, made(call)), small.solved(sk, 'spring', SPRING, made(spring))]


# ---- on the wing ----

SPAN = 1.50
AIR = SimpleNamespace(span=SPAN, beat=25, beats=5, lift=33.0, level=7.0, fold=30.0, twist=13.0, heave=0.020, uneven=0.12, bending=1.0, hind=None, glide=(7, -3, 2))
O = v(0, -0.612, -0.006)  # where its head is carried, from where it is as it stands: laid back between the shoulders
ROWS = [('armL', 0.0, 0.0), ('foreL', 0.195, 0.055), ('handL', 0.385, 0.055), ('endsL', 0.585, 0.090)]
FJ = [('body', None, (0, 0, 0)), ('tail', 'body', (0, 0.004, -0.170)), ('neck', 'body', (0, 0.004, 0.090)), ('head', 'neck', (0, 0.016, 0.140)), ('jaw', 'head', (0, 0.018, 0.190)),
      ('plume1', 'head', (0, 0.060, 0.120)), ('plume2', 'plume1', (0, 0.064, 0.030)), ('legs', 'body', (0, -0.034, -0.120)), ('feet', 'legs', (0, -0.032, -0.255)),
      ('armL', 'body', (0.052, 0.026, 0.060)), ('foreL', 'armL', (0.195, 0.036, 0.030)), ('handL', 'foreL', (0.385, 0.040, 0.085)), ('endsL', 'handL', (0.585, 0.032, 0.030))]


def flying():
    c = Clay()
    c.cone('body', (0, 0.002, 0.070), (0, -0.006, -0.060), 0.072, 0.070, k=0.03, squash=(0.98, 0.92))
    c.cone('body', (0, -0.006, -0.060), (0, 0.000, -0.190), 0.066, 0.026, k=0.03, squash=(1.05, 0.9))
    c.ball('neck', (0, -0.024, 0.098), (0.049, 0.050, 0.078), k=0.045)  # the fold of its neck, hanging before the breast
    c.cone('neck', (0, 0.018, 0.085), (0, 0.028, 0.140), 0.048, 0.036, k=0.03)
    head(c, O)
    c.cone('legs', (0, -0.030, -0.110), (0, -0.033, -0.185), 0.030, 0.014, k=0.02)
    half = Clay()
    half.cone('legs', (0.014, -0.033, -0.165), (0.014, -0.032, -0.258), 0.0085, 0.0072, k=0.006)
    half.cone('feet', (0.014, -0.032, -0.255), (0.014, -0.030, -0.352), 0.0072, 0.0070, k=0.003)
    for out, long in ((-0.10, 0.072), (0.06, 0.082), (0.22, 0.068)):
        half.cone('feet', (0.014, -0.030, -0.350), (0.014 + long * np.sin(out), -0.036, -0.350 - long), 0.0055, 0.0030, k=0.003)
    sh, el, wr, en = (v(*j[2]) for j in FJ[-4:])
    half.cone('armL', sh + v(-0.01, -0.006, -0.012), el + v(0, 0, 0.018), 0.030, 0.0185, k=0.03, squash=(1.0, 0.62), across=v(0, 0, 1))
    half.cone('foreL', el + v(0, 0, 0.018), wr + v(0, 0, 0.008), 0.0185, 0.0145, k=0.012, squash=(1.0, 0.7), across=v(0, 0, 1))
    half.cone('handL', wr + v(0, 0, 0.008), v(0.520, 0.038, 0.088), 0.0145, 0.0070, k=0.010, squash=(1.0, 0.7), across=v(0, 0, 1))
    return c.extend(half).extend(half.mirrored())


def wings():
    lead = [(0.0, (0.030, 0.028, 0.082)), (0.24, (0.200, 0.040, 0.062)), (0.48, (0.385, 0.043, 0.106)), (0.72, (0.560, 0.038, 0.084)), (0.90, (0.695, 0.030, 0.018)), (1.0, (0.745, 0.026, -0.050))]
    trail = [(0.0, (0.034, 0.016, -0.170)), (0.24, (0.190, 0.026, -0.200)), (0.48, (0.370, 0.030, -0.190)), (0.72, (0.545, 0.030, -0.180)), (0.90, (0.676, 0.026, -0.150)), (1.0, (0.738, 0.024, -0.100))]
    w = fowl.sail(lead, trail, ROWS, rows=60, across=9, camber=0.075, fringe=((0.06, 0.52, 9, 0.010), (0.52, 0.98, 8, 0.028)), thick=0.011)
    out = [w, w.mirrored()]
    for k, a in enumerate((-16, 16, -8, 8, 0)):
        t = np.radians(a)
        out.append(Plate(leaf((0.010 * np.sign(a), 0.004 + 0.001 * k, -0.160), (0.120 * np.sin(t), 0.006, -0.165 - 0.120 * np.cos(t)), 0.040, (0, 1, 0), cup=-0.15, most=0.7, blunt=0.9, foot=0.7), 0.005, {'tail': np.ones(11)}, 'tail'))
    far = lambda p: np.array([p[0], 0.0, 0.0]) * 1.0  # noqa: E731, F841
    for k, (x, z) in enumerate(((0.012, -0.120), (-0.011, -0.108), (0.001, -0.060))):
        rows = np.linspace(0, 1, 13)
        g = ramp(0.28, 0.60, rows)
        out.append(Plate(leaf((0.002 * (1 - k), 0.064, 0.122), (x, 0.066, z), 0.0190, (0, 1, 0), bend=(0, 0.010, 0), cup=0.3, most=0.3, blunt=0.2, foot=0.6, rows=13, across=3), 0.0042, {'plume1': 1 - g, 'plume2': g}, 'plume'))
    return out


def paint_wing(s):
    x, y, z = s.p.T
    hairs, worn, white, grey = skins(s)
    up = s.n[:, 1]
    rgb = white.copy()
    rgb = mix(rgb, grey, s.on('body') * ramp(-0.1, 0.45, up) * ramp(-0.05, -0.10, z))
    rgb = mix(rgb, grey, 0.8 * s.on('neck') * ramp(0.0, 0.6, up))
    gloss = fowl.slates(s, (0, 0.05, 0.10), (0, 0, -1), 0.030, 0.024, across=(1, 0, 0), seed=5)
    black = np.array(CAP) * (0.85 + 0.55 * gloss.edge - 0.25 * gloss.under + 0.25 * (gloss.own - 0.5))[:, None] + np.array((0.0, 0.016, 0.014)) * gloss.edge[:, None]
    # above: the arm's small feathers, the long ones behind them, darker to the tip
    above, below = ramp(-0.05, 0.10, up), ramp(0.05, -0.10, up)
    wing = s.plate('wing') * 1.0
    arm = s.on('arm', 'fore', 'hand') * 1.0
    u, c = s.st[:, 0], s.st[:, 1]
    at, own = fowl.quills(s, 23)
    shaft = ramp(0.16, 0.05, np.abs(at - 0.42))
    far = np.array(GREY) * (0.94 + 0.10 * (own - 0.5) - 0.20 * ramp(0.55, 1.0, u))[:, None]
    far = far * (1 - 0.30 * ramp(0.86, 0.99, at) + 0.14 * ramp(0.02, 0.10, at) * ramp(0.30, 0.12, at))[:, None]
    far = mix(far, (0.24, 0.25, 0.26), 0.35 * shaft)
    cov = fowl.slates(s, (0, 0, 0), (0, 0, -1), 0.034, 0.026, across=(1, 0, 0), seed=3)
    near = (0.78 * np.array(GREY) + 0.22 * np.array(PALE)) * (0.97 + 0.16 * (cov.own - 0.5) + 0.14 * cov.edge - 0.22 * cov.under)[:, None]
    line = ramp(0.50, 0.44, c + 0.10 * (u - 0.5))  # (where the small feathers end)
    top = mix(far, near, line)
    top = top * (1 - 0.16 * ramp(0.50, 0.53, c + 0.10 * (u - 0.5)) * ramp(0.62, 0.54, c + 0.10 * (u - 0.5)))[:, None]
    under = mix(np.array((0.60, 0.605, 0.60)), (0.47, 0.48, 0.49), 0.6 * ramp(0.45, 0.95, c) + 0.35 * ramp(0.90, 0.99, at))
    under = mix(under, WHITE, 0.6 * ramp(0.42, 0.20, c))
    both = top * above[:, None] + under * (1 - above)[:, None]
    rgb = mix(rgb, both, wing)
    rgb = mix(rgb, mix(near, WHITE, below * 0.7), arm)
    mantle = np.clip((s.on('body', 'arm', 'neck') + wing * ramp(0.125, 0.085, np.abs(x))) * ramp(0.15, 0.45, up) * ramp(-0.125, -0.085, z) * ramp(0.115, 0.080, np.abs(x)) * ramp(0.135, 0.10, z), 0, 1)
    rgb = mix(rgb, black, mantle)
    tail = s.plate('tail') * 1.0
    rgb = mix(rgb, mix(np.array(GREY) * 1.05, (0.22, 0.23, 0.24), 0.45 * ramp(0.12, 0.03, np.abs(2 * s.st[:, 1] - 1))), tail)
    rgb = mix(rgb, (0.90, 0.89, 0.85), s.plate('plume') * 1.0)
    rgb = face(rgb, s, hairs, O)
    bare = np.clip(s.on('feet') + s.on('legs') * ramp(-0.170, -0.185, z), 0, 1)
    rgb = coat(rgb, s, hairs * (1 - bare) * (1 - 0.7 * wing) + 0.55 * np.maximum(bare, 0.7 * wing), deep=0.18, tips=0.12)
    rgb = mix(rgb, np.array(LEGS) * (0.75 + 0.25 * s.ao)[:, None], bare)
    return eyes(rgb, s, O)


def fly_clips(sk):
    def more(out, u, w):
        """What is light goes after the body: the plumes stream, the legs and the feet rise and sink a beat behind."""
        b = fliers._stroke(u - 0.22)
        out['plume1'] = (2.0 * b + 2.0 * wander(w, 0.5, ((3, 1.0), (7, 0.7))), 3.0 * wander(w, 1.5, ((2, 1.0), (5, 0.8))), 0)
        out['plume2'] = (5.0 * fliers._stroke(u - 0.34) + 4.0 * wander(w - 0.02, 0.5, ((3, 1.0), (7, 0.7))), 6.0 * wander(w - 0.02, 1.5, ((2, 1.0), (5, 0.8))), 0)
        out['legs'] = (1.8 * fliers._stroke(u - 0.20) + 1.0, 1.5 * wander(w, 2.7), 0)
        out['feet'] = (3.0 * fliers._stroke(u - 0.34) - 1.0, 2.0 * wander(w - 0.02, 2.7), 0)
        out['neck'] = np.add(out['neck'], (0.0, 0.0, 0.0))

    def hangs(out, u, w):
        more(out, u, w)
        out['legs'] = np.add(out['legs'], (-34.0, 0, 0))
        out['feet'] = np.add(out['feet'], (-16.0, 0, 0))

    strokes = fliers.flap(AIR, sk, more)
    first = fliers.rise(AIR, sk, strokes, hangs)
    return [strokes, fliers.glide(AIR, sk, more), first]


ASIDE, OVER, AHEAD, BEHIND = (-1.35, 0.10), (-0.7, 0.75), (-0.45, 0.12), (2.6, 0.25)


def kind(name):
    if name == 'heron_fly':
        b = AIR.beat
        sheet = [('flap', round(b * k), AHEAD) for k in (0, 0.2, 0.4, 0.56, 0.7, 0.85)] + [('flap', 0, OVER), ('flap', round(b * 0.3), ASIDE), ('flap', round(b * 0.7), OVER), ('flap', round(b * 0.75), ASIDE),
                 ('glide', 0, AHEAD), ('glide', 100, OVER), ('glide', 60, ASIDE), ('glide', 60, (0.4, -0.6)), ('rise', 2, AHEAD), ('rise', 6, ASIDE), ('rise', 11, ASIDE)]
        return Kind(size=1.0, placed=None, skeleton=lambda: small.skeleton(FJ), weights=None, clips=fly_clips, sheet=sheet, limits=(6000, 2200, 760), height=round(SPAN / 2, 3), grounded=False,
                    made=lambda: Body(flying(), paint_wing, plates=wings(), step=0.0048, base=12000, page=1024, soft=0.014, rounds=4, charts={'body': 'trunk', 'neck': 'trunk'}, boost={'head': 1.6, 'jaw': 1.4}))
    sheet = [('sit', 0, ASIDE), ('sit', 0, AHEAD), ('sit', 380, AHEAD), ('sit', 618, ASIDE), ('sit', 0, BEHIND), ('graze', 0, ASIDE), ('graze', 430, ASIDE), ('graze', 430, AHEAD), ('graze', 475, ASIDE), ('graze', 479, ASIDE),
             ('graze', 492, ASIDE), ('graze', 515, ASIDE), ('graze', 570, ASIDE), ('graze', 617, AHEAD), ('alert', 0, ASIDE), ('alert', 380, AHEAD), *[('walk', round(WALK * k / 8), ASIDE) for k in range(8)], ('walk', 80, AHEAD),
             ('call', 20, ASIDE), ('spring', 6, ASIDE), ('spring', 10, ASIDE), ('spring', 13, ASIDE), ('spring', 16, ASIDE)]
    return Kind(size=1.0, placed=None, skeleton=lambda: BIRD.sk, weights=None, clips=still_clips, sheet=sheet, limits=(6800, 2400, 800),
                made=lambda: Body(standing(), paint, plates=folded() + plumes(), step=0.0042, base=15000, page=1024, soft=0.014, softs={n: 0.036 for n in NECK}, rounds=7,
                                  charts={'breast': 'trunk', 'chest': 'trunk', 'body': 'trunk', 'neck1': 'trunk', 'neck2': 'neck', 'neck3': 'neck', 'quill?': 'wing?'}, boost={'head': 1.8, 'jaw': 1.5}),
                anchors={'eyeL': ('head', EYE), 'eyeR': ('head', (-EYE[0], *EYE[1:]))})
