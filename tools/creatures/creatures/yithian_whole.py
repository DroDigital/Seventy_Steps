"""
The Yithian put together of the pieces Tripo AI made (docs/creature_models/yithian.md, the remodel of 2026-12-24): its cone, widened to the
foot of the tale's, and the ringed tube laid four times out of its top, drawn again as one skin; and on it, each a shell of its own, the
globe with its three eyes, two nippers (each a great jaw and the toothed one that shuts on it, cut from one claw), the weapon clamped on the
right limb, four trumpets, four flowers and eight feelers. What is laid more than once has one place on the page (shelled.py).
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import yithian_rig as rig
from laying import faces_out, on, relief, turned
from pieces import Pieces, brought, drawn, grid, smooth
from shelled import Shell

MADE = Pieces('yithian', 'yithian')
TRIS = {'skin': 4700, 'globe': 1200, 'jawA': 470, 'jawB': 330, 'weapon': 520, 'trumpet': 310, 'flower': 270, 'feeler': 72}
VOXEL = 0.013  # metres: the grid the skin is drawn on
JOIN = 0.085  # and how widely a limb runs into the cone

# how far out the cone's wall stands, by its height (a share of CONE_H), and how far out it stood as generated (one unit high)
WALL = ((0.0, 0.90), (0.05, 0.775), (0.10, 0.69), (0.20, 0.595), (0.40, 0.485), (0.60, 0.395), (0.80, 0.315), (0.90, 0.265), (1.0, 0.12))
MADE_WALL = ((0.0, 0.353), (0.05, 0.306), (0.10, 0.272), (0.15, 0.262), (0.20, 0.258), (0.30, 0.261), (0.40, 0.259), (0.50, 0.248), (0.60, 0.233),
             (0.70, 0.217), (0.80, 0.178), (0.85, 0.155), (0.90, 0.123), (0.95, 0.073), (1.0, 0.03))
TUBES = {'armL': (0.04, 1.0), 'armR': (0.10, 1.0), 'neck': (0.98, -1.0), 'horn': (0.74, -1.0)}  # where along the made tube each limb begins, and which way it runs


def cone_place(q):
    """The cone as generated (its front made toward +x), turned to face ahead and drawn to the tale's shape, its relief kept as deep as it was."""
    q = np.asarray(q, float)
    u = q[:, 1]
    own, wall = np.interp(u, *np.array(MADE_WALL).T), np.interp(u, *np.array(WALL).T)
    r = np.hypot(q[:, 0], q[:, 2])
    near = np.maximum(r, 1e-6)
    top = smooth(0.74, 0.86, u)
    out = (1.0 - top) * np.maximum(wall + (r - own) * rig.CONE_H, r / own * wall * 0.5) + top * r / own * wall
    inside = smooth(0.0, 0.7 * own, r)
    out = r / own * wall * (1.0 - inside) + out * inside
    k = out / near
    return np.stack([-q[:, 2] * k, u * rig.CONE_H, q[:, 0] * k], 1)


def tube_place(name, q):
    """The ringed tube as generated (it stands along y), laid along a limb: places, and which of it lies on the limb."""
    line, (a, b) = rig.LINES[name], rig.THICK[name]
    start, way = TUBES[name]
    q = np.asarray(q, float)
    k = 0.5 * (a + b) / 0.0725  # metres to the tube's own height
    s = (q[:, 1] - start) * way * k / line.length
    u = np.clip(s, 0.0, 1.0)
    f = line.frame(u)
    girth = (a + (b - a) * u) / 0.0725
    p = line.at(u) + f[:, 0] * (q[:, 0] * girth)[:, None] + f[:, 2] * (q[:, 2] * way * girth)[:, None]
    p = p + f[:, 1] * ((s - u) * line.length)[:, None]
    return p, (s > -0.02) & (s < 1.0 + 0.10 / line.length), u


# -- the skin: the cone and its four limbs in one ------------------------------------------------------------------------------------------------


