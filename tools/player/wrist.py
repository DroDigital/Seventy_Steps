"""The right arm about a held weapon (grip.py): where the wrist goes so the weapon is where a key put it, and which way the elbow swings so the forearm need not wring.

A clip's key names the weapon: its point (`reach`, `grip`), its line (`blade`) and its edge (`toward`). Before grip.py the weapon's frame was the hand's, so a key's point was the
wrist's; now the weapon sits in the fist, so the wrist is put back from the key's point by the grip's own offset and the blade passes where the key meant (`seat`).
The hand's turn is the weapon's (Fh @ ROT.T) whatever the elbow does, so the elbow is free to swing about the line from shoulder to wrist (the shoulder's own turn), and the
weapon may roll about its own line, the hand with it: a two-edged blade or a round stick (EDGES) shows the same either way round, a single edge pays to leave the edge its key
names. `plan` chooses both for every frame of a clip at once, as near the key's as keeps the forearm's turn from a handshake (pronation or supination) within TWIST and the
wrist's bend within BEND, changing smoothly from frame to frame (a shortest path through the frames), so the arm never turns about on a frame of its own, and the clip's first
and last frames, his carried pose, are as keyed.
"""
import numpy as np

import grip as G
from frame import look_frame

TWIST = 55.0  # degrees of the forearm's own turn from a handshake (palm to the body, thumb up) taken where the key has the elbow
BEND = 50.0  # degrees the hand leaves the forearm's line (flexed, extended or to a side) taken there
SWING = 0.03  # the cost of each degree of the elbow's swing squared, against a degree past either squared: 30 degrees of swing weigh as five past
ROLL = 0.04  # the cost of each degree squared a single edge is rolled from the edge its key names
EDGES = {'cane': 2, 'rapier': 2}  # weapons that show the same rolled half about (the sword-cane's stick and its diamond blade, the rapier); the rest have one edge
MOST, STEP = 120.0, 6.0  # degrees the elbow may swing from the key's at the most, and between the swings weighed
TURNS = 15.0  # degrees between the rolls weighed, all the way round
PACE = (0.25, 0.15)  # the cost of each degree squared the swing and the roll change from one frame to the next
FAST = (18.0, 30.0)  # degrees either may change in one frame at the most
LEAD, FASTER = 3000.0, (1.0, 4.0)  # what a cut led by the back of its blade costs, and the speeds (m/s, at the weapon's middle, across its line) from which it counts and counts in full
ABOVE = 0.06  # metres the elbow may rise over the shoulder before it is a fault (a fencer's high line is, a man's swing is not)


def seat(W, H):
    """The wrist for a weapon whose own origin a key puts at `W`, the hand turned `H` (world)."""
    return np.asarray(W, float) - H @ G.GRIP[:3, 3]


def turn(e, f, H):
    """(twist, bend) in degrees of the hand `H` on a forearm along `f` below an upper arm along `e`: the forearm's frame is solve.py's (its +x the elbow's hinge, +z the way it bends)."""
    side = f - e * np.dot(f, e)
    if np.dot(side, side) < 1e-10:
        return 0.0, 0.0
    a = np.arccos(np.clip(np.dot(e, f), -1.0, 1.0))
    c, s = np.cos(-a), np.sin(-a)
    Ew = look_frame(e, side) @ np.array([[1.0, 0, 0], [0, c, -s], [0, s, c]])
    L = Ew.T @ H
    w = np.sqrt(max(0.0, 1.0 + L[0, 0] + L[1, 1] + L[2, 2])) / 2
    y = (L[0, 2] - L[2, 0]) / (4 * w) if w > 1e-6 else 1.0
    tw = np.degrees(2 * np.arctan2(y, w))
    return float((tw + 180.0) % 360.0 - 180.0), float(np.degrees(np.arccos(np.clip(L[1, 1], -1.0, 1.0))))


def _about(k, deg):
    """Rotations about the unit axis `k` by each of `deg` degrees: (n, 3, 3)."""
    K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]])
    r = np.radians(np.asarray(deg, float))[:, None, None]
    return np.eye(3) + np.sin(r) * K + (1 - np.cos(r)) * (K @ K)


