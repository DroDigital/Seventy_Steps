"""
The star-spawn's blows (docs/creature_models/star_spawn.md, Proposed §10 attacks; data/foeMovesGreater.ts), each on its move's frames, what
strikes held inside the game's hit sphere on every frame the simulation opens it (check.py). The great right arm whips across; it rears on
its coil and lets its whole head and mantle down; both great arms open and close; every arm uncoils in turn round it and all come back;
the left arm pours itself down a joint of the paving; and it goes still, and a thought leaves its brow. It has no cry. "Their mode of
speech was transmitted thought" is the tale's; the rest of the staging is invented to fit (the sheet lists it).

An arm that strikes is thrown (star_spawn_arms.thrown): its bearing and its height at its root, its middle and its end, the root going
first and the end last. The arms that bear keep their places in the ground, stepping where the body needs them wider.
"""

from __future__ import annotations

from math import cos, sin, tau

import numpy as np

import star_spawn_arms as arms
from keykit import Clip

from star_spawn_clips import FRONT, GAME, HIND, SIDE, TAIL, alive, carry, ends, laid, lying, put, ramp, smooth

MOVES = GAME['moves']
HOLDS = ('p', 'to', 'out', 'bow', 'at', 'curl', 'up', 'lie', 'roll')


def home(base, a):
    """An arm's place as it is carried."""
    return {k: np.asarray(base[a if k == 'p' else f'{a}_{k}'], float) for k in HOLDS}


def steps(c, base, plan, ground=None):
    """The arms that bear, stepping: `plan` {arm: [(from, to, where, how high it is lifted)]}, each staying where it stands until its next
    step. `ground(f)`: how far the simulation has carried the body ahead by frame `f` (what stands goes back by it)."""
    gone = ground or (lambda f: 0.0)

    def back(pose, d):
        return {**pose, 'p': np.asarray(pose['p'], float) - [0.0, 0.0, d]}

    def layer(f, ch):
        for a, way in plan.items():
            at, since = back(home(base, a), gone(f)), None
            for lo, hi, where, lift in way:
                if f > lo and since is not None:  # (lifted again, its end perhaps not yet unrolled)
                    at = laid(a, min(1.0, (lo - since) / max(4.0, min(24.0, c.frames - since))), at)
                if f >= hi:
                    at, since = back(where, gone(f) - gone(hi)), hi
                elif f > lo:
                    at = carry(a, (f - lo) / (hi - lo), back(at, 0.0), back(where, gone(f) - gone(hi)), lift, 0.12, drag=14.0)
                    since = None
                    break
                else:
                    break
            if since is not None and f - since < 24 and since < c.frames - 2:
                at = laid(a, (f - since) / max(4.0, min(24.0, c.frames - since)), at)
            put(ch, a, **at)
    return c.layer(layer)


def keyed(c, base, keys, whole=(True, True)):
    """The trunk's keys, `keys` [(frame, ease, {channel: how far from as it is carried})]; it starts and ends so (`whole`: which)."""
    names = {n for _, _, k in keys for n in k}
    for f in (f for f, so in zip((0, c.frames), whole) if so):
        c.key(f, 'smooth', **{n: base.get(n, _still(n)) for n in names})
    for f, ease, k in keys:
        for n in names:
            if n in k:
                b = np.asarray(base.get(n, _still(n)), float)
                c.key(f, ease, **{n: b * np.asarray(k[n], float) if n.startswith('scale_') else b + np.asarray(k[n], float)})
    return c


def _still(n):
    if n.startswith('scale_'):
        return np.ones(3)
    return np.zeros(1 if n.startswith(('morph_', 'gape')) else 2 if n.startswith(('lids', 'feel')) else 3)


def throw(c, a, keys, loose=(6, 12)):
    """An arm's throw: `keys` [(frame, ease, bearing at root, middle, end, height at root, middle, end)], taken up from the ground over
    the first `loose[0]` frames after its first key and given back to it over the last `loose[1]` before its last (0: it is in the air
    already as the clip begins, or still as it ends)."""
    for k in keys:
        c.key(k[0], k[1], **{a + '_yaw': k[2], a + '_tilt': k[3]})
    first, last = keys[0][0], keys[-1][0]

    def layer(f, ch):
        up = ramp(f, first, first + loose[0]) if loose[0] else 1.0
        down = ramp(f, last - loose[1], last) if loose[1] else 0.0
        ch[a + '_free'] = np.array([up * (1.0 - down)])
        up = ramp(f, max(0.0, first - 3.0), first + 0.6 * loose[0]) if loose[0] else 1.0
        down = ramp(f, last - 0.6 * loose[1], c.frames) if loose[1] else 0.0
        held = 1.0 - up * (1.0 - down)
        ch[a + '_curl'] = ch.v(a + '_curl') * held  # (its end lets go of the ground before it is thrown, and takes hold after it is down)
    return c.layer(layer)


def swell(k0, k1, k2):
    return {f'scale_mantle{i}': k for i, k in enumerate((k0, k1, k2))}


def bag(v, tall=None):
    """The mantle blown out (`v` above 1) or let down, back to front."""
    t = v if tall is None else tall
    return swell((1 + 0.6 * (v - 1), 1 + 0.6 * (t - 1), 1 + 0.6 * (v - 1)), (v, t, v), (1 + 1.1 * (v - 1), 1 + 1.1 * (t - 1), 1 + 1.1 * (v - 1)))


def blow(v):
    return {'scale_siphonL': (v, v, v), 'scale_siphonR': (v, v, v)}


# --- the blows ---

