"""
The penguins of the Mountains of Madness (docs/FAUNA_REALMS.md): "On the barren shore, and on the lofty ice barrier in the background, myriads of grotesque penguins squawked and flapped
their fins" ("At the Mountains of Madness"). That shore is Ross Island's, and the penguins there are Adelie's: small, upright, black and white, with a white ring about the eye.
`penguin`, in one body: it stands, walks, lies down on its breast and goes sledging. Made in code (fowl.py). The blind white ones of the deep are twice its height and more, and no kin to it.

Its measures, in life: 70 cm to the crown, four to five kilos; the trunk a spindle, widest a hand over the ground; the legs all inside it but the feet, which are large, flat, webbed and dull
pink; the tail a stiff brush as long as the foot, that it leans on; the flipper 19 cm, narrow and hard as an oar, and no more bent at the elbow than one; the bill short, half hidden in
feathers. It steps 15 cm at a time, twice a second, and rolls over whichever foot bears it. Here 1.1 times that.
"""

from __future__ import annotations

from functools import partial

import numpy as np

import fowl
from bake import Kind
from coded import Body, Clay, Plate, coat, eye, fbm, hair, leaf, mix, ramp
from fowl import Fowl, Pose
from small import TAU, beat, held, looks, rung, swing, wander
import small

J = {
    'body': (0.0, 0.170, -0.020), 'chest': (0.0, 0.350, -0.010), 'breast': (0.0, 0.400, 0.050),
    'neck1': (0.0, 0.520, -0.002), 'neck2': (0.0, 0.572, 0.003), 'neck': (0.0, 0.622, 0.008), 'head': (0.0, 0.668, 0.014), 'jaw': (0.0, 0.664, 0.052),
    'tail1': (0.0, 0.100, -0.092),
    'wingL': (0.090, 0.494, -0.014), 'quillL': (0.126, 0.388, -0.024),
    'legL': (0.050, 0.165, -0.004), 'shankL': (0.060, 0.085, -0.032), 'footL': (0.060, 0.022, 0.006),
}
BIRD = Fowl(J, ('neck1', 'neck2', 'neck'), turns=(0.12, 0.34, 0.62), still=0.55)
EYE = (0.0385, 0.6930, 0.0470)
EYE_R = 0.0072

EASE = (46.0, 92.0, 124.0)  # how steeply each piece of its neck rises: as it stands at ease,
DRAWN = (-16.0, 96.0, 160.0)  # drawn down between its shoulders,
TALL = (84.0, 88.0, 86.0)
OUT = (52.0, 62.0, 66.0)  # and reached out at something

BLACK, TIPS, WHITE, SOILED = (0.058, 0.064, 0.082), (0.165, 0.195, 0.255), (0.885, 0.885, 0.875), (0.735, 0.690, 0.610)
BILL, HORN, FEET, SOLE = (0.330, 0.135, 0.105), (0.095, 0.075, 0.075), (0.640, 0.445, 0.420), (0.120, 0.105, 0.110)


def v(*p):
    return np.array(p, float)


def foot(half, at):
    """A paddle of three toes, each with its claw, and the web between."""
    bone = 'footL'
    half.ball(bone, at + v(0, 0.004, -0.004), 0.0165, k=0.006)
    for out, long in ((-0.40, 0.066), (0.04, 0.078), (0.46, 0.066)):
        w = v(np.sin(out), 0.0, np.cos(out))
        half.cone(bone, at + w * 0.006 + v(0, -0.004, 0), at + w * long + v(0, -0.0135, 0), 0.0110, 0.0078, k=0.005)
        half.cone(bone, at + w * long + v(0, -0.0120, 0), at + w * (long + 0.017) + v(0, -0.0170, 0), 0.0062, 0.0022, k=0.002)
    half.cone(bone, at + v(0.001, -0.0125, 0.012), at + v(0.002, -0.0165, 0.050), 0.0150, 0.0240, k=0.006, squash=(1.0, 0.24))


