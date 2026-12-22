"""
The Venusian man-lizard's close blows (docs/creature_models/venusian_man_lizard.md; data/foeMovesLesser.ts), each on its move's frames,
what strikes held inside the game's hit sphere on every frame the simulation opens it (check.py). "Haven't any skill except building -
and using swords and poison darts": the thrust, the blade drawn back low at the hip and driven straight in with a short step, thumb on
top; the cut, the blade carried back past its right shoulder and then all the way across, an edge leading and the palm turned up, as
only so can a blade that comes from the right lead with its edge. And as they tread down "a wriggling sificligh or akman", it treads:
the right stump lifted till its sucker shows, and stamped down; then the left one, its whole weight behind it, each link ending where
the next begins. The trunk and the open hand are keyed; the sword arm is led by its blade (venusian_man_lizard_blade.py). It strikes
without a sound.
"""

from __future__ import annotations

import numpy as np

from biped_blow import centre, polar
from keykit import Clip

import venusian_man_lizard_arms as arms
from venusian_man_lizard_blade import ARM, follow, posed
from venusian_man_lizard_clips import MOVES, rest
from venusian_man_lizard_hold import show
from venusian_man_lizard_steps import Step, carried, trodden
from venusian_man_lizard_talk import alive, talk, trails

DOWN = (0.0, -1.0, 0.0)
POINT, EDGE = arms.POINT * 0.97, arms.POINT * 0.68  # its anchors `sword` and `edge`, from the fist


