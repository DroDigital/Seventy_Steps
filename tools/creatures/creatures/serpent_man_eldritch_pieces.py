"""
What the eldritch serpent man's drawn skin has not (docs/creature_models/serpent_man.md, "Its eldritch form"): the hanging end of the cloth at his waist, which
on the body as generated lay fused on the thighs that were cut away, lifted off as a sheet of its own on three bones that swing; and the forked tongue, the
standing body's (serpent_man_tongue.py) laid in this one's mouth. The sheet keeps the cloth's own folds: each of its points stands where the front of the
generated cloth stood, or, where the tail is now the thicker, just before the tail. His left is +x, he faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import serpent_man_eldritch_body as made_by
from serpent_man_eldritch_body import at
from serpent_man_tongue import _strand

LEFT = np.array([(1.245, 0.120), (1.17, 0.128), (1.02, 0.112), (0.930, 0.088), (0.86, 0.030), (0.770, -0.026)])  # its edges on the body as generated: (up, to its left)
RIGHT = np.array([(1.245, -0.170), (1.17, -0.165), (1.09, -0.122), (1.02, -0.103), (0.87, -0.104), (0.770, -0.044)])
ACROSS, DOWN = 8, 9  # its spans
THICK = 0.010
FLOOR = 0.015  # how near the ground the sheet's middle comes
CLOTH = ('cloth0', 'cloth1', 'cloth2')
CLEAR = 0.017  # how far before the tail's skin it hangs, metres

MOUTH_BACK, FORK = np.array([0.0, 2.092, 0.700]), np.array([0.0, 2.062, 0.785])  # the tongue in the shut mouth: its root, where it parts
TINES = (np.array([0.012, 2.056, 0.812]), np.array([-0.012, 2.056, 0.812]))
TONGUE_BONE = (tuple(at(MOUTH_BACK)), tuple(at(FORK)))
TONGUE_WAY = (FORK - MOUTH_BACK) / np.linalg.norm(FORK - MOUTH_BACK)
_FRONT = []


def _front():
    """The front of the generated cloth: its points, by where they lie across and up."""
    if not _FRONT:
        from scipy.spatial import cKDTree
        P, T = made_by.made().welded()
        c = P[T].mean(1)
        on = (np.abs(c[:, 0] + 0.02) < 0.24) & (c[:, 1] > 0.73) & (c[:, 1] < 1.30) & (c[:, 2] > 0.40)
        c, t = c[on], T[on]
        n = np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]])
        c = c[n[:, 2] > 0.25 * np.linalg.norm(n, axis=1)]
        cell = np.floor(c[:, :2] / 0.006).astype(int)
        cell -= cell.min(0)
        ahead = np.full(cell.max(0) + 3, -np.inf)
        np.maximum.at(ahead, (cell[:, 0] + 1, cell[:, 1] + 1), c[:, 2])
        from scipy.ndimage import maximum_filter
        c = c[c[:, 2] > maximum_filter(ahead, 3)[cell[:, 0] + 1, cell[:, 1] + 1] - 0.012]  # (the outermost of what lies one behind another)
        _FRONT.append((cKDTree(c[:, :2]), c))
    return _FRONT[0]


def _depth(x, y):
    """How far ahead the front of the cloth stands at a place across and up."""
    tree, c = _front()
    near = tree.query_ball_point([x, y], 0.012)
    if not near:
        near = [int(tree.query([x, y])[1])]
    return float(np.percentile(c[near][:, 2], 85))


def _before_tail(p):
    """`p` (on him) brought before the tail's skin where it would lie in it."""
    if len(_FRONT) < 2:
        from scipy.spatial import cKDTree
        t = made_by.tail()[0]
        t = t[(t[:, 1] > 0.3) & (t[:, 2] > 0.0)]
        _FRONT.append((cKDTree(t[:, :2]), t[:, 2]))
    tree, ahead = _FRONT[1]
    near = tree.query_ball_point(p[:2], 0.022)
    return np.array([p[0], p[1], max([p[2]] + [float(ahead[near].max()) + CLEAR] * bool(near))])


