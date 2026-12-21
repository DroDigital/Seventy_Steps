"""
What Mother Hydra stands on and what breaks out of her (docs/creature_models/mother_hydra.md, Rework): chains of bones of her own, each
dressed in a Tripo tube (mother_hydra_pieces.py).

The eight great tendrils (`stalk0`..`stalk7`, round her from the front by her left): each leaves the foot of her trunk under the skirt,
arches out over a bend to where it is planted on the floor (five bones `st<k>_1..5`, the part `stalks`), and lies on from there in a
curled end (four bones `tl<k>_1..4`, the part `tails`). The ground under her is free: she stands as a spider does, and what is under a
man's height of each tendril lies 2.4 m and more from her middle.

The four necks (`maw0`..`maw3`, eight bones `mw<k>_1..8` each): two from behind her shoulders and two from her flanks under them, each
ending in a toothed head. In her first phase they are put away in her back (her module's `stow<k>` morphs); they tear out in `phase`.

How a chain is posed (`pose`, after the kit's solver): each frame its joints are laid along a line and each bone turned to point from
its joint to the next, drawn out where the line is longer than the chain.

  a tendril   from its root (on the hips, wherever they are) to its planted point, the channel `plant<k>` (x, y, z: the joint's middle,
              STAND off the floor when planted): its arch at rest carried onto that span, each bone kept its length (drawn out only past
              its reach); the end lies on from the planted point, turned as the tendril has come round, curled and stirred by `tails`
              (curl in degrees a bone, lift, the stir's size, its phase) and lifted after the planted point when that leaves the floor;
  a neck      its rest line carried by the chest, writhing by `maws` (size, phase, lift) and its own `sway<k>` (the same, added); sent
              by `maw<k>` (x, y, z, w) to a point in her own frame, `w` of the way.

Left +x, ahead +z; metres.
"""

from __future__ import annotations

from math import cos, pi, radians, sin

import numpy as np

from rig import between, euler, qinv, qmul, qrot

STALKS = 8
ANGLE = [22.5 + 45.0 * k for k in range(STALKS)]  # each tendril's bearing from ahead (+z) toward her left (+x)
ARCH = ((0.42, 3.25), (1.25, 3.1), (2.0, 2.72), (2.44, 1.98), (2.58, 1.08), (2.6, 0.24))  # (out from her middle, up): root to planted joint
UPPER, LOWER = 5, 4  # bones of the arch, of the end lying on the floor
STAND = ARCH[-1][1]  # the planted joint's middle off the floor: the tendril's half thickness there
RING = ARCH[-1][0]  # how far from her middle each is planted at rest
TAIL = (0.56, 52.0)  # the end's bones: each this long, turned this many degrees on from the last (a curl, to the left or the right by turns)
TAIL_Y = (0.2, 0.15, 0.11, 0.07)  # each of the end's joints off the floor (its half thickness there)
GIRTH = ((0.0, 0.33), (0.2, 0.36), (0.45, 0.32), (0.66, 0.24), (0.85, 0.15), (1.0, 0.07))  # (place along the whole, half thickness)

MAWS = 4
MAW_BONES = 8  # seven of the neck, and the head's one
MAW_HEAD = 1.3  # metres of each neck's end that are its head: one bone, so the jaws never bend
# each neck's rest line (her left's; the right's mirrored): the upper pair from behind the shoulders up and over them, the lower pair from
# the flanks out behind the arms and up, every head turned ahead
MAW_LINE = (
    ((0.5, 7.45, -0.95), (0.95, 8.3, -1.55), (1.5, 9.2, -1.5), (1.95, 9.8, -0.85), (2.1, 9.88, 0.0), (2.0, 9.48, 0.75)),  # (the heads' tops within her 10.5 m: 10.57 before)
    ((0.65, 6.6, -0.8), (1.15, 6.75, -1.75), (1.9, 7.45, -2.35), (2.95, 8.45, -2.2), (3.75, 9.0, -1.35), (3.95, 8.85, -0.35)),  # (back, then up and out over where her arms sweep)
)
MAW_SIDE = (1.0, -1.0, 1.0, -1.0)  # maw0 upper left, maw1 upper right, maw2 lower left, maw3 lower right
MAW_GIRTH = (0.3, 0.4)  # a neck's half thickness at its root and at its head (the tube's own shape between: mother_hydra_pieces)
IDENT = np.array([0.0, 0.0, 0.0, 1.0])


