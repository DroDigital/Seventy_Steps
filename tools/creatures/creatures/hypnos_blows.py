"""
Hypnos's blows but for his light (docs/creature_models/hypnos.md; hypnos_light.py). Asleep he does each as a dreamer does, slowly and whole:
he lowers his head and lets you see his eyes; he falls asleep where he stands and is bent over you, and his crown opens as he straightens;
he breathes the "viscous, uncouth clouds or vapours" out over his hands; he draws Corona Borealis, "whose scintillant semicircle of stars"
he dreads, over his own head and brings it down; he stands as a clock's two hands do and lets them part. Hunted, he seizes on you with
eyes and hands together, for he cannot bear to be alone; and sleep, which he fears, drags him under by the head and he tears himself out.

Each is made of whole poses his body passes through, the parts one after another, and of his arms one always before the other
(hypnos_ways.strung, led).
"""

from __future__ import annotations

from math import cos, radians, sin, sqrt

import numpy as np

from hypnos_ways import arms, elbows, face, hand, hands, laid, led, lived, palms, shaken, standing, strung
from keykit import Clip

UP, DOWN, AHEAD = (0.0, 1.0, 0.0), (0.0, -1.0, 0.0), (0.0, 0.0, 1.0)
OPEN = -0.45  # the poppies flung open (the shape `furl`, past flat)


def _told(name, sk, mod, frames):
    return Clip(name, frames, base=mod.base(sk))


def eyes_asleep(sk, mod):
    """The head goes down and the lids with it; then, the head still low, they lift slowly and all the way, and he leans to you."""
    c = _told('hypnos_eyes', sk, mod, 90)
    sunk = palms(mod, sk, {'hips': (0.0, -0.010, -0.030), 'spine': (1, 0, 0), 'chest': (3, 1, 0), 'neck': (9, 0, 0), 'head': (14, 3, 0),
                           **face(lids=0.96, wide=0.0),
                           **arms(L=(0.10, -0.535, 0.13), R=(0.10, -0.545, 0.09))}, L=((-0.7, 0.0, 0.5), (0, -1, 0.3)))
    held = palms(mod, sk, {'hips': (0.004, -0.022, 0.070), 'hips_rot': (4, 0, 0), 'spine': (4, 0, 0), 'chest': (6, -3, 0), 'neck': (11, 0, 0),
                           'head': (-7, 0, -1),
                           **face(lids=0.0, wide=0.35), **arms(L=(0.17, -0.36, 0.40), R=(0.17, -0.50, 0.17)),
                           **hand('L', curl=2, fingers=(-8, 0, 6, 12), spread=8)},
                 L=((0.0, 0.95, 0.35), (0.1, 0.15, 1.0)), R=((0.5, 0.2, 0.8), (0, -0.9, 0.4)))
    more = {**held, 'hips': (0.006, -0.028, 0.095), 'chest': (8, -4, 0), 'neck': (12, 0, 0), 'head': (-9, 0, -2),
            'hangL': held['hangL'] + [0.0, 0.02, 0.03], **face(lids=0.0, wide=0.5)}
    let = palms(mod, sk, {'hips': (0.0, -0.010, 0.010), 'hips_rot': (1, 0, 0), 'spine': (1, 0, 0), 'chest': (2, 0, 0), 'neck': (4, 0, 0),
                          'head': (6, -2, 1), **face(lids=0.70, wide=0.0),
                          **arms(L=(0.14, -0.50, 0.22), R=(0.11, -0.54, 0.09))}, L=((-0.5, 0.0, 0.8), (0, -0.9, 0.4)))
    strung(c, [(11, 'smooth', 0.4, sunk), (28, 'smooth', 0.2, held), (50, 'linear', 0.3, more), (66, 'smooth', 0.8, let)])
    return standing(lived(c, mod), mod)