def costs(S, P, H, keyed, l1, l2, sws, rolls, edges=1, cut=None):
    """What the arm's pose costs for each swing in `sws` and each roll in `rolls` (degrees), as an array [swing, roll]: the forearm's turn and the wrist's bend past a man's, the
    swing, the roll from the key's edge, the elbow raised over the key's, and an edge that does not lead the blade's `cut` (the way it moves across its line, as long as its
    weight: LEAD) (module notes)."""
    S, P, keyed = (np.asarray(v, float) for v in (S, P, keyed))
    Hr = _about((H @ G.ROT)[:, 1], rolls) @ H  # [r, 3, 3]
    W = P[None, :] - Hr @ G.GRIP[:3, 3]  # [r, 3]
    d = W - S
    dist = np.linalg.norm(d, axis=1)
    u = d / np.maximum(dist, 1e-9)[:, None]
    n0 = keyed[None, :] - u * (u @ keyed)[:, None]
    n0 = n0 / np.maximum(np.linalg.norm(n0, axis=1), 1e-9)[:, None]
    m0 = np.cross(u, n0)
    reach = np.clip(dist, abs(l1 - l2) + 1e-3, l1 + l2 - 1e-6)
    a = np.arccos(np.clip((l1 * l1 + reach * reach - l2 * l2) / (2 * l1 * reach), -1.0, 1.0))  # [r]
    sw = np.radians(np.asarray(sws, float))[:, None, None]  # [s, 1, 1]
    n = n0[None] * np.cos(sw) + m0[None] * np.sin(sw)  # [s, r, 3]
    E = S + l1 * (np.cos(a)[None, :, None] * u[None] + np.sin(a)[None, :, None] * n)
    W2 = S + u * reach[:, None]
    e = (E - S) / l1
    f = W2[None] - E
    f = f / np.maximum(np.linalg.norm(f, axis=2), 1e-9)[..., None]
    side = f - e * (f * e).sum(2)[..., None]
    bz = side / np.maximum(np.linalg.norm(side, axis=2), 1e-9)[..., None]
    by = -e
    bx = np.cross(by, bz)
    ang = np.arccos(np.clip((e * f).sum(2), -1.0, 1.0))[..., None]  # the elbow's bend: its frame turned by rx(-ang)
    ey, ez = by * np.cos(ang) - bz * np.sin(ang), by * np.sin(ang) + bz * np.cos(ang)
    Ew = np.stack([bx, ey, ez], axis=3)  # [s, r, 3, 3]
    L = np.swapaxes(Ew, 2, 3) @ Hr[None]
    tw = np.degrees(2 * np.arctan2(L[..., 0, 2] - L[..., 2, 0], 1 + L[..., 0, 0] + L[..., 1, 1] + L[..., 2, 2]))
    tw = (tw + 180.0) % 360.0 - 180.0
    bend = np.degrees(np.arccos(np.clip(L[..., 1, 1], -1.0, 1.0)))
    rise0 = np.maximum(0.0, S[1] + l1 * (np.cos(a) * u[:, 1] + np.sin(a) * n0[:, 1]) - S[1] - ABOVE)
    rise = np.maximum(0.0, np.maximum(0.0, E[..., 1] - S[1] - ABOVE) - rise0[None]) * 100.0
    rd = np.abs(np.asarray(rolls, float))  # from the edge the key names, or from either of a two-edged blade's
    rd = np.minimum(rd, 360.0 - rd) if edges == 1 else np.minimum(rd, 180.0 - rd)
    return (np.maximum(0.0, np.abs(tw) - TWIST) ** 2 + np.maximum(0.0, bend - BEND) ** 2 + SWING * np.degrees(sw[..., 0]) ** 2 + 4.0 * rise ** 2
            + ROLL * rd[None, :] ** 2 + (0.0 if cut is None else _lead(Hr, cut, edges)[None, :]))


def _lead(Hr, cut, edges):
    lead = (Hr @ G.ROT)[:, :, 2] @ cut  # the edge on the cut, times the cut's weight
    w = np.linalg.norm(cut)
    return LEAD * (w - lead) / 2 if edges == 1 else LEAD * (w - np.abs(lead)) / 2


def _cuts(arms, mid=0.35):
    """Each frame's cut: the way the weapon's middle (`mid` metres down its line from its origin) moves across its line, a unit vector scaled by how fast it moves (FASTER)."""
    pts = [np.asarray(a[1], float) - (a[2] @ G.ROT)[:, 1] * mid for a in arms]
    out = []
    for i, a in enumerate(arms):
        v = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]) * 60.0 / max(1, min(i + 1, len(pts) - 1) - max(i - 1, 0))
        b = (a[2] @ G.ROT)[:, 1]
        v = v - b * np.dot(v, b)
        sp = float(np.linalg.norm(v))
        out.append(v / sp * float(np.clip((sp - FASTER[0]) / (FASTER[1] - FASTER[0]), 0.0, 1.0)) if sp > 1e-6 else np.zeros(3))
    return out