def lash(base):
    """`spawn_lash`: the weight goes over onto the left arm, the right is peeled up and drawn far round behind it, coiled; then the body
    turns under it and it comes across waist high like the end of a hawser, and slaps down spent on its other side."""
    c = Clip('spawn_lash', MOVES['spawn_lash']['frames'], base=base)
    keyed(c, base, [
        (8, 'cr', {'body': (0.05, -0.07, -0.03), 'body_rot': (2.0, -5.0, 1.0), 'head_rot': (0.0, 5.0, 0.0), 'lids': (6.0, 6.0), 'feel': (4.0, 3.0), **bag(1.02), **blow(1.2)}),
        (24, 'cr', {'body': (0.16, 0.10, -0.10), 'body_rot': (-3.0, -19.0, 5.0), 'head_rot': (3.0, 17.0, -4.0), 'mantle0_rot': (0.0, -4.0, 1.0), 'mantle1_rot': (0.0, -4.0, 1.0),
                    'mantle2_rot': (0.0, -4.0, 1.0), 'lids': (20.0, 20.0), 'feel': (-5.0, 7.0), **bag(1.06), **blow(1.35)}),
        (31, 'cr', {'body': (0.18, 0.08, -0.15), 'body_rot': (-4.0, -24.0, 6.0), 'head_rot': (4.0, 21.0, -5.0), 'mantle0_rot': (0.0, -5.0, 1.0), 'mantle1_rot': (0.0, -5.0, 1.0),
                    'mantle2_rot': (0.0, -6.0, 1.0), 'lids': (24.0, 24.0), 'feel': (-6.0, 9.0), **bag(1.075), **blow(0.8)}),
        (37, 'cr', {'body': (0.08, 0.02, 0.10), 'body_rot': (4.0, 4.0, -3.0), 'head_rot': (-1.0, -3.0, 2.0), 'mantle0_rot': (0.0, -8.0, 2.0), 'mantle1_rot': (0.0, -8.0, 2.0),
                    'mantle2_rot': (0.0, -9.0, 2.0), 'lids': (0.0, 0.0), 'feel': (6.0, -8.0), **bag(0.95), **blow(1.7)}),
        (42, 'cr', {'body': (0.00, -0.05, 0.14), 'body_rot': (6.0, 19.0, -6.0), 'head_rot': (-2.0, -14.0, 4.0), 'mantle0_rot': (0.0, 2.0, -1.0), 'mantle1_rot': (0.0, 3.0, -2.0),
                    'mantle2_rot': (0.0, 4.0, -2.0), 'lids': (2.0, 2.0), 'feel': (7.0, -14.0), **bag(0.95), **blow(1.4)}),
        (50, 'cr', {'body': (0.03, -0.06, 0.07), 'body_rot': (4.0, 13.0, -3.0), 'head_rot': (-1.0, -10.0, 2.0), 'mantle0_rot': (0.0, 4.0, -1.0), 'mantle1_rot': (0.0, 4.0, -1.0),
                    'mantle2_rot': (0.0, 5.0, -1.0), 'lids': (4.0, 4.0), 'feel': (2.0, 6.0), **bag(1.02), **blow(1.0)}),
    ])
    steps(c, base, {'armL': [(1, 15, lying('armL', 70.0, 1.50, 0.56, (0.3, 2.2)), 0.32), (44, 56, home(base, 'armL'), 0.28)],
                    'sideR': [(4, 17, lying('sideR', 86.0, 1.20, 0.625, (0.3, 2.2)), 0.22), (42, 55, home(base, 'sideR'), 0.2)],
                    'tailR': [(8, 20, lying('tailR', 164.0, 0.94, 5 / 7, (-0.3, -2.2)), 0.14), (45, 57, home(base, 'tailR'), 0.14)]})
    throw(c, 'armR', [
        (1, 'smooth', (-60.0, -40.0, -60.0), (20.0, -30.0, -10.0)),
        (12, 'cr', (-62.0, -74.0, -134.0), (46.0, 4.0, -34.0)),
        (24, 'cr', (-78.0, -140.0, -235.0), (34.0, 22.0, 6.0)),
        (31, 'cr', (-84.0, -154.0, -262.0), (30.0, 20.0, 10.0)),
        (33, 'cr', (-72.0, -124.0, -206.0), (24.0, 13.0, 4.0)),
        (34, 'linear', (-60.0, -92.0, -142.0), (16.0, 5.0, -4.0)),
        (36, 'linear', (-30.0, -46.0, -76.0), (8.0, 0.0, -6.0)),
        (38, 'linear', (2.0, 4.0, -12.0), (8.0, 1.0, -4.0)),
        (40, 'cr', (22.0, 54.0, 60.0), (8.0, 0.0, -4.0)),
        (44, 'cr', (26.0, 72.0, 116.0), (8.0, -12.0, -8.0)),
        (50, 'cr', (16.0, 58.0, 124.0), (14.0, -25.0, 12.0)),
        (65, 'smooth', (-8.0, -10.0, 4.0), (28.0, -27.0, 0.0)),
    ], (8, 15))
    return ends(alive(c, 0.3, 0.3, eyes=0.0), base)


