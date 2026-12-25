"""
The star-spawn's eight arms (docs/creature_models/star_spawn.md: "an octopus that walks on land: eight boneless arms, no hands, no claws,
no feet. The two in front are thick as trunks and bear its weight"): where each leaves the body, how long and how thick it is, the line
it rests along, and how it is laid in a pose.

An arm has no joint to bend at, so it is posed as one curve of its own length and its bones laid along it, the suckers down where it lies
on the ground (tools/creatures/hose.py). Left +x, ahead +z; metres. The solver of a frame is `solve`, read by star_spawn.py; the flesh laid
on the arms is star_spawn_flesh.py's.
"""

from __future__ import annotations

from functools import partial
from math import cos, radians, sin

import numpy as np

import hose
from hose import UP, floored, hung, unit  # noqa: F401  (star_spawn*.py read them here, with the rest of what lays an arm)
from rig import qrot

FRONT, SIDE, HIND, TAIL = 'arm', 'side', 'hind', 'tail'
NAMES = tuple(k + s for k in (FRONT, SIDE, HIND, TAIL) for s in 'RL')

# An arm's `line`: the bearing it lies along (degrees from ahead, its left's), how far out from its root it comes to the ground, and the
# share of its length used by then. `rest` is how the skin is made, `stand` how it is carried, the body let down on it. `out` is the way
# it leaves the body as made and `leave` as carried (the body's own frame); `pull` how far the ways of a curve's two ends carry into it
# (a share of its length) and `bow` how much of its slack rises (0 all outward, 1 all up): what keeps its bends even, as a hose's are.
KIND = {
    FRONT: dict(n=10, length=3.80, girth=(0.390, 0.038), taper=0.64, root=(0.40, 1.56, 0.48), out=(0.60, 0.10, 0.79), leave=(0.62, 0.70, 0.62),
                rest=(34.0, 1.60, 0.60), stand=(38.0, 1.40, 0.50), pull=1.05, bow=0.5),
    SIDE: dict(n=8, length=3.10, girth=(0.205, 0.026), taper=0.80, root=(0.48, 1.52, 0.18), out=(1.0, 0.05, 0.0), leave=(1.0, 0.55, 0.0),
               rest=(88.0, 1.30, 5 / 8), stand=(84.0, 1.14, 0.50), pull=0.75, bow=0.5),
    HIND: dict(n=7, length=2.75, girth=(0.215, 0.026), taper=0.80, root=(0.40, 1.50, -0.08), out=(0.80, -0.10, -0.60), leave=(0.80, 0.0, -0.60),
               rest=(134.0, 1.10, 5 / 7), stand=(124.0, 1.14, 4 / 7), pull=1.05, bow=0.65),
    TAIL: dict(n=7, length=2.55, girth=(0.195, 0.024), taper=0.80, root=(0.17, 1.48, -0.22), out=(0.24, -0.10, -0.97), leave=(0.24, 0.05, -0.97),
               rest=(167.0, 0.95, 5 / 7), stand=(164.0, 1.02, 4 / 7), pull=1.1, bow=0.45),
}
# How each arm curls from where it bears to its tip as it is carried (radians a metre there and at its tip): outward, away from the middle.
CURL = {FRONT: (0.5, 3.6), SIDE: (0.4, 3.6), HIND: (0.3, 4.6), TAIL: (-0.3, -4.0)}

def kind(name):
    return KIND[name[:-1]]


def side(name):
    """+1 its left, -1 its right."""
    return 1.0 if name[-1] == 'L' else -1.0


def bones(name):
    return [f'{name}{i}' for i in range(kind(name)['n'])]


def girth(name, t):
    """An arm's radius at `t` along it (0 its root, 1 its tip)."""
    k = kind(name)
    a, b = k['girth']
    return b + (a - b) * np.clip(1.0 - np.asarray(t, float), 0.0, 1.0) ** k['taper']


