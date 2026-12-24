"""
What Nasht and Kaman-Thah do to a foe (docs/creature_models/nasht_kaman_thah.md; data/allyMoves.ts). They strike with nothing in their hands and never
close: the pillar's fire answers them.

  nasht_flame   Nasht takes his right hand out of his sleeve, looks into it as it opens, and offers what is in it, palm up; Kaman-Thah watches it go
  nasht_pillar  Kaman-Thah's hands come out low, palms up, and lift until both arms stand over his head, the sleeves fallen back from them; Nasht bows
  nasht_ward    back to back in three steps each, and both lower their hands, palms to the ground; and round again
  nasht_palms   four palms at their breasts, then put out, the two of them turning from their right to their left as one turns a dreamer round
  nasht_step    each comes in to the other, heads bowed, and the flame has them; and they stand up out of it, and apart

The staging is invented to fit: the tale has them speak, and shake their heads. Their left is +x, they face +z; metres, 60 frames a second.
"""

from __future__ import annotations

from math import cos, pi, sin

import numpy as np

from keykit import Clip
from motion import wander
from priests_plan import FACES, MEN
from priests_pose import MOVES, TRUNK, feet, flat, of, reach, riding, sleeved, step, stood

ARM = ('hand', 'elbow', 'wrist', 'curl', 'thumb', 'spread', 'drop', 'ride')


