"""
The star-spawn's eight arms (docs/creature_models/star_spawn.md: "an octopus that walks on land: eight boneless arms, no hands, no claws,
no feet. The two in front are thick as trunks and bear its weight"): where each leaves the body, how long and how thick it is, the line
it rests along, and how it is laid in a pose.

An arm has no joint to bend at, so it is posed as one curve of its own length (`curve`): it leaves the body one way, bows out as far as
its length asks, comes to a point (`P`: where it bears on the ground, or where it reaches) going another way, and what is left of it runs
on from there, curling. Its bones are then laid along that curve, their turn about it carried on from the body and brought round so that
the suckers lie on the ground where the arm does (`lay`). Left +x, ahead +z; metres. The solver of a frame is `solve`, read by
star_spawn.py; the flesh laid on the arms is star_spawn_flesh.py's.
"""

from __future__ import annotations

from math import cos, radians, sin

import numpy as np

from rig import between, qinv, qmul, qrot, quat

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
DOWN = np.array([0.0, -1.0, 0.0])
UP = np.array([0.0, 1.0, 0.0])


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


def unit(v):
    v = np.asarray(v, float)
    n = float(np.linalg.norm(v))
    return v / n if n > 1e-9 else np.array([0.0, 0.0, 1.0])


_U = np.linspace(0.0, 1.0, 41)
_H = np.stack([2 * _U ** 3 - 3 * _U ** 2 + 1, _U ** 3 - 2 * _U ** 2 + _U, -2 * _U ** 3 + 3 * _U ** 2, _U ** 3 - _U ** 2], 1)
_B = 16.0 * _U ** 2 * (1.0 - _U) ** 2  # a bow that leaves both ends as they were


def _bearing(a, s, p, t, length, bow, pull):
    """The curve from `a` (going `s`) to `p` (going `t`), `length` long: the slack taken up by a bow toward `bow`; drawn straighter where
    there is none to spare, and cut short of `p` where it cannot reach."""
    chord = p - a
    far = float(np.linalg.norm(chord))
    if far > 0.995 * length:
        p = a + chord * (0.995 * length / far)
    line = lambda m, b: _H[:, :1] * a + _H[:, 2:3] * p + m * (_H[:, 1:2] * s + _H[:, 3:4] * t) + (b * _B)[:, None] * bow  # noqa: E731
    size = lambda q: float(np.linalg.norm(np.diff(q, axis=0), axis=1).sum())  # noqa: E731
    m = pull * length
    if size(line(m, 0.0)) > length:
        lo, hi = 0.0, m
        for _ in range(18):
            mid = 0.5 * (lo + hi)
            lo, hi = (mid, hi) if size(line(mid, 0.0)) < length else (lo, mid)
        return line(lo, 0.0)
    lo, hi = 0.0, length
    for _ in range(18):
        mid = 0.5 * (lo + hi)
        lo, hi = (mid, hi) if size(line(m, mid)) < length else (lo, mid)
    return line(m, lo)


def curve(name, a, s, p, t, at, bow, curl, normal, lie):
    """An arm's joints (n + 1), root first: from `a` going `s` to `p` going `t` by `at` of its length, bowed toward `bow`; then on, curling
    about `normal` at `curl[0]` radians a metre where it leaves `p` and `curl[1]` at its tip. `lie` (0..1): how far it lies on the ground
    from there, sinking as it thins."""
    k = kind(name)
    n, whole = k['n'], k['length']
    used = at * whole
    q = _bearing(a, s, p, t, used, bow, k['pull'])
    run = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))])
    left = whole - used
    if left > 1e-6:
        m = 28
        r = np.linspace(0.0, left, m + 1)[1:]
        mid = r - 0.5 * left / m
        turn = curl[0] * mid + (curl[1] - curl[0]) * mid * mid / (2.0 * left)
        flat = unit(t - normal * float(t @ normal)) if lie > 0.0 else t
        flat = unit(t + (flat - t) * lie)
        across = np.cross(normal, flat)
        way = np.cos(turn)[:, None] * flat + np.sin(turn)[:, None] * across
        steps = way * (left / m)
        g = girth(name, np.concatenate([[used], used + r]) / whole)
        steps[:, 1] += lie * np.diff(g)
        q = np.concatenate([q, q[-1] + np.cumsum(steps, axis=0)])
        run = np.concatenate([run, run[-1] + r])
    s_at = np.linspace(0.0, whole, n + 1)
    return np.stack([np.interp(s_at, run, q[:, i]) for i in range(3)], 1)


def _held(joints, a, step, at):
    """Where the arm's bones, each `step` long, have come to by `at` of the arm (its joints as the curve has them only say which way)."""
    d = np.diff(joints, axis=0)
    d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9)
    f = at * len(d)
    i = min(int(f), len(d) - 1)
    return a + step * (d[:i].sum(0) + (f - i) * d[i]), d