def polar(bearing, reach, height=0.0):
    """A point about the body: `bearing` degrees round to its left of straight ahead, `reach` out."""
    a = radians(bearing)
    return np.array([sin(a) * reach, height, cos(a) * reach])


def root(name):
    return np.array(kind(name)['root'], float) * [side(name), 1.0, 1.0]


def out(name, how='out'):
    v = np.array(kind(name)[how], float) * [side(name), 1.0, 1.0]
    return v / np.linalg.norm(v)


def ways(name, a, s, p, t, at, bow, curl, normal, lie, tries=3):
    """The way each bone of an arm points, and how far short of `p` they fall (hose.ways)."""
    k = kind(name)
    return hose.ways(k['n'], k['length'], k['pull'], partial(girth, name), a, s, p, t, at, bow, curl, normal, lie, tries)


# --- at rest ---

# Its right side is not its left's mirror as it is carried: each right arm's bearing and curl beside its fellow's (degrees more, a share).
UNEVEN = {FRONT: (3.0, 0.86), SIDE: (9.0, 0.72), HIND: (-7.0, 0.80), TAIL: (5.0, 1.12)}


def along(name, line, how='out', curl=(0.0, 0.0)):
    """The channels of an arm lying along `line` (KIND), its suckers down."""
    k = kind(name)
    b, drop, at = side(name) * line[0], line[1], line[2]
    p = root(name) * [1.0, 0.0, 1.0] + polar(b, drop, float(girth(name, at)))
    return dict(p=p, t=polar(b, 1.0), at=at, s=out(name, how), bow=unit(polar(b, 1.0 - k['bow']) + k['bow'] * UP), curl=curl, normal=UP * side(name), lie=1.0, roll=0.0)


def rest_pose(name):
    """How the skin is made: the arm out along its bearing and down to the ground, straight."""
    return along(name, kind(name)['rest'])


def stand_pose(name):
    """How it is carried: bearing on the ground nearer, what is left of it curled (a left arm's curl turns it to its left)."""
    more, share = UNEVEN[name[:-1]] if name[-1] == 'R' else (0.0, 1.0)
    bearing, drop, at = kind(name)['stand']
    return along(name, (bearing + more, drop, at), 'leave', tuple(share * c for c in CURL[name[:-1]]))


_REST = {}


def rest(name):
    """An arm's joints at rest (n + 1, 3): the skin is made about these."""
    if name not in _REST:
        r = rest_pose(name)
        a = root(name)
        d, _ = ways(name, a, r['s'], r['p'], r['t'], r['at'], r['bow'], r['curl'], r['normal'], r['lie'])
        step = kind(name)['length'] / kind(name)['n']
        _REST[name] = np.concatenate([a[None], a + step * np.cumsum(d, axis=0)])
    return _REST[name]


def under(name, i):
    """The side of bone `i` the suckers are on, at rest."""
    return hose.under(rest(name), i)


# --- in a pose ---

def lay(name, d, up_q, lie, roll, at):
    """Each bone's turn for the ways `d` (hose.lay)."""
    return dict(zip(bones(name), hose.lay(rest(name), d, up_q, lie, roll, at)))


def thrown(name, yaw, tilt):
    """An arm thrown through the air: the way each bone goes (hose.thrown)."""
    return hose.thrown(kind(name)['n'], yaw, tilt)


def base():
    """The arms' channels as they are carried: for each arm its point, the way it goes there (`_to`), the way it leaves the body (`_out`, the body's
    frame), the way its slack bows (`_bow`, the body's), the share of it used by then (`_at`), its curl beyond, that curl's axis (`_up`),
    how far it lies on the ground (`_lie`) and its roll. And, `_free` of the way (0..1), thrown through the air instead: its bearing (`_yaw`)
    and height (`_tilt`) at its root, its middle and its end (`thrown`), lying along the ground where it meets it, unless it goes down
    into it (`_sink`, metres)."""
    ch = {}
    for a in NAMES:
        r = stand_pose(a)
        ch[a], ch[a + '_to'], ch[a + '_out'], ch[a + '_bow'] = r['p'], r['t'], r['s'], r['bow']
        ch[a + '_at'], ch[a + '_curl'], ch[a + '_up'], ch[a + '_lie'], ch[a + '_roll'] = (r['at'],), r['curl'], r['normal'], (r['lie'],), (0.0,)
        ch[a + '_free'], ch[a + '_yaw'], ch[a + '_tilt'] = (0.0,), (0.0, 0.0, 0.0), (0.0, 0.0, 0.0)
        ch[a + '_sink'] = (0.0,)
    return ch


