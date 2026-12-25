"""
Hypnos under the light, and the abyss (docs/creature_models/hypnos.md): what he does only when hunted. "A shaft of horrible red-gold light
... which streamed only upon the recumbent head of the troubled sleeper": it falls on him from the north-east (data/beamStyles.ts), it
throws his head back and bows him under it, and when his brow comes down it goes out of him, for his brow is brought down to the game's
own line (`RAY`, `SWEPT`). Then again from his other side; or he is bent double and turned round under it as on a pin, his left foot's
ball the pin, the other foot stepping him round (`Pivot`). The abyss is sleep's: his hands draw all there is in to him, he leans back and
is asleep with his arms crossed on his breast; and he wakes.
"""

from __future__ import annotations

from math import pi, sin

import numpy as np

from hypnos_blows import TEMPLE, gripped
from hypnos_ways import arms, browed, elbows, face, hands, laid, led, lived, palms, shaken, smooth, standing, strung
from keykit import Clip
from rig import euler, qrot


RAY, SWEPT = 1.37, 1.08  # his brow's height as the light goes out of it, metres: a ray's line is at 1.35 (COMBAT.muzzleHeight), the turning shaft's at 1.0


def _told(name, sk, mod, frames):
    return Clip(name, frames, base=mod.base(sk))


def struck(mod, sk, side=0.0, L=(0.41, -0.31, -0.13), R=(0.45, -0.08, -0.04)):
    """Under the light: the head flung back into it, the breast arched, one arm flung open and the other fallen behind him. `side` leans
    it (+ to his left)."""
    return palms(mod, sk, {'hips': (0.012 * side, -0.020, -0.060), 'hips_rot': (-13, 7 * side, 0), 'spine': (-13, 5 * side, 2 * side),
                           'chest': (-17, 7 * side, 5 * side + 12 * (L[1] - R[1])), 'neck': (-15, 4 * side, 0), 'head': (-13, 9 * side, 5 * side),
                           'jaw': (9, 0, 0),
                           'clavL': (0, 0, 6 + 34 * L[1]), 'clavR': (0, 0, -6 - 34 * R[1]), **face(wide=1.0, fear=1.0, round_=0.3), **arms(L=L, R=R),
                           **elbows(L=(0.3, -0.5, -0.9), R=(0.3, -0.5, -0.9)), **hands(curl=2, spread=14)},
                 L=((0.0, 0.5, 0.9), (0.7, 1.6 * L[1], -0.2)), R=((0.0, 0.5, 0.9), (-0.7, 1.6 * R[1], -0.2)))


def loosed(mod, sk, side=0.0, L=(0.28, -0.35, -0.30), R=(0.41, -0.10, -0.25)):
    """The brow brought down and the light gone out of it: the trunk bowed over the hips, the face still up along the line, the arms thrown
    behind, one high and one low."""
    return browed(mod, sk, palms(mod, sk,
                                 {'hips': (0.0, -0.090, -0.030), 'hips_rot': (14, -3 * side, 0), 'spine': (10, -3 * side, 0),
                                   'chest': (11, -4 * side, 12 * (L[1] - R[1])), 'neck': (-7, 0, 0), 'head': (-10, 2 * side, 0), 'jaw': (12, 0, 0),
                                           'clavL': (0, 0, 2), 'clavR': (0, 0, -2), **face(wide=1.0, fear=1.0, round_=0.5), **arms(L=L, R=R),
                                           **elbows(L=(0.5, 0.6, -0.6), R=(0.5, 0.6, -0.6)), **hands(curl=-4, spread=14)},
                                 L=((0.0, -0.4, -0.9), (0.6, 0.0, -0.7)), R=((0.0, -0.4, -0.9), (-0.6, 0.0, -0.7))), RAY)