def _cone_field(points, far):
    """How far each place is from the cone (nought and under: in it): its wall by its relief, its fringed foot by the made surface itself."""
    import mesh_ops
    import tripo_field
    Q = MADE.piece('cone')[0]
    p = cone_place(Q)
    side = Q[:, 1] > 0.02
    r = np.hypot(p[:, 0], p[:, 2])
    table = relief(np.arctan2(p[side, 0], p[side, 2]), p[side, 1] / rig.CONE_H, r[side], (200, 200), (1.3, 1.6))
    y, d = points[:, 1], np.hypot(points[:, 0], points[:, 2])
    wall = 0.93 * (d - on(table, np.arctan2(points[:, 0], points[:, 2]), np.clip(y / rig.CONE_H, 0.0, 1.0)))
    wall = np.maximum(wall, y - rig.CONE_H + 0.03)
    out = np.minimum(wall, far)
    low = np.flatnonzero((y < 0.40) & (d < 1.35))
    P, T, _ = MADE.closed('cone', 0.007)
    P = cone_place(P)
    T = faces_out(P, T)
    foot = tripo_field.signed(P, mesh_ops.normals(P, T), points[low], far=far)
    deep = (d[low] < 0.86 * (wall[low] * -1.0 / 0.93 + d[low]))  # (well within the wall there is nothing but itself)
    foot = np.where(deep, -far, foot)
    t = smooth(0.18, 0.36, y[low])
    out[low] = foot * (1.0 - t) + np.clip(wall[low], -far, far) * t
    return out


def _tube_table():
    Q = MADE.piece('limb3')[0]
    keep = (Q[:, 1] > 0.004) & (Q[:, 1] < 0.996)
    Q = Q[keep]
    return relief(np.arctan2(Q[:, 0], Q[:, 2]), Q[:, 1], np.hypot(Q[:, 0], Q[:, 2]), (420, 48), (1.6, 1.2)) / 0.0725


def _tube_field(name, points, far, table):
    """How far each place is from a limb, its rings and all."""
    line, (a, b) = rig.LINES[name], rig.THICK[name]
    start, way = TUBES[name]
    k = 0.5 * (a + b) / 0.0725
    out = np.full(len(points), far, np.float32)
    near = np.flatnonzero(((points > line.P.min(0) - 0.32) & (points < line.P.max(0) + 0.32)).all(1))
    q = points[near]
    u, d = line.along(q)
    f = line.frame(u)
    step = np.einsum('nk,nk->n', q - line.at(u), f[:, 1])
    u = np.clip(u + step / line.length, 0.0, 1.0)
    off = q - line.at(u)
    d = np.linalg.norm(off, axis=1)
    turn = np.arctan2(np.einsum('nk,nk->n', off, f[:, 0]), way * np.einsum('nk,nk->n', off, f[:, 2]))
    ring = on(table, turn, np.clip(start + way * u * line.length / k, 0.0, 1.0))
    out[near] = np.minimum(d - (a + (b - a) * u) * ring, far)
    return out


def _skin():
    """The union, drawn on a grid: points, triangles, and what it was made from."""
    def make():
        lo, hi = np.array([-1.30, -0.03, -1.30]), np.array([1.30, 2.56, 1.30])
        lo, n, points = grid(lo, hi, VOXEL)
        far = 0.14
        field = _cone_field(points, far)
        table = _tube_table()
        for name in rig.THICK:
            f = _tube_field(name, points, far, table)
            h = np.clip(0.5 + 0.5 * (field - f) / JOIN, 0.0, 1.0)
            field = field * (1 - h) + f * h - JOIN * h * (1 - h)
        P, T = drawn(field, lo, n, VOXEL)
        return {'P': P, 'T': T}
    key = (VOXEL, JOIN, WALL, MADE_WALL, TUBES, rig.CONE_H, rig.ARM, rig.NECK, rig.HORN, rig.THICK, 'v7')
    d = MADE.kept('skin', key, make)
    return d['P'], np.asarray(d['T'], int), key


def _limbs_large(P):
    """The skin as its collapse is to see it: the limbs drawn thicker than they are, and the fringe longer, so that each keeps its shape."""
    out = P.copy()
    for name in rig.THICK:
        line, (a, b) = rig.LINES[name], rig.THICK[name]
        u, d = line.along(P)
        on = smooth(1.35, 1.0, d / (a + (b - a) * u)) * smooth(0.12, 0.34, u)
        out += (P - line.at(u)) * (0.75 * on)[:, None]
    r = np.hypot(P[:, 0], P[:, 2])
    fringe = smooth(0.14, 0.03, P[:, 1]) * smooth(0.75, 0.95, r)
    out[:, 1] += P[:, 1] * 0.9 * fringe
    return out


def _inside(points, normals, tube=None):
    """Which generated points lie buried in another part of the skin."""
    buried = np.zeros(len(points), bool)
    for n, line in rig.LINES.items():
        if n in (tube, 'cone'):
            continue
        u, d = line.along(points)
        a, b = rig.THICK[n]
        buried |= (d < 0.80 * (a + (b - a) * u)) & (u > 0.001) & (u < 0.999)
    if tube is not None:  # (a limb's root, in the cone)
        r, y = np.hypot(points[:, 0], points[:, 2]), points[:, 1] / rig.CONE_H
        buried |= (y < 0.97) & (r < 0.86 * np.interp(y, *np.array(WALL).T))
    return buried


