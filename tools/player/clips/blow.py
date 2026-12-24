"""What the blows share: a performance timed to a move and set between two stances, on boots that stand where they are put (motion/take.py)."""
import numpy as np
from motion import maths as M
from motion.take import Take, Played, Source, through, stride
from clips import stance


def perform(m, name, keys, weapon=None, **kw):
    """The source clip `name`, made on the spot, at each of the move's frames through `keys` [(frame, the source's own frame)]."""
    return Take.perform(name, through(keys, m.frames), still=True, weapon=weapon or m.weapon, **kw)


def pose_of(played, frame):
    """How a clip stands at one of its frames, its root brought back to where he starts: what the blow that follows it begins from."""
    t = played.take.at([frame])
    r = played.path[int(frame)]
    return t.slide(-r)


def between(m, t, start, finish, enter, leave, feet, path=None):
    """The performance `t` (its hips over his root) carried along the move's path, come into from `start` over the frames `enter` and left for `finish` over `leave`; `feet`: for each boot a dict of
    `steps` [(lift, land, x, z, yaw[, height[, pitch]])] in the clip's world, a step to 'home' (lift, land, 'home') being to where it stands in `finish`, and what else Take.steps takes."""
    path = stride(m) if path is None else path
    n, f = m.frames, np.arange(m.frames + 1)
    t = t.copy().slide(path)
    s = start.at(np.zeros(n + 1))
    e = finish.at(np.zeros(n + 1)).slide(path[-1])
    t = Take.mix(s, t, M.ramp(f, *enter))
    t = Take.mix(t, e, M.ramp(f, *leave))
    return walked(t, start, finish, feet, path[-1][2])


def walked(t, start, finish, feet, far):
    """The boots of a blow keyed from where they stand in `start`: `feet` as in `between`, 'home' being where they stand in `finish`, carried `far` metres on."""
    b0, b1 = start.boots(), finish.boots()
    for side in 'RL':
        o = dict(feet.get(side, {}))
        moves = []
        for mv in o.pop('steps', []):
            if len(mv) > 2 and isinstance(mv[2], str):
                x, z, yaw = b1[side][1]
                mv = (mv[0], mv[1], x, z + far, yaw + o.get('round', 0), *mv[3:])
            moves.append(mv)
        o.pop('round', None)
        t.steps(side, b0[side][1], moves, **o)
    return t


def keyed(m, start, keys, finish, leave, feet, lag=None):
    """A blow keyed outright: from `start` through the poses `keys` [(frame, take)], the last held till he leaves it for `finish` over the frames `leave`; `feet` as in `between`. The poses are in the
    clip's world, so what the move carries him is in them."""
    n = m.frames
    t = Take.keyed(n, [(0, start), *keys, (n, keys[-1][1])], lag)
    far = stride(m)[-1]
    t = Take.mix(t, finish.at(np.zeros(n + 1)).slide(far), M.ramp(np.arange(n + 1), *leave))
    return walked(t, start, finish, feet, far[2])


def wheeled(m, start, keys, turn, go, finish, leave, feet, lag=None):
    """A blow with a whole turn in it: `keys` as in `keyed`, but each pose as if he stood at the middle of the floor and faced ahead; then he is turned by the curve `turn` [(frame, degrees to
    his left)] and carried by `go` [(frame, (x, z))]. (A turn past the half cannot be had from the poses alone: they do not say which way round.)"""
    n = m.frames
    c = start.hips[0] * [1, 0, 1]
    t = Take.keyed(n, [(0, start.copy().slide(-c)), *keys, (n, keys[-1][1])], lag)
    t.face(t.curve(turn)[:, 0], (0, 0))
    over = t.curve([(0, (c[0], c[2])), *go])
    t.slide(np.stack([over[:, 0], 0 * over[:, 0], over[:, 1]], -1))
    far = stride(m)[-1]
    t = Take.mix(t, finish.at(np.zeros(n + 1)).slide(far), M.ramp(np.arange(n + 1), *leave))
    return walked(t, start, finish, feet, far[2])


def swung(az, el, tilt=0.0, way=1):
    """(blade, edge) of a blow that goes round from his right to his left (`way` 1; -1 the other way) as it points (az, el): its edge leads, `tilt` degrees up or down."""
    return (az, el), (az - 90 * way, tilt)


def before_him(base, hips, B, T, C, H, at, blade, tilt=0.0, way=1, pole=None, edge=None, L=None):
    """A key pose whose hands are reckoned from the way his ribs face, not the way he is going: the right wrist `at` (metres to the left of his breastbone's line, up from the floor, ahead of
    his hips) and the blade (degrees to the right of it, elevation), its edge as in `swung` or, a thrust's, toward `edge`; `L`: (the left wrist's place[, its elbow's way[, what it holds]])
    the same way. So the arms keep to the body that swings them."""
    y = np.radians(C[1])
    place = lambda v: (hips[0] + v[2] * np.sin(y) + v[0] * np.cos(y), v[1], hips[2] + v[2] * np.cos(y) - v[0] * np.sin(y))
    b, e = swung(blade[0] - C[1], blade[1], tilt, way)
    if edge is not None:
        e = (edge[0] - C[1], edge[1])
    way_out = lambda v: (v[2] * np.sin(y) + v[0] * np.cos(y), v[1], v[2] * np.cos(y) - v[0] * np.sin(y))
    if L is not None:
        L = (place(L[0]), way_out(L[1] if len(L) > 1 else (0.7, -0.7, 0.0)), *([(L[2][0] - C[1], L[2][1])] if len(L) > 2 else []))
    return stance.pose(base, hips, B, T, C, H, R=(place(at), b, e, pole and way_out(pole)), L=L)


def settle(t, k, feet):
    """From frame `k` on the boots' footwork is keyed (`Take.steps`) from where the performance has them standing at `k`: `feet`: {side: dict of `steps` and the rest}."""
    at = t.at([k]).boots()
    late = t.copy()
    for side in 'RL':
        o = dict(feet.get(side, {}))
        late.steps(side, at[side][0], o.pop('steps', []), **o)
    return Take.mix(t, late, 0.0, legs=M.ramp(t.t, k - 1, k + 5))


def own_steps(t, spans):
    """The performance's own footwork, each boot held where it stands over its `spans` {side: [(first, last)]}."""
    for side in 'RL':
        t.plant(side, spans.get(side))
    return t