def bowed(mod, sk, L, R, lean=0.0):
    """Bent double under it, his brow down on the turning shaft's line and leading, the arms flung out by his turn."""
    return browed(mod, sk, palms(mod, sk,
                                 {'hips': (0.0, -0.100, -0.130), 'hips_rot': (24, 3, lean), 'spine': (16, 3, 0.5 * lean), 'chest': (18, 5, lean),
                                   'neck': (-14, 4, 0), 'head': (-16, 6, 2), 'jaw': (12, 0, 0),
                                           'clavL': (0, 0, 2), 'clavR': (0, 0, -2), **face(wide=1.0, fear=1.0, round_=0.5), **arms(L=L, R=R),
                                           **elbows(L=(0.4, 0.7, -0.5), R=(0.4, 0.7, -0.5)), **hands(curl=-4, spread=14)},
                                 L=((0.2, -0.7, -0.5), (0.9, 0.1, -0.4)), R=((-0.2, -0.8, 0.4), (-0.9, 0.2, -0.2))), SWEPT)


def again(mod, sk):
    """Half risen from it and wrenched aside, his left shoulder dropped: from here it takes him the second time."""
    return palms(mod, sk, {'hips': (-0.012, -0.075, 0.020), 'hips_rot': (6, -8, 0), 'spine': (5, -5, -2), 'chest': (7, -9, -5), 'neck': (0, -4, 0),
                           'head': (3, -9, -5), 'jaw': (6, 0, 0), 'clavL': (0, 0, -3), 'clavR': (0, 0, -2),
                           **face(wide=0.85, fear=0.9, round_=0.2), **arms(L=(0.06, -0.50, 0.17), R=(0.20, -0.44, -0.02)), **hands(curl=6, spread=6)},
                           L=((-0.6, -0.2, -0.6), (0, -0.9, 0.3)), R=((0.5, 0.0, -0.8), (-0.2, -0.9, 0)))


def ray(sk, mod):
    """It finds him: a start, a look up, and it flings his head back and holds him so; then the brow comes down and it goes out of him."""
    c = _told('hypnos_ray', sk, mod, 57)
    found = palms(mod, sk, {'hips': (-0.008, -0.045, -0.015), 'hips_rot': (2, 0, 0), 'chest': (0, -7, 0), 'neck': (-5, -7, 0), 'head': (-17, -18, 5),
                            'jaw': (5, 0, 0), 'clavL': (0, 0, 4), 'clavR': (0, 0, -6), **face(wide=1.0, fear=1.0),
                           **arms(L=(0.08, -0.18, 0.36), R=(0.14, -0.02, 0.34)), **elbows(L=(0.9, -0.6, -0.1), R=(0.9, -0.6, -0.1)),
                           **hands(curl=0, spread=10)}, L=((0.0, 0.5, 0.8), (0, 0.8, -0.3)), R=((0.0, 0.7, 0.7), (0, 0.7, -0.6)))
    held = struck(mod, sk)
    more = {**held, 'chest': (-20, 0, -5), 'head': (-16, 3, 2), 'jaw': (12, 0, 0), 'clavR': (0, 0, -9),
            'hangL': held['hangL'] + [-0.04, -0.07, -0.03], 'hangR': held['hangR'] + [0.03, 0.13, 0.02]}
    down = loosed(mod, sk)
    after = {'hips': down['hips'] + [0.0, -0.030, 0.015], 'chest': (15, 0, -1), 'head': (-5, 0, 0)}
    strung(c, [(7, 'out', 0.3, found), *led(5, (18, 'smooth', 0.3, held), side='R'), *led(2, (36, 'smooth', 0.1, more), side='R'),
               *led(3, (44, 'in', 0.0, down), side='R'), (49, 'out', 0.2, after)], end=again(mod, sk))
    return standing(shaken(lived(c, mod), 14, 40), mod)