def _cone_shares(p):
    """The cone's bones by height, and the fringe of its foot by where it is round it."""
    y, r = p[:, 1], np.hypot(p[:, 0], p[:, 2])
    line = rig.LINES['cone']
    out = line.shares(y / line.length)
    low = smooth(0.34, 0.06, y) * smooth(0.42, 0.80, r)
    out = {b: v * (1.0 - low) for b, v in out.items()}
    a = (np.degrees(np.arctan2(p[:, 0], p[:, 2])) / 45.0) % 8.0
    for k, n in enumerate(rig.SKIRTS):
        out[n] = np.maximum(0.0, 1.0 - np.abs((a - k + 4.0) % 8.0 - 4.0)) * low
    return out


@lru_cache(maxsize=1)
def _skin_cloud():
    """The generated points of the skin where they were laid: (points, normals, colours, places as generated), what they are of, and their shares."""
    out, what, shares = [], [], {}
    Q, N, C = MADE.seen('cone', 90000)
    p = cone_place(Q)
    e = 1e-3
    n = turned(cone_place, Q, N, e)
    keep = ~_inside(p, n)
    out.append((p[keep], n[keep], C[keep], Q[keep]))
    what.append(np.zeros(keep.sum(), int))
    got = [_cone_shares(p[keep])]
    for k, name in enumerate(rig.THICK):
        Q, N, C = MADE.seen('limb3', 60000)
        p, on, u = tube_place(name, Q)
        n = turned(lambda q, name=name: tube_place(name, q)[0], Q, N, e)
        keep = on & (np.abs(N[:, 1]) < 0.97) & ~_inside(p, n, name)
        out.append((p[keep], n[keep], C[keep], Q[keep]))
        what.append(np.full(keep.sum(), k + 1))
        s = rig.LINES[name].shares(u[keep])
        root = smooth(0.16, 0.0, u[keep])  # (its first length goes with the cone's top)
        s = {b: v * (1.0 - root) for b, v in s.items()}
        s['apex'] = root
        got.append(s)
    sizes = [len(o[0]) for o in out]
    at = np.cumsum([0] + sizes)
    for k, s in enumerate(got):
        for b, v in s.items():
            shares.setdefault(b, np.zeros(at[-1]))[at[k]:at[k + 1]] += v
    return tuple(np.concatenate([o[j] for o in out]) for j in range(4)), np.concatenate(what), shares


# -- the nippers -----------------------------------------------------------------------------------------------------------------------------------

MIDDLE = np.array([(-0.32, 0.16), (-0.14, 0.21), (-0.06, 0.25), (0.02, 0.272), (0.18, 0.275), (0.26, 0.255), (0.34, 0.228), (0.42, 0.193), (0.50, 0.152), (0.58, 0.115)])


def jaw_part(q):
    """Which of a claw's points are the great jaw and its knuckle, and which the toothed jaw: how far inside each (over nought: in it)."""
    x, y, z = np.asarray(q, float).T
    side = np.minimum(np.minimum(np.abs(z) - 0.105, 0.690 - y), x + 0.27)
    under = np.minimum(0.655 - y, x + 0.215)
    a = np.minimum(-np.maximum(side, under), y - 0.50)
    b = np.minimum(np.minimum(z - 0.125, 0.665 - y), (x + 0.26) * 0.85 - (y - 0.64) * 0.52 - 0.012)
    return a, b


def jaw_place(q):
    """The toothed jaw brought from beside the claw to under the great one, its teeth turned up to meet it."""
    q = np.asarray(q, float).copy()
    q[:, 2] -= np.interp(q[:, 0], *MIDDLE.T)
    turn = np.radians(-24.0) * smooth(-0.10, 0.10, q[:, 0])
    y = q[:, 1] - 0.40
    c, s = np.cos(turn), np.sin(turn)
    q[:, 1], q[:, 2] = 0.40 + c * y - s * q[:, 2], s * y + c * q[:, 2]
    return q


