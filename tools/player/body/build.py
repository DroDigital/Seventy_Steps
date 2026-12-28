"""The investigator's body, built (docs/PLAYER.md, "The body"): `python3 -I tools/player/body/build.py [mesh] [paint] [pack] [dress]` (all four by default).

`mesh` cuts and closes his parts from the Studio's figure (studio.py, pieces.py, skirt.py, gloves.py), makes what he wears over the coat (gear.py), brings them to three
levels of detail, lays them on one page (charts.py) and shares their points among his joints; `paint` (surface.py) bakes the page's form and sheen off the full figure; `pack`
(packed.py) makes one file of them; and `dress` (dressed.py) gives him the picture the generator made and writes public/people/investigator.s7m, which src/render/playerBody.ts reads. The source is a Tripo Studio generation kept out of the repo (tools/people/sources.json):
INVESTIGATOR_GLB names it, else tools/people/build/investigator.glb.
"""
import os
import sys
import time

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
for p in (os.path.join(HERE, '..', '..', 'creatures'), os.path.join(HERE, '..'), HERE):
    sys.path.insert(0, p)
OUT = os.path.join(HERE, '..', 'build', 'body')
PAGE = 1024

import bindpose as R  # noqa: E402
import charts  # noqa: E402
import gear  # noqa: E402
import gloves as G  # noqa: E402
import pieces as Q  # noqa: E402
import shapes as K  # noqa: E402
import skirt  # noqa: E402
import studio  # noqa: E402
from bindpose import ramp  # noqa: E402

PIECES = ['head', 'upper', 'legR', 'legL', 'seat', 'gloveR', 'gloveL', 'skirtR', 'skirtL', 'liningR', 'liningL', 'hemR', 'hemL', *gear.PIECES]
LEVELS = {**gear.LEVELS, 'head': (6000, 2300, 860), 'upper': (11200, 4300, 1700), 'legR': (2300, 950, 380), 'legL': (2300, 950, 380), 'gloveR': (1900, 760, 260), 'gloveL': (1900, 760, 260)}


CHARTS = {'head': (12, 78.0, 0.0012), 'upper': (30, 76.0, 0.004), 'legR': (25, 82.0, 0.003), 'legL': (25, 82.0, 0.003), 'gloveR': (10, 80.0, 0.0006), 'gloveL': (10, 80.0, 0.0006)}  # charts.py: rounds of smoothing, the turn that cuts, the least island
worn = {}  # the gear's finest points and the bones each is on


def finest(s, un, ground):
    """Each piece at its finest: (points, triangles, page corner of each triangle's corners, boost of each triangle, (bearing, height) for a cloth's points, (along, in) for the
    gear's), and where what hangs hangs."""
    import mesh_ops as mo
    out = {}
    raw = {'head': Q.head(s), 'upper': Q.upper(s), 'legR': Q.leg(s, 'R'), 'legL': Q.leg(s, 'L'), 'seat': Q.seat(), 'gloveR': Q.glove('R'), 'gloveL': Q.glove('L')}
    for name, (P, T) in raw.items():
        spare = None
        if name == 'head':  # the face under the brim, and the brim's edge
            spare = ramp(0.01, 0.05, P[:, 2]) * ramp(1.59, 1.62, P[:, 1]) * ramp(1.80, 1.77, P[:, 1]) * 0.5
            spare = np.maximum(spare, 0.6 * ramp(1.80, 1.84, P[:, 1]))  # and the crown and the brim's edge, always against the sky
            spare = np.maximum(spare, 0.75 * ramp(0.150, 0.166, np.hypot(P[:, 0] + 0.006, P[:, 2] - 0.075)) * ramp(1.72, 1.735, P[:, 1]) * ramp(1.83, 1.81, P[:, 1]))
        P, T = mo.decimate(P, T, LEVELS[name][0], spare=spare) if name in LEVELS else (P, T)
        if name in CHARTS:
            cuv, lab, ill = charts.laid(P, T, *CHARTS[name])
            print(name, lab.max() + 1, 'islands, the worst stretched', ill.max().round(2))
        else:
            P, T, cuv = mo.unwrap(P, T, angle=70.0)
        mid = P[T].mean(1)
        boost = np.ones(len(T))
        if name == 'head':
            boost += 1.1 * ramp(0.02, 0.05, mid[:, 2]) * (mid[:, 1] < 1.775) * (mid[:, 1] > 1.59)
        elif name.startswith('glove'):
            boost += 0.35
        elif name == 'seat':
            boost *= 0.2
        elif name.startswith('leg'):
            boost *= np.where(mid[:, 1] > 0.62, 0.35, 1.0)
        out[name] = (P, T, cuv, boost, None)
    for side in 'RL':
        c = skirt.Cloth(side, un)
        for name, f, b in (('skirt', c.outside, 1.0), ('lining', c.lining, 0.4), ('hem', c.binding, 0.8)):
            P, T, at, page = f()
            out[name + side] = (P, T, page[T], np.full(len(T), b), at)
    things, W, hung = gear.made(out, lambda n: shares(n, out[n][0], out[n][-1], ground), lambda q: Q.scarfed(ground, q))
    for name in gear.PIECES:
        out[name] = things[name]
        worn[name] = (things[name][0], W[name])
    return out, hung