def eyes_hunted(sk, mod):
    """A look up at what hunts him; and he turns from it and seizes on you, both hands out, imploring, the eyes as wide as they go."""
    c = _told('hypnos_eyes', sk, mod, 90)
    sky = palms(mod, sk, {'hips': (0.012, -0.015, -0.020), 'chest': (-3, 10, 0), 'neck': (-8, 13, 0), 'head': (-19, 31, -6),
                          **face(wide=1.0, fear=0.8), **arms(L=(0.05, -0.12, 0.36), R=(0.04, -0.30, 0.30))},
                L=((0.2, 0.7, 0.7), (0.2, 0.6, -0.5)))
    seized = palms(mod, sk, {'hips': (0.0, -0.045, 0.090), 'hips_rot': (4, 0, 0), 'spine': (3, 0, 0), 'chest': (5, -3, 0), 'neck': (3, 0, 0),
                             'head': (-5, 0, 0), 'jaw': (5, 0, 0),
                             **face(wide=1.0, fear=0.9, round_=0.25), **arms(L=(0.06, -0.14, 0.50), R=(0.12, -0.27, 0.44)),
                             **elbows(L=(0.8, -0.7, 0.0), R=(0.8, -0.7, 0.0)), **hands(curl=-2, spread=12)},
                   L=((0.0, 0.8, 0.6), (0, 0.3, 1.0)), R=((0.2, 0.9, 0.4), (0, 0.2, 1.0)))
    more = {**seized, 'hips': (0.0, -0.055, 0.120), 'chest': (7, -4, 0), 'hangL': seized['hangL'] + [0.0, 0.03, 0.025],
            'hangR': seized['hangR'] + [0.0, 0.03, 0.05], 'jaw': (7, 0, 0)}
    shrunk = palms(mod, sk, {'hips': (0.0, -0.040, -0.050), 'hips_rot': (-2, 0, 0), 'spine': (2, 0, 0), 'chest': (0, 6, 0), 'neck': (2, 4, 0),
                             'head': (6, 10, 2), 'jaw': (3, 0, 0), **face(wide=0.8, fear=0.8, round_=0.0),
                             **arms(L=(-0.02, -0.19, 0.25), R=(-0.02, -0.26, 0.23)), **elbows(L=(0.9, -0.5, 0.1), R=(0.9, -0.5, 0.1)),
                             **hands(curl=20, spread=2)},
                   L=((-0.4, 0.0, -0.9), (-0.6, 0.6, 0.0)), R=((0.4, 0.0, -0.9), (0.6, 0.6, 0.0)))
    strung(c, [(8, 'out', 0.5, sky), (15, 'linear', 0.3, {**sky, 'head': (-21, 33, -6)}), *led(4, (25, 'out', 0.3, seized)),
               (50, 'linear', 0.3, more), (61, 'out', 0.7, shrunk)])
    return standing(shaken(lived(c, mod), 26, 50, 0.5), mod)


def over_asleep(mod, sk):
    """Bent over you asleep, the crown shut (where his going ends and his coming begins)."""
    return palms(mod, sk, {'hips': (0.0, -0.075, 0.010), 'hips_rot': (12, 0, 0), 'spine': (13, 0, 0), 'chest': (15, 3, 0), 'neck': (9, 0, 0),
                           'head': (10, 3, -3), **face(lids=1.0, wide=0.0, furl=1.0),
                           **arms(L=(0.08, -0.52, 0.20), R=(0.09, -0.54, 0.13))}, L=((-0.6, 0.0, -0.7), (0, -1, 0.1)), R=((0.6, 0.0, -0.7), (0, -1, 0.1)))


def drift_asleep(sk, mod):
    """A breath, and he goes slack where he stands like one falling asleep; he is gone, and is bent over you."""
    c = _told('hypnos_drift', sk, mod, 47)
    over = over_asleep(mod, sk)
    breath = {'hips': (0.0, 0.004, -0.010), 'hips_rot': (-1, 0, 0), 'spine': (-3, 0, 0), 'chest': (-5, 0, 0), 'neck': (-3, 0, 0), 'head': (-7, 0, 3),
              'clavL': (0, 0, 4), 'clavR': (0, 0, -4), **face(lids=0.75, furl=0.0),
              **arms(L=(0.13, -0.52, 0.11), R=(0.12, -0.53, 0.09))}
    slack = palms(mod, sk, {'hips': (0.010, -0.060, 0.0), 'hips_rot': (5, 0, 1), 'spine': (9, 0, 0), 'chest': (12, -2, 2), 'neck': (11, 0, 0),
                            'head': (14, -3, 5), 'clavL': (0, 0, -3), 'clavR': (0, 0, 3), **face(lids=1.0, furl=0.6),
                            **arms(L=(0.05, -0.555, 0.11), R=(0.05, -0.56, 0.07))}, L=((-0.7, 0.0, -0.6), (0, -1, 0)), R=((0.7, 0.0, -0.6), (0, -1, 0)))
    low = {**over, 'hips': (0.0, -0.090, 0.015), 'spine': (15, 0, 0), 'chest': (17, 2, 0), 'head': (13, 0, 0)}
    strung(c, [(8, 'smooth', 0.4, breath), (23, 'smooth', 0.4, slack), (37, 'smooth', 0.4, low)], end=over)
    return standing(lived(c, mod), mod)