def ray_twice(sk, mod):
    """Before he is upright it has him again, from the other side; and when it has gone he hangs over his own knees, breathing."""
    c = _told('hypnos_ray_2', sk, mod, 79)
    held = struck(mod, sk, 1.0, L=(0.45, -0.10, -0.05), R=(0.41, -0.31, -0.13))
    held = palms(mod, sk, {**held, 'clavR': (0, 0, -8), **arms(R=(0.26, 0.10, 0.28)), **elbows(R=(0.9, -0.4, -0.2))},
                 R=((0.2, 0.7, 0.6), (0.3, 0.7, -0.5)))  # one hand up against it
    more = {**held, 'chest': (-20, 8, 8), 'head': (-15, 10, 5), 'clavL': (0, 0, 9), 'hangL': held['hangL'] + [-0.03, 0.11, 0.02],
            'hangR': held['hangR'] + [0.02, -0.05, 0.03]}
    down = loosed(mod, sk, 1.0, L=(0.41, -0.10, -0.25), R=(0.28, -0.35, -0.30))
    hung = {'hips': (0.0, -0.150, -0.040), 'hips_rot': (22, 0, 0), 'spine': (15, 0, 0), 'chest': (13, 3, 0), 'neck': (-2, 0, 0), 'head': (22, -3, 2),
            'jaw': (8, 0, 0), 'clavL': (0, 0, 4), 'clavR': (0, 0, -4), **face(wide=0.6, fear=0.7, round_=0.2),
            **arms(L=(0.02, -0.46, 0.10), R=(0.02, -0.46, 0.08)), **elbows(L=(1.0, 0.0, -0.4), R=(1.0, 0.0, -0.4)), **hands(curl=18, thumb=0, spread=6)}
    for _ in range(2):
        hung = palms(mod, sk, hung, L=((-0.1, -0.7, -0.7), (-0.2, -0.7, 0.7)), R=((0.1, -0.7, -0.7), (0.2, -0.7, 0.7)))
        hung = laid(mod, sk, laid(mod, sk, hung, 'L', (0.112, 0.610, 0.098), 'thighL'), 'R', (-0.112, 0.625, 0.098), 'thighR')
    heaved = {**hung, 'chest': (10, 2, 0), 'head': (14, 4, 0), 'hips': (0.0, -0.140, -0.040)}
    for s in 'LR':  # the hands stay where they bear on the knees as he breathes over them
        heaved = laid(mod, sk, heaved, s, (0.112 if s == 'L' else -0.112, 0.610 if s == 'L' else 0.625, 0.098), 'thigh' + s)
    strung(c, [*led(5, (12, 'smooth', 0.3, held)), *led(2, (25, 'smooth', 0.1, more)), *led(3, (32, 'in', 0.0, down)),
               *led(3, (47, 'smooth', 0.2, hung)), (57, 'smooth', 0.2, heaved), (65, 'smooth', 0.2, hung)], start=again(mod, sk))
    return standing(shaken(lived(c, mod), 8, 29), mod)


class Pivot:
    """He is turned on the spot by `yaw(f)` degrees (+ to his left): his left foot steps under him and turns on its ball, its heel a little
    raised, from `on` to `off`; his right foot, set down behind him through each of `steps` [(lands, leaves)] and off the ground between them,
    steps him round, from the frame `first` it leaves its own place to the frame `last` it is back in it; and his arms, keyed as if he
    faced ahead, go with him."""

    PIN = np.array([0.035, 0.0, 0.030])
    HEEL = 11.0
    BEHIND = (-140.0, 0.250)  # where the right foot stands from him as he goes round: its bearing from his front (behind him, under his hips as he is
    # bowed: beside him, at -92, it lifted the thigh level, up through the front of the coat), and how far out

    def __init__(self, c, mod, yaw, on, off, first, steps, last):
        self.yaw, self.on, self.off = yaw, on, off
        self.home = {s: np.asarray(c.base['foot' + s], float) for s in 'LR'}
        self.turn = {s: float(np.asarray(c.base['foot' + s + '_rot'], float)[1]) for s in 'LR'}
        x, _, z = self.home['R']
        own = (float(np.degrees(np.arctan2(x, z))), float(np.hypot(x, z)), 0.0)
        self.spots = [(-1, first, *own), *(self._behind(*step) for step in steps), (last, c.frames + 1, *own)]
        ankle, ball = np.asarray(mod.J['ankle'], float), np.asarray(mod.J['ball'], float)
        self.arm = np.array([ankle[0] - ball[0], ankle[1], ankle[2] - ball[2]])  # the left ankle from its ball's print
        self.print = self.home['L'] - qrot(euler(0.0, self.turn['L'], 0.0), self.arm)

    def _behind(self, lands, leaves):
        """A place of the right foot: (lands, leaves, its bearing about him, how far out, the way it points), for the middle of his turn over it."""
        turned = [self.yaw(f) for f in range(lands, leaves + 1)]
        middle = (min(turned) + max(turned)) / 2
        return (lands, leaves, middle + self.BEHIND[0], self.BEHIND[1], middle)

    def left(self, f, ch):
        a, b = smooth(*self.on, f), smooth(*self.off, f)
        pin = a * (1.0 - b)
        up = 0.045 * (sin(pi * a) + sin(pi * b))
        way = (self.HEEL * pin, self.turn['L'] + self.yaw(f), 0.0)
        ch['footL'] = self.print + (self.PIN - self.print) * pin + [0.0, up, 0.0] + qrot(euler(*way), self.arm)
        ch['footL_rot'] = way
        ch['toeL'] = (self.HEEL * pin,)

    def right(self, f, ch):
        """Between two of its places it goes round him on an arc, off the ground."""
        spots = self.spots
        k = max(i for i, spot in enumerate(spots) if f >= spot[0])
        leaves, at, up = spots[k][1], np.array(spots[k][2:]), 0.0
        if f > leaves and k + 1 < len(spots):
            u = (f - leaves) / (spots[k + 1][0] - leaves)
            at, up = at + (np.array(spots[k + 1][2:]) - at) * smooth(0.0, 1.0, u), sin(pi * u)
        bearing, far, points = at
        ch['footR'] = qrot(euler(0.0, bearing, 0.0), np.array([0.0, 0.0, far])) + [0.0, self.home['R'][1] + 0.060 * up, 0.0]
        ch['footR_rot'] = (10.0 * up, self.turn['R'] + points, 0.0)

    def __call__(self, f, ch):
        q = euler(0.0, self.yaw(f), 0.0)
        ch['root_rot'] = (0.0, self.yaw(f), 0.0)
        for s in 'LR':
            for name in ('hang', 'elbow', 'knee'):
                ch[name + s] = qrot(q, ch.v(name + s))
        self.left(f, ch)
        self.right(f, ch)


