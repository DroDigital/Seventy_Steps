"""
A long garment closed all round (2026-12-06, the author: "I don't like that all the robes are split and you can see through them, they
should have a cloth-simulation"): one robe from the hips to its hem, made by hand on the finished body, in place of the four panels that
hung apart and let the legs be seen between them. Rings of points round the body, two-sided; its bones are COLUMNS round it, each two
bones from the hips folding at the knee (biped.long_skirts), and each point of the cloth rides the two columns either side of it by how
near it is to each, so as one column swings from the next the cloth between stretches and never parts. In the baked clips the thighs push
the columns (biped.Rig); in the game a cloth solver hangs them, holds them together round the ring and keeps the legs inside
(render/models/modelDrape.ts, from the `drape` record made here).
"""

from __future__ import annotations

import numpy as np

import biped

NAMES = ('F', 'FL', 'L', 'BL', 'B', 'BR', 'R', 'FR')  # the columns round it from straight ahead, each 45 degrees on to its left (+x)
BONES = tuple(f'tail{n}{k}' for n in NAMES for k in ('', '2'))  # every bone of the garment, for its part and its paint
AROUND = 24  # points round each ring: three between one column and the next
INNER = 0.965  # the lining: the same rings a hair within, facing in (seen only from under the hem)
# how the thighs push each column in the baked clips (biped.Rig: the way it hangs, how far it follows, the slack in degrees): the front
# half all as the front panel was, so the cloth over a thigh is never pushed less than it was; the sides a little
PUSH = {'F': ('front', 1.0, 2.0), 'FL': ('front', 1.0, 2.0), 'FR': ('front', 1.0, 2.0), 'L': ('front', 0.35, 6.0), 'R': ('front', 0.35, 6.0),
        'BL': ('back', 0.9, 2.0), 'B': ('back', 0.9, 2.0), 'BR': ('back', 0.9, 2.0)}


def _angle(name):
    return 45.0 * NAMES.index(name)


def ring(rows, z, y, a):
    """The point of the garment at height `y` and angle `a` (degrees, 0 straight ahead, + to its left): its half breadths taken along
    `rows` (each a height and its half breadths across and along, from the hips down), carried on past the last row as the last two run."""
    ys = [r[0] for r in rows]
    if ys[-1] <= y <= ys[0]:
        ax, az = float(np.interp(y, ys[::-1], [r[1] for r in rows][::-1])), float(np.interp(y, ys[::-1], [r[2] for r in rows][::-1]))
    else:
        (y0, ax0, az0), (y1, ax1, az1) = (rows[-2], rows[-1]) if y < ys[-1] else (rows[0], rows[1])
        k = (y - y0) / (y1 - y0)
        ax, az = ax0 + (ax1 - ax0) * k, az0 + (az1 - az0) * k
    t = np.radians(a)
    return np.array([ax * np.sin(t), y, az * np.cos(t) + z])


def tails(rows, z, top, low):
    """The columns' bones for biped.long_skirts: each from the cloth at height `top` (the hips) down the cloth's own line at its angle
    to height `low` (the fold falls halfway: where the four panels' did)."""
    return [(f'tail{n}', ring(rows, z, top, _angle(n)), ring(rows, z, low, _angle(n))) for n in NAMES]


def pushes():
    return {f'tail{n}': PUSH[n] for n in NAMES}


# whose capsules keep the cloth out (render/models/modelDrape.ts): the feet too, for a hem to the ground lies over a planted toe
LEGS = ('thighL', 'shinL', 'footL', 'toeL', 'thighR', 'shinR', 'footR', 'toeR')


def record(rows, z, stiff=40.0, damp=None, weight=1.0, sway=(1.0, 0.2), stretch=0.25, legs=LEGS):
    """What the game's cloth solver reads (render/models/modelDrape.ts): the columns round the ring in order, each its two bones and its
    hem (where the lower bone's cloth ends, at rest), the legs whose capsules keep it out, how it springs and how far it may stretch."""
    hem = rows[-1][0]
    damp = 2.0 * float(np.sqrt(stiff)) if damp is None else damp  # (critically: a heavy hem lags and settles, it does not swing on past where
    # it hangs; at 6, under it, a hem swung back by a kick came on through the shin: 2026-12-06)
    return {'columns': [[f'tail{n}', f'tail{n}2'] for n in NAMES], 'hems': [[round(float(v), 5) for v in ring(rows, z, hem, _angle(n))] for n in NAMES],
            'closed': True, 'legs': list(legs), 'stiff': stiff, 'damp': round(damp, 4), 'weight': weight, 'sway': list(sway), 'stretch': stretch}


def made(rows, z, tails_, ragged=None):
    """The garment: the rows cut again at the fold (biped.skirt_rows), AROUND points round each, every point on its two nearest columns;
    `ragged` (AROUND heights) raises each point of the hem, rotted to rags. Two-sided: the lining on points of its own."""
    cut, rides = biped.skirt_rows(rows, tails_, 'tailF')  # (the same rows for every column: the fold is at one height round it)
    last = len(cut) - 1
    pts, blend = [], []
    for r, ((y, ax, az), ride) in enumerate(zip(cut, rides)):
        for k in range(AROUND):
            a = 360.0 * k / AROUND
            t = np.radians(a)
            lift = ragged[k] if ragged is not None and r == last else 0.0
            pts.append((ax * np.sin(t), y + lift, az * np.cos(t) + z))
            if ride == 'hips':
                blend.append((('hips', 1.0),))
                continue
            j, w = int(a // 45.0) % len(NAMES), (a % 45.0) / 45.0
            low = '2' if ride.endswith('2') else ''
            near = ((f'tail{NAMES[j]}{low}', 1.0 - w), (f'tail{NAMES[(j + 1) % len(NAMES)]}{low}', w))
            blend.append(tuple(b for b in near if b[1] > 1e-6))
    pts = np.array(pts)
    tris = []
    for r in range(last):
        for k in range(AROUND):
            a, b, c, d = r * AROUND + k, r * AROUND + (k + 1) % AROUND, (r + 1) * AROUND + k, (r + 1) * AROUND + (k + 1) % AROUND
            tris += [(a, c, b), (b, c, d)]  # (facing out)
    tris = np.array(tris)
    lining = (pts - [0.0, 0.0, z]) * [INNER, 1.0, INNER] + [0.0, 0.0, z]
    heavy = [max(b, key=lambda e: e[1])[0] for b in blend]
    return {'points': np.concatenate([pts, lining]), 'tris': np.concatenate([tris, tris[:, ::-1] + len(pts)]), 'bones': heavy + heavy,
            'blend': blend + blend}


def triangles(rows_cut=5):
    """The garment's triangles: AROUND quads a band between rows, two-sided."""
    return (rows_cut - 1) * AROUND * 2 * 2