def poppy_asleep(sk, mod):
    """He straightens over you as a sleeper rises to the surface, his arms parting; and his crown opens."""
    c = _told('hypnos_poppy', sk, mod, 77)
    over = over_asleep(mod, sk)
    low = {**over, 'hips': (0.0, -0.105, 0.010), 'spine': (15, 0, 0), 'chest': (19, 0, 0), 'neck': (11, 0, 0), 'head': (15, 0, 0),
           'hangL': over['hangL'] + [0.05, 0.01, -0.02], 'hangR': over['hangR'] + [-0.05, 0.0, 0.0]}
    rising = palms(mod, sk, {'hips': (0.0, -0.030, 0.0), 'hips_rot': (3, 0, 0), 'spine': (2, 0, 0), 'chest': (1, 0, 2), 'neck': (5, 0, 0),
                             'head': (4, 0, 0), **face(lids=0.80, furl=0.85),
                             **arms(L=(0.35, -0.34, 0.24), R=(0.21, -0.48, 0.18)), **elbows(L=(0.5, -0.5, -0.7), R=(0.5, -0.5, -0.7))},
                             L=((0.0, 0.3, 0.9), (0.6, -0.7, 0.2)), R=((0.0, 0.2, 0.9), (-0.6, -0.8, 0.2)))
    burst = palms(mod, sk, {'hips': (0.0, -0.004, -0.030), 'hips_rot': (-4, 0, 0), 'spine': (-5, 0, 0), 'chest': (-11, 2, 4), 'neck': (-6, 0, 0),
                            'head': (-15, 0, -3), 'clavL': (0, 0, 8), 'clavR': (0, 0, -2), **face(lids=0.10, furl=OPEN),
                            **arms(L=(0.50, -0.05, 0.15), R=(0.45, -0.25, 0.17)), **elbows(L=(0.2, -0.8, -0.6), R=(0.2, -0.8, -0.6)),
                            **hands(curl=-6, spread=12)}, L=((0.0, 0.6, 0.8), (1.0, 0.0, 0.1)), R=((0.0, 0.6, 0.8), (-1.0, 0.0, 0.1)))
    past = {**burst, 'chest': (-13, 3, 6), 'head': (-18, 2, -5), 'hangL': burst['hangL'] + [-0.01, 0.09, -0.04],
            'hangR': burst['hangR'] + [0.01, -0.04, -0.03], **face(lids=0.15, furl=OPEN)}
    sinks = palms(mod, sk, {'hips': (0.0, -0.022, 0.010), 'hips_rot': (2, 0, 0), 'spine': (3, 0, 0), 'chest': (4, 0, 0), 'neck': (5, 0, 0),
                            'head': (9, 0, 3), 'clavL': (0, 0, 0), 'clavR': (0, 0, 0), **face(lids=0.80, furl=-0.1),
                            **arms(L=(0.24, -0.48, 0.14), R=(0.21, -0.50, 0.12))}, L=((-0.4, -0.5, 0.6), (0.4, -0.9, 0.1)),
                            R=((0.4, -0.5, 0.6), (-0.4, -0.9, 0.1)))
    strung(c, [(10, 'smooth', 0.4, low), *led(4, (23, 'smooth', 0.3, rising)), *led(5, (30, 'out', 0.15, burst)), *led(4, (42, 'smooth', 0.3, past)),
               (58, 'smooth', 0.8, sinks)], start=over)
    c.mark(hit0=30, hit1=36)
    return standing(lived(c, mod), mod)


TEMPLE = (0.150, 1.945, 0.040)
RIM = (0.141, 2.008, 0.020)  # the crown's


