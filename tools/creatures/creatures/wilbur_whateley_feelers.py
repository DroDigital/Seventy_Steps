"""
What lies under Wilbur Whateley's buttoned coat ("The Dunwich Horror", the library: "from the abdomen a score of long greenish-grey
tentacles with red sucking mouths protruded limply. Their arrangement was odd, and seemed to follow the symmetries of some cosmic
geometry unknown to earth"; "in lieu of a tail there depended a kind of trunk or feeler with purple annular markings, and with many
evidences of being an undeveloped mouth or throat"). Tripo made him clothed; these are hung from his hips on chains of their own: ten
feelers `feeler0`..`feeler9` of six bones rooted in two rows across his belly, the ones that strike; ten lesser `lesser0`..`lesser9`
(2026-12-19, rework 1: the tale's score made whole, now a horror may have 256 bones) ringed about them, shorter and hung closer in, each
led by the striker nearest it (`LEAD`: it follows its reach and its writhing, on its own beat, so no clip names them); and the trunk
`trunk` of seven bones from the base of his spine. In his first phase they are put away under the coat (the `stowed` morph, his
module's); they come out in `phase` and are free in his second. Each is dressed in the Tripo tentacle (wilbur_whateley_tentacles).

How a chain is posed (`pose`, after the kit's solver), as the Gorgon's ropes are (medusa_gorgon_hair.py, whose way this follows): each
frame its joints are laid along a line and each bone turned to point from its joint to the next and lengthened to reach it (a bone's own
offset: drawn out to near twice its length in a lash). The line is:

  hang      the rest line from where its root is now, turned as his hips face across the ground (not their pitch or roll: the feelers
            hang plumb, limp, whatever his stoop), bent by the channels `feel` (forward, spread, lift: every feeler; the trunk its own
            `tail`) and `rope_<name>` (its end moved, the rest of it after it, more toward the end);
  reach     `reach_<name>` (x, y, z, bx, by, bz, w): a curve from its root to a point in his own frame, bowed by (bx, by, bz) at its
            middle, `w` of the way from the hang; and `wave_<name>` (amount, phase, waves): a writhing across it.
"""

from __future__ import annotations

from math import cos, pi, sin

import numpy as np

from rig import between, euler, qinv, qmul, qrot

# The chains at rest (his left +x, ahead +z, metres), each a line from its root to its end, laid out in bones of even length. His belly as
# Tripo made it, under the coat: its front at z 0.06 (y 1.40) to 0.09 (y 1.55), its sides out to x 0.5; his knees at x 0.48, z 0.12,
# y 0.89, so the feelers hang between and before them; the back of his coat at z -0.72 from y 1.05 to 1.5, his heels at z -0.43.
FEELERS = 10
_ROOT_X = (-0.15, -0.11, -0.06, -0.025, 0.0, 0.025, 0.06, 0.11, 0.15, 0.0)  # across the belly, two rows (the last the lowest, in the middle)
_ROOT_Y = (1.43, 1.37, 1.44, 1.37, 1.45, 1.37, 1.44, 1.37, 1.43, 1.32)


_FAN_X = (-0.36, -0.28, -0.2, -0.12, -0.04, 0.12, 0.2, 0.28, 0.36, 0.04)  # where each hangs across him below his belly: fanned out
# evenly 8 cm apart, before his knees, in the order of their roots, so that no two hang in one plane (2026-12-12: the two middle ones did, and crossed)


def _feeler_line(k):
    x, y = _ROOT_X[k], _ROOT_Y[k]
    z = -0.31 + 0.36 * np.sqrt(max(0.0, 1.0 - (x / 0.5) ** 2))  # (within the belly's front: the under-skin's, a few centimetres inside the coat)
    long = 1.0 + 0.06 * ((k * 7) % 5 - 2) / 2.0  # (not all of one length)
    fan = _FAN_X[k]
    # ("a score of long ... tentacles ... protruded limply"): each hangs from his belly nearly to the ground before him, and its last third
    # curls up and forward off it, about 2 m in all (long enough to lash where the game strikes: data/bossMovesMiddle.ts)
    return ((x, y, z), (x + (fan - x) * 0.6, y - 0.3, z + 0.3), (fan * 0.95, 0.75 - 0.04 * (k % 3), z + 0.55 * long),
            (fan + 0.02 * sin(k), 0.24 + 0.04 * ((k * 3) % 4), z + 0.72 * long),
            (fan * 1.05 + 0.025 * sin(k), 0.2 + 0.03 * (k % 2), z + 1.02 * long),
            (fan * 1.1 + 0.03 * sin(2 * k), 0.42 + 0.05 * ((k * 5) % 3), z + 1.3 * long))