def ramp(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def begun(name):
    """A blow's clip, in the carried pose: (it, the game's own frames for it, the pose, how many)."""
    m, r = MOVES[name], stood()
    c = Clip(name, m['frames'], base=r)
    c.key(0, **r)
    return c, m, r, m['frames']


def arms(keys, m, *sides):
    """Only the arms' channels of man `m` out of a whole pose."""
    return {k: v for k, v in keys.items() if k.startswith(m + '_') and k[2:-1] in ARM and k[-1] in (sides or ('L', 'R'))}


def trunk(keys, m):
    """Only his trunk's, his head's and where he stands."""
    names = {f'{m}_{n}' for n in (*TRUNK, 'at', 'yaw')}
    return {k: v for k, v in keys.items() if k in names}


def man(keys, m):
    """Everything of him but his feet."""
    return {**trunk(keys, m), **arms(keys, m)}


def alive(c, share=lambda f: 1.0):
    """Breath under a blow, and what hangs from them coming after: their beards, their crowns, the skirts of their robes."""
    def layer(f, ch):
        for m, beats, seed in (('n', 2, 0.6), ('k', 2, 2.7)):
            b = wander(f / c.frames, beats, seed) * ramp(f / 10.0) * ramp((c.frames - f) / 10.0) * share(f)
            ch.add(f'{m}_chest', (-0.9 * b, 0.0, 0.0)).add(f'{m}_neck', (0.6 * b, 0.0, 0.0))
            for s in 'LR':
                ch.add(f'{m}_hand{s}', (0.0, 0.0045 * b, 0.0025 * b))
    c.layer(layer)


def trail(c, m, source, onto, by, lag):
    """`onto` follows what `source` does, `lag` frames after, by a share of how fast it goes (degrees a frame, per axis)."""
    def layer(f, ch):
        a, b = (_at(c, f'{m}_{source}', g) for g in (f - lag - 2.0, f - lag + 2.0))
        fade = ramp(f / 6.0) * ramp((c.frames - f) / 8.0)
        ch.add(f'{m}_{onto}', -np.asarray(by, float) * (b - a) / 4.0 * fade)
    c.layer(layer)


def _at(c, name, f):
    from keykit import _sample
    keys = c.keys.get(name)
    if not keys:
        return np.zeros(3)
    v = np.asarray(_sample(sorted(keys, key=lambda k: k[0]), min(max(f, 0.0), c.frames), 0), float)
    return np.array([0.0, float(v[0]), 0.0]) if v.size == 1 else v


def hangs(c):
    """The beards and crowns of both after their heads, the skirts after their hips."""
    for m in MEN:
        trail(c, m, 'head', 'crown', (0.5, 0.35, 0.5), 2)
        trail(c, m, 'head', 'beard1', (1.4, 0.0, 1.4), 3)
        trail(c, m, 'chest', 'beard1', (1.6, 0.0, 1.6), 4)
        for k in ('F', 'FL', 'L', 'BL', 'B', 'BR', 'R', 'FR'):
            trail(c, m, 'hips_rot', f'tail{k}2', (1.5, 0.0, 1.5), 4)
    trail(c, 'n', 'chest', 'beard2', (2.2, 0.0, 2.2), 6)


# -- the flame out of Nasht's hand -------------------------------------------------------------------------------------------------------


def nasht_flame(sk, mod):
    c, m, r, f = begun('nasht_flame')
    at = m['volley']['frame']
    drawn = {**r, **of('n', hips_rot=(0, -3, 0), chest=(4, -4, 0), neck=(6, -4, 0), head=(6, -6, -2))}
    drawn = reach(sk, riding(sk, drawn, 'n', 'L'), 'n', 'R', (-0.115, 1.085, 0.315), palm=(0.25, 0.85, -0.45), fingers=(0.75, 0.1, 0.65), elbow=(-0.9, -0.55, -0.1), curl=46, thumb=16, drop=0.55)
    c.key(12, ease='smooth', **man(drawn, 'n'))
    cupped = {**r, **of('n', hips=(0.0, -0.016, -0.010), hips_rot=(0, -5, 0), spine=(2, -2, 0), chest=(5, -7, 0), neck=(10, -5, 0), head=(9, -9, -3))}
    cupped = reach(sk, riding(sk, cupped, 'n', 'L'), 'n', 'R', (-0.150, 1.225, 0.345), palm=(0.15, 0.95, -0.30), fingers=(0.55, 0.15, 0.80), elbow=(-0.85, -0.65, -0.1), curl=30, thumb=8)
    c.key(24, ease='smooth', **man(cupped, 'n'))
    opened = {**r, **of('n', hips=(0.0, -0.018, -0.024), hips_rot=(-2, -8, 0), spine=(0, -4, 0), chest=(1, -12, 0), neck=(7, 2, 0), head=(4, 1, -3))}
    opened = reach(sk, riding(sk, opened, 'n', 'L'), 'n', 'R', (-0.185, 1.285, 0.300), palm=(0.05, 1.0, 0.0), fingers=(0.25, 0.10, 0.95), elbow=(-0.85, -0.65, -0.25), curl=2, thumb=-14, spread=10)
    c.key(at - 9, ease='smooth', **man(opened, 'n'))
    held = {**opened, **of('n', hips=(0.0, -0.020, -0.034), head=(0, 3, -2), neck=(3, 4, 0))}
    held = reach(sk, riding(sk, held, 'n', 'L'), 'n', 'R', (-0.195, 1.262, 0.255), palm=(0.0, 1.0, 0.10), fingers=(0.15, 0.10, 1.0), elbow=(-0.80, -0.60, -0.35), curl=4, thumb=-14, spread=12)
    c.key(at - 5, ease='smooth', **man(held, 'n'))
    given = {**r, **of('n', hips=(0.0, -0.022, 0.040), hips_rot=(4, 6, 0), spine=(4, 4, 0), chest=(6, 9, 0), neck=(-3, -4, 0), head=(-6, -5, 0))}
    given = reach(sk, riding(sk, given, 'n', 'L'), 'n', 'R', (-0.105, 1.325, 0.590), palm=(0.0, 0.90, 0.42), fingers=(0.05, -0.15, 1.0), elbow=(-0.75, -0.70, 0.0), curl=0, thumb=-18, spread=14)
    c.key(at, ease='in', **man(given, 'n'))
    after = {**given, **of('n', hips=(0.0, -0.024, 0.050), hips_rot=(5, 8, 0), chest=(7, 11, 0), neck=(-4, -5, 0), head=(-7, -6, 0))}
    after = reach(sk, riding(sk, after, 'n', 'L'), 'n', 'R', (-0.085, 1.300, 0.620), palm=(0.0, 0.80, 0.55), fingers=(0.05, -0.30, 1.0), elbow=(-0.75, -0.70, 0.0), curl=2, thumb=-14, spread=12)
    c.key(at + 5, ease='out', **man(after, 'n'))
    let = {**r, **of('n', hips=(0.0, -0.016, 0.024), chest=(5, 3, 0), spine=(3, 1, 0), neck=(2, -4, 0), head=(-2, -4, 0))}
    let = reach(sk, riding(sk, let, 'n', 'L'), 'n', 'R', (-0.115, 1.130, 0.470), palm=(0.25, 0.75, 0.10), fingers=(0.45, -0.15, 0.90), elbow=(-0.85, -0.60, -0.1), curl=18, thumb=2)
    c.key(at + 17, ease='smooth', **man(let, 'n'))
    c.key(f - 7, ease='smooth', **arms({**r, **reach(sk, r, 'n', 'R', (-0.060, 1.085, 0.290), palm=(0.3, 0.5, -0.8), fingers=(0.95, -0.05, 0.3), elbow=(-0.95, -0.35, 0.05), curl=24, thumb=8, drop=0.4)}, 'n'))
    c.key(f, ease='smooth', **man(r, 'n'))
    # Kaman-Thah: his head comes round to the hand, he nods as it opens, and looks after what goes
    sees = {**r, **of('k', hips_rot=(0, 3, 0), chest=(5, 7, 0), spine=(3, 2, 0), neck=(6, 10, 0), head=(-2, 14, 3))}
    c.key(15, ease='smooth', **man(riding(sk, sees, 'k'), 'k'))
    nods = {**r, **of('k', hips=(0.0, -0.014, 0.008), hips_rot=(1, 4, 0), chest=(9, 8, 0), spine=(5, 2, 0), neck=(11, 9, 0), head=(6, 11, 2))}
    c.key(at - 6, ease='smooth', **man(riding(sk, nods, 'k'), 'k'))
    goes = {**r, **of('k', hips=(0.0, -0.012, 0.012), hips_rot=(0, -2, 0), chest=(4, -1, 0), neck=(2, -1, 0), head=(-10, 1, 0))}
    c.key(at + 9, ease='smooth', **man(riding(sk, goes, 'k'), 'k'))
    c.key(f - 14, ease='smooth', **man(riding(sk, {**r, **of('k', chest=(6, 1, 0), neck=(6, 5, 0), head=(-4, 6, 1))}, 'k'), 'k'))
    c.key(f, ease='smooth', **man(r, 'k'))
    for w in ('NL', 'NR', 'KL', 'KR'):
        c.plant('foot' + w, 0, f)
    alive(c)
    hangs(c)
    c.mark(loose=at, cry=at - 14)
    return c


# -- the pillar that stands up at Kaman-Thah's arms ----------------------------------------------------------------------------------------


def nasht_pillar(sk, mod):
    c, m, r, f = begun('nasht_pillar')
    at = m['marks']['frame']

    # (`near`: his left hand that much farther in, for Nasht stands on that side)
    def both(keys, x, y, z, palm, fingers, elbow, curl, thumb=0.0, spread=0.0, lead=0.0, drop=1.0, near=0.0):
        for s, w in (('L', 1.0), ('R', -1.0)):
            keys = reach(sk, keys, 'k', s, (w * x - (near if s == 'L' else 0.0), y + 0.5 * lead * w, z), palm=(w * palm[0], *palm[1:]), fingers=(w * fingers[0], *fingers[1:]), elbow=(w * elbow[0], *elbow[1:]), curl=curl, thumb=thumb,
                         spread=spread, drop=drop)
        return keys
    low = {**r, **of('k', hips=(0.0, -0.034, 0.0), hips_rot=(3, 0, 0), spine=(6, 0, 0), chest=(9, 0, 0), neck=(8, 0, 0), head=(6, 0, 0))}
    c.key(9, ease='smooth', **man(both(low, 0.105, 1.030, 0.390, (-0.35, 0.85, -0.2), (-0.45, -0.1, 0.9), (0.95, -0.1, 0.1), 26, 4, drop=0.5), 'k'))
    bowl = {**low, **of('k', hips=(0.0, -0.050, -0.006), chest=(11, 0, 0), head=(9, 0, 0))}
    c.key(19, ease='smooth', **man(both(bowl, 0.195, 0.985, 0.415, (-0.15, 1.0, 0.05), (-0.15, -0.05, 1.0), (0.85, -0.5, -0.35), 4, -14, 8, lead=0.02), 'k'))
    chest = {**r, **of('k', hips=(0.0, -0.016, -0.006), hips_rot=(-1, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(-2, 0, 0), head=(-6, 0, 0))}
    c.key(31, ease='smooth', **man(both(chest, 0.300, 1.330, 0.395, (-0.25, 0.75, 0.6), (0.10, 0.55, 0.85), (0.80, -0.65, -0.1), 4, -14, 10, lead=0.03), 'k'))
    high = {**r, **of('k', hips=(0.0, 0.004, -0.018), hips_rot=(-3, 0, 0), spine=(-3, 0, 0), chest=(-9, 0, 0), neck=(-8, 0, 0), head=(-14, 0, 0), jaw=(11, 0, 0), clavL=(0, 0, 14), clavR=(0, 0, -14))}
    c.key(at - 5, ease='smooth', **man(both(high, 0.315, 1.775, 0.170, (-0.35, 0.25, 0.9), (0.15, 1.0, 0.05), (0.80, -0.2, 0.35), 2, -16, 14, lead=0.02), 'k'))
    up = {**high, **of('k', hips=(0.0, 0.006, -0.026), chest=(-12, 0, 0), neck=(-9, 0, 0), head=(-16, 0, 0), jaw=(16, 0, 0), clavL=(0, 0, 18), clavR=(0, 0, -18))}
    c.key(at, ease='out', **man(both(up, 0.290, 1.835, 0.135, (-0.40, 0.25, 0.85), (0.10, 1.0, 0.0), (0.80, -0.1, 0.35), 0, -18, 18), 'k'))
    stays = {**up, **of('k', hips=(0.0, 0.0, -0.022), chest=(-10, 0, 0), head=(-13, 0, 0), jaw=(7, 0, 0), clavL=(0, 0, 16), clavR=(0, 0, -16))}
    c.key(at + 12, ease='smooth', **man(both(stays, 0.310, 1.810, 0.150, (-0.35, 0.20, 0.9), (0.15, 1.0, 0.0), (0.80, -0.1, 0.35), 5, -12, 14, lead=-0.02), 'k'))
    down = {**r, **of('k', hips=(0.0, -0.014, -0.004), chest=(1, 0, 0), neck=(2, 0, 0), head=(-6, 0, 0))}
    c.key(at + 23, ease='smooth', **man(both(down, 0.420, 1.300, 0.290, (-0.20, -0.75, 0.65), (0.25, 0.30, 0.95), (0.90, -0.45, -0.1), 10, -4, 6, lead=0.03, near=0.15), 'k'))
    c.key(at + 32, ease='smooth', **man(both({**r, **of('k', hips=(0.0, -0.020, 0.0), chest=(6, 0, 0), neck=(6, 0, 0), head=(-2, 0, 0))}, 0.140, 1.080, 0.385, (-0.7, -0.5, -0.4), (-0.75, 0.0, 0.65), (0.95, -0.05, 0.15), 20, 6,
                                          drop=0.6), 'k'))
    c.key(f, ease='smooth', **man(r, 'k'))

    # Nasht looks to him, bows to what is coming, and is slow to lift his head again
    c.key(10, ease='smooth', **man(riding(sk, {**r, **of('n', chest=(3, -6, 0), neck=(4, -10, 0), head=(-3, -13, -2))}, 'n'), 'n'))
    bows = {**r, **of('n', hips=(0.0, -0.020, -0.040), hips_rot=(8, -3, 0), spine=(11, -2, 0), chest=(13, -3, 0), neck=(9, -3, 0), head=(7, -4, 0))}
    c.key(at - 8, ease='smooth', **man(riding(sk, bows, 'n', ahead=0.045), 'n'))
    deep = {**bows, **of('n', hips=(0.0, -0.024, -0.050), hips_rot=(10, -3, 0), spine=(13, -2, 0), chest=(15, -2, 0), neck=(10, -2, 0), head=(8, -3, 0))}
    c.key(at + 6, ease='smooth', **man(riding(sk, deep, 'n', ahead=0.045), 'n'))
    c.key(at + 20, ease='smooth', **man(riding(sk, {**r, **of('n', hips=(0.0, -0.018, -0.020), hips_rot=(3, 0, 0), spine=(6, 0, 0), chest=(7, 0, 0), neck=(8, 0, 0), head=(4, 0, 0))}, 'n'), 'n'))
    c.key(f - 8, ease='smooth', **man(riding(sk, {**r, **of('n', chest=(4, -2, 0), neck=(3, -5, 0), head=(-6, -5, -1))}, 'n'), 'n'))
    c.key(f, ease='smooth', **man(r, 'n'))
    for w in ('NL', 'NR', 'KL', 'KR'):
        c.plant('foot' + w, 0, f)

    def strain(g, ch):  # the arms held up are never quite still
        k = ramp((g - at + 2) / 4.0) * ramp((at + 18 - g) / 6.0)
        for s, w in (('L', 0.0), ('R', 1.9)):
            ch.add(f'k_hand{s}', (0.0030 * k * sin(1.10 * g + w), 0.0040 * k * sin(0.83 * g + 2 * w), 0.0))
    c.layer(strain)
    alive(c)
    hangs(c)
    c.mark(strike=at, cry=at - 10)
    return c


# -- back to back ------------------------------------------------------------------------------------------------------------------------


def nasht_ward(sk, mod):
    c, m, r, f = begun('nasht_ward')
    a, b = m['hit']['window']
    out = {'n': 90.0, 'k': -90.0}
    near = {'n': (-0.060, 0.080), 'k': (0.060, -0.070)}  # (they close up, back to back)
    sides = {'n': 'LR', 'k': 'RL'}  # the foot that opens the turn, then the other
    plans = {'n': ((3, 11), (10, 20), (19, 28)), 'k': ((6, 14), (13, 23), (22, 31))}
    homes = {'n': ((b + 3, b + 12), (b + 11, b + 20), (b + 19, b + 27)), 'k': ((b + 5, b + 14), (b + 13, b + 22), (b + 21, b + 29))}
    for m_ in MEN:
        one, two = sides[m_]
        w = 1.0 if m_ == 'n' else -1.0
        yaw = lambda t: FACES[m_] + (out[m_] - FACES[m_]) * t  # noqa: E731, B023
        half = lambda t: tuple(np.array(near[m_]) * t)  # noqa: E731, B023
        way = [feet(r, m_, one), feet(r, m_, two), flat(m_, one, at=half(0.5), yaw=yaw(0.62), ahead=0.02), flat(m_, two, at=near[m_], yaw=yaw(1.0), ahead=-0.05), flat(m_, one, at=near[m_], yaw=yaw(1.0), ahead=0.05)]
        (p, q), (s, t), (u, v) = plans[m_]
        step(c, m_, one, p, q, way[0], way[2], 0.050)
        step(c, m_, two, s, t, way[1], way[3], 0.060)
        step(c, m_, one, u, v, way[2], way[4], 0.050)
        (p1, q1), (s1, t1), (u1, v1) = homes[m_]
        mid = flat(m_, two, at=half(0.5), yaw=yaw(0.42), ahead=-0.02)
        step(c, m_, two, p1, q1, way[3], mid, 0.050)
        step(c, m_, one, s1, t1, way[4], way[0], 0.060)
        step(c, m_, two, u1, v1, mid, way[1], 0.050)
        for side_, spans in ((one, ((0, p), (q + 1, u), (v + 1, s1), (t1 + 1, f))), (two, ((0, s), (t + 1, p1), (q1 + 1, u1), (v1 + 1, f)))):
            for g, h in spans:
                if h - g > 1:
                    c.plant(f'foot{m_.upper()}{side_}', g, h)
        late = 0 if m_ == 'n' else 3
        c.key(p, ease='smooth', **of(m_, yaw=(FACES[m_],), at=(0.0, 0.0)))
        c.key(12 + late, ease='smooth', **of(m_, yaw=(yaw(0.34),), at=half(0.35)))
        c.key(22 + late, ease='smooth', **of(m_, yaw=(yaw(0.80),), at=half(0.8)))
        c.key(29 + late, ease='smooth', **of(m_, yaw=(yaw(1.0),), at=near[m_]))
        c.key(b + 3 + late, ease='smooth', **of(m_, yaw=(yaw(1.0),), at=near[m_]))
        c.key(b + 14 + late, ease='smooth', **of(m_, yaw=(yaw(0.55),), at=half(0.6)))
        c.key(b + 23 + late, ease='smooth', **of(m_, yaw=(yaw(0.12),), at=half(0.15)))
        c.key(b + 29 + late, ease='smooth', **of(m_, yaw=(FACES[m_],), at=(0.0, 0.0)))

        stout = 0.065 if m_ == 'k' else 0.0  # (his belly keeps his hands farther off, while they are low and near)

        def hands(keys, x, y, z, palm, fingers, curl, lead=0.0, drop=1.0):
            z = z + stout * ramp((0.40 - z) / 0.08) * ramp((y - 0.95) / 0.08) * (y < 1.2)
            elbow = (0.90, -0.35, -0.35) if m_ == 'n' or y > 1.2 else (0.95, -0.05, 0.10)  # noqa: B023
            for s_, g in (('L', 1.0), ('R', -1.0)):
                keys = reach(sk, keys, m_, s_, (g * x, y + g * lead, z), palm=(g * palm[0], *palm[1:]), fingers=(g * fingers[0], *fingers[1:]), elbow=(elbow[0] * g, *elbow[1:]), curl=curl, thumb=-8, spread=8, drop=drop)  # noqa: B023
            return {k: v_ for k, v_ in man(keys, m_).items() if k not in (f'{m_}_yaw', f'{m_}_at')}  # noqa: B023
        tall = 0.0 if m_ == 'n' else -0.025
        turning = {**r, **of(m_, hips_rot=(0, 5 * w, 0), spine=(2, 5 * w, 0), chest=(3, 7 * w, 0), neck=(3, 8 * w, 0), head=(-2, 12 * w, 0))}
        c.key(11 + late, ease='smooth', **hands(turning, 0.090, 1.110 + tall, 0.310, (-0.6, -0.5, -0.5), (-0.6, 0.0, 0.8), 20, drop=0.6))
        lifted = {**r, **of(m_, hips=(0.0, 0.002, -0.010), hips_rot=(-2, 1 * w, 0), spine=(-1, 1 * w, 0), chest=(-3, 1 * w, 0), neck=(2, 2 * w, 0), head=(2, 2 * w, 0), clavL=(0, 0, 6), clavR=(0, 0, -6))}
        c.key(27 + late, ease='smooth', **hands(lifted, 0.270, 1.330 + tall, 0.330, (-0.1, -0.9, 0.45), (0.05, 0.45, 0.9), 6, lead=0.012))
        pressed = {**r, **of(m_, hips=(0.0, -0.075, -0.028), hips_rot=(4, 0, 0), spine=(5, 0, 0), chest=(7, 0, 0), neck=(6, 0, 0), head=(4, 0, 0))}
        c.key(a, ease='in', **hands(pressed, 0.300, 0.935 + tall, 0.370, (0.0, -1.0, 0.05), (0.18, 0.05, 1.0), 0))
        lower = {**pressed, **of(m_, hips=(0.0, -0.095, -0.036), spine=(6, 0, 0), chest=(9, 0, 0), head=(6, 0, 0))}
        c.key(b + 1 + late, ease='out', **hands(lower, 0.315, 0.880 + tall, 0.335, (0.0, -1.0, 0.0), (0.22, 0.10, 1.0), 2))
        rises = {**r, **of(m_, hips=(0.0, -0.030, -0.010), hips_rot=(1, -4 * w, 0), spine=(3, -4 * w, 0), chest=(5, -6 * w, 0), neck=(5, -7 * w, 0), head=(-1, -10 * w, 0))}
        c.key(b + 14 + late, ease='smooth', **hands(rises, 0.200, 1.035 + tall, 0.325, (-0.35, -0.9, 0.0), (-0.25, 0.0, 1.0), 12))
        c.key(b + 24 + late, ease='smooth', **hands({**r, **of(m_, hips=(0.0, -0.016, 0.0), hips_rot=(0, -2 * w, 0))}, 0.075, 1.090 + tall, 0.300, (-0.5, -0.4, -0.7), (-0.85, 0.0, 0.5), 22, drop=0.4))
        c.key(f, ease='smooth', **man(r, m_))
    alive(c)
    hangs(c)
    c.mark(hit0=a, hit1=b, cry=26)
    return c


# -- four palms --------------------------------------------------------------------------------------------------------------------------


def nasht_palms(sk, mod):
    c, m, r, f = begun('nasht_palms')
    a, b = m['hit']['window']
    lead = {'n': 'L', 'k': 'R'}
    for m_ in MEN:
        w, late = (1.0, 0) if m_ == 'n' else (-1.0, 2)
        tall = 0.0 if m_ == 'n' else -0.030
        wide = 0.0 if m_ == 'n' else 0.020
        stout = 0.065 if m_ == 'k' else 0.0  # (his belly)

        inner = 'R' if m_ == 'n' else 'L'

        def hands(keys, x, y, z, up, curl, off=0.0, drop=1.0, turn=0.0, tuck=0.0):
            """Both palms before him: `up` 0..1 from laid down to standing, `off` the left's lead over the right, `turn` how far his breast is turned (theirs go with it),
            `tuck` how much nearer his middle the hand on the other's side is kept."""
            q = np.radians(turn)
            near = y < 1.15 and z < 0.35
            z = z + (stout if near else 0.0)  # noqa: B023
            low = -0.05 if near and stout else -0.85  # noqa: B023
            for s_, g in (('L', 1.0), ('R', -1.0)):
                px, pz = g * (x + wide - (tuck if s_ == inner else 0.0)), z + 0.5 * g * off  # noqa: B023
                at = (px * cos(q) + pz * sin(q), y + tall, -px * sin(q) + pz * cos(q))  # noqa: B023
                palm = np.array([-0.10 * g, -(1.0 - up), up])
                fingers = np.array([0.08 * g, up, 1.0 - up])
                ways = [np.array([v[0] * cos(q) + v[2] * sin(q), v[1], -v[0] * sin(q) + v[2] * cos(q)]) for v in (palm, fingers)]
                keys = reach(sk, keys, m_, s_, at, palm=ways[0], fingers=ways[1], elbow=((0.45 if s_ == inner and not near else 0.80) * g, low, -0.15), curl=curl, thumb=-10, spread=6, drop=drop)  # noqa: B023
            return man(keys, m_)  # noqa: B023

        def turned(yaw, pitch=0.0, hips=(0.0, -0.012, 0.0), head=0.0):
            """His hips, back and breast turned `yaw` degrees between them, his head held `head` of the way back to the front."""
            return {**r, **of(m_, hips=hips, hips_rot=(0.25 * pitch, 0.40 * yaw, 0), spine=(0.35 * pitch, 0.25 * yaw, 0), chest=(0.40 * pitch, 0.35 * yaw, 0),  # noqa: B023
                              neck=(-0.2 * pitch, -0.35 * head * yaw, 0), head=(-0.5 * pitch, -0.65 * head * yaw, 0))}
        c.key(11 + late, ease='smooth', **hands(turned(-3, 6), 0.095, 1.100, 0.300, 0.30, 20, drop=0.6))
        c.key(24 + late, ease='smooth', **hands(turned(-14, 2, (0.0, -0.024, -0.018), 0.5), 0.150, 1.270, 0.265, 0.95, 8, off=0.02, turn=-14))
        c.key(a - 5 + late, ease='smooth', **hands(turned(-27, -4, (0.0, -0.034, -0.046), 0.6), 0.150, 1.300, 0.200, 1.0, 6, off=0.03, turn=-25))
        c.key(a + 1 + late, ease='in', **hands(turned(-17, 4, (0.0, -0.030, 0.012), 0.5), 0.150, 1.350, 0.440, 1.0, 0, off=-0.02, turn=-17))
        c.key(b - 1 + late, ease='smooth', **hands(turned(18, 7, (0.0, -0.030, 0.046), 0.5), 0.165, 1.350, 0.475, 1.0, 0, off=0.0, turn=17))
        c.key(b + 6 + late, ease='out', **hands(turned(27, 6, (0.0, -0.028, 0.040), 0.5), 0.190, 1.310, 0.450, 0.90, 3, off=0.02, turn=25, tuck=0.05))
        c.key(b + 15 + late, ease='smooth', **hands(turned(12, 5, (0.0, -0.022, 0.018), 0.4), 0.200, 1.160, 0.400, 0.25, 10, off=0.0, turn=10, tuck=0.09))
        c.key(f - 7 + late, ease='smooth', **hands(turned(2, 3), 0.075, 1.085, 0.290, 0.20, 22, drop=0.4))
        c.key(f, ease='smooth', **man(r, m_))
        s = lead[m_]  # a short step into it, and back
        home, there = feet(r, m_, s), {k: v + ([0.0, 0.0, 0.11] if k.endswith('foot' + s) else 0.0) for k, v in feet(r, m_, s).items()}
        step(c, m_, s, a - 9 + late, a + late, home, there, 0.045)
        step(c, m_, s, b + 12 + late, b + 22 + late, there, home, 0.040)
        who = f'foot{m_.upper()}{s}'
        for g, h in ((0, a - 9 + late), (a + 1 + late, b + 12 + late), (b + 23 + late, f)):
            c.plant(who, g, h)
        c.plant(f'foot{m_.upper()}{"R" if s == "L" else "L"}', 0, f)
    alive(c)
    hangs(c)
    c.mark(hit0=a, hit1=b, cry=a - 12)
    return c


# -- the flame that carries them ----------------------------------------------------------------------------------------------------------


def nasht_step(sk, mod):
    c, m, r, f = begun('nasht_step')
    at = m['effect']['window'][0]
    near = {'n': (-0.050, 0.030), 'k': (0.045, -0.025)}
    yaw = {'n': -17.0, 'k': 18.0}
    for m_ in MEN:
        w, late = (1.0, 0) if m_ == 'n' else (-1.0, 2)
        one, two = ('R', 'L') if m_ == 'n' else ('L', 'R')  # (the foot on the other's side goes first)
        a1, a2 = (feet(r, m_, s) for s in (one, two))
        b1, b2 = flat(m_, one, out=0.075, at=near[m_], yaw=yaw[m_], ahead=0.02), flat(m_, two, out=0.080, at=near[m_], yaw=yaw[m_], ahead=-0.03)
        step(c, m_, one, 2 + late, 10 + late, a1, b1, 0.045)
        step(c, m_, two, 9 + late, 18 + late, a2, b2, 0.045)
        step(c, m_, two, at + 5 + late, at + 13 + late, b2, a2, 0.045)
        step(c, m_, one, at + 12 + late, at + 20, b1, a1, 0.045)
        for s, spans in ((one, ((0, 2 + late), (11 + late, at + 12 + late))), (two, ((0, 9 + late), (19 + late, at + 5 + late), (at + 14 + late, f)))):
            for g, h in spans:
                if h - g > 1:
                    c.plant(f'foot{m_.upper()}{s}', g, h)
        c.key(1, ease='smooth', **of(m_, yaw=(FACES[m_],), at=(0.0, 0.0)))
        bowed = {**r, **of(m_, hips=(0.0, -0.045, -0.020), hips_rot=(4, 0, 0), spine=(7, 0, 0), chest=(9, 0, 0), neck=(12, 0, 0), head=(12, -4 * w, 0))}
        c.key(at - 5 + late, ease='smooth', **{**man(riding(sk, bowed, m_, ahead=0.045), m_), **of(m_, yaw=(yaw[m_],), at=near[m_])})
        lower = {**r, **of(m_, hips=(0.0, -0.078, -0.030), hips_rot=(5, 0, 0), spine=(9, 0, 0), chest=(11, 0, 0), neck=(14, 0, 0), head=(15, -5 * w, 0))}
        c.key(at + 1, ease='smooth', **{**man(riding(sk, lower, m_, ahead=0.045), m_), **of(m_, yaw=(yaw[m_],), at=near[m_])})
        rising = {**r, **of(m_, hips=(0.0, -0.030, -0.006), hips_rot=(2, 0, 0), spine=(4, 0, 0), chest=(5, 0, 0), neck=(8, 0, 0), head=(6, 3 * w, 0))}
        c.key(at + 10 + late, ease='smooth', **{**man(riding(sk, rising, m_), m_), **of(m_, yaw=(0.55 * yaw[m_],), at=tuple(0.6 * np.array(near[m_])))})
        c.key(at + 17 + late, ease='smooth', **{**man(riding(sk, {**r, **of(m_, neck=(2, 0, 0), head=(-9, 2 * w, 0))}, m_), m_), **of(m_, yaw=(FACES[m_] + 0.1 * yaw[m_],), at=tuple(0.1 * np.array(near[m_])))})
        c.key(f, ease='smooth', **man(r, m_))
    alive(c)
    hangs(c)
    c.mark(strike=at, cry=2)
    return c


MAKES = {'nasht_flame': nasht_flame, 'nasht_pillar': nasht_pillar, 'nasht_ward': nasht_ward, 'nasht_palms': nasht_palms, 'nasht_step': nasht_step}