def standing():
    c = Clay()
    c.cone('body', (0, 0.148, -0.030), (0, 0.300, -0.010), 0.102, 0.121, k=0.03, squash=(1.07, 0.96))
    c.ball('body', (0, 0.215, 0.028), (0.108, 0.112, 0.090), k=0.05)  # the paunch, over its feet
    c.ball('body', (0, 0.118, -0.046), (0.088, 0.058, 0.082), k=0.03)
    c.cone('chest', (0, 0.300, -0.010), (0, 0.472, -0.010), 0.121, 0.090, k=0.03, squash=(1.04, 0.98))
    c.ball('breast', (0, 0.395, 0.032), (0.092, 0.112, 0.080), k=0.03)
    for m in (1, -1):
        c.ball('chest', (m * 0.056, 0.482, -0.014), (0.040, 0.050, 0.044), k=0.028)
    pts = [v(*J[n]) for n in ('neck1', 'neck2', 'neck', 'head')]
    for n, a, b, ra, rb in zip(('neck1', 'neck2', 'neck'), pts, pts[1:], (0.074, 0.059, 0.0515), (0.059, 0.0515, 0.048)):
        c.cone(n, a, b, ra, rb, k=0.022, squash=(0.96, 1.0))
    c.ball('head', (0, 0.6860, 0.0200), (0.0470, 0.0445, 0.0540), k=0.018)
    c.ball('head', (0, 0.7010, -0.0140), (0.0270, 0.0230, 0.0300), k=0.018)  # the feathers of its nape, that stand up as it is cross
    c.cone('head', (0, 0.6790, 0.0480), (0, 0.6700, 0.0830), 0.0310, 0.0165, k=0.014, squash=(0.90, 1.0))
    c.cone('head', (0, 0.6720, 0.0760), (0, 0.6645, 0.1190), 0.0160, 0.0076, k=0.004, squash=(0.74, 1.0))
    c.cone('head', (0, 0.6655, 0.1170), (0, 0.6570, 0.1280), 0.0074, 0.0030, k=0.003, squash=(0.78, 1.0))  # (the hook of it)
    c.cone('jaw', (0, 0.6560, 0.0500), (0, 0.6550, 0.1155), 0.0150, 0.0046, k=0.005, squash=(0.80, 1.0))
    for m in (1, -1):
        c.ball('head', (m * EYE[0] * 0.95, EYE[1], EYE[2]), (0.0070, 0.0084, 0.0084), k=0.004)
        c.cone('head', (m * 0.0330, 0.7080, 0.0300), (m * 0.0300, 0.7030, 0.0620), 0.0095, 0.0070, k=0.010)  # a brow: it always looks a little put out
    c.cone('tail1', (0, 0.105, -0.080), (0, 0.062, -0.152), 0.040, 0.014, k=0.025, squash=(1.15, 0.70))
    half = Clay()
    half.cone('legL', v(*J['legL']) + v(0, 0.0, 0.004), v(0.060, 0.082, -0.014), 0.060, 0.041, k=0.026)
    half.cone('shankL', v(0.060, 0.080, -0.022), v(*J['footL']) + v(0, 0.008, -0.003), 0.026, 0.0165, k=0.010)
    foot(half, v(*J['footL']))
    return c.extend(half).extend(half.mirrored())


def plates():
    """The flippers, hard as oars, and the brush it leans on."""
    u = np.linspace(0, 1, 15)
    tip = ramp(0.28, 0.62, u)
    fin = Plate(leaf((0.084, 0.512, -0.012), (0.152, 0.262, -0.040), 0.072, (-1.0, -0.2, 0.22), bend=(0.014, 0.0, 0.010), cup=0.10, most=0.34, blunt=0.62, foot=0.66, rows=15, across=9), 0.019,
                {'wingL': 1 - tip, 'quillL': tip}, 'fin')
    out = [fin, fin.mirrored()]
    for x, far in ((0.0, 0.0), (0.016, 0.3), (-0.016, 0.3), (0.031, 1.0), (-0.031, 1.0)):
        out.append(Plate(leaf((x * 0.8, 0.088, -0.122), (x * 1.15, 0.016 + 0.004 * far, -0.222 + 0.018 * far), 0.026, (0, 0.8, -0.6), cup=-0.2, most=0.45, blunt=0.25, foot=0.8), 0.006, {'tail1': np.ones(11)}, 'brush'))
    return out


# How far round from its breast the white goes, by how high: radians from straight ahead.
SIDES = ((0.00, 1.95), (0.10, 1.95), (0.18, 1.86), (0.30, 1.72), (0.40, 1.62), (0.47, 1.50), (0.510, 1.25), (0.545, 0.95), (0.572, 0.62), (0.590, 0.30), (0.600, 0.0), (0.80, -0.6))