def ways(name, a, s, p, t, at, bow, curl, normal, lie, tries=3):
    """The way each bone points (n, 3), the point `p` met by the bones themselves and not only by the curve (in so many `tries`)."""
    step = kind(name)['length'] / kind(name)['n']
    goal = np.array(p, float)
    for _ in range(tries):
        d = curve(name, a, s, goal, t, at, bow, curl, normal, lie)
        here, d = _held(d, a, step, at)
        miss = p - here
        if float(miss @ miss) < 1e-7:
            break
        goal = goal + miss
    return d, float(np.linalg.norm(p - here))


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
    j = rest(name)
    d = unit(j[i + 1] - j[i])
    v = DOWN - d * float(DOWN @ d)
    if np.linalg.norm(v) < 0.2:  # (a bone standing on end: the side toward the body)
        inward = -(j[i] * [1.0, 0.0, 1.0])
        v = inward - d * float(inward @ d)
    return unit(v)


# --- in a pose ---

def lay(name, d, up_q, lie, roll, at):
    """Each bone's turn (local, by its parent's) for the ways `d`: carried on from the body one to the next, and turned about the arm so that
    where it bears its suckers are down (`lie` of the way), `roll` degrees more by its tip."""
    j = rest(name)
    n = len(d)
    qs, prev = [], up_q
    for i in range(n):
        q = qmul(between(qrot(prev, unit(j[i + 1] - j[i])), d[i]), prev)
        qs.append(q)
        prev = q
    k = min(int(at * n + 0.5), n - 1)
    turn = 0.0
    if lie > 0.0:
        w = qrot(qs[k], under(name, k))
        want = DOWN - d[k] * float(DOWN @ d[k])
        if np.linalg.norm(want) > 0.05:
            want = unit(want)
            turn = float(np.arctan2(np.cross(w, want) @ d[k], w @ want)) * lie
    res, up = {}, up_q
    for i, b in enumerate(bones(name)):
        share = min(1.0, (i + 0.5) / max(k, 1))
        q = qmul(quat(d[i], np.degrees(turn * share) + roll * (i + 0.5) / n), qs[i])
        res[b] = qmul(qinv(up), q)
        up = q
    return res


def thrown(name, yaw, tilt):
    """An arm thrown through the air: the way each bone goes, from the bearing (degrees to its left of ahead) and the height (degrees up) at
    its root, its middle and its end."""
    n = kind(name)['n']
    u = (np.arange(n) + 0.5) / n
    w = np.stack([(1 - u) * (1 - 2 * u), 4 * u * (1 - u), u * (2 * u - 1)], 1)
    a, b = np.radians(w @ np.asarray(yaw, float)), np.radians(w @ np.asarray(tilt, float))
    return np.stack([np.sin(a) * np.cos(b), np.sin(b), np.cos(a) * np.cos(b)], 1)


def floored(d, start, step, low):
    """The ways `d` of an arm's links, each `step` long, from `start`: whatever would pass under the ground is laid along it instead, the
    deeper it would have gone the more the way the first link goes. `low`: the least height of each link's far end."""
    d, y = np.array(d, float), float(start[1])
    first = float(np.arctan2(d[0, 0], d[0, 2]))
    for i in range(len(d)):
        least = (low[i] - y) / step
        if d[i, 1] < least:
            goes = float(np.arctan2(d[i, 0], d[i, 2]))
            k = min(1.0, (least - d[i, 1]) / 0.6) * (1.0 - float(np.hypot(d[i, 0], d[i, 2])) ** 2)
            goes += (3.0 - 2.0 * k) * k * k * float(np.arctan2(np.sin(first - goes), np.cos(first - goes)))
            up = float(np.clip(least, -1.0, 1.0))
            d[i] = np.array([np.sin(goes), 0.0, np.cos(goes)]) * np.sqrt(1.0 - up * up) + UP * up
        y += step * d[i, 1]
    return d


FEELS = 0.5  # of a link's length above the ground: where what hangs begins to give to it


def hung(d, start, step, low, lean):
    """`floored`, for what hangs plumb and so has hardly a way of its own to lie: it goes ahead or back as it hangs and always out toward `lean`
    (level), so that one swept from back to front goes round by its side; and it begins to before it touches: nothing snaps over."""
    d, y = np.array(d, float), float(start[1])
    for i in range(len(d)):
        least = (low[i] - y) / step
        near = max(0.0, FEELS - abs(d[i, 1] - least)) / FEELS
        up = float(np.clip(max(d[i, 1], least) + near * near * FEELS / 4.0, -1.0, 1.0))
        far = float(np.sqrt(1.0 - up * up))
        give = min(1.0, (up - d[i, 1]) / 0.25)
        level = (1.0 - give) * d[i] * [1.0, 0.0, 1.0] + give * far * unit(d[i] * [0.5, 0.0, 2.0] + lean)
        d[i] = unit(level + 1e-6 * np.asarray(lean)) * far + UP * up
        y += step * d[i, 1]
    return d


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
