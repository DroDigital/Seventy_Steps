"""
What is done to the star-spawn: struck from each side, thrown off its balance, and killed. It has no bone to break and nothing in it that
cries: a blow runs through it as through a full skin, the ends of its arms curl, the lids shut over the eye on that side. Dying, the
pressure goes out of it: the siphon blows, the great arms slide apart, and the bag settles flat over the coil it stood on.
"""

from __future__ import annotations

from math import exp, pi, sin, tau

import numpy as np

import star_spawn_arms as arms
from keykit import Clip

from star_spawn_blows import MOVES, bag, blow, home, keyed, steps
from star_spawn_clips import UP, alive, ends, heading, leant, lying, put, ramp, smooth


def struck(name, base, away, turn, lids, seed, torn=()):
    """Struck: the body goes `away` (metres) and turns (degrees), the mantle after it, quaking; the ends of the arms curl tight. The arms
    `torn` from their hold are dragged after it and set down again."""
    n = 28
    c = Clip(name, n, base=base)
    away, turn = np.asarray(away, float), np.asarray(turn, float)
    keyed(c, base, [
        (4, 'out', {'body': away, 'body_rot': turn, 'head_rot': 0.35 * turn, 'mantle0_rot': -0.25 * turn, 'mantle1_rot': -0.35 * turn, 'mantle2_rot': -0.4 * turn,
                    'lids': lids, 'feel': (-0.45 * turn[0], 0.5 * turn[2]), **bag(0.91, 1.01), **blow(1.9)}),
        (9, 'cr', {'body': 0.62 * away, 'body_rot': 0.55 * turn, 'head_rot': 0.1 * turn, 'mantle0_rot': 0.30 * turn, 'mantle1_rot': 0.42 * turn, 'mantle2_rot': 0.5 * turn,
                   'lids': np.asarray(lids) * 0.8, 'feel': (0.45 * turn[0], -0.4 * turn[2]), **bag(1.07, 0.98), **blow(0.9)}),
        (16, 'cr', {'body': -0.12 * away, 'body_rot': -0.16 * turn, 'head_rot': -0.1 * turn, 'mantle0_rot': -0.16 * turn, 'mantle1_rot': -0.2 * turn, 'mantle2_rot': -0.22 * turn,
                    'lids': np.asarray(lids) * 0.25, 'feel': (-0.25 * turn[0], 0.2 * turn[2]), **bag(0.98), **blow(0.95)}),
    ])

    def wince(f, ch):
        k = ramp(f, 0, 4) * (1.0 - ramp(f, 9, 24))
        for i, a in enumerate(arms.NAMES):
            more = k * (0.75 + 0.5 * sin(1.9 * i + seed))
            ch[a + '_curl'] = ch.v(a + '_curl') * [1.0, 1.0 + 0.8 * more]
        for j in range(3):
            q = exp(-f / 9.0) * smooth(min(1.0, f / 3.0)) * sin(tau * f / 7.5 - 0.8 * j)
            ch.add(f'mantle{j}_rot', (1.6 * q, 0.0, 1.2 * q))
    c.layer(wince)
    steps(c, base, {a: [(0, 7 + i, dragged(base, a, away), 0.08), (7 + i, 16 + i, home(base, a), 0.13)] for i, a in enumerate(torn)})
    return ends(alive(c, seed, 0.3, eyes=0.0), base)


def dragged(base, a, away):
    """Where an arm that lost its hold comes to lie: drawn after the body, three quarters of the way it was thrown."""
    h = home(base, a)
    return {**h, 'p': h['p'] + 0.75 * np.array([away[0], 0.0, away[2]])}


def hurts(base):
    return [
        struck('hurt_front', base, (0.0, 0.10, -0.31), (-21.0, 0.0, 0.0), (58.0, 58.0), 0.1),
        struck('hurt_back', base, (0.0, -0.09, 0.27), (18.0, 0.0, 0.0), (30.0, 30.0), 0.7, ('tailR', 'tailL')),
        struck('hurt_left', base, (-0.24, 0.02, -0.05), (-4.0, -10.0, 16.0), (66.0, 18.0), 1.3, ('sideL', 'hindL')),  # (hit on its left it goes to its right)
        struck('hurt_right', base, (0.24, 0.02, -0.05), (-4.0, 10.0, -16.0), (18.0, 66.0), 1.9, ('sideR', 'hindR')),
    ]