def way(deg):
    a = radians(deg)
    return np.array([sin(a), 0.0, cos(a)])


def _resample(points, n):
    p = np.asarray(points, float)
    at = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
    want = np.linspace(0.0, at[-1], n + 1)
    return np.array([np.interp(want, at, p[:, k]) for k in range(3)]).T


def stalk(k):
    return f'stalk{k}'


def maw(k):
    return f'maw{k}'


NAMES = [stalk(k) for k in range(STALKS)]
MAW_NAMES = [maw(k) for k in range(MAWS)]
EVERY = NAMES + MAW_NAMES
_JOINTS = {}


def curl_side(k):
    return 1.0  # (every end curls the same way round: a wheel, no two toward each other)


def joints(name):
    """A chain's joints at rest: its root, then each bone's end."""
    if name not in _JOINTS:
        if name.startswith('stalk'):
            k = int(name[5:])
            d = way(ANGLE[k])
            arch = _resample([d * r + [0.0, y, 0.0] for r, y in ARCH], UPPER)
            out = [*arch]
            at, turn = arch[-1].copy(), ANGLE[k]
            for i in range(LOWER):
                turn += curl_side(k) * TAIL[1] * (0.35 if i == 0 else 1.0)
                at = at + way(turn) * TAIL[0]
                at[1] = TAIL_Y[i]
                out.append(at.copy())
            _JOINTS[name] = np.array(out)
        else:
            k = int(name[3:])
            line = _smooth_line(np.array(MAW_LINE[k // 2]) * [MAW_SIDE[k], 1.0, 1.0])
            at = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))])
            neck = line[at <= at[-1] - MAW_HEAD]
            _JOINTS[name] = np.concatenate([_resample(neck, MAW_BONES - 1), line[-1:]])
    return _JOINTS[name]


def _smooth_line(p):
    from scipy.interpolate import CubicSpline
    at = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
    return CubicSpline(at, p, bc_type='natural')(np.linspace(0.0, at[-1], 40))


def bones(name):
    if name.startswith('stalk'):
        k = name[5:]
        return [f'st{k}_{i}' for i in range(1, UPPER + 1)] + [f'tl{k}_{i}' for i in range(1, LOWER + 1)]
    return [f'mw{name[3:]}_{i}' for i in range(1, MAW_BONES + 1)]


UPPERS = [b for n in NAMES for b in bones(n)[:UPPER]]
CROWD = 3  # the bones of each arch that lie crowded together where the tendrils leave her, under the skirt's hem and her belly as she bows
ROOTS = [b for n in NAMES for b in bones(n)[:CROWD]]
STANDS = [b for n in NAMES for b in bones(n)[CROWD:UPPER]]
LOWERS = [b for n in NAMES for b in bones(n)[UPPER:]]
MAW_ALL = [b for n in MAW_NAMES for b in bones(n)]
ALL = [b for n in EVERY for b in bones(n)]


def parent(name):
    return 'hips' if name.startswith('stalk') else 'chest'


def length(name, upto=None):
    return float(np.linalg.norm(np.diff(joints(name)[:upto], axis=0), axis=1).sum())


def add(sk):
    """The chains' bones, each from the one before it: a tendril's first from the hips, a neck's from the chest."""
    for name in EVERY:
        j = joints(name)
        up = parent(name)
        for k, b in enumerate(bones(name)):
            sk.bone(b, up, j[k], j[k + 1])
            up = b


def plant(k):
    """Where tendril `k` is planted at rest: its planted joint's middle."""
    return joints(stalk(k))[UPPER].copy()