def fall(base):
    """`spawn_fall`: it gathers, then climbs its own coil to its full height, both great arms thrown wide and the beak bare; hangs there,
    looking down; and lets all of it go, head and mantle, onto the place before it. The arms slap down on either side, the bag quakes, and it
    heaves itself back up on them."""
    m = MOVES['spawn_fall']
    c = Clip('spawn_fall', m['frames'], base=base)
    w0, w1 = m['motion']['window']
    far = m['motion']['distance']
    ground = lambda f: far * min(1.0, max(0.0, (f - w0) / (w1 - w0)))  # noqa: E731
    keyed(c, base, [
        (9, 'cr', {'body': (0.0, -0.16, -0.05), 'body_rot': (7.0, 0.0, 0.0), 'head_rot': (-4.0, 0.0, 0.0), 'lids': (22.0, 22.0), **bag(0.95), **blow(1.5)}),
        (24, 'cr', {'body': (0.0, 0.40, -0.24), 'body_rot': (-22.0, 0.0, 1.0), 'head_rot': (8.0, 0.0, 0.0), 'mantle0_rot': (-3.0, 0.0, 0.0), 'mantle1_rot': (-3.0, 0.0, 0.0), 'mantle2_rot': (-4.0, 0.0, 0.0),
                    'lids': (4.0, 4.0), 'gape': (30.0,), 'feel': (12.0, 0.0), **bag(1.05), **blow(0.7)}),
        (34, 'cr', {'body': (0.0, 0.84, -0.26), 'body_rot': (-28.0, 0.0, 0.0), 'head_rot': (12.0, 0.0, 0.0), 'mantle0_rot': (1.0, 0.0, 0.0), 'mantle1_rot': (2.0, 0.0, 0.0), 'mantle2_rot': (2.0, 0.0, 0.0),
                    'lids': (-10.0, -10.0), 'gaze': (-14.0, 0.0, 0.0), 'gape': (62.0,), 'feel': (18.0, 0.0), **bag(1.085), **blow(0.5)}),
        (38, 'cr', {'body': (0.0, 0.90, -0.08), 'body_rot': (-15.0, 0.0, 0.0), 'head_rot': (8.0, 0.0, 0.0), 'mantle0_rot': (-3.0, 0.0, 0.0), 'mantle1_rot': (-5.0, 0.0, 0.0), 'mantle2_rot': (-6.0, 0.0, 0.0),
                    'lids': (-10.0, -10.0), 'gaze': (-16.0, 0.0, 0.0), 'gape': (66.0,), 'feel': (12.0, 0.0), **bag(1.08), **blow(0.5)}),
        (42, 'linear', {'body': (0.0, 0.76, 0.28), 'body_rot': (26.0, 0.0, 0.0), 'head_rot': (4.0, 0.0, 0.0), 'mantle0_rot': (-6.0, 0.0, 0.0), 'mantle1_rot': (-8.0, 0.0, 0.0), 'mantle2_rot': (-10.0, 0.0, 0.0),
                        'lids': (10.0, 10.0), 'gape': (40.0,), 'feel': (-6.0, 0.0), **bag(1.04), **blow(1.4)}),
        (46, 'out', {'body': (0.0, 0.32, 0.50), 'body_rot': (84.0, 0.0, 0.0), 'head_rot': (-12.0, 0.0, 0.0), 'mantle0_rot': (6.0, 0.0, 0.0), 'mantle1_rot': (8.0, 0.0, 0.0), 'mantle2_rot': (10.0, 0.0, 0.0),
                     'lids': (76.0, 76.0), 'gape': (0.0,), 'feel': (-20.0, 0.0), 'scale_mantle0': (1.08, 0.99, 0.88), 'scale_mantle1': (1.18, 0.97, 0.74), 'scale_mantle2': (1.20, 0.97, 0.70), **blow(2.0)}),
        (50, 'cr', {'body': (0.0, 0.36, 0.50), 'body_rot': (81.0, 0.0, 0.0), 'head_rot': (-12.0, 0.0, 0.0), 'mantle0_rot': (2.0, 0.0, 0.0), 'mantle1_rot': (2.0, 0.0, 0.0), 'mantle2_rot': (2.0, 0.0, 0.0),
                    'lids': (70.0, 70.0), 'feel': (-18.0, 0.0), 'scale_mantle0': (0.99, 1.02, 1.02), 'scale_mantle1': (0.95, 1.05, 1.06), 'scale_mantle2': (0.94, 1.06, 1.08), **blow(1.2)}),
        (55, 'cr', {'body': (0.0, 0.33, 0.49), 'body_rot': (82.0, 0.0, 0.0), 'head_rot': (-12.0, 0.0, 0.0), 'mantle0_rot': (4.0, 0.0, 0.0), 'mantle1_rot': (6.0, 0.0, 0.0), 'mantle2_rot': (7.0, 0.0, 0.0),
                    'lids': (56.0, 56.0), 'feel': (-18.0, 0.0), 'scale_mantle0': (1.03, 1.0, 0.95), 'scale_mantle1': (1.07, 0.99, 0.88), 'scale_mantle2': (1.08, 0.99, 0.86), **blow(0.9)}),
        (62, 'cr', {'body': (0.0, 0.36, 0.42), 'body_rot': (70.0, 0.0, -2.0), 'head_rot': (-16.0, 0.0, 1.0), 'mantle0_rot': (3.0, 0.0, 0.0), 'mantle1_rot': (5.0, 0.0, 0.0), 'mantle2_rot': (6.0, 0.0, 0.0),
                    'lids': (26.0, 26.0), 'feel': (-14.0, 0.0), **bag(1.03), **blow(0.7)}),
        (71, 'cr', {'body': (0.0, 0.26, 0.20), 'body_rot': (26.0, 0.0, 1.5), 'head_rot': (-12.0, 0.0, 0.0), 'mantle0_rot': (5.0, 0.0, 0.0), 'mantle1_rot': (7.0, 0.0, 0.0), 'mantle2_rot': (8.0, 0.0, 0.0),
                    'lids': (8.0, 8.0), 'feel': (0.0, 0.0), **bag(1.04), **blow(1.1)}),
        (80, 'cr', {'body': (0.0, 0.05, 0.03), 'body_rot': (-3.0, 0.0, 0.0), 'head_rot': (2.0, 0.0, 0.0), 'mantle0_rot': (-2.0, 0.0, 0.0), 'mantle1_rot': (-2.0, 0.0, 0.0), 'mantle2_rot': (-3.0, 0.0, 0.0),
                    'lids': (2.0, 2.0), 'feel': (5.0, 0.0), **bag(1.01), **blow(1.2)}),
    ])
    near = {'sideL': lying('sideL', 96.0, 0.90, 0.625, (0.3, 2.2)), 'sideR': lying('sideR', 98.0, 0.90, 0.625, (0.3, 2.0)),
            'hindL': lying('hindL', 138.0, 0.95, 5 / 7, (0.3, 3.0)), 'hindR': lying('hindR', 136.0, 0.95, 5 / 7, (0.3, 2.6)),
            'tailL': lying('tailL', 170.0, 0.62, 5 / 7, (-0.3, -2.4)), 'tailR': lying('tailR', 166.0, 0.66, 5 / 7, (-0.3, -2.0))}
    after = {'sideL': lying('sideL', 112.0, 1.40, 0.625, (0.3, 2.2)), 'sideR': lying('sideR', 116.0, 1.36, 0.625, (0.3, 2.6)),
             'hindL': lying('hindL', 142.0, 0.88, 5 / 7, (0.3, 2.4)), 'hindR': lying('hindR', 146.0, 0.86, 5 / 7, (0.3, 3.0))}  # (the tails hang in the air till it rights itself)
    steps(c, base, {
        'sideL': [(4, 16, near['sideL'], 0.22), (38, 54, after['sideL'], 0.42), (63, 77, home(base, 'sideL'), 0.26)],
        'sideR': [(9, 21, near['sideR'], 0.22), (40, 55, after['sideR'], 0.42), (65, 79, home(base, 'sideR'), 0.26)],
        'hindL': [(2, 13, near['hindL'], 0.18), (38, 56, after['hindL'], 0.50), (62, 77, home(base, 'hindL'), 0.24)],
        'hindR': [(6, 17, near['hindR'], 0.18), (39, 56, after['hindR'], 0.50), (63, 77, home(base, 'hindR'), 0.24)],
        'tailL': [(10, 22, near['tailL'], 0.14), (36, 80, home(base, 'tailL'), 1.10)],
        'tailR': [(12, 24, near['tailR'], 0.14), (37, 80, home(base, 'tailR'), 1.00)],
    }, ground)
    for a, s, d in (('armL', 1.0, 0), ('armR', -1.0, 1)):
        throw(c, a, [
            (5 + d, 'smooth', (50.0 * s, 40.0 * s, 62.0 * s), (30.0, -28.0, -6.0)),
            (18 + d, 'cr', (52.0 * s, 62.0 * s, 74.0 * s), (56.0, 26.0, -44.0)),
            (32 + d, 'cr', (58.0 * s, 74.0 * s, 98.0 * s), (56.0, 50.0, 6.0)),
            (38, 'cr', (58.0 * s, 72.0 * s, 104.0 * s), (50.0, 56.0, 34.0)),
            (42, 'linear', (60.0 * s, 62.0 * s, 84.0 * s), (12.0, 18.0, 40.0)),
            (45, 'linear', (68.0 * s, 56.0 * s, 52.0 * s), (-24.0, -14.0, 6.0)),
            (48, 'out', (72.0 * s, 52.0 * s, 38.0 * s), (-30.0, -10.0, 0.0)),
            (56, 'cr', (72.0 * s, 54.0 * s, 44.0 * s), (-20.0, -14.0, -2.0)),
            (64, 'cr', (62.0 * s, 48.0 * s, 46.0 * s), (4.0, -24.0, -4.0)),
            (80 - 2 * d, 'smooth', (46.0 * s, 42.0 * s, 58.0 * s), (24.0, -30.0, -2.0)),
        ], (9, 16))
    return ends(alive(c, 0.6, 0.3, eyes=0.0), base)