def solve(sk, ch, body_q, body_p):
    """The arms' bones for a frame, hung from the body turned `body_q` at `body_p` (its joint): (turns, what could not be reached)."""
    rot, said = {}, []
    at_rest = sk.head[sk.index('body')]
    one = lambda n, v: float(np.asarray(ch.get(n, v), float).ravel()[0])  # noqa: E731
    for a in NAMES:
        start = body_p + qrot(body_q, root(a) - at_rest)
        s = unit(qrot(body_q, unit(ch.v(a + '_out'))))
        bow = unit(qrot(body_q, unit(ch.v(a + '_bow'))))
        at, lie = min(1.0, max(0.12, one(a + '_at', 0.5))), min(1.0, max(0.0, one(a + '_lie', 1.0)))
        curl = np.asarray(ch.get(a + '_curl', (0.0, 0.0)), float)
        free = min(1.0, max(0.0, one(a + '_free', 0.0)))
        d, short = (0.0, 0.0) if free >= 1.0 else ways(a, start, s, ch.v(a), unit(ch.v(a + '_to')), at, bow, curl, unit(ch.v(a + '_up')), lie, tries=9)
        if free > 0.0:
            d = d * (1.0 - free) + thrown(a, ch.v(a + '_yaw'), ch.v(a + '_tilt')) * free
            d = d / np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9)
            n = len(d)
            low = 0.94 * girth(a, (np.arange(n) + 1.0) / n) - 0.4 * (1.0 - min(1.0, 5.0 * free)) - one(a + '_sink', 0.0)
            d = floored(d, start, kind(a)['length'] / n, low)
            lie, short = lie * (1.0 - free), 0.0
        rot.update(lay(a, d, body_q, lie, one(a + '_roll', 0.0), at))
        if short > 0.012 and lie > 0.5:
            said.append(f'{a} is {short:.3f} m short of the ground it bears on')
    return rot, said


BEARS = {FRONT: 6, SIDE: 5, HIND: 5, TAIL: 4}  # the bone whose joint lies on the ground whenever the arm bears, at rest and going


def anchors():
    """Points on the arms: where each bears on the ground (`fore`, `flank`, `rear`, `drag`: the sole under the joint it comes down on), its
    middle and its tip."""
    word = {FRONT: 'fore', SIDE: 'flank', HIND: 'rear', TAIL: 'drag'}
    res = {}
    for a in NAMES:
        k, j = kind(a), rest(a)
        n = k['n']
        i = BEARS[a[:-1]]
        sole = j[i] - under(a, i) * -float(girth(a, i / n))
        res[word[a[:-1]] + a[-1]] = (f'{a}{i}', tuple(np.round(sole, 5)))
        res[a + '_mid'] = (f'{a}{int(n * 0.6)}', tuple(np.round(j[int(n * 0.6)], 5)))
        res[a + '_far'] = (f'{a}{int(n * 0.8)}', tuple(np.round(j[int(n * 0.8)], 5)))
        res[a + '_tip'] = (f'{a}{n - 1}', tuple(np.round(0.25 * j[n - 1] + 0.75 * j[n], 5)))
    return res


def ground(name, x, z, at=None):
    """A place on the ground for an arm to bear on, its middle as high as it is thick there."""
    k = kind(name)
    return np.array([x, float(girth(name, k['stand'][2] if at is None else at)), z])