def _spun(hands):
    """How far each frame's keyed edge has turned about the blade, in degrees, carried on from the first frame (a reference edge moved with the blade from frame to frame): a key's
    edge that swaps sides as its blade passes its `toward` (solve.py `edge_of`) turns half about here, which the roll may undo."""
    out, ref, last = [], None, 0.0
    for H in hands:
        Fw = H @ G.ROT
        b, e = Fw[:, 1], Fw[:, 2]
        ref = e if ref is None else ref - b * np.dot(ref, b)
        ref = ref / max(np.linalg.norm(ref), 1e-9)
        a = np.degrees(np.arctan2(np.dot(np.cross(ref, e), b), np.dot(ref, e)))
        last += (a - last + 180.0) % 360.0 - 180.0
        out.append(last)
    return out


def plan(arms, l1, l2, edges=1):
    """The elbow's swing and the weapon's roll for each frame of a clip: `arms` is each frame's (shoulder, key's point, hand's turn, keyed pole), or None where the arm holds no
    weapon by a key; a run of such frames is solved as one, the path through them that costs least in all (module notes). -> (swing, roll) in degrees, or None, per frame."""
    out = [None] * len(arms)
    sws = np.arange(-MOST, MOST + 1e-6, STEP)
    rolls = np.arange(-180.0, 180.0 - 1e-6, TURNS)
    ds = np.abs(sws[:, None] - sws[None, :])[:, None, :, None]
    keep = PACE[0] * ds ** 2 + np.where(ds > FAST[0], np.inf, 0.0)

    def pace(turned):  # [to, from]: the roll measured as the edge truly turns, the key's own edge having turned `turned` degrees about the blade since the frame before
        dr = np.abs((rolls[:, None] - rolls[None, :] + turned + 180.0) % 360.0 - 180.0)[None, :, None, :]
        return (keep + PACE[1] * dr ** 2 + np.where(dr > FAST[1], np.inf, 0.0)).reshape(len(sws) * len(rolls), -1)

    pin = np.full(len(sws) * len(rolls), np.inf)
    pin[int(np.argmin(np.abs(sws))) * len(rolls) + int(np.argmin(np.abs(rolls)))] = 0.0  # the first and last frames as keyed: his carried pose
    f = 0
    while f < len(arms):
        if arms[f] is None:
            f += 1
            continue
        g = f
        while g < len(arms) and arms[g] is not None:
            g += 1
        cuts = _cuts([arms[i] for i in range(f, g)])
        here = np.array([costs(*arms[i], l1, l2, sws, rolls, edges, cuts[i - f]).ravel() + (pin if i in (0, len(arms) - 1) else 0.0) for i in range(f, g)])
        spun = _spun([arms[i][2] for i in range(f, g)])
        total, back = here[0].copy(), []
        for i in range(1, g - f):
            step = total[None, :] + pace(spun[i] - spun[i - 1])
            back.append(np.argmin(step, axis=1))
            total = step[np.arange(step.shape[0]), back[-1]] + here[i]
        k = int(np.argmin(total))
        path = [k]
        for b in reversed(back):
            k = int(b[k])
            path.append(k)
        for i, k in enumerate(reversed(path)):
            out[f + i] = (float(sws[k // len(rolls)]), float(rolls[k % len(rolls)]))
        f = g
    return out


def hold(S, P, H, keyed, l1, l2, swivel=None, roll=None):
    """The arm about a weapon whose origin a key puts at `P`, the hand turned `H` to hold it as the key has it, the elbow swung `swivel` degrees from `keyed` and the weapon
    rolled `roll` about its line (`plan`; none: the key's own). -> (the hand's turn, the wrist, the pole, what `plan` weighs of this frame)."""
    S, P, keyed = (np.asarray(v, float) for v in (S, P, keyed))
    Hr = _about((H @ G.ROT)[:, 1], [float(roll or 0.0)])[0] @ H
    W = seat(P, Hr)
    u = W - S
    u = u / max(np.linalg.norm(u), 1e-9)
    n0 = keyed - u * np.dot(keyed, u)
    n0 = n0 / np.linalg.norm(n0) if np.dot(n0, n0) > 1e-10 else np.cross(u, [1.0, 0.0, 0.0])
    r = np.radians(float(swivel or 0.0))
    return Hr, W, n0 * np.cos(r) + np.cross(u, n0) * np.sin(r), (S, P, H, keyed)