def _unit(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


def _begun(name, mod, sk):
    """A blow's clip, its move, its carried keys (the sword arm's left to its blade)."""
    m = MOVES[name]
    b = mod.base(sk, hang=False)
    r = {k: v for k, v in rest(b).items() if k not in ARM}
    return Clip(name, m['frames'], base=b), m, r


def _free(mod, sk, keys, s, offset, pole=None):
    """`keys` with the `s` wrist at `offset` from its shoulder as the chest carries it (man_of_leng_hold.rides)."""
    from man_of_leng_hold import rides
    return rides(mod, sk, keys, s, offset, pole)


def _open(mod, sk, keys, offset, palm, curl=8.0, way=None, near=None):
    """`keys` with the open left hand at `offset` from its shoulder, its palm toward `palm`."""
    out = show(mod, sk, _free(mod, sk, keys, 'L', offset), 'L', palm=palm, way=way, near=near)
    out['curlL'] = (curl,)
    return out


def eryx_thrust(sk, mod):
    """The fist drawn back low past the right hip, the blade level with its point on you, the open hand held out before it (the tell);
    then the point goes straight in, the right stump stepping under it and the shoulder driven after the fist; it holds there, and
    comes back to its guard."""
    c, m, r = _begun('eryx_thrust', mod, sk)
    hit, (w0, w1), far = m['hit'], m['motion']['window'], m['motion']['distance']
    (h0, h1), f = hit['window'], m['frames']
    c.key(0, **r)
    back = dict(r, hips=(-0.02, -0.05, -0.07), hips_rot=(3, -17, 0), spine=(2, -7, 0), chest=(3, -15, 0), neck=(-3, 13, 0), head=(-2, 20, 0))
    back = _open(mod, sk, back, (0.03, -0.32, 0.5), (-0.2, -0.3, 1.0), curl=4.0, way=(-0.7, 0.7, 0.0))
    c.key(12, ease='smooth', **back)
    coiled = dict(back, hips=(-0.03, -0.085, -0.095), hips_rot=(4, -19, 0), chest=(4, -18, 0), head=(-3, 22, 0))
    c.key(h0 - 6, ease='smooth', **coiled)
    path = [(6, (-0.46, 1.0, 0.04), (0.02, -0.02, 1.0), DOWN), (12, (-0.49, 1.08, -0.12), (0.12, 0.05, 1.0), DOWN), (h0 - 6, (-0.5, 1.1, -0.2), (0.15, 0.06, 1.0), DOWN)]
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / (h1 - h0)
        q = 1.0 - (1.0 - p) ** 2
        keys = dict(r, hips=(0.0, -0.1 - 0.03 * q, 0.07 + 0.09 * q), hips_rot=(9 + 3 * q, 7 + 10 * q, 0), spine=(4 + q, 3 + 5 * q, 0), chest=(4 + q, 4 + 14 * q, 0),
                    neck=(-9, -7 - 7 * q, 0), head=(-6 - 2 * q, -7 - 13 * q, 0))
        keys = _open(mod, sk, keys, (0.32, -0.42 + 0.04 * q, 0.16 - 0.26 * q), (-0.9, -0.2, 0.3), curl=14.0, near=coiled['bendL'])
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
        way = _unit((0.05, 0.06, 1.0))
        path.append((fr, centre(hit, fr) + [0.0, 0.0, -0.34 + 0.34 * q] - way * POINT, way, DOWN, 'in' if fr == h0 else 'linear'))
    c.key(h1 + 5, ease='out', **dict(keys, hips=np.asarray(keys['hips'], float) + [0.0, -0.012, 0.02], head=(-6, -18, 0)))
    guard = dict(r, hips=(0.0, -0.03, 0.02), hips_rot=(4, 0, 0), spine=(1, 0, 0), chest=(1, -4, 0), neck=(-3, 2, 0), head=(-2, 3, 0))
    c.key(h1 + 14, ease='smooth', **guard)
    c.key(f, ease='smooth', **r)
    last = path[-1]
    path += [(h1 + 5, last[1] + [0.0, -0.01, 0.025], (0.05, 0.03, 1.0), DOWN, 'out'), (h1 + 14, (-0.36, 1.06, 0.2), (0.08, 0.08, 1.0), DOWN)]
    follow(c, mod, sk, path)
    go = carried((w0, w1), far)
    trodden(c, mod, go, {
        'R': [Step(0), Step(12), Step(17, peel=18), Step(22, z=0.5, y=0.1, tip=-8), Step(27, z=far + 0.17, ease='in'), Step(38, z=far + 0.17),
              Step(44, z=far + 0.07, y=0.05), Step(49, z=far), Step(f, z=far)],
        'L': [Step(0), Step(18), Step(24.5, z=0.0, peel=30, ease='in'), Step(32, z=0.6, y=0.07, peel=0, tip=10), Step(38, z=far), Step(f, z=far)]})
    c.plant('heelL', 0, 17).plant('heelR', 0, 11).plant('heelL', 39, f).plant('heelR', 50, f)
    c.mark(hit0=h0, hit1=h1, footR=27, footL=38)
    c.layer(trails(c)).layer(talk(f, loop=False, loud=lambda t: 1.1 - 0.7 * min(1.0, max(0.0, (t - 6) / 8)) * (t < h1 + 8), quick=1.4))
    return c.layer(alive(f, loop=False, blinks=(h1 + 9,), sniff=0.6))


def _across(r, p):
    """The trunk behind the cut, `p` of the way across (0 as the window opens, 1 as it shuts, more as it is carried on)."""
    yaw = -40.0 + 74.0 * p
    return dict(r, hips=(0.02 - 0.05 * p, -0.08 - 0.03 * p, 0.02 + 0.06 * p), hips_rot=(5 + 3 * p, 0.42 * yaw, 2 - 4 * p), spine=(2 + 2 * p, 0.2 * yaw, 0),
                chest=(3 + 3 * p, 0.38 * yaw, 3 - 6 * p), neck=(-4, -0.36 * yaw, 0), head=(-4, -0.46 * yaw, 0))


def _swept(bearing, reach, height, lag):
    """The blade on a bearing: its edge at `reach`, trailing the fist by `lag` degrees, the edge that leads going to its left."""
    way = polar(bearing + lag, 1.0, 0.0)
    return polar(bearing, reach, height) - way * EDGE, way, polar(bearing + lag - 90.0, 1.0, 0.0)


def eryx_cut(sk, mod):
    """The heavy one. The sword goes back past its right shoulder and up, the trunk wound round after it and its weight on the right stump
    (the tell: a long one); then the blade comes all the way across, the right stump stepping through with it; it is carried on round
    past its left side, and has to be hauled back."""
    c, m, r = _begun('eryx_cut', mod, sk)
    hit, (w0, w1), far = m['hit'], m['motion']['window'], m['motion']['distance']
    (h0, h1), f = hit['window'], m['frames']
    c.key(0, **r)
    low = dict(r, hips=(-0.03, -0.03, -0.03), hips_rot=(1, -14, 2), spine=(0, -7, 0), chest=(0, -14, 2), neck=(-2, 12, 0), head=(-2, 18, 0))
    c.key(11, ease='smooth', **_open(mod, sk, dict(low, elbowL=(1.0, 0.1, -0.1)), (0.16, -0.36, 0.44), (-0.7, -0.5, 0.3)))
    wound = dict(r, hips=(-0.055, -0.07, -0.05), hips_rot=(-1, -27, 3), spine=(-1, -12, 0), chest=(-2, -27, 4), neck=(-2, 24, 0), head=(-2, 34, 0))
    wound = _open(mod, sk, dict(wound, elbowL=(1.0, 0.2, 0.2)), (0.02, -0.2, 0.55), (-0.3, -0.7, 0.5))
    c.key(23, ease='smooth', **wound)
    still = dict(wound, hips=(-0.065, -0.095, -0.06), chest=(-3, -31, 4))
    c.key(h0 - 4, ease='smooth', **still)
    path = [(8, (-0.6, 1.2, 0.08), (-0.45, 0.62, 0.65), (0.2, 0.7, -0.6)), (16, (-0.64, 1.5, -0.14), (-0.55, 0.8, -0.1), (0.1, 0.1, 1.0)),
            (24, (-0.55, 1.68, -0.34), (-0.5, 0.55, -0.67), (-0.6, 0.3, 0.7)), (h0 - 4, (-0.53, 1.68, -0.39), (-0.46, 0.5, -0.73), (-0.6, 0.3, 0.7))]
    a0, a1 = hit['arc']
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / (h1 - h0)
        keys = _open(mod, sk, _across(r, p), (0.22 + 0.06 * p, -0.4 + 0.06 * p, 0.3 - 0.44 * p), (-0.9, -0.3, 0.2), curl=16.0, near=still['bendL'])
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
        path.append((fr, *_swept(a0 + (a1 - a0) * p, 1.24, hit['height'] + 0.12 * (1 - p) ** 2, 14.0 - 22.0 * p), 'in' if fr == h0 else 'linear'))
    c.key(h1 + 4, ease='linear', **_open(mod, sk, _across(r, 1.14), (0.27, -0.36, -0.16), (-0.9, -0.3, 0.2), curl=16.0, near=keys['bendL']))
    c.key(h1 + 11, ease='out', **_open(mod, sk, _across(r, 1.2), (0.28, -0.38, -0.12), (-0.9, -0.3, 0.2), curl=12.0, near=keys['bendL']))
    back = dict(r, hips=(0.02, -0.05, 0.02), hips_rot=(5, 8, -1), spine=(2, 4, 0), chest=(4, 8, -2), neck=(-3, -6, 0), head=(-1, -8, 0))
    c.key(h1 + 22, ease='smooth', **_free(mod, sk, back, 'L', (0.31, -0.47, 0.22)))
    c.key(f, ease='smooth', **r)
    path += [(h1 + 4, *_swept(-68.0, 1.16, hit['height'] - 0.02, -14.0), 'linear'), (h1 + 10, *_swept(-84.0, 1.08, hit['height'] - 0.08, -20.0), 'out'),
             (h1 + 18, (0.22, 1.0, 0.42), (0.75, -0.25, 0.6), DOWN), (h1 + 25, (-0.16, 0.95, 0.42), (0.25, -0.3, 0.9), DOWN)]
    follow(c, mod, sk, path)
    go = carried((w0, w1), far)
    trodden(c, mod, go, {
        'R': [Step(0), Step(24), Step(28.5, peel=26), Step(33, z=0.45, y=0.1, tip=-6), Step(38, z=far + 0.14, ease='in'), Step(54, z=far + 0.14),
              Step(60, z=far + 0.05, y=0.05), Step(66, z=far), Step(f, z=far)],
        'L': [Step(0), Step(30), Step(37, peel=30, ease='in'), Step(45, z=0.6, y=0.06, tip=8), Step(51, z=far), Step(f, z=far)]})
    c.plant('heelL', 0, 27).plant('heelR', 0, 23).plant('heelL', 52, f).plant('heelR', 67, f)
    c.mark(hit0=h0, hit1=h1, footR=38, footL=51)
    c.layer(trails(c, most=22.0)).layer(talk(f, loop=False, loud=1.0, quick=1.2))
    return c.layer(alive(f, loop=False, blinks=(h1 + 16,), sniff=0.5))


TROD = {'R': 0.53, 'L': -0.04}  # where the stumps are as the first stamp ends and the second begins, ahead of where they are carried
LIFT = 0.1  # the left one already off the ground then


def _between(mod, sk, r):
    """The key the first stamp ends in and the second begins in: over the right stump, the left coming up."""
    keys = dict(r, hips=(-0.07, -0.08, 0.27), hips_rot=(6, 9, 3), spine=(3, 3, 0), chest=(4, 6, 2), neck=(-3, -5, 0), head=(6, -8, -2))
    keys = _free(mod, sk, keys, 'L', (0.34, -0.4, 0.12))
    keys['curlL'] = (16.0,)
    return posed(mod, sk, keys, (-0.56, 1.02, 0.4), (-0.2, 0.05, 1.0), DOWN)


def eryx_tread(sk, mod):
    """It treads on you as on a weed: its weight goes over onto the left stump, the right is peeled off the ground and lifted till the
    pale sucker shows, and stamped down on you; and it is over it at once, the other coming up."""
    c, m, r = _begun('eryx_tread', mod, sk)
    hit, (w0, w1), far = m['hit'], m['motion']['window'], m['motion']['distance']
    (h0, h1), f = hit['window'], m['frames']
    c.key(0, **r)
    up = dict(r, hips=(0.075, 0.0, -0.03), hips_rot=(-7, -6, -5), spine=(-2, -2, 0), chest=(0, -4, -3), neck=(4, 4, 2), head=(10, 6, 2))
    up = _open(mod, sk, up, (0.4, -0.3, 0.1), (-0.2, -1.0, 0.1), curl=6.0)
    c.key(13, ease='smooth', **up)
    c.key(19, ease='smooth', **dict(up, hips=(0.08, 0.015, -0.01), hips_rot=(-9, -7, -5)))
    down = dict(r, hips=(0.0, -0.17, 0.16), hips_rot=(11, 8, 1), spine=(5, 3, 0), chest=(6, 6, 0), neck=(-2, -5, 0), head=(8, -8, 0))
    down = _open(mod, sk, down, (0.42, -0.36, -0.06), (-0.2, -1.0, 0.1), curl=6.0, near=up['bendL'])
    c.key(26, ease='in', **down)
    c.key(30, ease='out', **dict(down, hips=(-0.03, -0.19, 0.2), chest=(8, 6, 0)))
    end = _between(mod, sk, r)
    c.key(f, ease='smooth', **{k: v for k, v in end.items() if k not in ARM})
    follow(c, mod, sk, [(12, (-0.6, 1.2, 0.05), (-0.35, 0.3, 0.9), DOWN), (19, (-0.62, 1.26, 0.03), (-0.4, 0.42, 0.85), DOWN), (28, (-0.6, 0.98, 0.26), (-0.3, -0.05, 1.0), DOWN, 'in')], end=end)
    go, land = carried((w0, w1), far), far + TROD['R']
    trodden(c, mod, go, {
        'R': [Step(0), Step(3), Step(8, z=0.02, y=0.02, peel=28), Step(15, z=0.24, y=0.5, tip=-20), Step(19, z=0.44, y=0.62, tip=-26),
              Step(26, z=land, ease='in'), Step(f, z=land)],
        'L': [Step(0), Step(23), Step(29, peel=34, ease='in'), Step(f, z=far + TROD['L'], y=LIFT, tip=14)]})
    c.plant('heelL', 0, 17).plant('heelR', 30, f)
    c.mark(hit0=h0, hit1=h1, footR=26)
    c.layer(trails(c)).layer(talk(f, loop=False, loud=1.3, quick=1.6))
    return c.layer(alive(f, loop=False, sniff=0.6))


def eryx_tread_2(sk, mod):
    """And then the left one, higher, with its whole weight: it hangs over you, and comes down; it stands on what it has trodden,
    pressed down onto it, and gets its suckers loose again."""
    c, m, r = _begun('eryx_tread_2', mod, sk)
    hit, (w0, w1), far = m['hit'], m['motion']['window'], m['motion']['distance']
    (h0, h1), f = hit['window'], m['frames']
    start = _between(mod, sk, r)
    c.key(0, **{k: v for k, v in start.items() if k not in ARM})
    up = dict(r, hips=(-0.1, 0.0, 0.3), hips_rot=(-9, 8, 6), spine=(-3, 3, 0), chest=(-2, 5, 4), neck=(5, -5, -2), head=(13, -7, -2))
    up = _open(mod, sk, up, (0.38, -0.1, 0.16), (-0.3, -0.9, 0.4), curl=4.0)
    c.key(14, ease='smooth', **up)
    c.key(22, ease='smooth', **dict(up, hips=(-0.1, 0.02, 0.31), hips_rot=(-11, 8, 6), head=(15, -7, -2)))
    down = dict(r, hips=(0.02, -0.23, 0.33), hips_rot=(14, -8, -2), spine=(7, -3, 0), chest=(8, -6, 0), neck=(0, 5, 0), head=(10, 8, 0))
    down = _open(mod, sk, down, (0.42, -0.34, -0.04), (-0.2, -1.0, 0.1), curl=6.0, near=up['bendL'])
    c.key(30, ease='in', **down)
    pressed = dict(down, hips=(0.05, -0.27, 0.3), hips_rot=(16, -8, -2), chest=(12, -6, 0), head=(14, 9, 0))
    c.key(35, ease='out', **pressed)
    c.key(43, ease='smooth', **dict(pressed, hips=(0.05, -0.24, 0.24), hips_rot=(13, -9, -3), head=(10, 10, 2)))
    c.key(56, ease='smooth', **dict(r, hips=(-0.03, -0.06, 0.05), hips_rot=(4, -3, 2), spine=(1, -1, 0), chest=(2, -2, 0), neck=(-1, 2, 0), head=(0, 3, 0)))
    c.key(f, ease='smooth', **r)
    follow(c, mod, sk, [(14, (-0.62, 1.3, 0.28), (-0.4, 0.5, 0.8), DOWN), (22, (-0.63, 1.36, 0.27), (-0.45, 0.6, 0.7), DOWN), (31, (-0.6, 0.95, 0.36), (-0.35, -0.08, 1.0), DOWN, 'in'),
                        (43, (-0.58, 0.9, 0.3), (-0.25, -0.16, 1.0), DOWN), (56, (-0.46, 0.95, 0.2), (-0.08, -0.1, 1.0), DOWN)], begin=start)
    go = carried((w0, w1), far)
    trodden(c, mod, go, {
        'L': [Step(0, z=TROD['L'], y=LIFT, tip=14), Step(12, z=0.42, y=0.6, tip=-18), Step(20, z=0.6, y=0.76, tip=-28), Step(30, z=far + 0.53, ease='in'),
              Step(44, z=far + 0.53), Step(47, z=far + 0.52, y=0.015, peel=22), Step(53, z=far + 0.2, y=0.09, tip=6), Step(58, z=far), Step(f, z=far)],
        'R': [Step(0, z=TROD['R']), Step(58, z=TROD['R']), Step(60, z=TROD['R'], peel=14), Step(63, z=0.5 * (TROD['R'] + far), y=0.03), Step(66, z=far), Step(f, z=far)]})
    c.plant('heelR', 0, 21).plant('heelL', 35, 43).plant('heelL', 59, f)
    c.mark(hit0=h0, hit1=h1, footL=30, footR=66)
    c.layer(trails(c)).layer(talk(f, loop=False, loud=1.4, quick=1.6))
    return c.layer(alive(f, loop=False, blinks=(40,), sniff=0.8))


def made():
    return (eryx_thrust, eryx_cut, eryx_tread, eryx_tread_2)