def paint(s, which='base'):
    x, y, z = s.p.T
    hairs = np.clip(0.55 * hair(s, 0.0042, 0.016, 3) + 0.45 * hair(s, 0.010, 0.034, 9, ruffle=0.7), 0, 1)
    lies = fowl.slates(s, (0, 0.6, -0.1), (0, -1.0, -0.10), 0.016, 0.0125, seed=4)
    worn = fbm(s.p / 0.05, 4)
    # its back: black, and every feather of it tipped with blue, as slates are wet
    dark = mix(np.array(BLACK), TIPS, 0.55 * lies.edge * (0.5 + 0.8 * lies.own) * ramp(0.60, 0.50, y)) * (1 - 0.30 * lies.under)[:, None]
    # its front: white as a shirt, and the foot of it none too clean
    white = np.broadcast_to(np.array(WHITE), (len(y), 3))
    dirt = {'base': 0.55, 'young': 0.35, 'soiled': 1.0}[which] * ramp(0.24, 0.05, y + 0.10 * (worn - 0.5))
    white = mix(white, SOILED, np.clip(dirt * (0.35 + 0.9 * ramp(0.35, 0.7, fbm(s.p / (0.016, 0.05, 0.016), 21))), 0, 1))
    if which == 'soiled':
        white = mix(white, SOILED, 0.55 * ramp(0.52, 0.66, fbm(s.p / 0.045, 33)))
    round_ = np.abs(np.arctan2(x, z + 0.014 + 0.02 * ramp(0.50, 0.60, y)))
    edge = np.interp(y if which != 'young' else y - 0.072 * ramp(0.53, 0.60, y) * ramp(1.35, 0.9, round_), *np.array(SIDES).T) + 0.10 * (fbm(s.p / 0.012, 8, 2) - 0.5)
    front = ramp(0.045, -0.045, round_ - edge)
    front = np.where(s.on('head', 'jaw'), front * (which == 'young') * ramp(0.672, 0.664, y) * ramp(0.066, 0.054, z), front)
    front = np.maximum(front, s.on('shank') * ramp(0.040, 0.052, y)) * (s.mark == 0) * (1 - s.on('tail') * ramp(0.085, 0.100, y))
    front = np.where(s.on('tail') & (s.n[:, 1] < -0.1), 1.0, front)
    rgb = mix(dark, white, front)
    # its flippers: black without, and white within but for the tip and the fore edge; the hind edge white on both sides
    side = np.sign(x)
    fin = s.plate('fin') * 1.0
    along = s.st[:, 0]
    rim = np.where(side > 0, s.st[:, 1], 1 - s.st[:, 1])
    hind = rim if np.corrcoef(rim[fin > 0], z[fin > 0])[0, 1] < 0 else 1 - rim
    inner = ramp(0.10, -0.10, s.n[:, 0] * side)
    scales = fowl.slates(s, (0, 0.5, 0), (0, -1.0, -0.1), 0.0085, 0.0070, seed=6)
    oar = mix(np.array(BLACK), TIPS, 0.50 * scales.edge)
    oar = mix(oar, WHITE, 0.95 * ramp(0.865, 0.90, hind) * ramp(0.06, 0.14, along) * ramp(1.0, 0.95, along))
    within = mix(np.broadcast_to(np.array(WHITE) * 0.97, (len(y), 3)), BLACK, np.maximum(ramp(0.13, 0.07, hind), ramp(0.84, 0.90, along + 0.06 * (hind - 0.5))))
    rgb = mix(rgb, mix(oar, within, inner), fin)
    rgb = mix(rgb, np.array(BLACK) * (1.15 - 0.5 * np.abs(2 * s.st[:, 1] - 1))[:, None], s.plate('brush') * 1.0)
    # the bill: feathers half way down it, then brick red, and black at its point
    horn = s.on('head', 'jaw') * ramp(0.0860, 0.0900, z + 0.5 * (y - 0.668) * (y < 0.668))
    bill = mix(np.array(BILL), HORN, np.maximum(ramp(0.104, 0.114, z), 0.6 * ramp(0.672, 0.677, y)))
    rgb = mix(rgb, bill, horn)
    rgb = mix(rgb, (0.045, 0.025, 0.025), 0.85 * s.on('head', 'jaw') * ramp(0.0014, 0.0005, np.abs(y - (0.6632 - 0.10 * (z - 0.09)))) * ramp(0.074, 0.084, z))
    bare = np.clip(s.on('foot') * 1.0 + s.on('shank') * ramp(0.044, 0.036, y), 0, 1)
    soft = hairs * (1 - bare) * (1 - horn) * (1 - 0.5 * fin) + 0.55 * np.clip(bare + horn + 0.5 * fin, 0, 1)
    rgb = coat(rgb, s, soft, deep=0.16, tips=0.10)
    web = 0.5 + 0.5 * np.cos(np.clip((np.arctan2(np.abs(x) - 0.060, z - 0.006) - 0.03) / 0.43, -1.5, 1.5) * TAU)
    feet = mix(np.array(FEET) * 0.74, FEET, web) * (0.70 + 0.34 * s.ao)[:, None]
    feet = mix(feet, SOLE, np.maximum(ramp(-0.35, -0.75, s.n[:, 1]), s.on('foot') * ramp(0.082, 0.088, np.hypot(np.abs(x) - 0.060, z - 0.006))))
    rgb = mix(rgb, feet, bare)
    ring = (0.93, 0.93, 0.92) if which != 'young' else (0.10, 0.10, 0.12)
    for m in (1.0, -1.0):
        rgb = eye(rgb, s, (m * EYE[0] * 1.10, EYE[1], EYE[2] + 0.001), EYE_R, iris=(0.205, 0.105, 0.065), lid=ring)
    return rgb