LESSER = 10
_RING = (0.0, 1.40, 0.23, 0.15)  # the lesser roots' ring about the strikers' two rows: its middle across and up, its half breadth and height
_LESS_FAN = (0.08, 0.32, 0.4, 0.24, 0.16)  # where each of a side's lesser hangs across him, from the ring's top round to its foot:
# between the strikers' (_FAN_X), so no two hang in one plane


def _ring(k):
    """The k-th lesser root: round the ring from its top, the right side's first (his left +x), at 18 degrees and every 36 after."""
    a = np.radians(18.0 + 36.0 * k)
    cx, cy, ax, ay = _RING
    return cx + ax * sin(a), cy + ay * cos(a)


def _lesser_line(k):
    x, y = _ring(k)
    z = -0.33 + 0.36 * np.sqrt(max(0.0, 1.0 - (x / 0.5) ** 2))  # (a little within the strikers' roots)
    side = 1.0 if x >= 0.0 else -1.0
    fan = side * _LESS_FAN[k % 5]
    # ("protruded limply"): shorter than the strikers, about 1.3 m, hung within them before his knees (clear of their fur), the end
    # turned up a little
    return ((x, y, z), (x + (fan - x) * 0.5, y - 0.22, z + 0.22), (fan, y - 0.55, z + 0.42), (fan * 1.04, y - 0.85, z + 0.52),
            (fan * 1.06, y - 1.0, z + 0.64), (fan * 1.08, y - 0.98, z + 0.78))


ROPES = {f'feeler{k}': (6, 0.055, 0.022, 0.04, _feeler_line(k)) for k in range(FEELERS)}  # name: (bones, radius at root, at end, the mouth's, line)
ROPES['trunk'] = (7, 0.085, 0.046, 0.08, ((0.0, 1.27, -0.66), (0.0, 1.05, -0.82), (0.0, 0.72, -0.9), (0.02, 0.4, -0.9), (0.04, 0.2, -0.85)))
for _k in range(LESSER):
    ROPES[f'lesser{_k}'] = (6, 0.042, 0.017, 0.032, _lesser_line(_k))
NAMES = [f'feeler{k}' for k in range(FEELERS)] + ['trunk']  # (what the clips name: the strikers and the trunk)
FEELS = NAMES[:FEELERS]
TRUNK = 'trunk'
LESS = [f'lesser{k}' for k in range(LESSER)]
EVERY = NAMES + LESS  # (what is made, posed and put away: every chain)
LEAD = {n: min(FEELS, key=lambda f: abs(_FAN_X[int(f[6:])] - _lesser_line(int(n[6:]))[2][0])) for n in LESS}  # each lesser's striker


def _resample(points, n):
    p = np.asarray(points, float)
    seg = np.linalg.norm(np.diff(p, axis=0), axis=1)
    at = np.concatenate([[0.0], np.cumsum(seg)])
    want = np.linspace(0.0, at[-1], n + 1)
    return np.array([np.interp(want, at, p[:, k]) for k in range(3)]).T


def joints(name):
    """A chain's joints at rest: its root, then each bone's end."""
    return _resample(ROPES[name][4], ROPES[name][0])


def bones(name):
    return [f'{name}{k}' for k in range(1, ROPES[name][0] + 1)]


ALL = [b for r in EVERY for b in bones(r)]


def length(name):
    return float(np.linalg.norm(np.diff(joints(name), axis=0), axis=1).sum())


