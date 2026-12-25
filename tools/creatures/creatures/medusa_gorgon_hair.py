"""
The Gorgon's living hair ("Medusa's Coil": "Hanging down her back, it came well below her knees"; "tended to arrange itself in distinct
ropes or strands"; "Tough—like iron wires"; "the suggestion of numberless reptilian heads at the out-turned ends"; "one of its ends which
had knotted itself up like a sort of grotesque head"). Tripo made her body with the hair drawn tight to the skull; the ten ropes are made
here and hung from the back of her head on chains of their own: the two main braids, `braidL` and `braidR`, of six bones, each ending in
a knot like a blunt head (its anchors `knotL`, `knotR`), and eight long ropes `tress0`..`tress7` of four bones, each ending in a smaller
knot. Their rest lines fall behind her, clear of her back and her skirt, to below her knees.

How a rope is posed (`pose`, called by her module's `solve` after the kit's solver): it is not keyed bone by bone. Each frame its joints
are laid along a line, then each bone is turned to point from its joint to the next and lengthened to reach it (a bone's own offset, so
the skin between two joints draws out: the ropes whip out to 2.6 m in her blows, nearly twice their length at rest). The line is:

  hang      the rest line, carried by the head's place and turned with the way her face looks (not its nod or tilt, so the ropes hang
            plumb when she bows), and bent by the channels `hair` (back, spread, lift: all the ropes) and `rope_<name>` (its end moved,
            the rest of it after it, more toward the end);
  reach     `reach_<name>` (x, y, z, bx, by, bz, w): a curve from its root to a point in her own frame, bowed by (bx, by, bz) at its
            middle, `w` of the way from the hang; and `wave_<name>` (amount, phase, waves): a writhing across it.

`braidR`'s root is free (the sheet: it leaves her in `death` and crawls off alone). It hangs from the head like the others, so in every
clip it goes where her head goes; only the channel `free` (x, y, z, w) moves its root off the scalp, `w` of the way to that point in her
frame, by an offset of its first bone's own, worked out each frame from where her head is then. The game plays it as any bone's offset.

The mesh (`pieces`): each rope a tube of rings, each ring on the bone it lies along or shared by the two that meet at it, thick enough
to read at the game's distance, tapering, the end swollen into its knot.
"""

from __future__ import annotations

from math import cos, pi, sin

import numpy as np

from rig import between, euler, qinv, qmul, qrot

# The ropes at rest (the model's frame: her left +x, ahead +z, metres), each a line of points from its root on the scalp to its end,
# then laid out in bones of even length. Her head as grown: the back of the skull at z -0.09 (y 1.58..1.68), the nape at y 1.50, the
# shoulder blades out to z -0.12, her seat and the skirt behind it to z -0.15 (measured on the body: the ropes laid clear of them and
# of each other).
ROPES = {  # name: (bones, radius at the root, at the end, the knot's, the line through its points)
    'braidL': (8, 0.034, 0.028, 0.054, ((0.075, 1.625, -0.06), (0.15, 1.55, -0.12), (0.185, 1.4, -0.19), (0.185, 1.0, -0.23), (0.185, 0.6, -0.23), (0.18, 0.27, -0.22))),
    'tress0': (8, 0.023, 0.019, 0.033, ((0.05, 1.675, -0.08), (0.11, 1.47, -0.23), (0.12, 1.0, -0.31), (0.12, 0.36, -0.31))),
    'tress2': (8, 0.023, 0.019, 0.033, ((0.02, 1.705, -0.08), (0.05, 1.47, -0.26), (0.05, 1.0, -0.35), (0.05, 0.38, -0.35))),
    'tress4': (8, 0.023, 0.019, 0.033, ((0.035, 1.6, -0.085), (0.06, 1.45, -0.165), (0.09, 1.0, -0.205), (0.09, 0.4, -0.205))),
    'tress6': (8, 0.023, 0.019, 0.033, ((0.0, 1.64, -0.1), (0.0, 1.45, -0.19), (0.0, 1.0, -0.225), (0.0, 0.34, -0.225))),
}
_LEFT = dict(ROPES)
for _n, (_k, _r0, _r1, _kn, _line) in _LEFT.items():  # each rope's mirror on her right: braidR, and tress1, 3, 5, 7
    _m = {'braidL': 'braidR', 'tress0': 'tress1', 'tress2': 'tress3', 'tress4': 'tress5', 'tress6': 'tress7'}[_n]
    _line = tuple((-x, y, z) for x, y, z in _line)
    if _m == 'tress7':  # (the middle's second rope: from the crown, down behind the first, longer)
        _line = ((0.0, 1.715, -0.07), (0.0, 1.5, -0.32), (0.0, 1.0, -0.41), (0.0, 0.42, -0.41))
    ROPES[_m] = (_k, _r0, _r1, _kn, _line)