def gripped(mod, sk, pose, at, curl=12, thumb=-26):
    """`pose` with both hands on the head at `at` (the left's place; the right's its mirror), the fingers up into the hair."""
    out = {**pose, **elbows(L=(0.9, -0.5, 0.5), R=(0.9, -0.6, 0.4)), **hands(curl=curl, thumb=thumb, spread=8)}
    out.setdefault('hangL', np.array([-0.02, 0.20, 0.16]))
    out.setdefault('hangR', np.array([0.02, 0.20, 0.16]))
    for _ in range(2):
        out = palms(mod, sk, out, L=((-1.0, 0.0, -0.1), (-0.2, 0.9, -0.3)), R=((1.0, 0.0, -0.1), (0.2, 0.9, -0.3)))
        out = laid(mod, sk, laid(mod, sk, out, 'L', at), 'R', (-at[0], at[1] - 0.012, at[2] + 0.012))
    return out


def over_hunted(mod, sk):
    """Doubled over before you, his head in his hands (where his going ends and his coming begins)."""
    return gripped(mod, sk, {'hips': (0.0, -0.130, 0.0), 'hips_rot': (9, 0, 0), 'spine': (9, 0, 0), 'chest': (11, 0, 0), 'neck': (2, 0, 0),
                             'head': (24, 0, 0), 'clavL': (0, 0, 3), 'clavR': (0, 0, -3), 'jaw': (0, 0, 0),
                             **face(lids=1.0, wide=0.0, fear=0.7, brow=1.0, furl=1.0, round_=0.0)}, RIM, 40, 0)


def drift_hunted(sk, mod):
    """Sleep takes him against his will: his hands fly to his head, the lids are dragged down, and he goes under."""
    c = _told('hypnos_drift', sk, mod, 47)
    over = over_hunted(mod, sk)
    caught = gripped(mod, sk, {'hips': (0.0, -0.030, -0.030), 'hips_rot': (-4, 0, 0), 'spine': (-3, 0, 0), 'chest': (-6, 3, 0), 'neck': (-4, 0, 0),
                               'head': (2, 6, -4), 'jaw': (7, 0, 0), **face(lids=0.35, wide=0.4, fear=1.0, brow=1.0, furl=0.2)}, TEMPLE, 16)
    under = gripped(mod, sk, {'hips': (0.012, -0.110, 0.0), 'hips_rot': (6, 0, 2), 'spine': (7, 0, 0), 'chest': (9, -3, 2), 'neck': (1, 0, 0),
                              'head': (22, -5, 3), 'jaw': (1, 0, 0), **face(lids=1.0, wide=0.0, fear=0.8, brow=1.0, furl=0.7)}, TEMPLE)
    low = {**over, 'hips': (0.0, -0.150, 0.004), 'chest': (13, 0, 0), 'head': (26, 0, 0)}
    strung(c, [(9, 'out', 0.3, caught), (23, 'smooth', 0.3, under), (37, 'smooth', 0.3, low)], end=over)
    return standing(shaken(lived(c, mod), 6, 26, 0.6), mod)


def poppy_hunted(sk, mod):
    """He rears up out of it with the crown gripped in both hands, and tears himself awake: the flowers fly."""
    c = _told('hypnos_poppy', sk, mod, 77)
    over = over_hunted(mod, sk)
    tight = gripped(mod, sk, {**{k: v for k, v in over.items() if not k.startswith('hang')}, 'hips': (0.0, -0.165, 0.0), 'chest': (14, 0, 0),
                              'head': (28, 0, 0)}, RIM, 48, 4)
    rears = gripped(mod, sk, {'hips': (0.0, -0.040, -0.030), 'hips_rot': (-4, 0, 0), 'spine': (-6, 0, 0), 'chest': (-8, 0, 0), 'neck': (-8, 0, 0),
                              'head': (4, 0, 0), 'clavL': (0, 0, 2), 'clavR': (0, 0, -2), 'jaw': (3, 0, 0),
                              **face(lids=0.9, wide=0.0, fear=0.9, brow=1.0, furl=1.0)}, RIM, 46, 2)
    torn = palms(mod, sk, {'hips': (0.0, -0.010, -0.060), 'hips_rot': (-10, 0, 0), 'spine': (-11, 0, 0), 'chest': (-15, 3, 5), 'neck': (-14, 0, 0),
                           'head': (-8, 3, -3), 'jaw': (14, 0, 0), **face(lids=0.0, wide=1.0, fear=1.0, round_=0.45, furl=OPEN),
                           **arms(L=(0.39, 0.34, 0.16), R=(0.44, 0.15, 0.16)), **elbows(L=(0.7, -0.6, -0.4), R=(0.7, -0.6, -0.4)),
                           **hands(curl=-4, thumb=0, spread=14)}, L=((0.2, 0.3, 0.9), (0.6, 0.8, 0.0)), R=((-0.2, 0.3, 0.9), (-0.7, 0.7, 0.0)))
    wide = palms(mod, sk, {**torn, 'hips_rot': (-11, 0, 0), 'chest': (-17, -2, 3), **arms(L=(0.52, 0.14, 0.04), R=(0.51, -0.13, 0.03))},
                 L=((0.0, 0.3, 0.9), (1.0, 0.3, -0.1)), R=((0.0, 0.2, 0.9), (-1.0, -0.2, -0.1)))
    spent = palms(mod, sk, {'hips': (0.010, -0.085, 0.030), 'hips_rot': (5, 0, 0), 'spine': (6, 0, 0), 'chest': (8, 4, 2), 'neck': (2, 0, 0),
                            'head': (18, 6, 4), 'jaw': (5, 0, 0), **face(lids=0.0, wide=0.7, fear=0.8, round_=0.1, furl=-0.1),
                            **arms(L=(0.10, -0.47, 0.22), R=(0.14, -0.45, 0.20)), **hands(curl=6, spread=4)}, L=((-0.6, -0.3, -0.5), (0, -0.9, 0.4)),
                            R=((0.6, -0.3, -0.5), (0, -0.9, 0.4)))
    strung(c, [(9, 'smooth', 0.2, tight), (24, 'smooth', 0.3, rears), *led(4, (31, 'out', 0.1, torn), (39, 'smooth', 0.3, wide)),
               (55, 'smooth', 0.7, spent)], start=over)
    c.mark(hit0=30, hit1=36)
    return standing(shaken(lived(c, mod), 10, 28, 0.8), mod)