def _sheet():
    """The cloth's front, row by row from the wrap down: (DOWN + 1, ACROSS + 1, 3), as he stands; and where each came from on the generated body."""
    rows, came = [], []
    for i in range(DOWN + 1):
        t = i / DOWN
        row, src = [], []
        for j in range(ACROSS + 1):
            u = j / ACROSS
            left = [np.interp(t, np.linspace(0, 1, len(LEFT)), LEFT[:, a]) for a in (0, 1)]
            right = [np.interp(t, np.linspace(0, 1, len(RIGHT)), RIGHT[:, a]) for a in (0, 1)]
            y, x = right[0] + (left[0] - right[0]) * u, right[1] + (left[1] - right[1]) * u
            q = np.array([x, y, _depth(x, y)])
            src.append(q)
            row.append(_before_tail(at(q)))
        rows.append(row)
        came.append(src)
    out = np.array(rows)
    for _ in range(1):  # (one pass over the depth: a fold keeps, a stray thigh's point does not)
        z = out[:, :, 2].copy()
        z[:, 1:-1] = 0.25 * out[:, :-2, 2] + 0.5 * out[:, 1:-1, 2] + 0.25 * out[:, 2:, 2]
        out[:, :, 2] = z
    out[0, :, 2] -= 0.022  # (its top tucked under the wrap)
    return out, np.array(came)


