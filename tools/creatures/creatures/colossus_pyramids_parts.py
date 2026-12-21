"""Each hand is a horizontal shaggy trunk with five neckless mouths."""
from math import cos, pi, sin
from functools import lru_cache

import numpy as np
import tripo
import colossus_pyramids_body as bd


def hook(sp, index):
    """Rigid hunting spur with a recurved ivory point."""
    start, tip = sp['hooks'][index]
    shaft = tip - start
    direction = shaft / np.linalg.norm(shaft)
    across = np.cross([0, 1, 0], direction)
    across /= np.linalg.norm(across)
    up = np.cross(direction, across)
    unit = sp['scale']
    bend = up * (-1 if index else 1) * unit
    verts, faces = [], []
    for t, r, offset in [(0, .107, 0), (.7, .069, .025), (.96, .047, .13)]:
        centre = start + t * shaft + offset * bend
        for i in range(5):
            angle = i * 2 * pi / 5
            verts.append(centre + unit * r * (across * cos(angle) + up * sin(angle)))
    verts.append(tip + .28 * bend)
    for i in range(5):
        j = (i + 1) % 5
        for ring in [0, 5]:
            a, b = ring + i, ring + j
            faces.extend([(a, b, b + 5), (a, b + 5, a + 5)])
        faces.append((10 + i, 10 + j, 15))
    faces.extend([(0, j+1, j) for j in (1, 2, 3)])
    name = sp[('ta_name', 'tb_name')[index]]
    return dict(points=np.array(verts), tris=np.array(faces), bones=[name] * len(verts), blend=[])


@lru_cache(maxsize=1)
def feeder():
    return tripo.Body('colossus_feeder', 1.0)


def frame(sp):
    axes = np.stack((sp['side_v'], sp['up'], sp['fwd']))
    origin = sp['head'] - .59 * sp['scale'] * sp['up']
    return origin, axes * sp['scale'] * np.array([[1.05], [1.32], [1.07]])


@lru_cache(maxsize=1)
def pad():
    # Keep the hairy back of the hand sculpt. Its underside had extra feet
    # and faces. Fold the underside flat and sample the locks above them.
    raw = tripo.Body('colossus_source2', 1.)
    x, y, z = raw.P.T
    raw.P = np.stack((z * 2.5, np.interp(y, [0, .32, .62, 1], [.08, .21, 1.05, 2.06]),
                      -x * 2.23 + 3.64), axis=1)
    # Round off the ends and the weight-bearing edge.
    low = np.clip((.6 - y) / .4, 0, 1)
    raw.P[:, 0] *= 1 - .13 * low
    raw.P[:, 1] += low * .28 * (z / .86) ** 4
    raw.P[:, 2] += low * x * .6
    # Each mouth shoulders up its own tuft of hair on the front of the pad.
    for spec in bd.PAW_SPECS_L:
        offset = spec['head'][0] - bd.WRIST_L[0]
        swell = np.exp(-((raw.P[:, 0] - offset) / (.47 * spec['scale'])) ** 2)
        raw.P[:, 1] += .28 * swell * y
        raw.P[:, 2] += .18 * swell * np.clip(raw.P[:, 2] - 3.4, 0, 1)
    return raw


def hands():
    from mesh_ops import decimate
    raw = pad()
    pts, tris = decimate(*bd.shell(raw.P, raw.T, .065), 680)
    for side, wrist in [('L', bd.WRIST_L), ('R', bd.WRIST_R)]:
        sign = 1 if side == 'L' else -1
        yield dict(points=pts * [sign, 1, 1] + [wrist[0], 0, 0], tris=tris[:, ::sign],
                   bones=['paw' + side] * len(pts), blend=[])
    raw = feeder()
    pts, tris = decimate(*bd.shell(raw.P, raw.T, .029), 240)
    for sp in bd.ALL_PAW_SPECS:
        origin, axes = frame(sp)
        lower = (pts[:, 1] < .29) & (pts[:, 2] > .16)
        bones = [sp['j_name'] if low else sp['h_name'] for low in lower]
        yield dict(points=origin + pts @ axes, tris=tris, bones=bones, blend=[])


def pieces_and_caps():
    pieces, caps = [], []
    for side, wrist in [('L', bd.WRIST_L), ('R', bd.WRIST_R)]:
        center = np.array([wrist[0], .96, 3.64])
        caps.append(('paw' + side, center - [1.23, 0, 0], center + [1.23, 0, 0], .9))
    for sp in bd.ALL_PAW_SPECS:
        sc = sp['scale']
        caps.append((sp['h_name'], sp['base'], sp['snout'], .45 * sc))
        caps.append((sp['j_name'], sp['jaw'], sp['jaw_tip'], .22 * sc))
        pieces.extend(hook(sp, i) for i in range(2))
    for name, path in bd.CURLS.items():
        pieces.append(curl(name, path))
    return pieces, caps


def curl(name, path):
    """Transport a ring along a lip feeler, sharing the bend across two joints."""
    pts, faces, bones, blend = [], [], [], []
    across = np.array([0., 1., 0.])
    for j, r in enumerate([.31, .29, .245, .19, .14, .09]):
        tangent = path[j + 1] - path[max(0, j - 1)]
        tangent /= np.linalg.norm(tangent)
        up = np.cross(tangent, across)
        up /= np.linalg.norm(up)
        across = np.cross(up, tangent)
        for k in range(7):
            angle = 2 * pi * k / 7
            pts.append(path[j] + r * (across * cos(angle) + up * sin(angle)))
            bones.append(name if j <= 3 else name + 'tip')
            blend.append([(name, .5), (name + 'tip', .5)] if j == 3 else [])
            a, b = 7 * j + k, 7 * j + (k + 1) % 7
            if j:
                faces.extend([(a - 7, b - 7, b), (a - 7, b, a)])
            if j == 5:
                faces.append((a, b, 42))
    faces.extend((0, k + 1, k) for k in range(1, 6))
    return dict(points=np.vstack([pts, path[-1]]), tris=np.array(faces),
                bones=bones + [name + 'tip'], blend=blend + [[]])