def slumber(sk, mod):
    """The head goes back on a long breath, the hands drawing it up him; and he breathes it out low, his hands easing it from him."""
    c = _told('hypnos_slumber', sk, mod, 102)
    drawn = palms(mod, sk, {'hips': (0.0, 0.0, -0.015), 'hips_rot': (-1, 0, 0), 'spine': (-2, 0, 0), 'chest': (-4, 0, 0), 'neck': (-3, 0, 0),
                            'head': (-9, 0, 2), 'clavL': (0, 0, 2), 'clavR': (0, 0, -2), **face(lids=0.85, breath=0.5),
                            **arms(L=(0.16, -0.42, 0.27), R=(0.13, -0.47, 0.22)), **hands(curl=8)}, L=((-0.3, 0.9, 0.0), (-0.4, 0.0, 0.9)),
                            R=((0.3, 0.9, 0.0), (0.4, 0.0, 0.9)))
    full = palms(mod, sk, {'hips': (0.0, 0.004, -0.045), 'hips_rot': (-4, 0, 0), 'spine': (-6, 0, 0), 'chest': (-11, 0, 0), 'neck': (-10, 0, 0),
                           'head': (-20, 0, 0), 'clavL': (0, 0, 9), 'clavR': (0, 0, -9), 'jaw': (1.5, 0, 0),
                           **face(lids=1.0, breath=1.5, round_=0.0),
                           **arms(L=(0.09, -0.09, 0.32), R=(0.06, -0.21, 0.29)), **elbows(L=(0.9, -0.2, -0.1), R=(0.9, -0.45, -0.1)),
                           **hands(curl=14)}, L=((-0.2, 0.8, -0.5), (-0.7, 0.3, 0.3)), R=((0.2, 0.8, -0.5), (0.7, 0.3, 0.3)))
    blown = palms(mod, sk, {'hips': (0.0, -0.022, 0.035), 'hips_rot': (4, 0, 0), 'spine': (4, 0, 0), 'chest': (7, 0, 0), 'neck': (9, 0, 0),
                            'head': (4, 0, 0), 'clavL': (0, 0, 1), 'clavR': (0, 0, -1), 'jaw': (7, 0, 0), **face(lids=0.35, breath=0.4, round_=1.0),
                            **arms(L=(0.12, -0.15, 0.50), R=(0.10, -0.30, 0.43)), **elbows(L=(0.8, -0.6, 0.0), R=(0.8, -0.6, 0.0)),
                            **hands(curl=-6, spread=9)}, L=((0.0, -0.4, 0.9), (0.0, 0.7, 0.6)), R=((0.0, -0.4, 0.9), (0.0, 0.7, 0.6)))
    low = palms(mod, sk, {'hips': (0.0, -0.055, 0.045), 'hips_rot': (8, 0, 0), 'spine': (7, 0, 0), 'chest': (10, 0, 0), 'neck': (10, 0, 0),
                          'head': (5, 0, 0), 'clavL': (0, 0, 0), 'clavR': (0, 0, 0), 'jaw': (5, 0, 0), **face(lids=0.45, breath=-0.4, round_=0.85),
                          **arms(L=(0.30, -0.36, 0.33), R=(0.26, -0.41, 0.31)), **elbows(L=(0.7, -0.3, -0.6), R=(0.7, -0.3, -0.6)),
                          **hands(curl=-4, spread=8)}, L=((0.1, -0.9, 0.3), (0.4, 0.0, 0.9)), R=((-0.1, -0.9, 0.3), (-0.4, 0.0, 0.9)))
    strung(c, [*led(5, (17, 'smooth', 0.4, drawn), (34, 'smooth', 0.2, full)), (41, 'linear', 0.0, {**full, 'head': (-21, 0, 0)}),
               *led(4, (48, 'out', 0.15, blown), (67, 'smooth', 0.5, low))])
    c.key(84, ease='smooth', jaw=(0.0, 0.0, 0.0), morph_round=(0.0,), morph_breath=(0.0,), morph_lids=(0.7,))
    return standing(lived(c, mod), mod)