def radius(name, t):
    """A chain's half thickness `t` of the way along it."""
    t = np.clip(np.asarray(t, float), 0.0, 1.0)
    if name.startswith('stalk'):
        return np.interp(t, [g[0] for g in GIRTH], [g[1] for g in GIRTH])
    return MAW_GIRTH[0] + (MAW_GIRTH[1] - MAW_GIRTH[0]) * t


def capsules():
    """A capsule about each bone, its girth the chain's there: struck where they lie and where they strike."""
    out = []
    for name in EVERY:
        j = joints(name)
        n = len(j) - 1
        for k, b in enumerate(bones(name)):
            out.append((b, j[k], j[k + 1], float(radius(name, (k + 0.5) / n))))
    return out


# --- posing ---

def _yaw_of(q):
    f = qrot(q, np.array([0.0, 0.0, 1.0]))
    return float(np.degrees(np.arctan2(f[0], f[2])))


BOW = np.array([1.0, 0.6, 0.1, -0.3, -0.5])  # how each of the arch's bones turns as it bows: its first lifted most, its last drawn in a little
BOWS = (np.radians(-55.0), np.radians(110.0))  # the bow's range: all but straight, and folded up under her (its span falls all the way)
_ARCH = {}


def _arch(k):
    """Tendril `k`'s arch at rest in its own upright plane: each bone's length and its angle up from the way out."""
    if k not in _ARCH:
        seg = np.diff(joints(stalk(k))[:UPPER + 1], axis=0)
        _ARCH[k] = (np.linalg.norm(seg, axis=1), np.arctan2(seg[:, 1], seg @ way(ANGLE[k])))
    return _ARCH[k]


LAIN = 0.12  # the least of its rest's fall an arch is laid out to: all but flat on the floor


def _lain(k, fall):
    """Tendril `k`'s arch for a root `fall` metres over its planted point: its rest shape with every bone's rise and drop made less as
    the fall is (she sinks: a tendril with less height to come down lies out flatter and further, not up into her skirt), each bone
    its own length; and how far out it then reaches."""
    lengths, angles = _arch(k)
    f = float(np.clip(fall / -float((lengths * np.sin(angles)).sum()), LAIN, 1.0))
    a = np.arctan2(f * np.sin(angles), np.cos(angles))
    return lengths, a, float((lengths * np.cos(a)).sum())


def arched(k, root, end, yaw=0.0):
    """Tendril `k`'s arch from `root` to `end`: its shape for that fall (`_lain`) bowed more (the span shorter: its knee lifted up and
    out) or less by one measure, found for the span, in the upright plane through the two; past its reach, drawn out. One answer for
    every span, and near answers for near spans: no arch flips from a frame to the next as she sinks over it."""
    to = end - root
    lengths, angles, _ = _lain(k, -float(to[1]))
    flat = float(np.hypot(to[0], to[2]))
    out = np.array([to[0], 0.0, to[2]]) + way(ANGLE[k] + yaw) * max(0.0, 0.6 - flat)  # (her root all but over its planted point: the
    # plane comes round to the tendril's own bearing, so it never spins)
    out /= np.linalg.norm(out)
    flat = float(to @ out)
    span = float(np.hypot(flat, to[1]))

    def chord(bow):
        a = angles + bow * BOW
        return np.array([(lengths * np.cos(a)).sum(), (lengths * np.sin(a)).sum()])
    lo, hi = BOWS
    if span >= np.linalg.norm(chord(lo)):
        bow = lo
    elif span <= np.linalg.norm(chord(hi)):
        bow = hi
    else:
        for _ in range(28):
            mid = 0.5 * (lo + hi)
            if np.linalg.norm(chord(mid)) > span:
                lo = mid
            else:
                hi = mid
        bow = 0.5 * (lo + hi)
    c = chord(bow)
    a = angles + bow * BOW + (np.arctan2(to[1], flat) - np.arctan2(c[1], c[0]))
    size = span / max(float(np.linalg.norm(c)), 1e-9)  # (1 within its reach)
    along = np.concatenate([[0.0], np.cumsum(lengths * np.cos(a))]) * size
    up = np.concatenate([[0.0], np.cumsum(lengths * np.sin(a))]) * size
    line = root + np.outer(along, out) + np.outer(up, [0.0, 1.0, 0.0])
    return line + np.outer(np.linspace(0.0, 1.0, len(line)), end - line[-1])  # (what the turned plane left its end short by)


