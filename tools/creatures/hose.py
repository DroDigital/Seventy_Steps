"""
A limb that is a hose (an octopus' arm, a trunk): how it is laid in a pose. It has no joint to bend at, so it is posed as one curve of
its own length (`curve`): it leaves the body one way, bows out as far as its length asks, comes to a point (where it bears on the ground,
or where it reaches) going another way, and what is left of it runs on from there, curling. Its bones are then laid along that curve, their
turn about it carried on from the body and brought round so that its underside lies on the ground where it does (`lay`).

Made for the star-spawn's eight arms (star_spawn_arms.py, Phase 17a) and shared with Ghatanothoa's skirt (ghatanothoa_limbs.py, 17b), which
draws its limbs out: `whole` is a limb's length as it is posed, whatever it was made. `girth(t)` is its radius at `t` along it (0 its root,
1 its tip). Pure numpy; left +x, ahead +z, metres.
"""

from __future__ import annotations

import numpy as np

from rig import between, cross, qinv, qmul, qrot, quat

DOWN = np.array([0.0, -1.0, 0.0])
UP = np.array([0.0, 1.0, 0.0])


def unit(v):
    v = np.asarray(v, float)
    n = float(np.linalg.norm(v))
    return v / n if n > 1e-9 else np.array([0.0, 0.0, 1.0])


_U = np.linspace(0.0, 1.0, 41)
_H = np.stack([2 * _U ** 3 - 3 * _U ** 2 + 1, _U ** 3 - 2 * _U ** 2 + _U, -2 * _U ** 3 + 3 * _U ** 2, _U ** 3 - _U ** 2], 1)
_B = 16.0 * _U ** 2 * (1.0 - _U) ** 2  # a bow that leaves both ends as they were


_EIGHTHS = np.arange(1.0, 8.0)


def _most(far, length, lines):
    """How much of `far` a curve can be given and stay under `length` metres long, to one part in 8 ** 6 (it grows with it): `lines(x)` are its
    points for each of a row of amounts, looked at eight parts at a time."""
    lo, step = 0.0, far
    for _ in range(6):
        step /= 8.0
        d = np.diff(lines(lo + step * _EIGHTHS), axis=1)
        lo += step * int((np.sqrt((d * d).sum(2)).sum(1) < length).sum())
    return lo


def bearing(a, s, p, t, length, bow, pull):
    """The curve from `a` (going `s`) to `p` (going `t`), `length` long: the slack taken up by a bow toward `bow`; drawn straighter where
    there is none to spare, and cut short of `p` where it cannot reach. `pull`: how far the ways of its two ends carry into it (a share of
    its length)."""
    chord = p - a
    far = float(np.linalg.norm(chord))
    if far > 0.995 * length:
        p = a + chord * (0.995 * length / far)
    straight, ways_ = _H[:, :1] * a + _H[:, 2:3] * p, _H[:, 1:2] * s + _H[:, 3:4] * t
    m = pull * length
    led = straight + m * ways_
    d = np.diff(led, axis=0)
    if float(np.sqrt((d * d).sum(1)).sum()) > length:
        return straight + _most(m, length, lambda x: straight + x[:, None, None] * ways_) * ways_
    return led + (_most(length, length, lambda x: led + (x[:, None] * _B)[:, :, None] * bow) * _B)[:, None] * bow


def _beyond(p, t, used, whole, girth, curl, normal, lie):
    """What is left of a limb past `p`, where `used` of its `whole` length has gone: how far along it each point is, and the points (`curve`)."""
    left, m = whole - used, 28
    r = np.linspace(0.0, left, m + 1)[1:]
    mid = r - 0.5 * left / m
    turn = curl[0] * mid + (curl[1] - curl[0]) * mid * mid / (2.0 * left)
    flat = unit(t - normal * float(t @ normal)) if lie > 0.0 else t
    flat = unit(t + (flat - t) * lie)
    across = cross(normal, flat)
    way = np.cos(turn)[:, None] * flat + np.sin(turn)[:, None] * across
    steps = way * (left / m)
    g = girth(np.concatenate([[used], used + r]) / whole)
    steps[:, 1] += lie * np.diff(g)
    return r, p + np.cumsum(steps, axis=0)