STRETCH = 0.562  # metres from shoulder to wrist, his arm all but straight


def clock(deg, reach=0.55, ahead=0.10):
    """Where a wrist is on the dial over his shoulder: `deg` from twelve, out to its own side."""
    a = radians(deg)
    reach = min(reach, sqrt(STRETCH ** 2 - ahead ** 2))
    return (reach * sin(a), reach * cos(a), ahead)


def _dial(mod, sk, pose, L=None, R=None, ahead=0.10, faces=AHEAD):
    """`pose` with an arm out along the dial at each angle, the palm to `faces`, the fingers on along the arm."""
    ways = {}
    for s, m, deg in (('L', 1.0, L), ('R', -1.0, R)):
        if deg is None:
            continue
        pose = {**pose, **arms(**{s: clock(deg, ahead=ahead)}), **elbows(**{s: (cos(radians(deg)), -sin(radians(deg)) * 0.9, -0.45)})}
        ways[s] = (faces, (m * sin(radians(deg)), cos(radians(deg)), 0.05))
    return palms(mod, sk, pose, **ways)


def _lifted(mod, sk, s, out=0.30):
    """The `s` arm on its way up to the dial, or from it: out before him."""
    return palms(mod, sk, {**arms(**{s: (out, -0.06, 0.43)}), **elbows(**{s: (0.9, -0.5, -0.1)}), **hand(s, curl=2, spread=4)},
                 **{s: ((0.0, 0.2, 1.0), (0.0, 0.95, 0.3))})