def seize(base):
    """`spawn_seize`: both great arms are opened as wide as they go, the feelers part and the beak shows; it leans in and they close, the right
    over the left, on what stands before it, and drag it to the beak."""
    c = Clip('spawn_seize', MOVES['spawn_seize']['frames'], base=base)
    keyed(c, base, [
        (10, 'cr', {'body': (0.0, -0.10, -0.08), 'body_rot': (3.0, 0.0, 0.0), 'lids': (14.0, 14.0), 'feel': (-6.0, 0.0), **bag(1.0), **blow(1.3)}),
        (24, 'cr', {'body': (0.0, 0.18, -0.24), 'body_rot': (-15.0, 0.0, 1.5), 'head_rot': (7.0, 0.0, -1.0), 'mantle0_rot': (-2.0, 0.0, 0.0), 'mantle1_rot': (-3.0, 0.0, 0.0), 'mantle2_rot': (-3.0, 0.0, 0.0),
                    'lids': (-6.0, -6.0), 'gape': (44.0,), 'feel': (12.0, 0.0), **bag(1.06), **blow(0.8)}),
        (34, 'cr', {'body': (0.0, 0.22, -0.28), 'body_rot': (-17.0, 0.0, 0.0), 'head_rot': (9.0, 0.0, 0.0), 'mantle0_rot': (-2.0, 0.0, 0.0), 'mantle1_rot': (-3.0, 0.0, 0.0), 'mantle2_rot': (-4.0, 0.0, 0.0),
                    'lids': (-10.0, -10.0), 'gape': (62.0,), 'feel': (17.0, 0.0), **bag(1.075), **blow(0.6)}),
        (41, 'cr', {'body': (0.0, 0.06, 0.20), 'body_rot': (4.0, 0.0, 0.0), 'head_rot': (0.0, 0.0, 0.0), 'mantle0_rot': (-4.0, 0.0, 0.0), 'mantle1_rot': (-5.0, 0.0, 0.0), 'mantle2_rot': (-6.0, 0.0, 0.0),
                    'lids': (0.0, 0.0), 'gape': (54.0,), 'feel': (-6.0, 0.0), **bag(0.96), **blow(1.6)}),
        (46, 'cr', {'body': (0.0, 0.00, 0.22), 'body_rot': (8.0, 0.0, -2.0), 'head_rot': (3.0, 0.0, 1.0), 'mantle0_rot': (2.0, 0.0, 0.0), 'mantle1_rot': (3.0, 0.0, 0.0), 'mantle2_rot': (4.0, 0.0, 0.0),
                    'lids': (12.0, 12.0), 'gape': (6.0,), 'feel': (-6.0, 1.0), **bag(0.95), **blow(1.3)}),
        (51, 'cr', {'body': (0.02, 0.04, 0.10), 'body_rot': (2.0, 0.0, 2.0), 'head_rot': (5.0, 0.0, -2.0), 'mantle0_rot': (-1.0, 0.0, 0.0), 'mantle1_rot': (-1.0, 0.0, 0.0), 'mantle2_rot': (-1.0, 0.0, 0.0),
                    'lids': (18.0, 18.0), 'gape': (40.0,), 'feel': (-3.0, 1.0), **bag(1.0), **blow(0.9)}),
        (56, 'cr', {'body': (-0.02, 0.00, 0.12), 'body_rot': (6.0, 0.0, -2.0), 'head_rot': (6.0, 0.0, 2.0), 'lids': (18.0, 18.0), 'gape': (4.0,), 'feel': (-6.0, 1.0), **bag(0.97), **blow(1.2)}),
        (68, 'cr', {'body': (0.0, -0.03, 0.02), 'body_rot': (2.0, 0.0, 0.0), 'head_rot': (0.0, 0.0, 0.0), 'lids': (4.0, 4.0), 'gape': (10.0,), 'feel': (2.0, 0.0), **bag(1.02), **blow(1.0)}),
    ])
    steps(c, base, {'sideL': [(3, 15, lying('sideL', 74.0, 1.30, 0.625, (0.3, 2.4)), 0.24), (58, 73, home(base, 'sideL'), 0.2)],
                    'sideR': [(6, 18, lying('sideR', 78.0, 1.30, 0.625, (0.3, 2.0)), 0.24), (60, 75, home(base, 'sideR'), 0.2)],
                    'tailL': [(9, 22, lying('tailL', 170.0, 0.82, 5 / 7, (-0.3, -2.4)), 0.14), (62, 76, home(base, 'tailL'), 0.14)],
                    'tailR': [(11, 24, lying('tailR', 166.0, 0.82, 5 / 7, (-0.3, -2.0)), 0.14), (64, 78, home(base, 'tailR'), 0.14)]})
    throw(c, 'armR', [
        (2, 'smooth', (-50.0, -42.0, -62.0), (24.0, -30.0, -6.0)),
        (14, 'cr', (-62.0, -78.0, -128.0), (44.0, 6.0, -30.0)),
        (27, 'cr', (-74.0, -104.0, -168.0), (38.0, 26.0, 10.0)),
        (34, 'cr', (-78.0, -110.0, -182.0), (34.0, 28.0, 14.0)),
        (37, 'linear', (-54.0, -64.0, -92.0), (22.0, 13.0, 8.0)),
        (39, 'linear', (-31.0, -21.0, -20.0), (17.0, 6.0, 2.0)),
        (41, 'linear', (-14.0, 16.0, 50.0), (17.0, 3.0, -3.0)),
        (44, 'cr', (-12.0, 34.0, 96.0), (20.0, 4.0, -2.0)),
        (50, 'cr', (-22.0, 40.0, 138.0), (24.0, 0.0, -8.0)),
        (56, 'cr', (-24.0, 42.0, 146.0), (22.0, -1.0, -8.0)),
        (66, 'cr', (-30.0, 6.0, 40.0), (22.0, -16.0, -10.0)),
        (82, 'smooth', (-44.0, -40.0, -58.0), (26.0, -29.0, 0.0)),
    ], (8, 14))
    throw(c, 'armL', [
        (3, 'smooth', (48.0, 38.0, 58.0), (24.0, -30.0, -6.0)),
        (15, 'cr', (62.0, 78.0, 128.0), (40.0, 2.0, -34.0)),
        (28, 'cr', (74.0, 104.0, 168.0), (30.0, 20.0, 6.0)),
        (34, 'cr', (78.0, 110.0, 182.0), (26.0, 22.0, 10.0)),
        (37, 'linear', (59.0, 73.0, 106.0), (10.0, 1.0, -3.0)),
        (39, 'linear', (51.0, 48.0, 46.0), (3.0, -7.0, -6.0)),
        (41, 'linear', (46.0, 28.0, -10.0), (-2.0, -11.0, -6.0)),
        (43, 'linear', (44.0, 14.0, -50.0), (-3.0, -13.0, -4.0)),
        (46, 'cr', (38.0, -8.0, -94.0), (-5.0, -16.0, -1.0)),
        (50, 'cr', (28.0, -26.0, -116.0), (-4.0, -17.0, 0.0)),
        (56, 'cr', (30.0, -28.0, -124.0), (-4.0, -17.0, 0.0)),
        (66, 'cr', (34.0, 0.0, -24.0), (8.0, -20.0, 0.0)),
        (84, 'smooth', (44.0, 36.0, 52.0), (26.0, -29.0, 0.0)),
    ], (8, 14))
    return ends(alive(c, 0.9, 0.3, eyes=0.0), base)


# --- the arms uncoiled in turn, and all brought back ---