SWEEP = (46, 102, -130.0, 130.0)  # the beam's own turn (src/systems/strikes.ts beamLine): its frames and its bearings, his left +


def _hermite(u, a, b, m0, m1):
    return (2 * u ** 3 - 3 * u ** 2 + 1) * a + (u ** 3 - 2 * u ** 2 + u) * m0 + (-2 * u ** 3 + 3 * u ** 2) * b + (u ** 3 - u ** 2) * m1


def wheel(f):
    """His turn under the light, degrees: wound round to his right as it takes him, turned with the beam, then slowed, and come round."""
    f0, f1, a, b = SWEEP
    pace = (b - a) / (f1 - f0)
    at = lambda g: a + pace * (g - f0 + 0.5)  # noqa: E731
    if f <= 6:
        return 0.0
    if f <= 39:
        return (a - 4.0) * smooth(6, 39, f)
    if f <= f0:
        return _hermite((f - 39) / (f0 - 39), a - 4.0, at(f0), 0.0, pace * (f0 - 39))
    if f <= f1:
        return at(f)
    if f <= f1 + 9:
        return _hermite((f - f1) / 9.0, at(f1), b + 21.0, pace * 9.0, 0.0)
    return (b + 21.0) * (1.0 - smooth(f1 + 10, 138, f))