def stagger(base):
    """Thrown off its balance: the bag is knocked back over the coil, the great arms are torn from their hold and grope for it again."""
    n = MOVES['stagger']['frames']
    c = Clip('stagger', n, base=base)
    keyed(c, base, [
        (4, 'out', {'body': (0.05, 0.14, -0.30), 'body_rot': (-24.0, 5.0, 5.0), 'head_rot': (-6.0, 3.0, 2.0), 'mantle0_rot': (3.0, 0.0, 0.0), 'mantle1_rot': (4.0, 0.0, 0.0), 'mantle2_rot': (5.0, 0.0, 0.0),
                    'lids': (74.0, 74.0), 'gape': (52.0,), 'feel': (13.0, 2.0), **bag(0.90, 1.02), **blow(2.1)}),
        (11, 'cr', {'body': (-0.10, -0.12, -0.24), 'body_rot': (-9.0, -5.0, -9.0), 'head_rot': (7.0, -4.0, -5.0), 'mantle0_rot': (-5.0, 0.0, -2.0), 'mantle1_rot': (-6.0, 0.0, -3.0), 'mantle2_rot': (-8.0, 0.0, -4.0),
                    'lids': (60.0, 60.0), 'gape': (30.0,), 'feel': (-5.0, -1.0), **bag(1.07, 0.97), **blow(0.8)}),
        (18, 'cr', {'body': (0.06, -0.17, -0.08), 'body_rot': (7.0, 3.0, 6.0), 'head_rot': (5.0, 2.0, 3.0), 'mantle0_rot': (3.0, 0.0, 1.0), 'mantle1_rot': (4.0, 0.0, 2.0), 'mantle2_rot': (5.0, 0.0, 2.0),
                    'lids': (30.0, 30.0), 'gape': (8.0,), 'feel': (3.0, 1.0), **bag(0.98), **blow(1.3)}),
        (26, 'cr', {'body': (-0.02, -0.05, 0.0), 'body_rot': (2.0, -1.0, -1.5), 'head_rot': (0.0, 0.0, 0.0), 'lids': (8.0, 8.0), 'feel': (-3.0, -2.0), **bag(1.02), **blow(0.9)}),
    ])
    steps(c, base, {
        'armR': [(1, 13, lying('armR', 64.0, 1.62, 0.56, (0.4, 3.0)), 0.55), (15, 26, home(base, 'armR'), 0.22)],
        'armL': [(2, 15, lying('armL', 26.0, 1.18, 0.56, (0.4, 3.0)), 0.40), (17, 27, home(base, 'armL'), 0.22)],
        'sideR': [(4, 15, lying('sideR', 104.0, 1.45, 0.625, (0.3, 3.0)), 0.30), (16, 26, home(base, 'sideR'), 0.18)],
        'hindL': [(3, 13, lying('hindL', 138.0, 1.36, 5 / 7, (0.3, 3.4)), 0.24), (16, 26, home(base, 'hindL'), 0.16)],
    })
    return ends(alive(c, 0.8, 0.3, eyes=0.0), base)


# Where each arm comes to lie, slack, when nothing holds it any more: the bearing it slides to, how far from under its root the point it bore
# on ends, how much of it lies there, the bearing its end lies on, and its curl (radians a metre there and at its tip).
SLACK = {
    'armR': (66.0, 1.70, 0.50, 84.0, (0.35, 1.5)), 'armL': (58.0, 1.72, 0.50, 46.0, (-0.45, -1.1)),
    'sideR': (100.0, 1.30, 0.50, 118.0, (0.5, 1.9)), 'sideL': (92.0, 1.28, 0.50, 74.0, (-0.4, -1.5)),
    'hindR': (140.0, 1.36, 4 / 7, 122.0, (-0.5, -1.6)), 'hindL': (134.0, 1.32, 4 / 7, 150.0, (0.4, 2.4)),
    'tailR': (166.0, 1.22, 4 / 7, 150.0, (-0.4, -2.4)), 'tailL': (170.0, 1.18, 4 / 7, 186.0, (0.4, 1.6)),
}
GIVES = {'armR': 15.0, 'armL': 21.0, 'sideR': 18.0, 'sideL': 24.0, 'hindR': 20.0, 'hindL': 17.0, 'tailR': 26.0, 'tailL': 23.0}  # the frame each lets go