# ---- how it goes ----

def _breath(s, f, n, count, far=1.0):
    a = 0.5 - 0.5 * np.cos(TAU * ((count * f / n) % 1.0) ** 0.85)
    b = 0.5 - 0.5 * np.cos(TAU * ((count * f / n - 0.12) % 1.0) ** 0.85)
    return s.add('breast', (0, 0.002, 0.0060), a * far).add('chest', (-1.1, 0, 0), b * far).add('wings', (0.8, 0, 2.2), b * far).add('reach', (0, 0.003, 0), b * far)


def _at_ease(f, n, count):
    s = Pose(EASE)
    s.add('body', (-3.0, 0, 0)).add('wings', (4.0, 0, 7.0)).add('tail1', (-4.0, 0, 0))
    return _breath(s, f, n, count)


def _on(s, side, share, over=0.014):
    """Its weight taken over to one foot: the whole of it leans, and the trunk comes back a little over that."""
    m = {'L': 1.0, 'R': -1.0}[side]
    return s.add('at', (m * over, -0.002, 0), share).add('body', (0, 0, -4.0 * m), share).add('chest', (0, 0, 2.6 * m), share)


REST = 780


def sit(f):
    """It stands about: weight from foot to foot, a look with one eye and one with the other; its bill goes down its shirt front; it shakes itself from the head to the tail; it stretches a flipper."""
    u = f / REST
    s = _at_ease(f, REST, 7)
    _on(s, 'L', wander(u, 0.35))
    turn = looks(f, REST, [(50, (36, 4, 6)), (104, (20, 0, -9)), (150, (-34, 2, 0)), (312, (0, 6, 0)), (430, (-48, -2, 10)), (492, (-20, 4, 0)), (640, (40, -4, -8)), (706, (12, 10, 5)), (752, (0, 2, 0))], 8)
    s.add('look', turn).add('look', (1.5 * wander(u, 0.3, ((3, 1.0), (7, 0.5))), 1.0 * wander(u, 1.9, ((2, 1.0), (9, 0.5))), 0)).add('chest', (0, 0.10 * turn[0], 0))
    preens = held(f, 188, 290, 26, 30)  # down its front
    s.necks((34.0, 10.0, -38.0), preens).to('look', (16.0, 74.0, 10.0), preens).add('body', (-4.0, 0, 0), preens).add('chest', (10.0, 0, 0), preens)
    s.add('look', (9.0 * np.sin(TAU * f / 38.0), 8.0 * np.sin(TAU * f / 11.0), 0), preens).add('jaw', (9.0, 0, 0), preens * (0.5 + 0.5 * np.sin(TAU * f / 11.0))).add('reach', (0.014 * np.sin(TAU * f / 38.0), 0.006 * np.sin(TAU * f / 11.0), 0), preens)
    full = held(f, 340, 392, 16, 30)  # and shakes: the head first, the flippers after it, the tail last
    s.add('breast', (0, 0.004, 0.010), full).add('wings', (4.0, 0, 16.0), full).necks(TALL, 0.5 * full)
    s.add('look', (0, 0, 30.0), rung(f, 350, 8, 12)).add('chest', (0, 9.0, 0), rung(f, 355, 8, 12)).add('wings', (0, 0, 24.0), rung(f, 357, 8, 13)).add('body', (0, 5.0, 0), rung(f, 360, 8, 11)).add('tail1', (0, 30.0, 0), rung(f, 364, 7, 16))
    reach = held(f, 530, 600, 34, 36)  # a flipper out and back, and the foot of that side with it
    s.add('wingL', (34.0, 0, 44.0), reach).add('quillL', (16.0, 0, 10.0), reach).add('footL', (0.012, 0.010, -0.036), reach).add('toesL', (26.0, 8.0, 0), reach).necks(TALL, 0.5 * reach)
    _on(s, 'R', reach, 0.022)
    s.add('jaw', (20.0, 0, 0), beat(f, 548, 54)).add('look', (0, -16.0, 0), beat(f, 544, 62))
    s.add('tail1', (0, 16.0, 0), rung(f, 700, 9, 16))
    return s