def crown(sk, mod):
    """One hand and then the other goes up over his head and draws its half of the semicircle of stars; and both bring it down."""
    c = _told('hypnos_crown', sk, mod, 102)
    reach = _dial(mod, sk, {'hips': (0.010, 0.0, 0.0), 'spine': (-1, 2, -2), 'chest': (-3, 4, -4), 'neck': (-4, 3, 0), 'head': (-10, 9, -2),
                            'clavL': (0, 0, 8), 'clavR': (0, 0, 0), **face(lids=0.35), **arms(R=(0.17, -0.42, 0.28)),
                            **hand('L', curl=-4, spread=4)}, L=22)
    first = _dial(mod, sk, {'hips': (0.004, 0.002, -0.010), 'spine': (-2, 0, 0), 'chest': (-6, 2, -1), 'neck': (-7, 2, 0), 'head': (-15, 4, 0),
                            'clavL': (0, 0, 13), 'clavR': (0, 0, -9), **face(lids=0.25), **hand('R', curl=-4, spread=4)}, L=4, R=26, ahead=0.16)
    halfway = _dial(mod, sk, {'hips': (-0.004, 0.0, -0.014), 'spine': (-3, 0, 0), 'chest': (-7, -2, 2), 'neck': (-7, -2, 0), 'head': (-14, -2, 0),
                              'clavL': (0, 0, 7), 'clavR': (0, 0, -13)}, L=46, R=6, ahead=0.16)
    drawn = _dial(mod, sk, {'hips': (0.006, -0.006, -0.014), 'spine': (-3, 0, -2), 'chest': (-7, 3, -4), 'neck': (-4, 0, 0), 'head': (-7, -3, 3),
                            'clavL': (0, 0, 0), 'clavR': (0, 0, -11), **face(lids=0.10)}, L=92, R=42)
    closes = _dial(mod, sk, {'hips': (-0.004, -0.012, -0.004), 'spine': (-1, 0, 1), 'chest': (-3, -3, 3), 'neck': (0, 0, 0), 'head': (-1, -4, -1),
                             'clavL': (0, 0, -2), 'clavR': (0, 0, -3)}, L=112, R=88)
    down = palms(mod, sk, {'hips': (0.0, -0.040, 0.020), 'hips_rot': (4, 0, 0), 'spine': (3, 0, 0), 'chest': (6, 0, 0), 'neck': (6, 0, 0),
                           'head': (7, 0, 0), 'clavL': (0, 0, -2), 'clavR': (0, 0, 2), **face(lids=0.30),
                           **arms(L=(0.30, -0.38, 0.25), R=(0.33, -0.29, 0.29)), **elbows(L=(0.7, 0.2, -0.6), R=(0.7, 0.2, -0.6)),
                           **hands(curl=-6, spread=8)}, L=((0.0, -1.0, 0.1), (0.5, 0.2, 0.8)), R=((0.0, -1.0, 0.1), (-0.5, 0.2, 0.8)))
    strung(c, [(7, 'smooth', 0.0, _lifted(mod, sk, 'L')), (14, 'smooth', 0.2, reach), (18, 'smooth', 0.0, _lifted(mod, sk, 'R')),
               (24, 'smooth', 0.1, first), (32, 'smooth', 0.1, halfway), (40, 'smooth', 0.1, drawn), (47, 'smooth', 0.1, closes),
               *led(4, (54, 'smooth', 0.2, down),
                    (68, 'smooth', 0.2, {**down, 'hangL': down['hangL'] + [0.0, -0.03, 0.0], 'hangR': down['hangR'] + [0.0, -0.06, -0.02]}))])
    return standing(lived(c, mod), mod)


def hours(sk, mod):
    """Both arms go up together to twelve; then one swings round fast, the other hardly moves: a clock's two hands."""
    c = _told('hypnos_hours', sk, mod, 104)
    straight = hands(curl=-10, thumb=8, spread=-5)
    twelve = _dial(mod, sk, {'hips': (0.0, 0.004, 0.0), 'spine': (-2, 0, 1), 'chest': (-4, 0, 1.4), 'neck': (-3, 0, 0), 'head': (-6, 0, -2),
                             'clavL': (0, 0, 14), 'clavR': (0, 0, -14), **face(lids=0.20), **straight}, L=9, R=11, ahead=0.20)
    beats = [*led(4, (9, 'smooth', 0.0, {**_lifted(mod, sk, 'L', 0.14), **_lifted(mod, sk, 'R', 0.12)}), (19, 'smooth', 0.2, twelve)),
             (25, 'linear', 0.0, twelve)]
    for f, big, small, lean, look in ((31, 30, 13, 1.0, 4), (37, 62, 16, 2.5, 8), (46, 96, 21, 4.0, 5), (60, 128, 31, 4.0, 2), (74, 158, 54, 2.0, 0)):  # the great hand and the small
        beats.append((f, 'smooth' if f < 50 else 'cr', 0.1,
                      _dial(mod, sk, {'hips': (-0.004 * lean, 0.002, 0.0), 'spine': (-1, 0, 0.7 * lean), 'chest': (-3, 0.6 * look, 1.2 * lean),
                                       'neck': (1, 0.4 * look, 0), 'head': (2, look, -1.2 * lean),
                                                                      'clavL': (0, 0, 14 - big * 0.12), 'clavR': (0, 0, -14 + small * 0.12),
                                                                      **face(lids=0.10 if f < 60 else 0.3), **straight}, L=big, R=small)))
    strung(c, beats)
    c.key(88, ease='smooth', **{k: v for k, v in _dial(mod, sk, {}, R=128).items() if k.endswith('R')})
    return standing(lived(c, mod), mod)


def asleep():
    return [eyes_asleep, drift_asleep, poppy_asleep, slumber, crown, hours]


def hunted():
    return [eyes_hunted, drift_hunted, poppy_hunted]
