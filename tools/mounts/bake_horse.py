"""
Bakes the draft horse (docs/MOUNTS.md): the Studio's bare horse, stood square and boned, in the harness horse_tack.py lays on it, on one
page, at three levels of detail, into public/mounts/horse.s7m. `python -I tools/mounts/bake_horse.py [--quick] [--sheet out.png]`.
"""
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from glb import BUILD, Sculpt, checked  # noqa: E402
from forge import palette  # noqa: E402
import horse_shape as hs  # noqa: E402
import horse_tack as ht  # noqa: E402
import mesh_ops as mo  # noqa: E402
import paint  # noqa: E402
import s7m  # noqa: E402

DEST = Path(__file__).resolve().parents[2] / 'public' / 'mounts'
PAGE = 1024
BODY = (22000, 9000, 3200)


def tack_paint(surf, tris, along, kind, nrm):
    """The harness's texels: (S, S, 3) where `kind` says what each is, `along` metres along and 0..1 across."""
    rng = np.random.default_rng(11)
    grain = rng.normal(0, 1, surf.mask.shape)
    grain = (grain + np.roll(grain, 1, 0) + np.roll(grain, 1, 1) + np.roll(grain, (1, 1), (0, 1))) / 4
    u, v = along[..., 0], along[..., 1]
    out = np.zeros(surf.mask.shape + (3,))
    base = {ht.LEATHER: (.108, .078, .064), ht.COLLAR: (.112, .084, .070), ht.BRASS: (.84, .64, .29), ht.IRON: (.235, .235, .245), ht.PAD: (.135, .092, .070), ht.ROPE: (.4, .3, .2)}
    for k, c in base.items():
        here = kind == k
        if not here.any():
            continue
        col = np.tile(np.array(c), (int(here.sum()), 1))
        uu, vv, g, up = u[here], v[here], grain[here], nrm[..., 1][here]
        if k in (ht.LEATHER, ht.PAD):
            edge = np.abs(vv - .5) * 2
            col *= (1 + .10 * g + .20 * np.clip(up, 0, 1))[:, None]
            col += np.array([.060, .040, .026]) * (hs.ramp(.60, .74, edge) * hs.ramp(.95, .80, edge))[:, None]  # worn to the brown along its edges
            if k == ht.PAD:
                col[(np.abs(edge - .52) < .05) & ((uu * 40) % 1 < .5)] = (.24, .18, .125)  # stitched
        elif k == ht.COLLAR:
            col *= (1 + .13 * g + .28 * np.clip(up, 0, 1))[:, None]
            seam = np.abs((uu * 9) % 1 - .5) > .46
            col[seam] *= .72
        elif k == ht.BRASS:
            col *= (.74 + .10 * g + .42 * np.clip(up, 0, 1) ** 2)[:, None]
        else:
            col *= (1 + .10 * g + .35 * np.clip(up, 0, 1))[:, None]
        out[here] = col
    return out