PEER = 420


def alert(f):
    """It has somebody to look at: drawn up first, then bent toward him from the feet, with one eye, and with the other, and at his boots; and back on its heels."""
    u = f / PEER
    s = _at_ease(f, PEER, 5)
    near = held(f, 60, 352, 50, 46)
    s.necks(TALL, 1 - near).necks(OUT, near)
    s.add('body', (13.0, 0, 0), near).add('chest', (7.0, 0, 0), near).add('at', (0, -0.004, 0.006), near).add('reach', (0, -0.010, 0.030), near).add('wings', (14.0, 0, 16.0), near).add('tail1', (-8.0, 0, 0), near)
    turn = looks(f, PEER, [(24, (26, -4, 0)), (70, (52, 2, 22)), (152, (-50, 4, -24)), (214, (-44, 10, -12)), (246, (10, 42, 8)), (292, (54, 6, 26)), (352, (6, 0, -6)), (396, (0, -2, 0))], 9)
    s.add('look', turn).add('chest', (0, 0.12 * turn[0], 0)).add('reach', (0, -0.030, 0.012), held(f, 246, 284, 9, 9))
    _on(s, 'L', 0.9 * wander(u, 0.1, ((2, 1.0), (3, 0.5))))
    s.add('jaw', (12.0, 0, 0), beat(f, 118, 16)).add('jaw', (12.0, 0, 0), beat(f, 322, 16))
    return s


CALL = 252


def call(f):
    """It says what it thinks: up on its toes' ends, the bill to the sky, the flippers beating slowly and the breast going like a bellows; and then it looks whether anybody heard."""
    s = _at_ease(0, CALL, 0)
    up = held(f, 6, 176, 30, 34)
    s.necks(TALL, up).to('look', (0, -68.0, 0), up).add('body', (-7.0, 0, 0), up).add('chest', (-7.0, 0, 0), up).add('reach', (0, 0.022, 0.0), up).add('at', (0, 0.004, 0), up)
    for k, at in enumerate((34, 64, 94, 124, 152)):
        b = beat(f, at, 30)
        s.add('wings', (-12.0, 0, 62.0), b).add('quills', (-10.0, 0, 14.0), beat(f, at + 4, 30)).add('breast', (0, 0.012, 0.022), b).add('chest', (-3.0, 0, 0), b).add('look', (7.0 * (-1) ** k, -5.0, 0), b)
        s.add('jaw', (20.0 + 3.0 * np.sin(TAU * f / 5.0), 0, 0), b).add('reach', (0, 0.010, 0), b).add('tail1', (-9.0, 0, 0), b)
    s.add('look', looks(f, CALL, [(196, (0, 6, 0)), (204, (36, 0, 8)), (226, (-34, 0, -8)), (246, (0, 0, 0))], 7)).add('tail1', (0, 20.0, 0), rung(f, 188, 8, 14))
    return s


COLD = 360


def huddle(f):
    """Its back to the snow that drives: the head down between the shoulders, the flippers close, the heels under it, and nothing of it to be seen from behind but a black stone."""
    u = f / COLD
    s = Pose(DRAWN)
    s.add('body', (4.0, 0, 0)).add('chest', (9.0, 0, 0)).add('at', (0, -0.016, 0)).add('wings', (-3.0, 0, 1.0)).add('look', (0, 30.0, 0)).add('tail1', (-9.0, 0, 0)).add('breast', (0, -0.004, 0.004))
    _breath(s, f, COLD, 4, 0.8)
    _on(s, 'L', 0.8 * wander(u, 0.2))
    s.add('body', (0, 0, 1.0), np.sin(TAU * f / 6.0) * held(f, 90, 130, 14, 20) * 0.9).add('wings', (0, 0, 3.0), (0.5 + 0.5 * np.sin(TAU * f / 6.0)) * held(f, 90, 130, 14, 20))
    s.add('look', (22.0, -12.0, 8.0), held(f, 210, 250, 10, 14)).add('look', (0, 0, 20.0), rung(f, 288, 8, 11))
    return s