# How far each arm of the round is rolled up over its own back, its outer half like the frond of a fern, clear of the bag that hangs over
# it (height at its root, middle, end), and out, and down again after.
ROLLED = {FRONT: (16.0, 52.0, 286.0), SIDE: (12.0, 44.0, 250.0), HIND: (8.0, 32.0, 246.0), TAIL: (-4.0, -12.0, 196.0)}
OUT = {FRONT: (8.0, 2.0, -2.0), SIDE: (10.0, 5.0, 0.0), HIND: (12.0, 8.0, 4.0), TAIL: (14.0, 9.0, 4.0)}
DOWN = {FRONT: (0.0, -24.0, -6.0), SIDE: (0.0, -30.0, -8.0), HIND: (-2.0, -32.0, -8.0), TAIL: (0.0, -34.0, -8.0)}
MIDWAY = {'body': (0.0, -0.40, 0.03), 'body_rot': (-2.0, -17.0, 1.0), 'head_rot': (2.0, 13.0, 0.0), 'mantle0_rot': (0.0, -2.0, 0.0), 'mantle1_rot': (0.0, -3.0, 0.0),
          'mantle2_rot': (0.0, -4.0, 0.0), 'lids': (6.0, 6.0), 'feel': (0.0, 5.0), **bag(1.0), **blow(1.0)}
FIRST = {'hindL': (36.6, 118.0), 'sideL': (38.5, 68.0), 'armL': (40.4, 17.0), 'armR': (42.4, -35.0), 'sideR': (44.3, -86.0), 'hindR': (45.8, -124.0)}
SECOND = {'hindR': (20.6, -136.0), 'sideR': (22.6, -86.0), 'armR': (24.6, -35.0), 'armL': (26.6, 15.0), 'sideL': (28.6, 65.0), 'hindL': (30.5, 113.0), 'tailL': (31.8, 147.0)}


def spent(a):
    """An arm lying where the first round flung it, its end already beginning to roll up again: where the second round takes it up."""
    b = FIRST[a][1]
    return (b - 14.0, b - 20.0, b - 26.0), tuple(np.array(DOWN[a[:-1]]) + [2.0, 4.0, 30.0])


def unrolled(a, t, b, sweep, rolled_at):
    """The keys of an arm rolled up by frame `rolled_at` and flung out at bearing `b` on frame `t`, swinging with the round (`sweep` -1 to
    its right, +1 to its left)."""
    k = a[:-1]
    r, o, d = np.array(ROLLED[k]), np.array(OUT[k]), np.array(DOWN[k])
    way = lambda *x: tuple(b + sweep * np.array(x))  # noqa: E731
    return [
        (rolled_at, 'cr', way(-22.0, -24.0, -26.0), tuple(r * [1.0, 0.94, 0.90])),
        (t - 6.0, 'cr', way(-24.0, -27.0, -30.0), tuple(r)),
        (t - 2.6, 'cr', way(-18.0, -26.0, -34.0), tuple(r * [0.9, 0.75, 0.70])),
        (t - 1.0, 'linear', way(-9.0, -14.0, -26.0), tuple(o + [8.0, 12.0, 58.0])),
        (t + 0.2, 'linear', way(0.0, 0.0, -4.0), tuple(o)),
        (t + 1.6, 'cr', way(8.0, 12.0, 14.0), tuple(o + [-3.0, -9.0, -5.0])),
        (t + 4.5, 'cr', way(13.0, 20.0, 27.0), tuple(d)),
    ]


def coil(base):
    """`spawn_coil`: it settles onto its hub, every arm but the two hindmost rolls itself up like the frond of a fern, and they are flung
    out one after another round it, from behind its left to behind its right."""
    c = Clip('spawn_coil', MOVES['spawn_coil']['frames'], base=base)
    keyed(c, base, [
        (8, 'cr', {'body': (0.0, -0.10, -0.02), 'body_rot': (1.0, 3.0, 0.0), 'head_rot': (0.0, -2.0, 0.0), 'lids': (10.0, 10.0), **bag(1.0), **blow(1.3)}),
        (24, 'cr', {'body': (0.02, -0.41, -0.04), 'body_rot': (-3.0, 13.0, -2.0), 'head_rot': (1.0, -11.0, 1.0), 'mantle0_rot': (0.0, 2.0, 0.0), 'mantle1_rot': (0.0, 3.0, 0.0), 'mantle2_rot': (0.0, 3.0, 0.0),
                    'lids': (16.0, 16.0), 'feel': (0.0, -4.0), **bag(1.06), **blow(0.8)}),
        (34, 'cr', {'body': (0.02, -0.44, -0.06), 'body_rot': (-4.0, 18.0, -3.0), 'head_rot': (2.0, -15.0, 2.0), 'mantle0_rot': (0.0, 3.0, 0.0), 'mantle1_rot': (0.0, 4.0, 0.0), 'mantle2_rot': (0.0, 5.0, 0.0),
                    'lids': (20.0, 20.0), 'feel': (0.0, -6.0), **bag(1.075), **blow(0.6)}),
        (41, 'cr', {'body': (0.0, -0.36, 0.05), 'body_rot': (1.0, -2.0, 0.0), 'head_rot': (0.0, 2.0, 0.0), 'mantle0_rot': (0.0, 5.0, 0.0), 'mantle1_rot': (0.0, 6.0, 0.0), 'mantle2_rot': (0.0, 7.0, 0.0),
                    'lids': (0.0, 0.0), 'feel': (4.0, 8.0), **bag(0.95), **blow(1.8)}),
        (47, 'cr', {'body': (-0.03, -0.41, 0.03), 'body_rot': (0.0, -20.0, 3.0), 'head_rot': (1.0, 15.0, -2.0), 'mantle0_rot': (0.0, -2.0, 0.0), 'mantle1_rot': (0.0, -2.0, 0.0), 'mantle2_rot': (0.0, -2.0, 0.0),
                    'lids': (2.0, 2.0), 'feel': (0.0, 14.0), **bag(0.96), **blow(1.4)}),
    ], (True, False))
    mid(c, base, c.frames)
    for a, (t, b) in FIRST.items():
        s, k = arms.side(a), arms.KIND[a[:-1]]['stand'][0]
        late = 0.35 * (t - 36.0)
        yaw, tilt = spent(a)
        throw(c, a, [(1 + 0.4 * late, 'smooth', (s * k, s * k, s * k), (20.0, -28.0, -4.0)), *unrolled(a, t, b, -1.0, 21.0 + late), (c.frames, 'smooth', yaw, tilt)], (8, 0))
    ends(alive(c, 0.2, 0.3, eyes=0.0), base, at=(0,))
    return c


def mid(c, base, f):
    """The pose the two rounds share, on frame `f`."""
    names = {n for n in (*MIDWAY, 'gaze', 'gape')}
    c.key(f, 'smooth', **{n: (np.asarray(base.get(n, _still(n)), float) * np.asarray(MIDWAY[n], float) if n.startswith('scale_') else np.asarray(base.get(n, _still(n)), float) + np.asarray(MIDWAY[n], float))
                          if n in MIDWAY else base.get(n, _still(n)) for n in names})