def add(sk):
    """The chains' bones, each hanging from the one above it, the first from the hips."""
    for r in EVERY:
        j = joints(r)
        parent = 'hips'
        for k, b in enumerate(bones(r)):
            sk.bone(b, parent, j[k], j[k + 1])
            parent = b


def _yaw(q):
    f = qrot(q, np.array([0.0, 0.0, 1.0]))
    return euler(0.0, np.degrees(np.arctan2(f[0], f[2])), 0.0)


def hang(name, root, turn, ch):
    """The chain's joints hanging from `root`, the rest line turned `turn` (the hips' way across the ground), bent by `feel` (or `tail`)
    and its own `rope_` channel; each bone keeps its length."""
    j = joints(name)
    n = len(j) - 1
    t = np.linspace(0.0, 1.0, n + 1)[:, None]
    forward, spread, lift = ch.v('tail' if name == TRUNK else 'feel')
    side = np.sign(j[-1][0]) if abs(j[-1][0]) > 0.01 else 0.0
    way = -1.0 if name == TRUNK else 1.0  # (the trunk hangs behind: its `forward` is back)
    off = t * np.array([spread * side, 0.0, way * forward]) + t * t * np.array([0.0, lift, 0.5 * way * lift]) + t ** 1.5 * ch.v('rope_' + name)
    bent = np.array([qrot(turn, p) for p in (j - j[0] + off)])
    out = [root]
    for k in range(n):
        d = bent[k + 1] - bent[k]
        out.append(out[-1] + d / max(np.linalg.norm(d), 1e-9) * np.linalg.norm(j[k + 1] - j[k]))
    return np.array(out)


def _span(line):
    return float(np.linalg.norm(np.diff(line, axis=0), axis=1).sum())


def _fabrik(guess, lengths, rounds=12):
    p = guess.copy()
    root, end = guess[0].copy(), guess[-1].copy()
    for _ in range(rounds):
        p[-1] = end
        for k in range(len(p) - 2, -1, -1):
            d = p[k] - p[k + 1]
            p[k] = p[k + 1] + d / max(np.linalg.norm(d), 1e-9) * lengths[k]
        p[0] = root
        for k in range(len(p) - 1):
            d = p[k + 1] - p[k]
            p[k + 1] = p[k] + d / max(np.linalg.norm(d), 1e-9) * lengths[k]
    return p


def _across(chord):
    """The way across a chain sent along `chord` that it writhes in: level and square to the chord (or, sent straight up or down, across him)."""
    c = chord / max(np.linalg.norm(chord), 1e-9)
    v = np.cross(c, [0.0, 1.0, 0.0])
    if np.linalg.norm(v) < 0.3:
        v = np.array([1.0, 0.0, 0.0]) - c * c[0]
    return v / max(np.linalg.norm(v), 1e-9)


def reach(name, root, ch):
    """The chain's joints from `root` to its `reach_` point, bowed and writhing, drawn out evenly along it; and how far toward it. Sent
    nearer its root than its length, it keeps its length and loops the way it is bowed: never crushed into itself."""
    r = ch.v('reach_' + name, (0.0,) * 7)
    w = float(r[6]) if len(r) > 6 else 0.0
    n = ROPES[name][0]
    if w <= 0.0:
        return None, 0.0
    to, bow = np.asarray(r[:3], float), np.asarray(r[3:6], float)
    u = np.linspace(0.0, 1.0, n + 1)[:, None]
    guess = (1 - u) ** 2 * root + 2 * (1 - u) * u * ((root + to) / 2 + bow) + u * u * to
    across = _across(to - root)
    wave = ch.v('wave_' + name, (0.0, 0.0, 0.0))
    if wave[0]:
        guess = guess + across * wave[0] * np.sin(pi * u) * np.sin(2 * pi * wave[2] * u + wave[1])
    whole = length(name)
    short = whole ** 2 - _span(guess) ** 2
    if short > 0.0:
        c = (to - root) / max(np.linalg.norm(to - root), 1e-9)
        arch = bow - c * (bow @ c)
        m = np.linalg.norm(arch)
        k = min(1.0, m / 0.08)
        guess = guess + arch / max(m, 1e-9) * k * 0.45 * np.sqrt(short) * np.sin(pi * u)
        guess = guess + across * (1.0 - k) * 0.3 * np.sqrt(short) * np.sin(pi * u) * np.sin(2 * pi * u)
    link = max(whole, _span(guess)) / n
    return _fabrik(guess, np.full(n, link)), w