def _clear(s):
    """No toe goes through the snow: a foot that points down is carried as high as it is long."""
    for side in 'LR':
        x, y, z = s['foot' + side]
        s['foot' + side] = np.array([x, max(y, 0.074 * np.sin(np.radians(np.clip(s['toes' + side][0], 0.0, 180.0)))), z])
    return s


def _steps(s, p, stride, lift, duty):
    """The feet, each planted while it bears; and the whole of it rolled over whichever does."""
    for side, off, m in (('L', 0.0, 1), ('R', 0.5, -1)):
        q = (p + off) % 1.0
        if q < duty:
            z, y, toes = stride * duty * (0.5 - q / duty), 0.0, 26.0 * float(ramp(0.78, 1.0, q / duty))
        else:
            t = (q - duty) / (1 - duty)
            z, y = stride * duty * (-0.5 + float(ramp(0.0, 1.0, t))), lift * np.sin(np.pi * t ** 0.85)
            toes = 26.0 * (1 - float(ramp(0.0, 0.45, t))) - 22.0 * np.sin(np.pi * float(np.clip((t - 0.25) / 0.75, 0, 1)))
        s.add('foot' + side, (-0.010 * m * np.sin(np.pi * np.clip((q - duty) / (1 - duty), 0, 1)), y, z)).add('toes' + side, (toes, 7.0, 0))
    _clear(s)


WALK, STRIDE = 36, 0.30


def _waddles(s, p, roll, twist, duty=0.62):
    over = np.cos(TAU * (p - duty / 2))  # 1 as the left foot bears all of it
    late = np.cos(TAU * (p - duty / 2 - 0.06))
    fore = np.sin(TAU * (p - duty / 2))
    s.add('at', (0.021 * over, -0.007 - 0.006 * np.cos(2 * TAU * (p - duty / 2) + np.pi), 0)).add('body', (0, 0, -roll * over)).add('chest', (0, 0, 0.45 * roll * late))
    s.add('body', (0, -twist * fore, 0)).add('chest', (0, 1.5 * twist * fore, 0))
    s.add('wingL', (-0.9 * twist * fore, 0, 3.0 - 7.0 * late)).add('wingR', (0.9 * twist * fore, 0, 3.0 + 7.0 * late)).add('tail1', (0, 9.0 * late, 0))
    return over, late


def walk(f):
    """Upright and in earnest, rolling over each foot in turn like a man in a barrel; the flippers held off to keep it from going over."""
    p = f / WALK
    s = Pose(EASE)
    s.necks(TALL, 0.35)
    s.add('body', (5.0 + 1.0 * np.cos(2 * TAU * p), 0, 0)).add('wings', (16.0, 0, 20.0)).add('reach', (0, 0, 0.012)).add('tail1', (6.0, 0, 0))
    _steps(s, p, STRIDE, 0.030, 0.62)
    _, late = _waddles(s, p, 8.5, 7.0)
    s.add('look', (0, 2.0 + 2.0 * np.sin(2 * TAU * p), -3.0 * late))
    return s


HURRY, LONG = 24, 0.40


def run(f):
    """In haste: bent forward, the flippers out behind it, and twice the steps."""
    p = f / HURRY
    s = Pose(OUT)
    s.add('body', (17.0 + 2.0 * np.cos(2 * TAU * p), 0, 0)).add('chest', (4.0, 0, 0)).add('wings', (38.0, 0, 42.0)).add('quills', (8.0, 0, 6.0)).add('tail1', (10.0, 0, 0)).add('at', (0, -0.004, -0.014))
    _steps(s, p, LONG, 0.040, 0.52)
    _, late = _waddles(s, p, 11.0, 9.0, 0.52)
    s.add('look', (0, 2.0, -4.0 * late)).add('wings', (0, 0, 7.0 * np.cos(2 * TAU * p)))
    return s


TURNS = 40