def curve(n, whole, pull, girth, a, s, p, t, at, bow, curl, normal, lie):
    """A limb's joints (n + 1), root first: from `a` going `s` to `p` going `t` by `at` of its length, bowed toward `bow`; then on, curling
    about `normal` at `curl[0]` radians a metre where it leaves `p` and `curl[1]` at its tip. `lie` (0..1): how far it lies on the ground
    from there, sinking as it thins."""
    used = at * whole
    q = bearing(a, s, p, t, used, bow, pull)
    run = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))])
    if whole - used > 1e-6:
        r, more = _beyond(q[-1], t, used, whole, girth, curl, normal, lie)
        q = np.concatenate([q, more])
        run = np.concatenate([run, run[-1] + r])
    s_at = np.linspace(0.0, whole, n + 1)
    return np.stack([np.interp(s_at, run, q[:, i]) for i in range(3)], 1)


def _held(joints, a, step, at):
    """Where the limb's bones, each `step` long, have come to by `at` of it (its joints as the curve has them only say which way)."""
    d = np.diff(joints, axis=0)
    d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-9)
    f = at * len(d)
    i = min(int(f), len(d) - 1)
    return a + step * (d[:i].sum(0) + (f - i) * d[i]), d


def ways(n, whole, pull, girth, a, s, p, t, at, bow, curl, normal, lie, tries=3):
    """The way each bone points (n, 3), the point `p` met by the bones themselves and not only by the curve (in so many `tries`), and how
    far short of it they fall."""
    step = whole / n
    goal = np.array(p, float)
    for _ in range(tries):
        d = curve(n, whole, pull, girth, a, s, goal, t, at, bow, curl, normal, lie)
        here, d = _held(d, a, step, at)
        miss = p - here
        if float(miss @ miss) < 1e-7:
            break
        goal = goal + miss
    return d, float(np.linalg.norm(p - here))


# --- a limb of few links ---

FOLD = np.radians(62.0)  # the most one link turns on the next where little of a limb hangs


def loosest(far):
    """The most links that can hang between two points `far` links apart and still turn no more than FOLD one on the next: under two of them
    the slack has nowhere to go, and any more would have to fold right back. (Past two it soon has.)"""
    if far <= 1.0:
        return far
    two = 2.0 * float(np.cos(0.5 * FOLD))
    return 1.0 + float(np.sqrt(far * far - np.sin(FOLD) ** 2)) - float(np.cos(FOLD)) if far < two else 2.0 + 4.0 * (far - two)


def _arched(span, links, bow):
    """The ways of so many `links` (the last may be a part of one) that together go `span` (in links), each turned on the one before it by as much
    and all to one side: they rise toward `bow` and come down."""
    far = float(np.linalg.norm(span))
    ahead = span / max(far, 1e-9)
    side = unit(bow - ahead * float(bow @ ahead))
    k = np.arange(int(links) + 1)
    much = np.minimum(links - k, 1.0)  # (the last of them, a part)
    by = 0.0
    if far < links:
        step = 2.0 * np.pi / links
        for _ in range(6):
            step /= 8.0
            by += step * int((np.abs(np.exp(-1j * np.outer(by + step * _EIGHTHS, k)) @ much) > far).sum())
    way = -by * k - np.angle(np.exp(-1j * by * k) @ much)
    return np.cos(way)[:, None] * ahead + np.sin(way)[:, None] * side


def hangs(n, whole, girth, a, p, t, at, bow, curl, normal, lie):
    """`ways`, for a limb with only a few links to what it hangs by, where a curve cut into links does not hold still: the links down to `p`
    are an even arch (`_arched`), always to the one side, and the rest go on from there as `curve` has them; the link that passes `p` goes
    across the corner. Returns the ways (n, 3) and how far short of `p` they fall."""
    step = whole / n
    f = min(at * n, n - 1e-6)
    i = int(f)
    past = f - i
    d = np.empty((n, 3))
    d[:i + 1] = _arched((p - a) / step, max(f, i + 1e-6), bow)
    r, q = _beyond(p, t, at * whole, whole, girth, curl, normal, lie)
    r, q = np.concatenate([[0.0], r]), np.concatenate([p[None], q])
    on = np.stack([np.interp((np.arange(1, n - i + 1) - past) * step, r, q[:, j]) for j in range(3)], 1)
    d[i] = unit(on[0] - p + past * step * d[i])
    d[i + 1:] = np.diff(on, axis=0)
    d[i + 1:] /= np.maximum(np.linalg.norm(d[i + 1:], axis=1, keepdims=True), 1e-9)
    return d, max(0.0, float(np.linalg.norm(p - a)) - f * step)