def laid(parts):
    """Every piece's corners on the one page."""
    P, T, own = K.joined([(parts[n][0], parts[n][1]) for n in PIECES])
    cuv = charts.nested(P, T, np.concatenate([parts[n][2] for n in PIECES]), np.concatenate([parts[n][3] for n in PIECES]), PAGE, 5.0)
    return {n: cuv[own == i] for i, n in enumerate(PIECES)}


def solid(P, T, cuv):
    """Without the faces that lie back to back on the same three points: what is left of a buckle or a loop too small for its level, with nothing inside it."""
    _, at = np.unique(np.round(P, 4), axis=0, return_inverse=True)
    _, of, n = np.unique(np.sort(at.ravel()[T], 1), axis=0, return_inverse=True, return_counts=True)
    keep = n[of.ravel()] == 1
    return P, T[keep], cuv[keep]


def coarser(parts, page, level, un):
    import mesh_ops as mo
    out = {}
    for n in PIECES:
        P, T, _, _, at = parts[n]
        if n in LEVELS:
            P2, T2, uv2 = solid(*mo.lighter(P, T, page[n], LEVELS[n][level]))
            out[n] = (P2, T2, uv2, np.zeros((len(P2), 2)) if n in gear.PIECES else None)
        elif n == 'seat':
            out[n] = (P, T, page[n], None)
        elif n.startswith('hem'):
            continue
        else:
            side = n[-1]
            c = skirt.Cloth(side, un)
            step = 2 ** level if n.startswith('skirt') else 4 if level == 1 else 8
            # the finest sheet's corners, by point: a coarser sheet's points are some of them
            uv = np.zeros((len(P), 2))
            uv[T.ravel()] = page[n].reshape(-1, 2)
            base = 1 if n.startswith('skirt') else 2
            rows, cols = (c.rows - 1) // base + 1, (c.cols - 1) // base + 1
            P2, T2, at2, _ = (c.outside if n.startswith('skirt') else c.lining)(step)
            keep = np.arange(rows * cols).reshape(rows, cols)[:: step // base, :: step // base].ravel()
            out[n] = (P2, T2, uv[keep][T2], at2)
    return out


def shares(name, P, at, ground):
    if name in gear.PIECES:
        from scipy.spatial import cKDTree
        near, W = worn[name]
        return W[cKDTree(near).query(P)[1]]
    if name == 'head':
        return Q.head_shares(P)
    if name == 'upper':
        q, tri = ground.near(P)
        w = ground.shares(q, tri)
        return Q.coat_shares((ground.s.drawn[ground.s.T[tri]] * w[:, :, None]).sum(1))
    if name.startswith('leg'):
        return Q.leg_shares(P, name[-1])
    if name.startswith('glove'):
        return Q.glove_shares(P, name[-1])
    if name == 'seat':
        W = np.zeros((len(P), len(Q.NAMES)))
        W[:, Q.COL['body']] = 1
        return W
    return Q.skirt_shares(name[-1], at)


def level(parts, page, ground):
    """The pieces as the game draws them: one vertex for each point and page corner, four joints each."""
    import mesh_ops as mo
    keep = {k: [] for k in ('pos', 'nrm', 'uv', 'part', 'W', 'at')}
    tris, base = [], 0
    for i, n in enumerate(PIECES):
        if n not in parts:
            continue
        P, T = parts[n][0], parts[n][1]
        cuv = page[n] if page else parts[n][2]
        N = mo.normals(P, T)
        W = shares(n, P, parts[n][-1], ground)
        src, uv, T2 = mo.split_corners(P, T, cuv)
        keep['pos'].append(P[src])
        keep['nrm'].append(N[src])
        keep['uv'].append(uv)
        keep['part'].append(np.full(len(src), i))
        keep['W'].append(W[src])
        keep['at'].append(parts[n][-1][src] if parts[n][-1] is not None else np.zeros((len(src), 2)))
        tris.append(T2 + base)
        base += len(src)
    out = {k: np.concatenate(v) for k, v in keep.items()}
    W = out.pop('W')
    order = np.argsort(-W, 1)[:, :4]
    bw = np.take_along_axis(W, order, 1)
    out['lost'] = 1 - bw.sum(1)
    out['bw'] = bw / np.maximum(bw.sum(1, keepdims=True), 1e-9)
    out['bi'] = np.where(bw > 0, order, order[:, :1])
    out['tris'] = np.concatenate(tris)
    return out


def shade(lods):
    """How open each vertex is, as he stands: rays, the far levels taking the finest's."""
    import mesh_ops as mo
    from scipy.spatial import cKDTree
    a = lods[0]
    P, inv = np.unique(np.round(a['pos'], 5), axis=0, return_inverse=True)
    N = np.zeros_like(P)
    np.add.at(N, inv.ravel(), a['nrm'])
    N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    ao = mo.occlusion(P, N, inv.ravel()[a['tris']], rays=40, reach=0.40)
    a['ao'] = ao[inv.ravel()]
    for b in lods[1:]:
        ok = [cKDTree(a['pos'][a['part'] == i]) if (a['part'] == i).any() else None for i in range(len(PIECES))]
        b['ao'] = np.zeros(len(b['pos']))
        for i, t in enumerate(ok):
            of = b['part'] == i
            if of.any():
                b['ao'][of] = a['ao'][a['part'] == i][t.query(b['pos'][of])[1]]
    # what the coat covers is seen only where the cloth has parted, and there the light gets in as well: dark, and never black
    for l in lods:
        for least, names in ((0.42, ('legR', 'legL', 'seat')), (0.36, ('liningR', 'liningL')), (0.55, ('skirtR', 'skirtL', 'hemR', 'hemL'))):
            of = np.isin(l['part'], [PIECES.index(n) for n in names])
            floor = least * (ramp(1.12, 1.06, l['pos'][of, 1]) if names[0] == 'skirtR' else 1)  # (but close under the belt the cloth stays put)
            l['ao'][of] = floor + (1 - floor) * l['ao'][of]


def mesh():
    import ray
    t = time.time()
    s = studio.load()
    un = skirt.Unrolled(ray.Ground(s, s.coat, 'drawn'))
    print('source', round(time.time() - t, 1))
    ground = ray.Ground(s, s.coat)
    parts, hung = finest(s, un, ground)
    page = laid(parts)
    print('laid', round(time.time() - t, 1), {n: len(parts[n][1]) for n in PIECES})
    lods = [level(parts, page, ground)]
    for i in (1, 2):
        lods.append(level(coarser(parts, page, i, un), None, ground))
    shade(lods)
    os.makedirs(OUT, exist_ok=True)
    np.savez_compressed(os.path.join(OUT, 'mesh.npz'), **{f'{k}{i}': v for i, l in enumerate(lods) for k, v in l.items()}, nodesR=skirt.nodes(un)['R'], nodesL=skirt.nodes(un)['L'], **{'hung_' + n: m for n, m in hung.items()})
    for l in lods:
        print('level', len(l['pos']), 'points', len(l['tris']), 'triangles; share lost to four joints: most', l['lost'].max().round(3), 'mean', l['lost'].mean().round(4))
    print('done', round(time.time() - t, 1))


def lods():
    """(the three levels, {'R' and 'L': the coat's nodes; a hung bone or a rigid thing: its place in the bind})"""
    z = np.load(os.path.join(OUT, 'mesh.npz'))
    return [{k: z[f'{k}{i}'] for k in ('pos', 'nrm', 'uv', 'part', 'at', 'bw', 'bi', 'tris', 'ao')} for i in range(3)], {'R': z['nodesR'], 'L': z['nodesL'], **{k[5:]: z[k] for k in z.files if k.startswith('hung_')}}


if __name__ == '__main__':
    what = sys.argv[1:] or ['mesh', 'paint', 'pack', 'dress']
    if 'mesh' in what:
        mesh()
    if 'paint' in what:
        import surface
        surface.paint(lods()[0][0], OUT, PAGE)
    if 'pack' in what:
        import packed
        packed.write(*lods(), OUT)
    if 'dress' in what:
        import dressed
        dressed.dress(lods()[0], OUT)