def followed(line, lengths, root, end):
    """A neck's line (`line`: as its chest carries it, writhing) sent so its end comes to `end`: turned and sized onto the span from
    `root`, drawn straighter as the span nears its whole length and drawn out past it (at most 1.4 times), each bone then its own
    length again down it; aimed again a few times so the end comes near. Near answers for near spans, and the line itself for its
    own end."""
    line = np.asarray(line, float)
    a = line[-1] - line[0]
    la, whole = float(np.linalg.norm(a)), float(lengths.sum())
    along = np.concatenate([[0.0], np.cumsum(lengths)]) / whole
    aim = np.asarray(end, float).copy()
    for _ in range(3):
        b = aim - root
        lb = float(np.linalg.norm(b))
        q = between(a / la, b / max(lb, 1e-9))
        guess = np.array([root + qrot(q, p - line[0]) * (lb / la) for p in line])
        straight = float(np.clip((lb - la) / max(whole - la, 1e-6), 0.0, 1.0))
        guess = guess + (root + np.outer(along, b) - guess) * straight
        size = float(np.clip(lb / whole, 1.0, 1.4))
        out = [np.asarray(root, float)]
        for i in range(len(lengths)):
            d = guess[i + 1] - guess[i]
            out.append(out[-1] + d / max(np.linalg.norm(d), 1e-9) * lengths[i] * size)
        aim = aim + 0.8 * (np.asarray(end, float) - out[-1])
    return np.array(out)


SPLAY = (0.8, 1.2, 0.9)  # her root sunk past the first of these (metres under where it rides at rest: no gait sinks so far) her
# planted tendrils begin to slide out from under her, wholly so by the second; each this much of the way to its whole reach


def slid(sink):
    """How far out a tendril planted as at rest has slid with her root `sink` metres under where it rides at rest."""
    rest = joints(stalk(0))
    fall = float(rest[0][1] - rest[UPPER][1])
    far = float(np.hypot(*(rest[UPPER] - rest[0])[[0, 2]]))
    return max(0.0, _lain(0, fall - sink)[2] - far) * SPLAY[2] * _ease((sink - SPLAY[0]) / (SPLAY[1] - SPLAY[0]))


def _ease(t):
    t = float(np.clip(t, 0.0, 1.0))
    return t * t * (3.0 - 2.0 * t)