def coil_2(base):
    """`spawn_coil_2`: they roll up again as they lie and come back the other way, lower and further out, the one behind it last."""
    c = Clip('spawn_coil_2', MOVES['spawn_coil_2']['frames'], base=base)
    keyed(c, base, [
        (10, 'cr', {'body': (-0.03, -0.42, 0.0), 'body_rot': (-3.0, -20.0, 3.0), 'head_rot': (2.0, 16.0, -2.0), 'mantle0_rot': (0.0, -3.0, 0.0), 'mantle1_rot': (0.0, -4.0, 0.0), 'mantle2_rot': (0.0, -5.0, 0.0),
                    'lids': (18.0, 18.0), 'feel': (0.0, 6.0), **bag(1.05), **blow(0.7)}),
        (18, 'cr', {'body': (-0.03, -0.45, -0.05), 'body_rot': (-4.0, -24.0, 4.0), 'head_rot': (3.0, 19.0, -3.0), 'mantle0_rot': (0.0, -4.0, 0.0), 'mantle1_rot': (0.0, -5.0, 0.0), 'mantle2_rot': (0.0, -6.0, 0.0),
                    'lids': (22.0, 22.0), 'feel': (0.0, 8.0), **bag(1.075), **blow(0.6)}),
        (26, 'cr', {'body': (0.0, -0.36, 0.06), 'body_rot': (1.0, 2.0, 0.0), 'head_rot': (0.0, -2.0, 0.0), 'mantle0_rot': (0.0, -7.0, 0.0), 'mantle1_rot': (0.0, -8.0, 0.0), 'mantle2_rot': (0.0, -9.0, 0.0),
                    'lids': (0.0, 0.0), 'feel': (4.0, -9.0), **bag(0.95), **blow(1.9)}),
        (33, 'cr', {'body': (0.04, -0.40, 0.04), 'body_rot': (1.0, 23.0, -4.0), 'head_rot': (0.0, -17.0, 3.0), 'mantle0_rot': (0.0, 1.0, 0.0), 'mantle1_rot': (0.0, 2.0, 0.0), 'mantle2_rot': (0.0, 2.0, 0.0),
                    'lids': (2.0, 2.0), 'feel': (0.0, -14.0), **bag(0.95), **blow(1.5)}),
        (42, 'cr', {'body': (0.02, -0.34, 0.02), 'body_rot': (2.0, 14.0, -1.0), 'head_rot': (-1.0, -10.0, 0.0), 'mantle0_rot': (0.0, 2.0, 0.0), 'mantle1_rot': (0.0, 2.0, 0.0), 'mantle2_rot': (0.0, 3.0, 0.0),
                    'lids': (6.0, 6.0), 'feel': (0.0, 5.0), **bag(1.03), **blow(0.9)}),
        (54, 'cr', {'body': (0.0, -0.08, 0.0), 'body_rot': (1.0, 3.0, 0.0), 'head_rot': (0.0, -2.0, 0.0), 'lids': (2.0, 2.0), **bag(1.0), **blow(1.1)}),
    ], (False, True))
    mid(c, base, 0)
    for a, (t, b) in SECOND.items():
        s, k = arms.side(a), arms.KIND[a[:-1]]['stand'][0]
        late = 0.35 * (t - 20.0)
        last = 58.0 + 0.6 * late
        begin = [(0, 'smooth', *spent(a))] if a in FIRST else [(2, 'smooth', (s * k, s * k, s * k), (20.0, -30.0, -4.0))]
        keys = unrolled(a, t, b, 1.0, 11.0 + late)
        keys = [(f, e, y, h) for f, e, y, h in keys if f >= 11.0 + late]
        throw(c, a, [*begin, *keys, (last, 'smooth', (s * k, s * k, s * k), (24.0, -30.0, -2.0))], (0 if a in FIRST else 7, 16))
    ends(alive(c, 0.2, 0.3, eyes=0.0), base, at=(c.frames,))
    return c


# --- the arm under the paving ---