ROPES = {n: ROPES[n] for n in ('braidL', 'braidR', *[f'tress{k}' for k in range(8)])}
NAMES = list(ROPES)
BRAIDS, TRESSES = NAMES[:2], NAMES[2:]
SIDES = 6  # a rope's ring of points: the braids' (the tresses' one fewer)
FREE = 'braidR'
LEAN = 1.4  # how far back a rope's end is carried for each unit her chest leans forward (its up's share ahead)

# The ropes afloat (2026-12-11, the author: "the braids to appear suspended in mid-air, as if floating in water ... to mirror the 2D
# sprite"): each rope leaves her head on its own bearing and lies out from it through the air in one slow S (its way swinging to one
# side and back across the other, never more than about 45 degrees a bone: a rope of eight bones bent more sharply reads as a broken
# branch, not a snake), its plane turning a little as it goes (it writhes in the round) and its knotted end turned up like a raised
# head, as the sprite's ropes lie in S's out from her head. name: (degrees to her left of straight ahead, degrees up, its mean bend up
# (radians a metre; under nought it sinks), the S's bend (radians a metre at its sharpest), where along it the S begins (radians), the
# turn of its plane (radians a metre))
FLOAT = {  # (the braids at her sides, the tresses behind them round to her back, none before her face: the way ahead is the blows')
    'braidL': (90.0, 15.0, 0.0, -4.5, 0.2, 0.3),
    'tress0': (115.0, 42.0, 0.0, -4.5, 0.2, 0.0),
    'tress2': (135.0, 22.0, 0.0, -4.5, 0.2, 0.4),
    'tress4': (158.0, 0.0, 0.0, -4.5, 0.2, 0.4),
}
for _n, _m in (('braidL', 'braidR'), ('tress0', 'tress1'), ('tress2', 'tress3'), ('tress4', 'tress5')):
    _az, _el, _up, _s, _ph, _tw = FLOAT[_n]
    FLOAT[_m] = (-_az, _el, _up, -_s, _ph + 0.25, -_tw)  # (her right's mirrored, its S a little out of step)
FLOAT['tress6'] = (180.0, -5.0, 0.3, 4.5, 0.0, 0.6)  # (from the nape: straight back, sinking a little, then rising)
FLOAT['tress7'] = (190.0, 55.0, -0.8, 1.5, 0.5, 0.0)  # (from the crown: up and back in one long arch, nearly unbent: the crown is crowded)
HOOK = (0.14, 3.2)  # the knotted end turned up: over how much of the rope's end (share), how sharply (radians a metre)


def _resample(points, n):
    """n+1 points spaced evenly along the line through `points` (by its length)."""
    p = np.asarray(points, float)
    seg = np.linalg.norm(np.diff(p, axis=0), axis=1)
    at = np.concatenate([[0.0], np.cumsum(seg)])
    want = np.linspace(0.0, at[-1], n + 1)
    return np.array([np.interp(want, at, p[:, k]) for k in range(3)]).T


def joints(name):
    """A rope's joints at rest: its root, then each bone's end."""
    n, _, _, _, line = ROPES[name]
    return _resample(line, n)


def bones(name):
    return [f'{name}{k}' for k in range(1, ROPES[name][0] + 1)]


ALL = [b for r in NAMES for b in bones(r)]


def add(sk):
    """The ropes' bones, each hanging from the one above it, the first from the head; no two ropes share skin (each is its own tube)."""
    for r in NAMES:
        j = joints(r)
        parent = 'head'
        for k, b in enumerate(bones(r)):
            sk.bone(b, parent, j[k], j[k + 1])
            parent = b