def _turned(a, b, w):
    c = float(np.clip(a @ b, -1.0, 1.0))
    ang = np.arccos(c)
    if ang < 1e-5:
        return a
    axis = np.cross(a, b)
    if np.linalg.norm(axis) < 1e-6:
        axis = np.cross(a, [0.0, 1.0, 0.0]) if abs(a[1]) < 0.9 else np.cross(a, [1.0, 0.0, 0.0])
    axis /= np.linalg.norm(axis)
    t = ang * w
    return a * np.cos(t) + np.cross(axis, a) * np.sin(t) + axis * (axis @ a) * (1 - np.cos(t))


def _spin(axis, ang, v):
    return v * np.cos(ang) + np.cross(axis, v) * np.sin(ang) + axis * (axis @ v) * (1 - np.cos(ang))


def blended(a, b, w):
    """Two lines of joints from one root, `w` of the way from `a` to `b`: swung about the root, each bone turned and drawn toward the
    other's (so a feeler swings up from its hang to where it is sent, all one way round, never folding through its root)."""
    A, B = a[-1] - a[0], b[-1] - b[0]
    A, B = A / max(np.linalg.norm(A), 1e-9), B / max(np.linalg.norm(B), 1e-9)
    axis = np.cross(A, B)
    if np.linalg.norm(axis) < 1e-4:
        axis = np.cross(A, [0.0, 0.0, 1.0]) if abs(A[2]) < 0.9 else np.cross(A, [1.0, 0.0, 0.0])
    axis /= np.linalg.norm(axis)
    ang = float(np.arccos(np.clip(A @ B, -1.0, 1.0)))
    out = [a[0]]
    for k in range(len(a) - 1):
        da, db = a[k + 1] - a[k], b[k + 1] - b[k]
        la, lb = np.linalg.norm(da), np.linalg.norm(db)
        back = _spin(axis, -ang, db / max(lb, 1e-9))
        d = _spin(axis, ang * w, _turned(da / max(la, 1e-9), back, w))
        out.append(out[-1] + d * (la + (lb - la) * w))
    return np.array(out), np.array([*(np.sin(ang * w / 2) * axis), np.cos(ang * w / 2)])


def pose(sk, ch, rot, pos):
    """Each chain's bones turned (and lengthened) to lie along its line this frame; `rot` and `pos` (the kit's solve) are added to. While
    the coat holds them (`morph_stowed` at all), they lie at rest on the hips: what the morph has put away moves with the hips alone."""
    if float(np.asarray(ch.v('morph_stowed', (0.0,))).ravel()[0]) > 1e-4:
        for b in ALL:
            rot[b] = np.array([0.0, 0.0, 0.0, 1.0])
        return rot, pos
    wq, wp = sk.world(rot, pos)
    h = sk.index('hips')
    hq, hp = wq[h], wp[h]
    turn = _yaw(hq)
    roots = {}
    for name in EVERY:
        rest = joints(name)
        root = hp + qrot(hq, rest[0] - sk.head[h])
        roots[name] = root
        own = _Led(ch, name, roots[LEAD[name]], root) if name in LEAD else ch
        at = hang(name, root, turn, own)
        hung = at
        swing = np.array([0.0, 0.0, 0.0, 1.0])
        line, w = reach(name, root, own)
        if line is not None:
            at, swing = blended(at, line, min(w, 1.0))
        parent_q = hq
        names = bones(name)
        for k, b in enumerate(names):
            rest_dir = rest[k + 1] - rest[k]
            size = float(np.linalg.norm(rest_dir))
            d = at[k + 1] - at[k]
            now = float(np.linalg.norm(d))
            if k == 0:
                h_dir = hung[1] - hung[0]
                g = qmul(swing, qmul(between(qrot(hq, rest_dir / size), h_dir / np.linalg.norm(h_dir)), hq))
            else:
                g = parent_q
            q = qmul(between(qrot(g, rest_dir / size), d / max(now, 1e-9)), g)
            rot[b] = qmul(qinv(parent_q), q)
            if k + 1 < len(names):
                drawn = now / size - 1.0
                pos[names[k + 1]] = (rest[k + 1] - rest[k]) * (drawn if abs(drawn) > 1e-4 else 0.0)
            parent_q = q
    return rot, pos