def _jaws():
    def make():
        import tripo_field
        P, _, N = MADE.closed('claw', 0.0075)
        lo, n, points = grid(P.min(0) - 0.03, P.max(0) + 0.03, 0.0085)
        f = tripo_field.filled(tripo_field.signed(P, N, points, far=0.08), n, 0.08)
        out = {}
        for name, part in zip('AB', jaw_part(points)):
            P1, T1 = drawn(np.maximum(f, -part), lo, n, 0.0085)
            if name == 'B':
                P1 = jaw_place(P1)
                T1 = faces_out(P1, T1)
            tip = smooth(0.15, 0.50, P1[:, 0])
            out[f'P{name}'], out[f'T{name}'] = brought(P1, T1, TRIS['jaw' + name], [(np.array([0.45, 0.55, 0.0]), 1.5, tip)])
        return out
    d = MADE.kept('jaws', (TRIS['jawA'], TRIS['jawB'], MIDDLE.tolist(), 'v4'), make)
    return {k: (d['P' + k], np.asarray(d['T' + k], int)) for k in 'AB'}


# -- all of it --------------------------------------------------------------------------------------------------------------------------------------


EYES = np.array([(-0.300, 0.525, 0.335), (-0.010, 0.560, 0.405), (0.275, 0.515, 0.335)])  # the three, as generated, and how far each stands round
EYE = 0.100


def _brow(P):
    """How much of the globe's warts is eased out of its shape (they are in its page): none of the three eyes, nor of what is about them."""
    near = np.min([np.linalg.norm(P - e, axis=1) for e in EYES], 0)
    return smooth(1.25 * EYE, 1.9 * EYE, near)


def _petals():
    """A flower with its petals a little thicker than they were made: they are few triangles, and must stay whole."""
    import tripo_field
    P, _, N = MADE.closed('flower', 0.016)
    lo, n, points = grid(P.min(0) - 0.06, P.max(0) + 0.06, 0.020)
    P, T = drawn(tripo_field.filled(tripo_field.signed(P, N, points, far=0.09), n, 0.09) - 0.012, lo, n, 0.020)
    return tripo_field.closed(P, T, 0.022)[:2]


STALK = np.array([(-1.15, -0.76, 0.11), (-0.95, -0.58, 0.13), (-0.82, -0.41, 0.18), (-0.68, -0.28, 0.23), (-0.53, -0.19, 0.27), (-0.40, -0.12, 0.29), (-0.26, -0.07, 0.30), (-0.12, -0.03, 0.32)])


def _stalk_large(P):
    """The flower as its collapse is to see it: its stalk drawn thick, or three sides of it would be all that was left."""
    mid = np.stack([np.interp(P[:, 2], STALK[:, 0], STALK[:, 1]), np.interp(P[:, 2], STALK[:, 0], STALK[:, 2]), P[:, 2]], 1)
    return P + (P - mid) * (2.4 * smooth(-0.10, -0.35, P[:, 2]))[:, None]


def _laid():
    """Each piece's mesh, one for all its copies, as generated."""
    P, T, key = _skin()

    def make():
        out = {}
        import gug_reduce
        import mesh_ops
        p, t = mesh_ops.decimate(P, T, 60000)
        out['skinP'], out['skinT'] = gug_reduce.collapsed(p, t, TRIS['skin'], seen=_limbs_large(p))
        p, t, _ = MADE.closed('head2', 0.012)
        p = gug_reduce.eased(p, t, _brow(p), 5)
        out['globeP'], out['globeT'] = brought(p, t, TRIS['globe'], [(np.array([0.0, 0.53, 0.0]), 1.35, smooth(-0.10, 0.30, p[:, 2]))])
        p, t, _ = MADE.closed('weapon', 0.010)
        out['weaponP'], out['weaponT'] = brought(p, t, TRIS['weapon'])
        p, t, _ = MADE.closed('trumpet', 0.014)
        out['trumpetP'], out['trumpetT'] = brought(p, t, TRIS['trumpet'], [(np.array([0.0, 0.5, 0.5]), 1.3, smooth(0.30, 0.50, p[:, 2]))])
        p, t = _petals()
        out['flowerP'], out['flowerT'] = gug_reduce.collapsed(p, t, TRIS['flower'], seen=_stalk_large(p))
        p, t, _ = MADE.closed('feeler', 0.060)
        out['feelerP'], out['feelerT'] = brought(p, t, TRIS['feeler'])
        return out
    d = MADE.kept('laid', (TRIS, key, 'v11'), make)
    return {n: (d[n + 'P'], np.asarray(d[n + 'T'], int)) for n in ('skin', 'globe', 'weapon', 'trumpet', 'flower', 'feeler')}


def globe_place(q):
    return rig.HEAD + (np.asarray(q, float) - [0.0, rig.CHIN, 0.0]) * rig.HEAD_SIZE