def _yaw(q):
    """The way a turn faces across the ground: a turn about the vertical only."""
    f = qrot(q, np.array([0.0, 0.0, 1.0]))
    return euler(0.0, np.degrees(np.arctan2(f[0], f[2])), 0.0)


def _bezier(a, c, b, n):
    t = np.linspace(0.0, 1.0, 4 * n + 1)[:, None]
    return (1 - t) ** 2 * a + 2 * (1 - t) * t * c + t * t * b


def _rot(axis, ang):
    a = axis / max(np.linalg.norm(axis), 1e-12)
    k = np.array([[0.0, -a[2], a[1]], [a[2], 0.0, -a[0]], [-a[1], a[0], 0.0]])
    return np.eye(3) + np.sin(ang) * k + (1 - np.cos(ang)) * (k @ k)


_FLOATED = {}


def afloat(name, phase=0.0):
    """`floated`, kept (it is asked for on every frame of every clip)."""
    key = (name, round(float(phase), 4))
    if key not in _FLOATED:
        _FLOATED[key] = floated(name, phase)
    return _FLOATED[key]


def floated(name, phase=0.0):
    """The rope afloat: its joints from its root (at nought) in her frame, each bone its own length, along a line that leaves the head on
    its bearing (`FLOAT`), bends up (or sinks) as it goes, swings in one slow S, its plane turning as it goes (`phase` moves
    the S along it: the water's drift), and turns its knotted end up."""
    az, el, up, bend, ph, twist = FLOAT[name]
    a, e = np.radians(az), np.radians(el)
    t0 = np.array([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)])
    across = np.cross(t0, [0.0, 0.0, 1.0])  # (the S swings square to the rope and to the eye before her)
    if np.linalg.norm(across) < 0.25:
        across = np.cross(t0, [1.0, 0.0, 0.0])
    across /= np.linalg.norm(across)
    lift = np.array([0.0, 1.0, 0.0]) - t0 * t0[1]
    lift = lift / np.linalg.norm(lift) if np.linalg.norm(lift) > 0.2 else np.array([0.0, 0.0, -1.0])
    frame = np.stack([t0, across, np.cross(t0, across)], 1)  # (the rope's own frame, carried along it)
    lift_local = frame.T @ lift
    s_axis = np.array([0.0, 0.0, 1.0])  # (about the frame's third: its way turned toward `across`)
    u_axis = np.cross([1.0, 0.0, 0.0], lift_local)
    n = ROPES[name][0]
    whole = length(name)
    steps = n * 24
    ds = whole / steps
    p = np.zeros(3)
    out = [p.copy()]
    for k in range(steps):
        s = (k + 0.5) * ds
        hook = HOOK[1] * float(np.clip((s / whole - (1.0 - HOOK[0])) / HOOK[0], 0.0, 1.0))
        frame = frame @ _rot(s_axis, bend * np.cos(2 * pi * s / whole + ph + phase) * ds) @ _rot(u_axis, (up + hook) * ds) @ _rot(np.array([1.0, 0.0, 0.0]), twist * ds)
        p = p + frame[:, 0] * ds
        if (k + 1) % 24 == 0:
            out.append(p.copy())
    return np.array(out)


def hang(name, root, turn, ch, lean=0.0, line=None):
    """The rope's joints hanging from `root` (where its root is now), the rest line turned `turn` (the face's way across the ground),
    carried back off her body as far as she leans forward (`lean`: metres at the end); or, given `line` (its joints from its root in her
    frame: afloat), that line, carried and bent the same."""
    j = joints(name)
    n = len(j) - 1
    src = (j - j[0]) if line is None else line
    t = np.linspace(0.0, 1.0, n + 1)[:, None]
    back, spread, lift = ch.v('hair')
    back = back + lean
    side = np.sign(j[-1][0]) if abs(j[-1][0]) > 0.01 else 0.0
    own = ch.v('rope_' + name)
    off = np.zeros((n + 1, 3))
    off += t * np.array([spread * side, 0.0, -back])
    off += t * t * np.array([0.0, lift, -0.5 * lift])
    off += t ** 1.5 * own
    bent = np.array([qrot(turn, p) for p in (src + off)])
    out = [root]
    for k in range(n):  # (bent, never drawn in: each bone keeps its length)
        d = bent[k + 1] - bent[k]
        out.append(out[-1] + d / max(np.linalg.norm(d), 1e-9) * np.linalg.norm(j[k + 1] - j[k]))
    return np.array(out)