def death(base):
    """Killed: it is flung up on its arms, every one of them clenched; then the siphon blows and goes on blowing, the arms let go one after
    another and slide out from under it, and the bag comes down over them, spreads, and is still. It is not held up by anything but itself."""
    n = MOVES['death']['frames']
    c = Clip('death', n, base=base)
    flat = lambda k: {f'scale_mantle{i}': tuple(1.0 + (v - 1.0) * k for v in s) for i, s in enumerate(((1.02, 0.95, 1.00), (1.05, 0.86, 1.00), (1.06, 0.80, 0.98)))}  # noqa: E731
    keyed(c, base, [
        (5, 'out', {'body': (0.0, 0.17, -0.16), 'body_rot': (-20.0, 3.0, 2.0), 'head_rot': (-5.0, 3.0, 2.0), 'mantle0_rot': (2.0, 0.0, 0.0), 'mantle1_rot': (3.0, 0.0, 0.0), 'mantle2_rot': (3.0, 0.0, 0.0),
                    'lids': (-12.0, -12.0), 'gape': (56.0,), 'feel': (20.0, 2.0), **bag(1.09), **blow(0.4)}),
        (13, 'cr', {'body': (-0.03, 0.18, -0.16), 'body_rot': (-15.0, -3.0, -5.0), 'head_rot': (3.0, -3.0, -4.0), 'mantle0_rot': (-2.0, 0.0, -2.0), 'mantle1_rot': (-3.0, 0.0, -2.0), 'mantle2_rot': (-3.0, 0.0, -3.0),
                    'lids': (-8.0, -8.0), 'gape': (50.0,), 'feel': (8.0, -2.0), **bag(1.06), **blow(2.2)}),
        (24, 'cr', {'body': (-0.05, -0.14, -0.12), 'body_rot': (-6.0, -4.0, -7.0), 'head_rot': (8.0, -4.0, -5.0), 'mantle0_rot': (-6.0, 0.0, -4.0), 'mantle1_rot': (-8.0, 0.0, -5.0), 'mantle2_rot': (-10.0, 0.0, -6.0),
                    'lids': (12.0, 6.0), 'gaze': (6.0, 0.0, 0.0), 'gape': (40.0,), 'feel': (-4.0, -3.0), **flat(0.34), **blow(1.9)}),
        (38, 'cr', {'body': (-0.05, -0.42, -0.05), 'body_rot': (0.0, -4.0, -6.0), 'head_rot': (13.0, -6.0, -8.0), 'mantle0_rot': (-13.0, 0.0, -5.0), 'mantle1_rot': (-16.0, 0.0, -7.0), 'mantle2_rot': (-18.0, 0.0, -8.0),
                    'lids': (30.0, 22.0), 'gaze': (18.0, 4.0, 0.0), 'gape': (28.0,), 'feel': (-6.0, 3.0), **flat(0.86), **blow(1.5)}),
        (46, 'cr', {'body': (-0.05, -0.50, -0.03), 'body_rot': (1.0, -4.0, -6.0), 'head_rot': (15.0, -7.0, -9.0), 'mantle0_rot': (-15.0, 0.0, -5.0), 'mantle1_rot': (-19.0, 0.0, -7.0), 'mantle2_rot': (-21.0, 0.0, -8.0),
                    'lids': (36.0, 28.0), 'gaze': (24.0, 5.0, 0.0), 'gape': (24.0,), 'feel': (-4.0, 4.0), **flat(1.10), **blow(1.2)}),
        (54, 'cr', {'body': (-0.05, -0.47, -0.03), 'body_rot': (0.5, -4.0, -6.0), 'head_rot': (14.0, -7.0, -9.0), 'mantle0_rot': (-14.0, 0.0, -5.0), 'mantle1_rot': (-18.0, 0.0, -7.0), 'mantle2_rot': (-20.0, 0.0, -8.0),
                    'lids': (40.0, 32.0), 'gaze': (28.0, 6.0, 0.0), 'gape': (22.0,), 'feel': (-4.0, 4.0), **flat(0.94), **blow(0.9)}),
        (66, 'cr', {'body': (-0.05, -0.50, -0.03), 'body_rot': (1.0, -4.0, -6.0), 'head_rot': (16.0, -7.0, -9.0), 'mantle0_rot': (-15.0, 0.0, -5.0), 'mantle1_rot': (-19.0, 0.0, -7.0), 'mantle2_rot': (-21.0, 0.0, -8.0),
                    'lids': (44.0, 38.0), 'gaze': (30.0, 6.0, 0.0), 'gape': (20.0,), 'feel': (-4.0, 4.0), **flat(1.04), **blow(0.8)}),
    ], (True, False))
    c.key(n, 'smooth', **_last(base, flat))

    def layer(f, ch):
        clench = ramp(f, 0, 6) * (1.0 - ramp(f, 14, 26))
        for i, a in enumerate(arms.NAMES):
            bearing, drop, at, tail, curl = SLACK[a]
            s = arms.side(a)
            h = home(base, a)
            v = ramp(f, GIVES[a], GIVES[a] + 24.0)
            v = v + 0.06 * sin(pi * min(1.0, max(0.0, (f - GIVES[a] - 20.0) / 18.0)))  # (it slides on a little past and is drawn back)
            goal = lying(a, bearing, drop, at, curl, tail)
            p, go = np.asarray(h['p'], float) + (np.asarray(goal['p'], float) - h['p']) * v, ramp(f, 0, 14)
            t0, t1 = (np.degrees(np.arctan2(t[0] * s, t[2])) for t in (h['to'], goal['to']))
            t1 = t1 + 360.0 if t1 < t0 - 180.0 else t1
            put(ch, a, p=p, to=heading(s * (t0 + (t1 - t0) * v)), at=float(np.ravel(h['at'])[0]) + (at - float(np.ravel(h['at'])[0])) * min(v, 1.0),
                curl=(1.0 + 0.9 * clench) * np.asarray(h['curl'], float) * (1.0 - min(v, 1.0)) + np.asarray(curl) * min(v, 1.0), up=UP * s, lie=1.0, roll=0.0,
                **{n: arms.unit((1.0 - go) * h[n] + go * w) for n, w in leant(a, p, 0.55 + 0.35 * min(v, 1.0)).items()})
        gone = ramp(f, 14, 48) + 0.10 * exp(-((f - 46.0) / 5.0) ** 2) - 0.07 * exp(-((f - 54.0) / 5.0) ** 2)
        ch['morph_sag'] = np.array([gone])  # (it goes down a little too far, comes back, and stays)
        for i in range(10):
            q = ramp(f, 0, 10) * exp(-max(0.0, f - 40.0) / 14.0)
            ch.add(f'feel{i}', q * np.array([3.0 * sin(tau * f / 23.0 + 1.7 * i), 4.0 * sin(tau * f / 29.0 + 2.3 * i)]))
        for j in range(3):  # (the last of its breath shakes the bag as it goes)
            q = ramp(f, 10, 16) * (1.0 - ramp(f, 34, 62))
            ch.add(f'mantle{j}_rot', (0.9 * q * sin(tau * f / 5.5 - 0.9 * j), 0.0, 0.7 * q * sin(tau * f / 7.0 - 0.7 * j)))
    c.layer(layer)
    c.mark(snd_breath=12, snd_slap=43)  # (the siphon blown empty, and the bag down on the stone: data/creatureFoley.ts)
    return ends(c, base, at=(0,))


def _last(base, flat):
    """How it lies at the end."""
    k = {'body': (-0.05, -0.50, -0.03), 'body_rot': (1.0, -4.0, -6.0), 'head_rot': (16.0, -7.0, -9.0), 'mantle0_rot': (-15.0, 0.0, -5.0), 'mantle1_rot': (-19.0, 0.0, -7.0),
         'mantle2_rot': (-21.0, 0.0, -8.0), 'lids': (46.0, 40.0), 'gaze': (31.0, 6.0, 0.0), 'gape': (20.0,), 'feel': (-4.0, 4.0), **flat(1.03), **blow(0.75)}
    return {n: np.asarray(v, float) if n.startswith('scale_') else np.asarray(base.get(n, np.zeros(len(v))), float) + np.asarray(v, float) for n, v in k.items()}


def clips(base):
    return [*hurts(base), stagger(base), death(base)]