def stalk_line(k, root, hips_at, hips_yaw, ch):
    """Tendril `k`'s joints this frame (above): the arch to its planted point, the end lying on from it."""
    rest = joints(stalk(k))
    to = np.asarray(ch.v(f'plant{k}', rest[UPPER]), float)
    sunk = _ease((rest[0][1] - root[1] - SPLAY[0]) / (SPLAY[1] - SPLAY[0]))
    if sunk > 0.0:  # (she settles over her tendrils: each slides out from under her toward where it lies at its own length)
        flat = np.array([to[0] - root[0], 0.0, to[2] - root[2]])
        far = float(np.linalg.norm(flat))
        reach = _lain(k, float(root[1] - to[1]))[2]
        if reach > far > 0.3:
            to = to + flat / far * (reach - far) * SPLAY[2] * sunk
    arch = arched(k, root, to, hips_yaw)
    # the end: as at rest, turned as the planted point has come round the place she stands (not her hips: a lunge over planted tendrils
    # drags no end round) or as `bear<k>` holds it, then curled, lifted and stirred
    held = ch.get(f'bear{k}')
    if held is not None:  # (a gait holds it: a planted end lies still on the floor it stands on)
        turn = float(np.asarray(held, float).ravel()[0])
    else:
        turn = np.degrees(np.arctan2(to[0], to[2])) - ANGLE[k] if np.hypot(to[0], to[2]) > 0.3 else hips_yaw
    curl, lift, stir, phase = (*np.asarray(ch.v('tails', (0.0, 0.0, 0.0, 0.0)), float), 0.0, 0.0, 0.0, 0.0)[:4]
    own = np.asarray(ch.v(f'tail{k}', (0.0, 0.0)), float)
    curl, lift = curl + own[0], lift + (own[1] if len(own) > 1 else 0.0)
    up = to[1] - STAND
    out = [*arch]
    at, bearing = to.copy(), ANGLE[k] + turn
    for i in range(LOWER):
        t = (i + 1) / LOWER
        bearing += curl_side(k) * (TAIL[1] * (0.35 if i == 0 else 1.0) + curl * t) + stir * 9.0 * t * sin(phase + 1.3 * k + 1.1 * i)
        nxt = at + way(bearing) * TAIL[0]
        nxt[1] = TAIL_Y[i] + up * (1.0 - t) ** 2 + lift * t * t + stir * 0.05 * t * (1.0 + sin(phase + 2.1 * k + i))
        d = nxt - at
        at = at + d / np.linalg.norm(d) * TAIL[0]
        out.append(at.copy())
    return np.array(out)


def maw_line(k, root, chest_q, chest_at, chest_rest, ch, away=()):
    """Neck `k`'s joints this frame (above): its rest line carried by the chest, writhing, sent where its channel says."""
    rest = joints(maw(k))
    at = np.array([chest_at + qrot(chest_q, p - chest_rest) for p in rest])
    n = len(rest) - 1
    t = np.linspace(0.0, 1.0, n + 1)
    size, phase, lift = (*np.asarray(ch.v('maws', (0.0, 0.0, 0.0)), float), 0.0, 0.0, 0.0)[:3]
    own = (*np.asarray(ch.v(f'sway{k}', (0.0, 0.0, 0.0)), float), 0.0, 0.0, 0.0)[:3]
    size, phase, lift = size + own[0], phase + own[1], lift + own[2]
    if size or lift:
        side = qrot(chest_q, np.array([1.0, 0.0, 0.0]))
        fore = qrot(chest_q, np.array([0.0, 0.0, 1.0]))
        w = t ** 1.4
        at = at + np.outer(w * size * np.sin(phase + 1.7 * k + 2.4 * t), side) + np.outer(w * size * 0.7 * np.cos(phase + 2.3 * k + 1.9 * t), fore)
        at[:, 1] += w * (lift + size * 0.5 * np.sin(2.0 * phase + 0.9 * k + 1.6 * t))
    lengths = np.linalg.norm(np.diff(rest, axis=0), axis=1)
    at[0] = root
    out = [root]
    for i in range(n):  # (each bone its own length again down the writhing line)
        d = at[i + 1] - at[i]
        out.append(out[-1] + d / max(np.linalg.norm(d), 1e-9) * lengths[i])
    out = np.array(out)
    r = np.asarray(ch.v(f'maw{k}', (0.0, 0.0, 0.0, 0.0)), float)
    w = min(float(r[3]), 1.0) if len(r) > 3 else 0.0
    out = followed(out, lengths, root, out[-1] + (r[:3] - out[-1]) * w) if w > 0.0 else out
    give = float(np.ravel(ch.v('give', (1.0,)))[0])  # (`give` 0: a neck gives way to nothing; her death, where each falls and lies as it will)
    return _clear(k, out, lengths, chest_q, away, w, give) if away and give > 0.0 else out


NECK_GIRTH = 0.4  # a neck's half thickness, as it keeps clear of her arms and her head
HEAD_GIRTH = 0.72  # and its head's
GIVE = 0.4  # metres from touching at which a neck begins to give way