def shuffle(f):
    """It treads round where it stands, or a little back."""
    p = f / TURNS
    s = _at_ease(0, TURNS, 0)
    s.add('wings', (6.0, 0, 9.0))
    _steps(s, p, 0.05, 0.016, 0.6)
    _waddles(s, p, 5.0, 3.0, 0.6)
    return s


LIES = 84.0


def _lies(up=0.0):
    """On its breast on the snow, its head up, its feet out behind; `up`: how far it lifts its breast."""
    s = Pose((26.0, 66.0, 82.0))
    s.add('body', (LIES, 0, 0)).add('chest', (-7.0 - 5.0 * up, 0, 0)).add('at', (0, -0.034, 0.0)).add('wings', (-4.0, 0, 15.0)).add('tail1', (-34.0, 0, 0))
    for side in 'LR':
        s.add('foot' + side, (0.004 * (1 if side == 'L' else -1), 0.030, -0.140)).add('toes' + side, (152.0, 6.0, 0))
    return s


GLIDE = 168


def coast(f):
    """Down a slope: nothing of it does anything but its head, its flippers held a little off for balance and a foot put down now and then for a rudder."""
    u = f / GLIDE
    s = _lies(0.4)
    s.add('body', (0, 1.5 * wander(u, 0.4), 4.0 * wander(u, 0.9, ((1, 1.0), (3, 0.6))))).add('at', (0, 0.003 * abs(np.sin(TAU * 3 * u)), 0)).add('chest', (1.6 * np.sin(TAU * 3 * u), 0, 0))
    s.add('wings', (0, 0, 13.0 + 6.0 * wander(u, 0.2, ((2, 1.0), (3, 0.6))))).add('look', (9.0 * wander(u, 0.6), 2.0 * np.sin(TAU * 3 * u), 0)).add('reach', (0, 0.004 * np.sin(TAU * 3 * u + 1), 0))
    s.add('wingL', (-10.0, 0, 15.0), held(f, 40, 64, 10, 16)).add('toesL', (-38.0, 0, 0), held(f, 42, 62, 8, 14)).add('wingR', (-10.0, 0, 15.0), held(f, 112, 134, 10, 16)).add('toesR', (-38.0, 0, 0), held(f, 114, 132, 8, 14))
    return s


ROWS, FAR = 44, 0.86


def sled(f):
    """Along the flat: it kicks itself on with one foot and the other, and each flipper rows with the foot over against it."""
    p = f / ROWS
    s = _lies(0.2)
    for side, off, m in (('L', 0.0, 1), ('R', 0.5, -1)):
        q = (p + off) % 1.0
        kick = float(ramp(0.0, 0.42, q) * ramp(1.0, 0.55, q))  # drawn up under it, and driven back
        drawn = float(ramp(0.5, 0.95, q) + ramp(0.10, 0.0, q)) if q > 0.5 or q < 0.10 else 0.0
        s.add('foot' + side, (0, -0.010 * kick + 0.012 * drawn, -0.016 * kick + 0.072 * drawn)).add('toes' + side, (16.0 * kick - 58.0 * drawn, 0, 0))
        other = 'R' if side == 'L' else 'L'
        s.add('wing' + other, (-26.0 * drawn + 8.0 * kick, 0, 24.0 * drawn + 2.0 * kick)).add('body', (0, -3.0 * m * kick, 3.5 * m * kick))
    surge = np.cos(2 * TAU * (p - 0.28))
    s.add('at', (0, 0.002 * surge, 0.010 * surge)).add('chest', (-1.5 * surge, 0, 0)).add('look', (0, 2.0 * surge, 0))
    return s


DROP = 34


def drop(f):
    """It lets itself fall: a lean, a hop off both feet, down on its breast and on."""
    lean, falls, lands = float(ramp(0, 11, f)), float(ramp(8, 21, f)), beat(f, 19, 15)
    s = Pose(EASE)
    s.add('wings', (10.0, 0, 12.0))
    s.add('body', (24.0, 0, 0), lean * (1 - falls)).add('at', (0, -0.022, 0.018), lean * (1 - falls)).add('wings', (34.0, 0, 46.0), lean * (1 - falls)).add('at', (0, 0.050, 0.02), swing((f - 9) / 12.0))
    low = _lies()
    s.necks((26.0, 66.0, 82.0), falls)
    for part in set(s) | set(low):
        s[part] = s[part] * (1 - falls) + low[part] * falls
    s.add('chest', (-9.0, 0, 0), lands).add('look', (0, 9.0, 0), lands).add('wings', (0, 0, 26.0), lands).add('at', (0, -0.006, 0), lands).add('breast', (0, 0, -0.008), lands)
    return _clear(s)