def reach(base):
    """`spawn_reach`: it leans to its right, the left arm is lifted, its end feels along the paving and finds a joint; it thins and pours
    itself down there, and the shoulder works after it. The swell runs down it as it comes up under you; then it is drawn out again."""
    m = MOVES['spawn_reach']
    rises = m['marks']['frame'] + m['marks']['delay']
    c = Clip('spawn_reach', m['frames'], base=base)
    keyed(c, base, [
        (12, 'cr', {'body': (-0.06, 0.04, -0.06), 'body_rot': (-2.0, -5.0, -3.0), 'head_rot': (3.0, 6.0, 2.0), 'lids': (6.0, 6.0), **bag(1.03), **blow(1.2)}),
        (28, 'cr', {'body': (-0.06, 0.03, 0.05), 'body_rot': (4.0, 8.0, -3.0), 'head_rot': (5.0, 5.0, 1.0), 'gaze': (12.0, 6.0, 0.0), 'lids': (18.0, 18.0), **bag(1.02), **blow(0.9)}),
        (46, 'cr', {'body': (0.03, -0.10, 0.12), 'body_rot': (8.0, 11.0, 2.0), 'head_rot': (-3.0, -6.0, -2.0), 'mantle0_rot': (1.0, 1.0, 0.0), 'mantle1_rot': (1.0, 2.0, 0.0), 'mantle2_rot': (2.0, 2.0, 0.0),
                    'lids': (0.0, 0.0), 'feel': (-4.0, -3.0), **bag(0.98), **blow(1.4)}),
        (rises - 34, 'cr', {'body': (0.05, -0.17, 0.15), 'body_rot': (9.0, 13.0, 4.0), 'head_rot': (-5.0, -10.0, -4.0), 'mantle0_rot': (1.0, 1.0, 0.0), 'mantle1_rot': (2.0, 2.0, 0.0), 'mantle2_rot': (2.0, 2.0, 0.0),
                            'lids': (-6.0, -6.0), 'feel': (-4.0, -2.0), **bag(1.05), **blow(0.7)}),
        (rises - 7, 'cr', {'body': (0.03, -0.10, 0.08), 'body_rot': (4.0, 10.0, 1.0), 'head_rot': (-1.0, -8.0, -1.0), 'mantle0_rot': (-1.0, 0.0, 0.0), 'mantle1_rot': (-2.0, 0.0, 0.0), 'mantle2_rot': (-3.0, 0.0, 0.0),
                           'lids': (-10.0, -10.0), 'feel': (6.0, 0.0), **bag(1.085), **blow(0.5)}),
        (rises, 'cr', {'body': (0.08, -0.26, 0.21), 'body_rot': (13.0, 16.0, 7.0), 'head_rot': (-8.0, -12.0, -5.0), 'mantle0_rot': (3.0, 1.0, 0.0), 'mantle1_rot': (4.0, 2.0, 0.0), 'mantle2_rot': (5.0, 2.0, 0.0),
                       'lids': (4.0, 4.0), 'feel': (-10.0, 0.0), **bag(0.94), **blow(1.9)}),
        (rises + 12, 'cr', {'body': (0.06, -0.20, 0.17), 'body_rot': (10.0, 14.0, 5.0), 'head_rot': (-5.0, -11.0, -4.0), 'mantle0_rot': (0.0, 1.0, 0.0), 'mantle1_rot': (1.0, 1.0, 0.0), 'mantle2_rot': (1.0, 1.0, 0.0),
                            'lids': (0.0, 0.0), 'feel': (-4.0, 2.0), **bag(1.0), **blow(1.0)}),
        (rises + 26, 'cr', {'body': (-0.06, 0.07, -0.10), 'body_rot': (-6.0, -2.0, -5.0), 'head_rot': (4.0, 1.0, 3.0), 'mantle0_rot': (0.0, 0.0, 0.0), 'mantle1_rot': (0.0, 0.0, 0.0), 'mantle2_rot': (0.0, 0.0, 0.0),
                            'lids': (14.0, 14.0), 'feel': (6.0, 0.0), **bag(1.04), **blow(0.8)}),
    ])
    throw(c, 'armL', [
        (2, 'smooth', (46.0, 38.0, 60.0), (26.0, -30.0, -6.0)),
        (15, 'cr', (38.0, 30.0, 34.0), (62.0, 8.0, -50.0)),
        (25, 'cr', (32.0, 22.0, 18.0), (62.0, -34.0, -64.0)),
        (31, 'cr', (36.0, 30.0, 26.0), (60.0, -44.0, -84.0)),
        (38, 'cr', (34.0, 28.0, 28.0), (52.0, -56.0, -92.0)),
        (47, 'cr', (34.0, 28.0, 28.0), (32.0, -74.0, -90.0)),
        (rises - 34, 'cr', (36.0, 28.0, 28.0), (12.0, -86.0, -88.0)),
        (rises - 7, 'cr', (35.0, 28.0, 28.0), (22.0, -80.0, -89.0)),
        (rises, 'cr', (37.0, 28.0, 28.0), (0.0, -92.0, -88.0)),
        (rises + 12, 'cr', (36.0, 28.0, 28.0), (8.0, -88.0, -88.0)),
        (rises + 25, 'cr', (34.0, 26.0, 26.0), (48.0, -58.0, -92.0)),
        (rises + 33, 'cr', (36.0, 24.0, 18.0), (64.0, -20.0, -84.0)),
        (rises + 39, 'cr', (42.0, 34.0, 40.0), (52.0, -14.0, -44.0)),
        (c.frames - 4, 'smooth', (46.0, 38.0, 56.0), (26.0, -31.0, -2.0)),
    ], (7, 10))

    def pour(f, ch):
        down = ramp(f, 27, 33) * (1.0 - ramp(f, rises + 28, rises + 35))  # (its end is drawn out here only once it has gone down there: data/creatureFx.ts RISEN_ARMS)
        ch['armL_sink'] = np.array([4.0 * down])
        ch['morph_pour'] = np.array([ramp(f, 16, 40) * (1.0 - ramp(f, rises + 25, rises + 41))])
        push = np.exp(-((f - rises) / 5.0) ** 2)
        for k, late in enumerate((9.0, 6.0, 3.0)):  # (the swell running down it into the ground, just before it comes up)
            ch[f'morph_swell{k}'] = np.array([0.9 * np.exp(-((f - rises + late) / 2.4) ** 2) + 0.25 * push])
    c.layer(pour)
    steps(c, base, {'sideL': [(6, 20, lying('sideL', 62.0, 1.30, 0.625, (0.3, 2.4)), 0.24), (rises + 22, rises + 36, home(base, 'sideL'), 0.24)],
                    'armR': [(5, 22, lying('armR', 56.0, 1.55, 0.56, (0.4, 2.8)), 0.30), (rises + 22, rises + 37, home(base, 'armR'), 0.28)]})
    return ends(alive(c, 0.5, 0.5, beats=3, eyes=0.3), base)


# --- the thought ---

def dream(base):
    """`spawn_dream`: it goes still. The arms draw in and grip, the lids open as far as they go, the mantle swells tight, and the ridges of
    its skin rise and darken in bands that run forward from the back of the bag to the brow, quicker and quicker; then all of it closes like
    a hand, and what it thought is gone out of it."""
    m = MOVES['spawn_dream']
    w0, w1 = m['sanity']['window']
    c = Clip('spawn_dream', m['frames'], base=base)
    keyed(c, base, [
        (12, 'cr', {'body': (0.0, 0.05, -0.04), 'body_rot': (-3.0, 0.0, 0.0), 'head_rot': (2.0, 0.0, 0.0), 'lids': (-2.0, -2.0), 'feel': (-3.0, 0.0), **bag(1.02), **blow(0.8)}),
        (32, 'cr', {'body': (0.0, 0.20, -0.08), 'body_rot': (-8.0, 0.0, 0.0), 'head_rot': (5.0, 0.0, 0.0), 'lids': (-10.0, -10.0), 'feel': (-6.0, 0.0), **bag(1.06), **blow(0.45)}),
        (w0 - 4, 'cr', {'body': (0.0, 0.27, -0.11), 'body_rot': (-11.0, 0.0, 0.0), 'head_rot': (6.0, 0.0, 0.0), 'mantle0_rot': (-1.0, 0.0, 0.0), 'mantle1_rot': (-1.0, 0.0, 0.0), 'mantle2_rot': (-1.0, 0.0, 0.0),
                        'lids': (-12.0, -12.0), 'gape': (10.0,), 'feel': (-8.0, 0.0), **bag(1.10), **blow(0.35)}),
        (w0 + 3, 'out', {'body': (0.0, 0.04, 0.11), 'body_rot': (6.0, 0.0, 0.0), 'head_rot': (-2.0, 0.0, 0.0), 'mantle0_rot': (3.0, 0.0, 0.0), 'mantle1_rot': (4.0, 0.0, 0.0), 'mantle2_rot': (5.0, 0.0, 0.0),
                         'lids': (-12.0, -12.0), 'gape': (46.0,), 'feel': (20.0, 0.0), **bag(0.90, 0.95), **blow(2.0)}),
        (w0 + 12, 'cr', {'body': (0.0, 0.05, 0.08), 'body_rot': (4.0, 0.0, 0.0), 'head_rot': (-1.0, 0.0, 0.0), 'mantle0_rot': (1.0, 0.0, 0.0), 'mantle1_rot': (1.0, 0.0, 0.0), 'mantle2_rot': (2.0, 0.0, 0.0),
                         'lids': (-10.0, -10.0), 'gape': (34.0,), 'feel': (14.0, 0.0), **bag(0.94, 0.97), **blow(1.5)}),
        (w1, 'cr', {'body': (0.0, 0.05, 0.07), 'body_rot': (3.0, 0.0, 0.0), 'head_rot': (0.0, 0.0, 0.0), 'lids': (-4.0, -4.0), 'gape': (16.0,), 'feel': (6.0, 0.0), **bag(0.95, 0.97), **blow(1.2)}),
        (w1 + 14, 'cr', {'body': (0.0, -0.09, 0.02), 'body_rot': (4.0, 0.0, 0.0), 'head_rot': (-3.0, 0.0, 0.0), 'lids': (26.0, 26.0), 'gape': (0.0,), 'feel': (2.0, 0.0), **bag(1.0), **blow(0.9)}),
    ])

    def layer(f, ch):
        grip = ramp(f, 6, w0 - 8) * (1.0 - ramp(f, w0 - 1, w0 + 5))
        after = ramp(f, w0 - 1, w0 + 5) * (1.0 - ramp(f, w1 - 4, w1 + 12))
        shiver = after * sin(tau * f / 6.5)
        for a in arms.NAMES:
            k = 1.0 + 0.55 * grip - 0.35 * after
            ch[a + '_curl'] = ch.v(a + '_curl') * [k, k]
            p = ch.v(a)
            r = arms.root(a)
            ch[a] = np.array([r[0] + (p[0] - r[0]) * (1.0 - 0.10 * grip), p[1], r[2] + (p[2] - r[2]) * (1.0 - 0.10 * grip)])
            ch[a + '_curl'] = ch[a + '_curl'] + np.array([0.0, 0.5 * shiver * (1.0 if a[-1] == 'L' else -1.0)])
        ch.add('body', (0.006 * shiver, 0.008 * shiver, 0.0))
        for k in range(3):
            ch.add(f'mantle{k}_rot', (0.7 * after * sin(tau * f / 6.5 - 0.9 * k), 0.0, 0.0))
        # The bands: a wave that runs forward through the four of them, faster toward the thought, thrown all at once as it goes, then spent.
        t = f / w0
        turns = 1.1 * t + 1.5 * t ** 3 if f <= w0 else 2.6 + 0.045 * (f - w0)
        much = ramp(f, 3, 30) * (1.0 - 0.75 * ramp(f, w0, w0 + 10)) * (1.0 - ramp(f, w1 - 8, w1 + 16))
        for k in range(4):
            ch[f'morph_band{k}'] = np.array([much * max(0.0, cos(tau * (turns - k / 4.0))) ** 1.4])
    c.layer(layer)
    return ends(alive(c, 0.1, 0.15, eyes=0.0, stir=0.5), base)