FIRST = (3, 3, 1, 1)  # the first joint of each neck that gives way: the upper pair's first bones lie between her shoulders and her
# head, which are over their roots whatever she does; the lower pair's come out where her elbows are drawn back
CARRY = 0.6  # how much of a bone's swing out of an arm's way the rest of the neck is carried round by (the rest it bends back)


def _clear(k, line, lengths, chest_q, away, sent=0.0, give=1.0):
    """A neck's joints moved clear of her arms and her head (`away`: capsules, each two ends and a half thickness), from its root
    out: a joint nearer one than they may lie is pushed straight out of it, softly from `GIVE` before they touch (so a neck gives
    way to an arm coming by and closes behind it), its bone kept its length, and what lies beyond it is swung round with it
    (`CARRY`: the whole neck leans out of the way, it does not kink); one caught deep within goes up and back over the arm rather
    than under, so it never flicks from one side to the other. A neck sent somewhere (`sent` of the way) still goes there: its
    far half gives way only as far as it is not sent, and its head is brought back to where it was sent."""
    over = qrot(chest_q, np.array([0.35 * MAW_SIDE[k], 0.6, -0.7]))
    n = len(line) - 1
    out = [np.asarray(line[0], float)]
    reach = np.concatenate([[0.0], np.cumsum(lengths)])
    swung = IDENT
    for i in range(1, n + 1):
        lain = line[i] - line[i - 1]
        d = qrot(swung, lain)
        p = out[-1] + d
        girth = HEAD_GIRTH if i >= n - 1 else NECK_GIRTH
        much = give * (1.0 - sent * _ease((i / n - 0.3) / 0.5))
        pushed = False
        for a, b, r in away if i >= FIRST[k] else ():
            ab = b - a
            t = float(np.clip((p - a) @ ab / max(float(ab @ ab), 1e-9), 0.0, 1.0))
            c = a + ab * t
            off = p - c
            far = float(np.linalg.norm(off))
            need = r + girth
            if far >= need + GIVE:
                continue
            to = need if far <= need - GIVE else need + (far - need + GIVE) ** 2 / (4.0 * GIVE)  # (how far out it is carried)
            deep = max(0.0, 1.0 - far / (0.6 * need))
            way_ = off / need + over * deep
            # (a joint too near the neck's root to come clear of what lies over that root stays as it is: it cannot, and would thrash)
            can = _ease((_off(out[0], a, b) + reach[i] - need) / (0.5 * reach[i]))
            p = p + (c + way_ / max(float(np.linalg.norm(way_)), 1e-9) * to - p) * much * can
            pushed = pushed or can > 0.0
        if pushed:
            now = p - out[-1]
            now = now / max(float(np.linalg.norm(now)), 1e-9)
            turn = between(d / max(float(np.linalg.norm(d)), 1e-9), now)
            swung = qmul(_part(turn, CARRY), swung)
            p = out[-1] + now * lengths[i - 1]
        else:
            swung = _part(swung, 0.8)  # (and past the arm it comes back to its own line)
        out.append(p)
    out = np.array(out)
    if sent > 0.0 and give > 0.0:
        out = out + np.outer(np.clip((np.arange(n + 1) / n - 0.3) / 0.7, 0.0, 1.0) ** 2, (line[-1] - out[-1]) * sent)
    return out


def _off(p, a, b):
    """How far the point `p` lies from the line from `a` to `b`."""
    ab = b - a
    t = float(np.clip((p - a) @ ab / max(float(ab @ ab), 1e-9), 0.0, 1.0))
    return float(np.linalg.norm(p - a - ab * t))


def _part(q, w):
    """The turn `q`, `w` of the way from none."""
    q = np.asarray(q, float) * (1.0 if q[3] >= 0.0 else -1.0)
    out = IDENT + (q - IDENT) * w
    return out / np.linalg.norm(out)