def length(name):
    """The rope's length at rest."""
    return float(np.linalg.norm(np.diff(joints(name), axis=0), axis=1).sum())


def _span(line):
    return float(np.linalg.norm(np.diff(line, axis=0), axis=1).sum())


def _fabrik(guess, lengths, rounds=12):
    """The chain through `guess` (its root and end fixed) with each link its length, bent as the guess bends (FABRIK)."""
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


def _across(name, chord):
    """The way across a rope sent along `chord` that it writhes and coils in: out to its own side of her (behind her, the middle
    ropes), square to the chord, so it holds steady however the rope swings (level and square to the chord only where the two meet)."""
    side = np.sign(joints(name)[-1][0])
    out = np.array([side, 0.0, 0.0]) if side else np.array([0.0, 0.0, -1.0])
    c = chord / max(np.linalg.norm(chord), 1e-9)
    v = out - c * (out @ c)
    m = np.linalg.norm(v)
    if m < 0.3:  # (sent out along its own side: it writhes level across the way, which side of it taken from her side, never a guess)
        up = np.cross(c, [0.0, 1.0, 0.0])
        if np.linalg.norm(up) > 1e-6:
            up = up / np.linalg.norm(up) * (1.0 if up @ np.cross(out, [0.0, 1.0, 0.0]) >= 0.0 else -1.0)
        v = v + up * (0.3 - m) / 0.3
    return v / max(np.linalg.norm(v), 1e-9)


def reach(name, root, ch):
    """The rope's joints from `root` to its `reach_` point, along a curve bowed by (bx, by, bz) at its middle and writhing (`wave_`),
    its bones drawn out evenly along it; and how far toward it (0: none). Sent nearer its root than its own length, the rope keeps its
    length and rears in a loop the way it is bowed (unbowed, it coils in an S across the way): never crushed into itself."""
    r = ch.v('reach_' + name, (0.0,) * 7)
    w = float(r[6]) if len(r) > 6 else 0.0
    n = ROPES[name][0]
    if w <= 0.0:
        return None, 0.0
    to, bow = np.asarray(r[:3], float), np.asarray(r[3:6], float)
    u = np.linspace(0.0, 1.0, n + 1)[:, None]
    guess = (1 - u) ** 2 * root + 2 * (1 - u) * u * ((root + to) / 2 + bow) + u * u * to
    across = _across(name, to - root)
    wave = ch.v('wave_' + name, (0.0, 0.0, 0.0))
    if wave[0]:
        guess = guess + across * wave[0] * np.sin(pi * u) * np.sin(2 * pi * wave[2] * u + wave[1])
    whole = length(name)
    short = whole ** 2 - _span(guess) ** 2
    if short > 0.0:  # (the loop it rears in: arched further the way it is bowed, or else coiled in an S across the way)
        c = (to - root) / max(np.linalg.norm(to - root), 1e-9)
        arch = bow - c * (bow @ c)
        m = np.linalg.norm(arch)
        k = min(1.0, m / 0.08)
        guess = guess + arch / max(m, 1e-9) * k * 0.45 * np.sqrt(short) * np.sin(pi * u)
        guess = guess + across * (1.0 - k) * 0.3 * np.sqrt(short) * np.sin(pi * u) * np.sin(2 * pi * u)
    link = max(whole, _span(guess)) / n
    return _fabrik(guess, np.full(n, link)), w


def _turned(a, b, w):
    """The unit way `a` turned `w` of the way toward `b` (the shorter way round; straight opposite, over the top)."""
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
    """Two lines of joints from one root, `w` of the way from `a` to `b`: the whole rope swung about its root from the one's way to the
    other's, and each bone, within that, turned and drawn out toward the other's; so a rope swings up through the air from its hang to
    where it is sent, all of it one way round, never folding through its root."""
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
        back = _spin(axis, -ang, db / max(lb, 1e-9))  # (the other's bone, the whole swing taken out)
        d = _spin(axis, ang * w, _turned(da / max(la, 1e-9), back, w))
        out.append(out[-1] + d * (la + (lb - la) * w))
    return np.array(out), np.array([*(np.sin(ang * w / 2) * axis), np.cos(ang * w / 2)])