RISE = 52


def rise(f):
    """Up: the bill and both flippers put to the snow, the feet brought under it, one heave; and it stands, shakes its tail, and looks as if it had never lain."""
    push, up, on = float(ramp(0, 15, f)), float(ramp(13, 32, f)), float(ramp(30, 44, f))
    s = _lies()
    s.necks((-46.0, -38.0, -50.0), push).to('look', (0, 58.0, 0), push).add('wings', (-64.0, 0, 26.0), push).add('chest', (-9.0, 0, 0), push).add('at', (0, 0.012, 0), push)
    to = Pose(EASE)
    to.add('wings', (10.0, 0, 15.0)).add('body', (11.0, 0, 0), 1 - on)
    s.necks(EASE, up)
    for part in set(s) | set(to):
        s[part] = s[part] * (1 - up) + to[part] * up
    s.add('at', (0, 0.020, 0), swing((f - 15) / 18.0)).add('body', (-5.0, 0, 0), beat(f, 28, 18)).add('wings', (0, 0, 20.0), beat(f, 27, 20)).add('tail1', (0, 24.0, 0), rung(f, 36, 7, 8)).add('look', (0, 0, 16.0), rung(f, 37, 7, 7))
    return _clear(s)


def clips(sk):
    of = lambda name, n, fn, **more: small.solved(sk, name, n, lambda f: BIRD.posed(fn(f)), **more)  # noqa: E731
    return [
        of('sit', REST, sit, loop=True), of('alert', PEER, alert, loop=True), of('call', CALL, call), of('huddle', COLD, huddle, loop=True),
        of('walk', WALK, walk, loop=True, stride=STRIDE, markers={'stepL': [1], 'stepR': [1 + WALK // 2]}), of('run', HURRY, run, loop=True, stride=LONG, markers={'stepL': [1], 'stepR': [1 + HURRY // 2]}), of('shuffle', TURNS, shuffle, loop=True, stride=0.05),
        of('drop', DROP, drop), of('coast', GLIDE, coast, loop=True), of('sled', ROWS, sled, loop=True, stride=FAR), of('rise', RISE, rise),
    ]


def kind(name):
    ASIDE, AHEAD, BEHIND, QUARTER = (-1.57, 0.04), (0.0, 0.06), (3.14, 0.12), (-0.7, 0.18)
    sheet = [('sit', 0, AHEAD), ('sit', 0, ASIDE), ('sit', 0, BEHIND), ('sit', 120, QUARTER), ('sit', 240, ASIDE), ('sit', 352, AHEAD), ('sit', 570, QUARTER), ('alert', 120, ASIDE), ('alert', 120, AHEAD), ('alert', 262, ASIDE),
             ('call', 44, ASIDE), ('call', 44, AHEAD), ('huddle', 0, ASIDE), ('huddle', 0, QUARTER), ('sit', 120, QUARTER, 'young'),
             *[('walk', round(WALK * k / 8), ASIDE) for k in range(0, 8)], ('walk', 11, AHEAD), ('walk', 29, AHEAD),
             *[('run', round(HURRY * k / 4), ASIDE) for k in range(4)], ('run', 7, AHEAD),
             *[('drop', k, ASIDE) for k in (6, 12, 16, 22, 34)], *[('sled', round(ROWS * k / 4), ASIDE) for k in range(4)], ('coast', 52, QUARTER),
             *[('rise', k, ASIDE) for k in (10, 18, 24, 30, 42)], ('sit', 120, QUARTER, 'soiled')]
    return Kind(size=1.0, placed=None, skeleton=lambda: BIRD.sk, weights=None, clips=clips, sheet=sheet, limits=(5200, 1700, 520), height=0.76,
                made=lambda: Body(standing(), paint, coats={w: partial(paint, which=w) for w in ('young', 'soiled')}, plates=plates(), step=0.0046, base=12000, page=512, soft=0.022, rounds=6,
                                  charts={'breast': 'trunk', 'chest': 'trunk', 'body': 'trunk', 'neck1': 'trunk', 'neck2': 'neck'}, boost={'head': 1.7, 'jaw': 1.4}),
                anchors={'eyeL': ('head', EYE), 'eyeR': ('head', (-EYE[0], *EYE[1:]))})