class _Led:
    """The channels a lesser feeler is posed by: its striker's (`LEAD`), its reach sent as far again of its own length from its own
    root, turned a little to its own side and less bowed, a little less of the way; its writhing larger and on a beat of its own; its
    hang's end moved less. Every other channel is the clip's."""

    def __init__(self, ch, name, lead_root, root):
        self._ch, self._name, self._lead = ch, name, LEAD[name]
        self._lead_root, self._root = lead_root, root

    def v(self, key, default=None):
        ch, n, f = self._ch, self._name, self._lead
        if key == 'reach_' + n:
            r = np.asarray(ch.v('reach_' + f, (0.0,) * 7), float)
            if len(r) < 7 or r[6] <= 0.0:
                return np.zeros(7)
            way = (r[:3] - self._lead_root) * (length(n) / length(f)) * 0.92
            side = 1.0 if joints(n)[0][0] >= 0.0 else -1.0
            a = np.radians(9.0 * side)
            way = np.array([way[0] * cos(a) + way[2] * sin(a), way[1], -way[0] * sin(a) + way[2] * cos(a)])
            return np.array([*(self._root + way), *(r[3:6] * 0.8), r[6] * 0.9])
        if key == 'wave_' + n:
            w = np.asarray(ch.v('wave_' + f, (0.0, 0.0, 0.0)), float)
            return np.array([w[0] * 1.3, w[1] + 1.9 + 0.7 * int(n[6:]), w[2] * 1.15])
        if key == 'rope_' + n:
            return np.asarray(ch.v('rope_' + f, (0.0, 0.0, 0.0)), float) * 0.7
        return ch.v(key, default)


def root_at(sk, rot, pos, name):
    """Where chain `name`'s root is in a pose."""
    wq, wp = sk.world(rot, pos)
    h = sk.index('hips')
    return wp[h] + qrot(wq[h], joints(name)[0] - sk.head[h])


# --- the girth (the mesh: wilbur_whateley_tentacles) ---

def radius(name, t):
    """The chain's girth `t` of the way down: thick where it leaves him, tapering, a little swollen a third of the way (a feeler's mouth,
    the trunk's lipped throat, are the Tripo tentacle's own, at its end)."""
    _, r0, r1, _, _ = ROPES[name]
    t = np.clip(np.asarray(t, float), 0.0, 1.0)
    return (r0 + (r1 - r0) * t ** 0.85) * (1.0 + 0.08 * np.exp(-((t - 0.3) / 0.12) ** 2))


def capsules():
    """A capsule about each bone, its girth the chain's there: struck where they lie and where they strike."""
    out = []
    for r in EVERY:
        j = joints(r)
        n = ROPES[r][0]
        for k, b in enumerate(bones(r)):
            out.append((b, j[k], j[k + 1], radius(r, (k + 0.5) / n)))
    return out


def stowed(p, n, bone_names, w):
    """The `stowed` morph: every point of a feeler or the trunk drawn into the body, to a point 12 cm in from its root (where the coat
    hides it, and with nothing to show through: each tube collapsed to one point, its triangles to nothing)."""
    out = np.zeros_like(p)
    for name in EVERY:
        mine = (np.isin(bone_names, bones(name)) & (np.asarray(w) > 0.0)).any(1)
        if not mine.any():
            continue
        r = joints(name)[0]
        inward = np.array([0.0, 0.0, -1.0]) if name != TRUNK else np.array([0.0, 0.08, 1.0])
        inward /= np.linalg.norm(inward)
        out[mine] = (r + inward * 0.12) - p[mine]
    return out