def pose(sk, ch, rot, pos):
    """Each rope's bones turned (and lengthened) to lie along its line this frame: `rot` and `pos` (the kit's solve) are added to."""
    wq, wp = sk.world(rot, pos)
    h = sk.index('head')
    hq, hp = wq[h], wp[h]
    turn = _yaw(hq)
    trunk = _yaw(wq[sk.index('chest')])  # (afloat, the ropes keep the way her trunk faces: the head's little turns do not swing them)
    up = qrot(qinv(turn), qrot(wq[sk.index('chest')], np.array([0.0, 1.0, 0.0])))
    lean = LEAN * max(0.0, float(up[2]))  # (her trunk leant forward: the ropes hang back off it, never through it)
    free = ch.v('free', (0.0, 0.0, 0.0, 0.0))
    for name in NAMES:
        rest = joints(name)
        root = hp + qrot(hq, rest[0] - sk.head[h])
        if name == FREE and free[3] > 0.0:
            moved = root + (np.asarray(free[:3], float) - root) * free[3]
            pos[name + '1'] = qrot(qinv(hq), moved - hp) - sk.offset(sk.index(name + '1'))
            root = moved
        at = hang(name, root, turn, ch, lean)
        drift = ch.v('float', (0.0, 0.0, 0.0))  # (afloat: how far, and where the water's drift has moved its S)
        if drift[0] > 0.0:
            up = hang(name, root, trunk, ch, lean, afloat(name, drift[1]))
            at = up if drift[0] >= 1.0 else blended(at, up, float(drift[0]))[0]
        hung = at
        swing = np.array([0.0, 0.0, 0.0, 1.0])
        line, w = reach(name, root, ch)
        if line is not None:
            at, swing = blended(at, line, min(w, 1.0))
        # each bone's turn. The first: as it hangs (or floats), swung with the whole rope, then turned the rest of the way to its own
        # line (so its turn is never a half-turn's guess, which would twist the rope over from one frame to the next). Each after it:
        # carried by the one above it and bent the little way to its own line (the bend between two bones of a rope is never near a
        # half-turn, so no twist is guessed down it)
        parent_q = hq
        names = bones(name)
        for k, b in enumerate(names):
            rest_dir = rest[k + 1] - rest[k]
            length = float(np.linalg.norm(rest_dir))
            d = at[k + 1] - at[k]
            now = float(np.linalg.norm(d))
            if k == 0:
                h_dir = hung[1] - hung[0]
                g = qmul(swing, qmul(between(qrot(hq, rest_dir / length), h_dir / np.linalg.norm(h_dir)), hq))
            else:
                g = parent_q
            q = qmul(between(qrot(g, rest_dir / length), d / max(now, 1e-9)), g)
            rot[b] = qmul(qinv(parent_q), q)
            if k + 1 < len(names):  # (drawn out by its own offset; none where it keeps its length, so the game's sway still moves it)
                drawn = now / length - 1.0
                pos[names[k + 1]] = (rest[k + 1] - rest[k]) * (drawn if abs(drawn) > 1e-4 else 0.0)
            parent_q = q
    return rot, pos


def world_points(sk, rot, pos, name):
    """The rope's joints as posed (for keying a blow: where its knot is)."""
    wq, wp = sk.world(rot, pos)
    out = [wp[sk.index(b)] for b in bones(name)]
    last = bones(name)[-1]
    i = sk.index(last)
    out.append(wp[i] + qrot(wq[i], sk.tail[last] - sk.head[i]))
    return np.array(out)


# --- the mesh ---

def _radius(name, t):
    """The rope's girth `t` of the way down: tapering, then swelling into its knot over the last eighth, a blunt end."""
    _, r0, r1, knot, _ = ROPES[name]
    r = (r0 + (r1 - r0) * t) * (0.6 + 0.4 * min(1.0, t / 0.08))  # (narrow where it leaves the scalp)
    swell = np.sin(np.clip((t - 0.86) / 0.14, 0.0, 1.0) * pi * 0.85)
    return r + (knot - r) * swell