def corners(values, tris):
    return np.asarray(values)[tris]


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
        p, t, hair = hs.shape(sculpt, BODY[0])
        np.savez(cache, p=p, t=t, hair=hair)
    w = hs.weights(p, t, hair, names, at)
    (tp, tt, tu, kind, bone), marks = ht.harness(p, t, hair, names)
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

    # one page: the body cut into its islands, the straps by their own lengths and widths
    p, t, cuv = mo.unwrap(p, t, gutter=2 / PAGE)
    w = w  # (the unwrap keeps the points' order)
    near = p[t].mean(1)
    boost = np.where(near[:, 2] > 1.02, 1.75, 1.0) * np.where((near[:, 1] < .5) & (near[:, 2] > -1.05), 1.15, 1.0)
    strap = np.array([1.0 if k_ in (ht.LEATHER, ht.PAD, ht.COLLAR) else .8 for k_ in kind])[tt].mean(1)
    P, T = np.vstack([p, tp]), np.vstack([t, tt + len(p)])
    size = np.zeros(len(tp))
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
    CUV = np.concatenate([cuv, tuv])
    CUV = mo.pack(P, T, CUV, 2 / PAGE, np.r_[boost, strap])
    W = np.vstack([w, tw])
    KIND = np.r_[np.full(len(p), -1), kind]
    ALONG = np.vstack([np.zeros((len(p), 2)), tu])

    def level(P_, T_, CUV_, W_, K_, A_, rays):
        i, uv, tris = mo.split_corners(P_, T_, CUV_)
        n = mo.normals(P_, T_)
        ao = .58 + .42 * mo.occlusion(P_, n, T_, rays=rays, reach=.34)
        bi, bw = hs.four(W_)
        return dict(pos=P_[i], nrm=n[i], uv=uv, ao=ao[i], bi=bi[i], bw=bw[i], tris=tris, part=(K_[i] >= 0).astype(np.uint8)), i
    first, i = level(P, T, CUV, W, KIND, ALONG, 14)
    surf = paint.Surface(first, PAGE)
    rgb = np.zeros((PAGE, PAGE, 3))
    owner = KIND[i][first['tris'][:, 0]]
    kinds = np.where(surf.tri >= 0, owner[surf.tri], -9)
    skin = kinds == -1
    rgb[skin] = sculpt.colour(hs.in_sculpt(surf.pos[skin]))
    # among the hair a texel may find the dark hide a finger behind the lock it lies on: it takes the nearest hair's colour
    src_rgb = sculpt.tex[np.clip(((1 - sculpt.UV[:, 0, 1]) * 2048).astype(int), 0, 2047), np.clip((sculpt.UV[:, 0, 0] * 2048).astype(int), 0, 2047)] / 255
    pale = hs.flaxen(src_rgb) > .6
    from scipy.spatial import cKDTree
    locks, lock_rgb = cKDTree(sculpt.P[sculpt.T[pale, 0]]), src_rgb[pale]
    strands = np.zeros((PAGE, PAGE))
    tri_s = first['tris'][surf.tri[skin]]
    strands[skin] = np.r_[hair, np.zeros(len(tp))][i][tri_s].mean(1)
    wrong = skin & (strands > .6)
    wrong[wrong] = hs.flaxen(rgb[wrong]) < .5
    far, at_ = locks.query(hs.in_sculpt(surf.pos[wrong]))
    rgb[wrong] = np.where((far < .05)[:, None], lock_rgb[at_], rgb[wrong])
    # the texels' place along their strap, from their triangle
    al = np.zeros((PAGE, PAGE, 2))
    on = kinds >= 0
    tri = first['tris'][surf.tri[on]]
    from tripo import _closest
    bary = _closest(surf.pos[on], first['pos'][tri])
    al[on] = np.einsum('nk,nkd->nd', bary, ALONG[i][tri])
    rgb[on] = tack_paint(surf, first['tris'], al, np.where(on, kinds, -1), surf.nrm)[on]
    rgb[skin] = np.clip(coat(rgb[skin], surf.pos[skin]), 0, 1)
    gloss = np.zeros_like(surf.mask, float)  # a brushed coat, hardly any on the hair, and the harness by what it is made of
    gloss[skin] = .20 * (1 - np.clip(strands[skin] * 1.5, 0, 1)) * hs.ramp(.55, .75, surf.pos[skin][:, 1])
    for k_, much in ((ht.LEATHER, .30), (ht.COLLAR, .26), (ht.BRASS, 1.0), (ht.IRON, .5), (ht.PAD, .26)):
        gloss[kinds == k_] = much
    rgb, gloss = paint.pad_islands(rgb, gloss, surf.mask, rounds=4)
    pal, idx = palette(rgb, gloss, surf.mask)
    lods = [first]
    for limit, rays in zip(BODY[1:], (10, 8)):
        q, qt, quv = mo.lighter(p, t, CUV[:len(t)], limit)
        share = limit / BODY[0] * 1.35
        hq, ht_, huv = mo.lighter(tp, tt, CUV[len(t):], int(len(tt) * min(1, share)))
        lod, _ = level(np.vstack([q, hq]), np.vstack([qt, ht_ + len(q)]), np.concatenate([quv, huv]),
                       np.vstack([w[hs.nearest(q, p)], tw[hs.nearest(hq, tp)]]), np.r_[np.full(len(q), -1), np.zeros(len(hq), int)], None, rays)
        lods.append(lod)
    pos = np.concatenate([l['pos'] for l in lods])
    box = np.r_[pos.min(0), pos.max(0)].tolist()
    blob = s7m.Blob()
    eye = [ht.BVHTree.FromPolygons([ht.Vector(v) for v in p], [tuple(int(v) for v in f) for f in t]).ray_cast(ht.Vector((s * .6, 2.022, 1.228)), ht.Vector((-s, 0, 0)))[0] for s in (1, -1)]
    meta = dict(id='horse', plan='mount', height=box[4], radius=1.5, box=box,
                bones=[dict(name=n, parent=q, at=[round(float(v), 5) for v in a]) for n, q, a in zip(names, parents, at)],
                lods=[s7m.mesh_block(blob, l, box) for l in lods], pages=[s7m.page_block(blob, 'base', pal, idx)], clips=[],
                anchors=[dict(name=n, bone=ix[b], at=[round(float(v), 4) for v in q]) for n, b, q in marks + [('eye' + k_, 'head', np.array(v)) for k_, v in zip('LR', eye)] + [('nostril' + k_, 'head', np.array([.052 * s, 1.715, 1.445])) for s, k_ in ((1, 'L'), (-1, 'R'))]])
    DEST.mkdir(parents=True, exist_ok=True)
    data = s7m.pack(meta, blob)
    (DEST / 'horse.s7m').write_bytes(data)
    print('horse', [(len(l['pos']), len(l['tris'])) for l in lods], len(data), 'bytes', surf.stretch(), flush=True)
    np.savez(BUILD / 'horse_baked.npz', **{k_: first[k_] for k_ in ('pos', 'tris', 'uv', 'nrm', 'ao', 'bi', 'bw', 'part')}, page=pal[idx][..., :3])


def coat(rgb, pos):
    """The sculpt's colours as the game's night needs them: the chestnut a little deeper, the pale hair not white."""
    out = rgb * np.array([.96, .93, .90])
    pale = hs.ramp(.62, .9, rgb.min(1))[:, None]
    return out * (1 - .10 * pale)


if __name__ == '__main__':
    main(sys.argv[1:])