def circle(sk, mod):
    """The same light; and it turns him under it, round and round to his left, the brow leading, all the rest of him after."""
    c = _told('hypnos_circle', sk, mod, 144)
    found = palms(mod, sk, {'hips': (0.0, -0.040, -0.010), 'chest': (0, -6, 0), 'neck': (-5, -9, 0), 'head': (-18, -20, 5), 'jaw': (5, 0, 0),
                            'clavL': (0, 0, 5), 'clavR': (0, 0, -5), **face(wide=1.0, fear=1.0),
                            **arms(L=(0.06, 0.05, 0.33), R=(0.14, -0.10, 0.36)), **elbows(L=(0.9, -0.6, -0.1), R=(0.9, -0.6, -0.1)),
                            **hands(curl=0, spread=10)}, L=((0.0, 0.7, 0.7), (0, 0.7, -0.6)), R=((0.0, 0.5, 0.8), (0, 0.8, -0.3)))
    held = struck(mod, sk, -0.5)
    more = {**held, 'chest': (-20, -3, -6), 'clavR': (0, 0, -9), 'hangL': held['hangL'] + [-0.04, -0.06, 0.0], 'hangR': held['hangR'] + [0.02, 0.13, 0.0]}
    down = bowed(mod, sk, L=(0.28, -0.40, -0.24), R=(0.42, -0.16, -0.22))
    borne = bowed(mod, sk, L=(0.38, -0.31, -0.22), R=(0.50, -0.02, -0.08), lean=2.0)
    flung = bowed(mod, sk, L=(0.47, -0.17, -0.14), R=(0.51, 0.10, 0.02), lean=4.0)
    reels = palms(mod, sk, {'hips': (0.020, -0.090, -0.010), 'hips_rot': (4, -4, 3), 'spine': (4, -4, 2), 'chest': (6, -8, 3), 'neck': (2, -4, 0),
                            'head': (14, -8, 5), 'jaw': (7, 0, 0), 'clavL': (0, 0, 0), 'clavR': (0, 0, 0), **face(wide=0.6, fear=0.8, round_=0.1),
                            **arms(L=(0.24, -0.42, 0.16), R=(0.10, -0.40, 0.30)), **hands(curl=4, spread=6)}, L=((-0.3, -0.7, 0.4), (0.3, -0.8, 0.4)),
                            R=((0.4, -0.6, -0.4), (0, -0.7, 0.7)))
    dazed = {'hips': (0.008, -0.060, -0.010), 'hips_rot': (2, 0, 0), 'spine': (3, 0, 0), 'chest': (5, 5, 0), 'neck': (3, 3, 0), 'head': (12, 5, -3),
             'jaw': (4, 0, 0), **face(wide=0.35, fear=0.7, round_=0.0), **arms(L=(-0.06, 0.20, 0.24), R=(0.08, -0.42, 0.22)),
             **elbows(L=(0.8, -0.7, 0.3), R=(0.9, -0.5, -0.4)), **hands(curl=22, spread=4)}
    for _ in range(2):  # his left hand to his brow
        dazed = laid(mod, sk, palms(mod, sk, dazed, L=((-0.3, 0.0, -1.0), (-0.8, 0.5, 0.0))), 'L', (0.030, 1.950, 0.185))
    strung(c, [(8, 'out', 0.3, found), *led(5, (20, 'smooth', 0.3, held), side='R'), *led(2, (35, 'smooth', 0.1, more), side='R'),
               *led(4, (46, 'smooth', 0.0, down), side='R'), (68, 'smooth', 0.3, borne), (102, 'smooth', 0.1, flung),
               *led(4, (114, 'smooth', 0.3, reels)), (128, 'smooth', 0.3, dazed)])
    lived(c, mod)
    shaken(c, 14, 42)
    c.layer(Pivot(c, mod, wheel, (10, 18), (127, 134), 4,
                  [(10, 18), (24, 31), (36, 50), (56, 63), (69, 76), (82, 88), (94, 102), (108, 114), (119, 122), (126, 135)], 142))
    c.plant('ballL', 19, 126)
    return c


CROSSED = {'L': (-0.018, 1.352, 0.192), 'R': (0.026, 1.334, 0.152)}  # his right palm on his breast, his left upon the back of it


def laid_out(mod, sk, **more):
    """Asleep on his feet with his hands laid one over the other on his breast, as the dead are laid (where the abyss is deepest, and he wakes)."""
    out = {'hips': (0.0, -0.060, -0.060), 'hips_rot': (-9, 0, 0), 'spine': (-7, 0, 0), 'chest': (-6, 0, 0), 'neck': (-2, 0, 0), 'head': (33, 0, 0),
           'jaw': (0, 0, 0), 'clavL': (0, 0, -2), 'clavR': (0, 0, 2), **face(lids=1.0, wide=0.0, fear=0.0, brow=0.0, furl=1.0, round_=0.0),
           **arms(L=(-0.16, -0.20, 0.22), R=(-0.16, -0.24, 0.22)), **elbows(L=(0.9, -0.7, 0.2), R=(0.9, -0.7, 0.2)),
           **hands(curl=10, thumb=6, spread=2), **more}
    for _ in range(2):
        out = palms(mod, sk, out, L=((0.0, -0.1, -1.0), (-0.75, 0.6, 0.0)), R=((0.0, -0.1, -1.0), (0.7, 0.7, 0.0)))
        out = laid(mod, sk, laid(mod, sk, out, 'L', CROSSED['L'], 'chest'), 'R', CROSSED['R'], 'chest')
    return out