def _rings(name):
    """Where the rope's rings are (its share of the way down), and the bones each rides: a ring at a joint shared by the two bones that
    meet there, one between on its own bone, more in the knot."""
    n = ROPES[name][0]
    out = []
    for k in range(n):
        out.append((k / n, k))
        out.append(((k + 0.5) / n, k))
    for t in (0.94, 1.0):
        out.append((t, n - 1))
    return out


def piece(name):
    """One rope's tube: points, triangles (outward), and each point's bone or two bones (build.py `extras`)."""
    j = joints(name)
    n = ROPES[name][0]
    names = bones(name)
    sides = SIDES if name in BRAIDS else SIDES - 1
    rings = _rings(name)
    pts, owner, blend = [], [], []
    total = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(j, axis=0), axis=1))])
    for t, k in rings:
        s = t * total[-1]
        c = np.array([np.interp(s, total, j[:, a]) for a in range(3)])
        d = j[min(k + 1, n)] - j[k]
        d /= np.linalg.norm(d)
        u = np.cross(d, [1.0, 0.0, 0.0])
        if np.linalg.norm(u) < 0.2:
            u = np.cross(d, [0.0, 0.0, 1.0])
        u /= np.linalg.norm(u)
        v = np.cross(d, u)
        r = _radius(name, t)
        flat = 1.0 if t < 0.88 else 0.78  # (the knot a little flattened: a blunt head, not a ball)
        at_joint = abs(t * n - round(t * n)) < 1e-6 and 0 < round(t * n) < n
        for a in range(sides):
            ang = 2 * pi * a / sides + (0.35 * t * 12 if name in BRAIDS else 0.0)  # (the braid's twist, for the paint's strands)
            pts.append(c + r * (cos(ang) * u + flat * sin(ang) * v))
            if t == 0.0:
                owner.append('head')
                blend.append((('head', 0.6), (names[0], 0.4)))
            elif at_joint:
                owner.append(names[k])
                blend.append(((names[k - 1], 0.5), (names[k], 0.5)))
            else:
                owner.append(names[k])
                blend.append(((names[k], 1.0),))
    tip = len(pts)
    end = j[-1] + (j[-1] - j[-2]) / np.linalg.norm(j[-1] - j[-2]) * ROPES[name][3] * 0.5
    pts.append(end)
    owner.append(names[-1])
    blend.append(((names[-1], 1.0),))
    tris = []
    for q in range(len(rings) - 1):
        a0, b0 = q * sides, (q + 1) * sides
        for a in range(sides):
            a1 = (a + 1) % sides
            tris += [(a0 + a, b0 + a, b0 + a1), (a0 + a, b0 + a1, a0 + a1)]
    last = (len(rings) - 1) * sides
    for a in range(sides):
        tris.append((last + a, tip, last + (a + 1) % sides))
    pts, tris = np.array(pts), np.array(tris)
    axis = j
    out = []
    for t in tris:  # each face turned away from the rope's own line
        c = pts[t].mean(0)
        near = axis[np.argmin(np.linalg.norm(axis - c, axis=1))]
        nrm = np.cross(pts[t[1]] - pts[t[0]], pts[t[2]] - pts[t[0]])
        out.append(t if nrm @ (c - near) >= 0.0 else t[::-1])
    return {'points': pts, 'tris': np.array(out), 'bones': owner, 'blend': [b if len(b) == 2 else () for b in blend]}


def pieces():
    return [piece(r) for r in NAMES]


TRIS = sum(len(piece(r)['tris']) for r in NAMES)  # of every level's


def capsules(sk):
    """A capsule about each rope bone, its girth the rope's there (the game's parts: the ropes are struck where they lie and strike)."""
    out = []
    for r in NAMES:
        j = joints(r)
        n = ROPES[r][0]
        for k, b in enumerate(bones(r)):
            rad = max(_radius(r, (k + 0.5) / n), _radius(r, min(1.0, (k + 1) / n)) if k == n - 1 else 0.0)
            out.append((b, j[k], j[k + 1], rad))
    return out