def under(joints, i):
    """The side of bone `i` of a limb made along `joints` that is its underside: down, or, of a bone standing on end, toward the body."""
    j = np.asarray(joints, float)
    d = unit(j[i + 1] - j[i])
    v = DOWN - d * float(DOWN @ d)
    if np.linalg.norm(v) < 0.2:
        inward = -(j[i] * [1.0, 0.0, 1.0])
        v = inward - d * float(inward @ d)
    return unit(v)


def lay(joints, d, up_q, lie, roll, at, side=under, wide=0.0):
    """Each bone's turn (local, by its parent's) for the ways `d` of a limb made along `joints`: carried on from the body one to the next, and
    turned about the limb so that where it bears its underside is down (`lie` of the way), `roll` degrees more by its tip. `wide`: how many bones
    to either side of that place have a say in it, the more the more level they lie (0: the one there alone)."""
    j = joints
    n = len(d)
    qs, prev = [], up_q
    for i in range(n):
        q = qmul(between(qrot(prev, unit(j[i + 1] - j[i])), d[i]), prev)
        qs.append(q)
        prev = q
    k = min(int(at * n + 0.5), n - 1)
    turn, till = 0.0, max(k, 1)
    if lie > 0.0 and wide > 0.0:
        till, z = max(at * n, 1.0), 0j
        for i in range(n):
            say = max(0.0, 1.0 - ((i + 0.5 - at * n) / wide) ** 2)
            if say > 0.0:
                w, want = qrot(qs[i], side(j, i)), DOWN - d[i] * float(DOWN @ d[i])
                z += say * complex(w @ want, cross(w, want) @ d[i])
        turn = float(np.angle(z)) * lie
    elif lie > 0.0:
        w = qrot(qs[k], side(j, k))
        want = DOWN - d[k] * float(DOWN @ d[k])
        if np.linalg.norm(want) > 0.05:
            want = unit(want)
            turn = float(np.arctan2(cross(w, want) @ d[k], w @ want)) * lie
    res, up = [], up_q
    for i in range(n):
        share = min(1.0, (i + 0.5) / till)
        q = qmul(quat(d[i], np.degrees(turn * share) + roll * (i + 0.5) / n), qs[i])
        res.append(qmul(qinv(up), q))
        up = q
    return res


def thrown(n, yaw, tilt):
    """A limb thrown through the air: the way each of its `n` bones goes, from the bearing (degrees to its left of ahead) and the height
    (degrees up) at its root, its middle and its end."""
    u = (np.arange(n) + 0.5) / n
    w = np.stack([(1 - u) * (1 - 2 * u), 4 * u * (1 - u), u * (2 * u - 1)], 1)
    a, b = np.radians(w @ np.asarray(yaw, float)), np.radians(w @ np.asarray(tilt, float))
    return np.stack([np.sin(a) * np.cos(b), np.sin(b), np.cos(a) * np.cos(b)], 1)


def floored(d, start, step, low):
    """The ways `d` of a limb's links, each `step` long, from `start`: whatever would pass under the ground is laid along it instead, the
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
    (level), so that one swept from back to front goes round by its side; and it begins to before it touches: nothing snaps over. `step`:
    a link's length, or each one's; so with `lean`."""
    d, y = np.array(d, float), float(start[1])
    step, lean = np.broadcast_to(step, len(d)), np.broadcast_to(lean, d.shape)
    for i in range(len(d)):
        least = (low[i] - y) / step[i]
        near = max(0.0, FEELS - abs(d[i, 1] - least)) / FEELS
        up = float(np.clip(max(d[i, 1], least) + near * near * FEELS / 4.0, -1.0, 1.0))
        far = float(np.sqrt(1.0 - up * up))
        give = min(1.0, (up - d[i, 1]) / 0.25)
        level = (1.0 - give) * d[i] * [1.0, 0.0, 1.0] + give * far * unit(d[i] * [0.5, 0.0, 2.0] + lean[i])
        d[i] = unit(level + 1e-6 * lean[i]) * far + UP * up
        y += step[i] * d[i, 1]
    return d