SHEET, CAME = _sheet()
_MIDDLE = SHEET[:, ACROSS // 2]
_KNOTS = [_MIDDLE[0], _MIDDLE[DOWN // 3], _MIDDLE[2 * DOWN // 3], _MIDDLE[-1]]
CLOTH_BONES = [(tuple(a), tuple(b)) for a, b in zip(_KNOTS, _KNOTS[1:])]


def _cloth():
    """The sheet on both its sides, its rim closed, each point held by the two of its bones it lies between."""
    row = ACROSS + 1
    front = SHEET.reshape(-1, 3)
    dx, dy = np.gradient(SHEET, axis=1), np.gradient(SHEET, axis=0)
    n = np.cross(dx, -dy).reshape(-1, 3)
    n /= np.linalg.norm(n, axis=1, keepdims=True)
    n *= np.sign(n[:, 2:3])
    pts = np.concatenate([front, front - n * THICK])
    count = len(front)
    tris = []
    for i in range(DOWN):
        for j in range(ACROSS):
            a, b, c, d = i * row + j, i * row + j + 1, (i + 1) * row + j + 1, (i + 1) * row + j
            tris += [(a, d, c), (a, c, b), (count + a, count + c, count + d), (count + a, count + b, count + c)]
    rim = [j for j in range(row)] + [i * row + ACROSS for i in range(1, DOWN + 1)] + [DOWN * row + j for j in range(ACROSS - 1, -1, -1)] + [i * row for i in range(DOWN - 1, 0, -1)]
    for a, b in zip(rim, rim[1:] + rim[:1]):
        tris += [(a, b, count + b), (a, count + b, count + a)]
    names, blend = ('hips', *CLOTH), []
    for i in range(DOWN + 1):
        t = 3.0 * i / DOWN + 0.5 if i else 0.0
        lo = min(int(t), 2)
        share = min(t - lo, 1.0)
        blend += [[(names[lo], 1.0 - share), (names[lo + 1], share)]] * row
    blend = blend + blend
    return {'points': pts, 'tris': np.array(tris), 'bones': [max(b, key=lambda v: v[1])[0] for b in blend], 'blend': blend}


def _under(p, line, share):
    """How high what lies under a place is: the ground, or the back of the coil (its `line`, `share` of the way along the tail)."""
    wide = made_by.girth(share) * 1.09 + THICK
    off = np.hypot(line[:, 0] - p[0], line[:, 2] - p[2])
    on = off < wide
    return max([FLOOR] + list(line[on, 1] + np.sqrt(wide[on] ** 2 - off[on] ** 2)))


def hung(sk, rot, pos, whole, share):
    """The cloth's bones turned in `rot` so that it hangs down before the tail as it is laid now (its line `whole`, `share` of the way along it), and
    where the tail leans forward, on its plates. The game's swing (CHAINS) goes on top of it."""
    from rig import between, qinv, qmul, qrot, slerp
    q, p = np.array([0.0, 0.0, 0.0, 1.0]), np.zeros(3)
    for name in ('root', 'hips'):
        p = p + qrot(q, sk.offset(sk.index(name)) + pos.get(name, 0.0))
        q = qmul(q, rot.get(name, np.array([0.0, 0.0, 0.0, 1.0])))
    ahead = qrot(q, np.array([0.0, 0.0, 1.0]))
    under = float(np.clip((-ahead[1] - 0.86) / 0.11, 0.0, 1.0))  # (fallen on his face, it is caught flat between him and the ground)
    ahead = ahead * [1.0, 0.0, 1.0]
    ahead /= np.linalg.norm(ahead)
    beside = np.array([ahead[2], 0.0, -ahead[0]])
    k = share < 0.42
    skin = whole[k] + ahead * (made_by.girth(share[k]) * 1.09 + CLEAR + THICK)[:, None]
    head, held = p + qrot(q, sk.offset(sk.index(CLOTH[0]))), q
    for name in CLOTH:
        bone = sk.tail[name] - sk.head[sk.index(name)]
        long = np.linalg.norm(bone)
        tip = head - [0.0, long, 0.0]
        for _ in range(4):
            i = int(np.argmin(np.abs(skin[:, 1] - tip[1])))
            short = float((skin[i] - tip) @ ahead)
            if short <= 0.0:
                break
            tip = tip + ahead * short
            tip = head + (tip - head) * long / np.linalg.norm(tip - head)
        for _ in range(3):  # (it lies on the ground, or on the coil where that comes round before him, and not in it)
            floor = max(_under(tip + beside * w, whole[~k], share[~k]) for w in (-0.06, 0.0, 0.06))
            if tip[1] >= floor:
                break
            out = (tip - head) * [1.0, 0.0, 1.0] + ahead * 1e-3
            down = np.clip(head[1] - floor, -0.3 * long, long)
            tip = head + out / np.linalg.norm(out) * np.sqrt(long ** 2 - down ** 2) - [0.0, down, 0.0]
        want = qmul(between(qrot(q, bone), tip - head), q)
        want = slerp(want, held, under)
        tip = head + qrot(want, bone)
        rot[name] = qmul(qinv(held), want)
        held, head = want, tip


def on_cloth(p):
    """Which places lie on the hanging sheet (its top row rides the hips, as the wrap does)."""
    from scipy.spatial import cKDTree
    fine = [SHEET[:-1, :-1] * (1 - a) * (1 - b) + SHEET[1:, :-1] * a * (1 - b) + SHEET[:-1, 1:] * (1 - a) * b + SHEET[1:, 1:] * a * b
            for a in np.linspace(0, 1, 6) for b in np.linspace(0, 1, 6)]
    fine = np.concatenate([f.reshape(-1, 3) for f in fine])
    fine = np.concatenate([fine, fine - [0.0, 0.0, THICK]])
    return cKDTree(fine).query(p)[0] < 0.0045


def came_from(p):
    """Where on the generated cloth's front each place on the sheet came from (it kept its place across and up)."""
    tree, c = _front()
    return c[tree.query(made_by.back(p)[:, :2])[1]]


def _tongue():
    root, fork, tines = at(MOUTH_BACK), at(FORK), [at(t) for t in TINES]
    d = (fork - root) / np.linalg.norm(fork - root)
    pieces = [_strand(root, fork + d * 0.008, 0.010, 0.0032)] + [_strand(fork, t, 0.005, 0.0024) for t in tines]
    return [{'points': p, 'tris': t, 'bones': ['tongue'] * len(p)} for p, t in pieces]


TRIS = 4 * ACROSS * DOWN + 4 * (ACROSS + DOWN) + 48


def made():
    return [_cloth(), *_tongue()]
