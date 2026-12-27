"""
Makes the draft horse (docs/MOUNTS.md): the Studio's bare horse, stood square and boned, in its own picture, and the harness horse_tack.py lays on it, at
three levels of detail, into public/mounts/horse.s7m. `python -I tools/mounts/bake_horse.py [--quick] [--sheet out.png]`.
"""
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from glb import BUILD, Sculpt, checked  # noqa: E402
import horse_coat  # noqa: E402
import horse_shape as hs  # noqa: E402
import horse_tack as ht  # noqa: E402
import mesh_ops as mo  # noqa: E402
import paint  # noqa: E402
import relief  # noqa: E402
import s7m  # noqa: E402
from swatches import Swatches  # noqa: E402
from tripo import _closest  # noqa: E402

DEST = Path(__file__).resolve().parents[2] / 'public' / 'mounts'
PACKED, PAGE = 1024, 2048  # the page the harness's gaps are cut for, and the size of each sheet: the Studio's picture is one
HALF = np.array([.5, 1])  # a sheet's share of the page
BODY = 22000  # triangles of the closed body the harness is laid on and the bones are weighed by; nobody sees it
SKIN = (40000, 16000, 6000)  # ...of the skin that is seen, at each level of detail


def main(argv):
    src = checked('horse')
    k = Sculpt(src)
    sculpt = Sculpt(src, hs.HEIGHT / k.P[:, 1].max())
    names, parents, at = hs.skeleton()
    cache = BUILD / 'horse_shape.npz'
    if '--quick' in argv and cache.exists():  # the body as it was last closed and collapsed: only what is laid on it is made again
        d = np.load(cache)
        p, t, hair = d['p'], d['t'], d['hair']
    else:
        p, t, hair = hs.shape(sculpt, BODY)
        np.savez(cache, p=p, t=t, hair=hair)
    w = hs.weights(p, t, hair, names, at)
    (tp, tt, tu, kind, bone, edge, piece_of), marks = ht.harness(p, t, hair, names)
    ix = {n: i for i, n in enumerate(names)}
    tw = w[hs.nearest(tp, p)].copy()
    for n in names:  # a strap lies under the hair and does not follow it
        if n.startswith(('tail', 'mane', 'forelock', 'ear')):
            tw[:, ix[n]] = 0
    bare = tw.sum(1) < .3
    tw[bare, ix['pelvis']] += np.where(tp[bare, 2] < -.6, 1, 0)
    tw[bare, ix['chest']] += np.where(tp[bare, 2] > -.6, 1, 0)
    tw /= tw.sum(1, keepdims=True)
    for s in 'LR':  # leather rides over a shoulder blade and a breathing rib, and follows no ear or lock
        tw[:, ix['trunk']] += tw[:, ix['rib' + s]] * .5
        tw[:, ix['rib' + s]] *= .5
    for i, b in enumerate(bone):
        if b and b.startswith('trace'):
            q = np.clip((tp[i, 2] - .55) / (-1.45 - .55), 0, 1)
            tw[i] = 0
            tw[i, ix['chest']], tw[i, ix[b]] = 1 - q, q
        elif b:
            tw[i] = 0
            tw[i, ix[b]] = 1
    tw /= tw.sum(1, keepdims=True)
    print('harness', len(tt), 'triangles', flush=True)

    # two sheets side by side: the Studio's picture of the horse, on its own unwrap, and the harness, its straps by their own lengths and widths
    strap = np.array([1.0 if k_ in (ht.LEATHER, ht.PAD, ht.COLLAR) else .8 for k_ in kind])[tt].mean(1)
    metres = tp[tt]
    tuv = tu[tt].copy()
    # each strap's across, in metres, from its own triangles
    e1, e2 = metres[:, 1] - metres[:, 0], metres[:, 2] - metres[:, 0]
    area = np.linalg.norm(np.cross(e1, e2), axis=1)
    f1, f2 = tuv[:, 1] - tuv[:, 0], tuv[:, 2] - tuv[:, 0]
    flat = np.abs(f1[:, 0] * f2[:, 1] - f1[:, 1] * f2[:, 0])
    piece = mo.islands_of(tt, tuv)
    for i in range(piece.max() + 1):
        of = piece == i
        tuv[of, :, 1] *= area[of].sum() / max(flat[of].sum(), 1e-9)
        long = np.ptp(tuv[of, :, 0])
        if long > .75:  # a long strap is folded: its page holds it in lengths
            n = int(np.ceil(long / .75))
            lo = tuv[of, :, 0].min()
            part = np.clip(((tuv[of, :, 0].mean(1) - lo) / long * n).astype(int), 0, n - 1)
            tuv[np.flatnonzero(of), :, 1] += part[:, None] * 3.0
    tuv = mo.pack(tp, tt, tuv, 2 / PACKED, strap)

    def level(limit, rays):
        """A level of detail, and each of its points' place among the skin's and then the harness's."""
        q, qt, quv = hs.skin(sculpt, limit)
        hq, ht_, huv = (tp, tt, tuv) if limit == SKIN[0] else mo.lighter(tp, tt, tuv, int(len(tt) * min(1, limit / SKIN[0] * 1.35)))
        P, T = np.vstack([q, hq]), np.vstack([qt, ht_ + len(q)])
        i, uv, tris = mo.split_corners(P, T, np.concatenate([quv * HALF, huv * HALF + [.5, 0]]))
        n = mo.normals(P, T)
        ao = .58 + .42 * mo.occlusion(P, n, T, rays=rays, reach=.34)
        bi, bw = hs.four(np.vstack([hs.carried(q, p, t, w)[0], tw if len(hq) == len(tp) else tw[hs.nearest(hq, tp)]]))
        return dict(pos=P[i], nrm=n[i], uv=uv, ao=ao[i], bi=bi[i], bw=bw[i], tris=tris, part=(i >= len(q)).astype(np.uint8)), i, len(q)
    first, i, body = level(SKIN[0], 14)
    print('skin', len(first['pos']), len(first['tris']), flush=True)
    solid = [(first['pos'], first['tris'])]

    def sheet(tack):
        """One of the two: its texels' relief, the points each one's triangle has, and how much of each."""
        own = first['part'][first['tris'][:, 0]] == tack
        lod = {**first, 'tris': first['tris'][own], 'uv': (first['uv'] - [.5 * tack, 0]) / HALF}
        r = relief.Relief(paint.Surface(lod, PAGE), lod)
        corner = lod['tris'][r.surf.tri[r.at]]
        return r, i[corner] - body * tack, _closest(r.pos, first['pos'][corner])

    r, at_, share = sheet(0)
    eyes = [np.array(ht.BVHTree.FromPolygons([ht.Vector(v) for v in p], [tuple(int(v) for v in f) for f in t]).ray_cast(ht.Vector((s * .6, 2.021, z)), ht.Vector((-s, 0, 0)))[0]) for s, z in ((1, 1.207), (-1, 1.196))]  # the middles of the eyes in the picture
    much = np.zeros(body)
    much[i[i < body]] = hs.carried(first['pos'][i < body], p, t, hair)[0]
    strands = (share * much[at_]).sum(1)
    form, gloss = horse_coat.coat(r, sculpt.tex, sculpt, strands, r.opened(solid, .05), eyes)
    sheets = [(r, sculpt.tex, form, gloss)]
    r, at_, share = sheet(1)
    edges = np.einsum('nk,nkd->nd', share, edge[at_])
    edges[:, 2] = edge[at_[:, 0], 2]
    rgb, form, gloss = horse_coat.harness(r, Swatches(), kind[at_[:, 0]], (share * tu[at_][..., 0]).sum(1), edges, piece_of[at_[:, 0]].astype(float), r.opened(solid, .05))
    sheets.append((r, relief.picture(r, rgb), form, gloss))
    lods = [first] + [level(limit, rays)[0] for limit, rays in zip(SKIN[1:], (10, 8))]
    pos = np.concatenate([l['pos'] for l in lods])
    box = np.r_[pos.min(0), pos.max(0)].tolist()
    blob = s7m.Blob()
    meta = dict(id='horse', plan='mount', height=box[4], radius=1.5, box=box,
                bones=[dict(name=n, parent=q, at=[round(float(v), 5) for v in a]) for n, q, a in zip(names, parents, at)],
                lods=[s7m.mesh_block(blob, l, box) for l in lods], pages=[], clips=[],
                anchors=[dict(name=n, bone=ix[b], at=[round(float(v), 4) for v in q]) for n, b, q in marks + [('eye' + k_, 'head', np.array(v)) for k_, v in zip('LR', eyes)] + [('nostril' + k_, 'head', np.array([.052 * s, 1.715, 1.445])) for s, k_ in ((1, 'L'), (-1, 'R'))]])
    meta['maps'] = relief.pages(blob, sheets)
    DEST.mkdir(parents=True, exist_ok=True)
    data = s7m.pack(meta, blob)
    (DEST / 'horse.s7m').write_bytes(data)
    print('horse', [(len(l['pos']), len(l['tris'])) for l in lods], len(data), 'bytes', flush=True)
    np.savez(BUILD / 'horse_baked.npz', **{k_: first[k_] for k_ in ('pos', 'tris', 'uv', 'nrm', 'ao', 'bi', 'bw', 'part')}, page=np.concatenate([p_ for _, p_, _, _ in sheets], 1))


if __name__ == '__main__':
    main(sys.argv[1:])