def feeler_place(k, q):
    """The feeler as generated (its thick root toward +z), laid down one of the eight lines."""
    line = rig.FEELER_LINES[k]
    q = np.asarray(q, float)
    u = np.clip((3.70 - q[:, 2]) / 7.40, 0.0, 1.0)
    mid = np.stack([np.interp(q[:, 2], [-3.5, -2.3, -1.05, 0.2, 1.4, 2.7, 3.7], v) for v in ([0.13, -0.07, -0.11, -0.05, 0.04, 0.08, 0.03], [0.52, 0.52, 0.54, 0.55, 0.43, 0.46, 0.45])], 1)
    own = np.interp(q[:, 2], [-3.7, -2.9, -2.3, 3.0, 3.7], [0.20, 0.24, 0.34, 0.42, 0.42])
    a, b = rig.FEELER_THICK
    g = ((a + (b - a) * u) / own)[:, None]
    f = line.frame(u)
    off = (q[:, :2] - mid) * g
    return line.at(u) + f[:, 0] * off[:, :1] + f[:, 2] * off[:, 1:], u


def _cloud(name, place, most=30000):
    Q, N, C = MADE.seen(name, most)
    return place(Q), turned(place, Q, N, 1e-3), C, Q


def _flower_shares(k, q):
    t = smooth(-0.62, -0.28, q[:, 2])
    return {f'flower{k}': 1.0 - t, f'bloom{k}': t}


def _trumpet_shares(k, q):
    t = smooth(-0.22, 0.30, q[:, 2])
    return {f'trumpet{k}': 1.0 - t, f'bell{k}': t}


FLOOR = 0.05  # metres: the least of the foot, spread evenly between the ground and this


@lru_cache(maxsize=1)
def shells():
    laid, out = _laid(), []
    cloud, _, shares = _skin_cloud()
    p, t = laid['skin']
    p = p.copy()
    p[:, 1] = np.where(p[:, 1] < FLOOR, np.interp(p[:, 1], [p[:, 1].min(), FLOOR], [0.0, FLOOR]), p[:, 1])  # (it stands on the ground, not in it)
    out.append(Shell('skin', p, t, cloud, shares, far=(0.42, 0.17)))
    p, t = laid['globe']
    out.append(Shell('globe', globe_place(p), t, _cloud('head2', globe_place, 60000), {'headGlobe': 1.0}, far=(0.46, 0.19)))
    jaws = _jaws()
    Q, N, C = MADE.seen('claw', 160000)
    a, b = jaw_part(Q)
    own = {'A': a > -0.004, 'B': b > -0.004}
    for s in 'LR':
        for j in 'AB':
            p, t = jaws[j]
            turn = (lambda q: q) if j == 'A' else jaw_place

            def there(q, s=s, turn=turn):
                return rig.claw_place(s, turn(q))
            q, n, c = Q[own[j]], N[own[j]], C[own[j]]
            to = turn(q)
            open_ = smooth(-0.20, -0.02, to[:, 0]) if j == 'A' else smooth(-0.29, -0.16, to[:, 0])
            carried = {'wrist' + s: 1.0 - open_, f'pincer{j}{s}': open_}
            flat = turned(there, q, n, 1e-3) * (-1.0 if s == 'L' else 1.0)  # (its left is a mirror of its right)
            out.append(Shell(f'jaw{j}{s}', rig.claw_place(s, p), t[:, ::-1] if s == 'L' else t, (there(q), flat, c, q), carried, kin='jaw' + j, far=(0.45, 0.19)))
    p, t = laid['weapon']
    out.append(Shell('weapon', rig.weapon_place(p), t, _cloud('weapon', rig.weapon_place, 40000), {'weapon': 1.0}, far=(0.45, 0.17)))
    for k in range(4):
        p, t = laid['trumpet']

        def there(q, k=k):
            return rig.trumpet_place(k, q)
        c = _cloud('trumpet', there)
        out.append(Shell(f'trumpet{k}', there(p), t, c, _trumpet_shares(k, c[3]), kin='trumpet', far=(0.45, 0.20)))
    for k in range(4):
        p, t = laid['flower']

        def there(q, k=k):
            return rig.flower_place(k, q)
        c = _cloud('flower', there)
        out.append(Shell(f'flower{k}', there(p), t, c, _flower_shares(k, c[3]), kin='flower', far=(0.44, 0.18)))
    for k in range(8):
        p, t = laid['feeler']
        c = _cloud('feeler', lambda q, k=k: feeler_place(k, q)[0], 8000)
        out.append(Shell(f'feeler{k}', feeler_place(k, p)[0], t, c, rig.FEELER_LINES[k].between(feeler_place(k, c[3])[1]), kin='feeler', far=(0.60, 0.34)))
    return out