def sight(base):
    """It has seen you: it rises on its coil to its whole height, the great arms lifted off the stones and held apart, both eyes on you, and
    breathes out."""
    c = Clip('sight', 84, base=base)
    keyed(c, base, [
        (8, 'cr', {'body': (0.0, -0.06, -0.04), 'body_rot': (2.0, 0.0, 0.0), 'lids': (-8.0, -8.0), 'feel': (3.0, 0.0), **bag(1.0), **blow(0.9)}),
        (32, 'cr', {'body': (0.0, 0.84, -0.14), 'body_rot': (-15.0, 0.0, 1.0), 'head_rot': (13.0, 0.0, 0.0), 'mantle0_rot': (1.0, 0.0, 0.0), 'mantle1_rot': (2.0, 0.0, 0.0), 'mantle2_rot': (2.0, 0.0, 0.0),
                    'lids': (-12.0, -12.0), 'gaze': (6.0, 0.0, 0.0), 'gape': (12.0,), 'feel': (7.0, 0.0), **bag(1.075), **blow(0.5)}),
        (44, 'cr', {'body': (0.02, 0.95, -0.15), 'body_rot': (-16.0, 0.0, -1.0), 'head_rot': (15.0, 0.0, 1.0), 'mantle0_rot': (1.0, 0.0, 0.0), 'mantle1_rot': (2.0, 0.0, 0.0), 'mantle2_rot': (3.0, 0.0, 0.0),
                    'lids': (-12.0, -12.0), 'gaze': (8.0, 0.0, 0.0), 'gape': (18.0,), 'feel': (9.0, 0.0), **bag(1.08), **blow(0.5)}),
        (52, 'cr', {'body': (0.0, 0.82, -0.11), 'body_rot': (-12.0, 0.0, 0.0), 'head_rot': (12.0, 0.0, 0.0), 'mantle0_rot': (3.0, 0.0, 0.0), 'mantle1_rot': (4.0, 0.0, 0.0), 'mantle2_rot': (5.0, 0.0, 0.0),
                    'lids': (-6.0, -6.0), 'gaze': (8.0, 0.0, 0.0), 'gape': (30.0,), 'feel': (16.0, 0.0), **bag(0.94), **blow(2.0)}),
        (68, 'cr', {'body': (0.0, 0.10, 0.0), 'body_rot': (0.0, 0.0, 0.0), 'head_rot': (2.0, 0.0, 0.0), 'lids': (2.0, 2.0), 'gape': (4.0,), 'feel': (-2.0, 0.0), **bag(1.0), **blow(1.1)}),
    ])
    for a, s, d in (('armR', -1.0, 0), ('armL', 1.0, 3)):
        throw(c, a, [
            (6 + d, 'smooth', (46.0 * s, 38.0 * s, 58.0 * s), (26.0, -30.0, -5.0)),
            (20 + d, 'cr', (52.0 * s, 58.0 * s, 74.0 * s), (52.0, 4.0, -62.0)),
            (34 + d, 'cr', (56.0 * s, 68.0 * s, 96.0 * s), (50.0, 24.0, -48.0)),
            (45 + d, 'cr', (57.0 * s, 70.0 * s, 104.0 * s), (48.0, 26.0, -22.0)),
            (54 + d, 'cr', (54.0 * s, 62.0 * s, 86.0 * s), (40.0, 4.0, -40.0)),
            (78 + d, 'smooth', (46.0 * s, 38.0 * s, 58.0 * s), (25.0, -31.0, -2.0)),
        ], (9, 15))
    steps(c, base, {'sideL': [(5, 18, lying('sideL', 78.0, 0.76, 0.625, (0.3, 2.4)), 0.2), (58, 72, home(base, 'sideL'), 0.2)],
                    'sideR': [(9, 22, lying('sideR', 82.0, 0.76, 0.625, (0.3, 2.2)), 0.2), (61, 75, home(base, 'sideR'), 0.2)],
                    'hindL': [(3, 15, lying('hindL', 128.0, 0.80, 5 / 7, (0.3, 3.2)), 0.18), (56, 70, home(base, 'hindL'), 0.18)],
                    'hindR': [(7, 19, lying('hindR', 126.0, 0.84, 5 / 7, (0.3, 2.8)), 0.18), (59, 73, home(base, 'hindR'), 0.18)],
                    'tailL': [(10, 23, lying('tailL', 170.0, 0.62, 5 / 7, (-0.3, -2.4)), 0.14), (55, 69, home(base, 'tailL'), 0.14)],
                    'tailR': [(12, 25, lying('tailR', 166.0, 0.66, 5 / 7, (-0.3, -2.0)), 0.14), (57, 71, home(base, 'tailR'), 0.14)]})
    c.mark(snd_breath=47)
    return ends(alive(c, 0.35, 0.4, eyes=0.3), base)


PEELS = {'spawn_lash': 4, 'spawn_fall': 8, 'spawn_seize': 5, 'spawn_coil': 4, 'sight': 9}  # when the suckers let go of the stone (data/creatureFoley.ts)


def clips(base):
    out = [lash(base), fall(base), seize(base), coil(base), coil_2(base), reach(base), dream(base), sight(base)]
    for c in out:  # (the frames each is open on: the game's hit window)
        hit = MOVES.get(c.name, {}).get('hit')
        if hit:
            c.mark(hit0=hit['window'][0], hit1=hit['window'][1])
        if c.name in PEELS:
            c.mark(snd_peel=PEELS[c.name])
    return out