def _lay(sk, names, rest, at, frames, rot, pos, world):
    """The bones `names` turned (and drawn out) to lie along the joints `at`: bone k's world turn the least from `frames[k]` (a frame
    given for it, or its parent's own) that points it down its line."""
    up = sk.names[sk.parent[sk.index(names[0])]]
    parent_q = world[up]
    for k, b in enumerate(names):
        rest_dir = rest[k + 1] - rest[k]
        size = float(np.linalg.norm(rest_dir))
        d = at[k + 1] - at[k]
        now = float(np.linalg.norm(d))
        g = frames.get(k, parent_q)
        q = qmul(between(qrot(g, rest_dir / size), d / max(now, 1e-9)), g)
        rot[b] = qmul(qinv(parent_q), q)
        if k + 1 < len(names):
            drawn = now / size - 1.0
            pos[names[k + 1]] = rest_dir * (drawn if abs(drawn) > 1e-4 else 0.0)
        parent_q = q


def stowed_now(ch, k):
    return float(np.asarray(ch.v(f'morph_stow{k}', (0.0,))).ravel()[0]) > 1e-4


def pose(sk, ch, rot, pos):
    """Every chain's bones laid along its line this frame; `rot` and `pos` (the kit's solve) are added to. A neck still put away (its
    `stow` morph at all) lies at rest on the chest."""
    wq, wp = sk.world(rot, pos)
    h, c = sk.index('hips'), sk.index('chest')
    hq, hp = wq[h], wp[h]
    yaw = _yaw_of(hq)
    lines = {}
    for k in range(STALKS):
        name = stalk(k)
        rest = joints(name)
        root = hp + qrot(hq, rest[0] - sk.head[h])
        at = stalk_line(k, root, hp, yaw, ch)
        lines[name] = at
        flat = at[UPPER + 1] - at[UPPER]
        turn = np.degrees(np.arctan2(flat[0], flat[2])) - np.degrees(np.arctan2(*(rest[UPPER + 1] - rest[UPPER])[[0, 2]]))
        _lay(sk, bones(name), rest, at, {0: hq, UPPER: euler(0.0, turn, 0.0)}, rot, pos, {'hips': hq})
    away = []  # what the necks keep clear of: each arm from the shoulder to the claws, and her head
    if 'armL' in sk.names:
        at = lambda b: wp[sk.index(b)]  # noqa: E731
        for side in 'LR':
            away += [(at('arm' + side), at('fore' + side), 0.4), (at('fore' + side), at('hand' + side), 0.34), (at('hand' + side), at('c2' + side), 0.45)]
        away.append((at('head'), at('head') + qrot(wq[sk.index('head')], np.array([0.0, 0.5, 0.9])), 0.8))
    for k in range(MAWS):
        name = maw(k)
        if stowed_now(ch, k):
            for b in bones(name):
                rot[b] = IDENT
            continue
        rest = joints(name)
        root = wp[c] + qrot(wq[c], rest[0] - sk.head[c])
        at = maw_line(k, root, wq[c], wp[c], sk.head[c], ch, away)
        lines[name] = at
        _lay(sk, bones(name), rest, at, {0: wq[c]}, rot, pos, {'chest': wq[c]})
    return rot, pos, lines


def lift_of(k, line, hips_q, hips_at, hips_rest):
    """How far tendril `k`'s arch has risen out from under her over its rest, in degrees about its root (what its skirt's flap is
    lifted by)."""
    rest = joints(stalk(k))
    a = rest[2] - rest[0]
    b = qrot(qinv(hips_q), line[2] - line[0])
    return float(np.degrees(np.arctan2(b[1], np.hypot(b[0], b[2])) - np.arctan2(a[1], np.hypot(a[0], a[2]))))


def stowed(k, p, bone_names, w, into=0.45):
    """Neck `k`'s morph: every point of it drawn to one point `into` metres within her from its root (nothing left to show)."""
    out = np.zeros_like(p)
    mine = (np.isin(bone_names, bones(maw(k))) & (np.asarray(w) > 0.0)).any(1)
    if mine.any():
        j = joints(maw(k))
        inward = np.array([-0.5 * np.sign(j[0][0]), -0.1, 1.0])
        out[mine] = (j[0] + inward / np.linalg.norm(inward) * into) - p[mine]
    return out