def abyss(sk, mod):
    """His hands go out to all there is and draw it in, one after the other; the lids come down; and he leans back into sleep."""
    c = _told('hypnos_abyss', sk, mod, 77)
    dread = palms(mod, sk, {'hips': (0.0, -0.050, -0.030), 'chest': (0, 0, 0), 'neck': (0, 0, 0), 'head': (0, 0, 0), 'clavL': (0, 0, 4),
                            'clavR': (0, 0, -4), 'jaw': (5, 0, 0), **face(wide=1.0, fear=1.0),
                            **arms(L=(0.02, -0.18, 0.28), R=(0.02, -0.22, 0.27)), **elbows(L=(0.9, -0.5, 0.0), R=(0.9, -0.5, 0.0)),
                            **hands(curl=16, spread=4)}, L=((-0.3, 0.2, 0.9), (0, 0.9, 0.2)), R=((0.3, 0.2, 0.9), (0, 0.9, 0.2)))
    out_ = palms(mod, sk, {'hips': (0.0, -0.040, -0.020), 'hips_rot': (-6, 0, 0), 'spine': (-6, 0, 0), 'chest': (-8, 0, 0), 'neck': (-4, 0, 0),
                           'head': (2, 0, 0), 'clavL': (0, 0, -2), 'clavR': (0, 0, 2), 'jaw': (2, 0, 0),
                           **face(lids=0.45, wide=0.25, fear=0.6, furl=0.0),
                           **arms(L=(0.27, 0.03, 0.46), R=(0.25, -0.17, 0.46)), **elbows(L=(0.6, -0.8, -0.2), R=(0.6, -0.8, -0.2)),
                           **hands(curl=-8, thumb=0, spread=14)}, L=((-0.1, 0.9, 0.3), (0.4, 0.1, 0.9)), R=((0.1, 0.9, 0.3), (-0.4, 0.1, 0.9)))
    pull = lambda s, near: palms(mod, sk,
                                 {'hang' + s: arms(**{s: (0.03, -0.20, 0.26) if near else (0.20, -0.08, 0.47)})['hang' + s],
                                   'elbow' + s: elbows(**{s: (0.9, -0.6, -0.1)})['elbow' + s],  # noqa: E731
                                           'curl' + s: (48.0 if near else 0.0,), 'chest': (-11, 5 if (s == 'L') == near else -5, 0),
                                           'spine': (-8, 0, 0), 'hips_rot': (-9, 0, 0)},
                                 **{s: ((0.0, 0.5, -0.9), (0.0, 0.8, 0.2)) if near else ((0.0, 0.9, 0.3), (0.0, 0.2, 1.0))})
    only = lambda p, s: {k: v for k, v in p.items() if k.endswith(s) and not k.startswith('hips')}  # noqa: E731
    sleep = laid_out(mod, sk)
    leans = {'hips': (0.0, -0.045, -0.085), 'hips_rot': (-11, 0, 0), 'spine': (-10, 0, 0), 'chest': (-14, 0, 0), 'neck': (-9, 0, 0),
             'head': (-2, 0, 3), 'jaw': (0, 0, 0), **face(lids=1.0, wide=0.0, fear=0.15, brow=0.1, furl=0.7)}
    strung(c, [(8, 'out', 0.3, dread), *led(5, (20, 'smooth', 0.3, out_)),
               (33, 'smooth', 0.0, only(pull('L', True), 'L')), (36, 'smooth', 0.0, only(pull('R', False), 'R')),
               (45, 'smooth', 0.0, only(pull('L', False), 'L')), (47, 'smooth', 0.0, only(pull('R', True), 'R')),
               (40, 'smooth', 0.2, {'hips_rot': (-9, 0, 0), 'spine': (-8, 0, 0), 'chest': (-11, 5, 0), 'head': (2, 3, 0),
                                    **face(lids=0.85, wide=0.0, fear=0.3, furl=0.3)}), (55, 'smooth', 0.4, leans)], end=sleep)
    return standing(lived(c, mod), mod)


def wakes(sk, mod):
    """Something takes hold of the sleeper; and he wakes: the eyes, the mouth and the arms fly open."""
    c = _told('hypnos_abyss_burst', sk, mod, 71)
    sleep = laid_out(mod, sk)
    tight = laid_out(mod, sk, hips=(0.0, -0.115, -0.030), hips_rot=(-2, 0, 0), spine=(3, 0, 0), chest=(6, 0, 0), neck=(4, 0, 0), head=(32, 0, 0),
                     clavL=(0, 0, 4), clavR=(0, 0, -4))
    awake = palms(mod, sk, {'hips': (0.0, -0.005, -0.060), 'hips_rot': (-12, 0, 0), 'spine': (-13, 0, 0), 'chest': (-18, 3, 5), 'neck': (-13, 0, 0),
                            'head': (-10, 2, -3), 'jaw': (15, 0, 0), 'clavL': (0, 0, 9), 'clavR': (0, 0, -2),
                            **face(lids=0.0, wide=1.0, fear=1.0, brow=1.0, round_=0.5, furl=-0.45),
                            **arms(L=(0.42, 0.31, 0.13), R=(0.49, 0.09, 0.13)), **elbows(L=(0.6, -0.8, -0.3), R=(0.6, -0.8, -0.3)),
                            **hands(curl=-8, thumb=0, spread=16)},
                  L=((0.0, 0.3, 0.9), (0.9, 0.5, 0.0)), R=((0.0, 0.3, 0.9), (-0.9, 0.4, 0.0)))
    past = {**awake, 'chest': (-20, 5, 7), 'head': (-12, 4, -4), 'hangL': awake['hangL'] + [-0.05, 0.08, -0.05], 'hangR': awake['hangR'] + [0.0, -0.12, 0.0]}
    # (out before him, never through his own shoulders)
    parted = palms(mod, sk, {**arms(L=(0.11, -0.02, 0.42), R=(0.13, -0.08, 0.41)), **elbows(L=(0.8, -0.7, 0.0), R=(0.8, -0.7, 0.0)),
                             **hands(curl=2, thumb=2, spread=10)}, L=((0.2, 0.0, 1.0), (0.1, 0.9, 0.2)), R=((-0.2, 0.0, 1.0), (-0.1, 0.9, 0.2)))
    falls = palms(mod, sk, {'hips': (0.010, -0.110, 0.045), 'hips_rot': (8, 0, 0), 'spine': (8, 0, 0), 'chest': (10, 5, 2), 'neck': (2, 0, 0),
                            'head': (13, 6, 3), 'jaw': (7, 0, 0), 'clavL': (0, 0, 0), 'clavR': (0, 0, 0),
                            **face(wide=0.8, fear=0.9, round_=0.2, furl=0.0, brow=0.8),
                            **arms(L=(0.12, -0.43, 0.32), R=(0.16, -0.40, 0.30)), **hands(curl=4, thumb=6, spread=8)},
                            L=((-0.3, -0.8, 0.3), (0, -0.4, 0.9)), R=((0.3, -0.8, 0.3), (0, -0.4, 0.9)))
    where = gripped(mod, sk, {'hips': (0.0, -0.045, -0.010), 'chest': (2, 13, 0), 'neck': (-2, 9, 0), 'head': (-5, 19, 0), 'jaw': (4, 0, 0),
                              **face(wide=0.95, fear=0.8, round_=0.0)}, TEMPLE, 10)
    where = {k: v for k, v in where.items() if not (k.endswith('R') and k[:4] in ('hang', 'elbo', 'wris', 'curl', 'thum', 'spre'))}  # (one hand to his head)
    strung(c, [(8, 'smooth', 0.0, tight), *led(3, (11, 'in', 0.0, parted)), *led(5, (14, 'out', 0.0, awake)), *led(3, (24, 'smooth', 0.1, past)),
               (37, 'smooth', 0.4, falls), (52, 'smooth', 0.4, where)], start=sleep)
    c.mark(hit0=14, hit1=20)
    return standing(shaken(lived(c, mod), 1, 13, 0.9), mod)


def lit():
    return [ray, ray_twice, circle, abyss, wakes]


