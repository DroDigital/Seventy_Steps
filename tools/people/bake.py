"""Bake the Studio exports. See docs/FIGURE_MODELS.md."""
import hashlib
import json
from pathlib import Path
import sys
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from source import Source, BUILD, HERE, CREATURES
from fit import Fit, fit_investigator, ramp
from lids import EYES
import mesh_ops as mo
import paint
import preview
import s7m
from mesh_close import largest_closed
from hands import rig_hands
from tailor import tailor

DEST = HERE.parents[1] / 'public' / 'people'
PAGE = 512
SCALE = 1.9
DENSITY = {'head': 1.8, 'handR': 1.55, 'handL': 1.55}
CAST = json.loads((HERE / 'sources.json').read_text())['cast']


def skirts(p, t, center):
    """Separate the two coat tails below the belt. Each seam vertex keeps its original material."""
    middle = p[t].mean(1)
    lower = middle[:, 1] < .463
    right = (middle[:, 0] < center) & lower
    def used(mask):
        return np.bincount(t[mask].ravel(), minlength=len(p)) > 0
    seam = used(right) & used(lower & ~right) & ~used(~lower)
    ids = np.flatnonzero(seam)
    copies = np.zeros(len(p), dtype=int)
    copies[ids] = np.arange(len(ids)) + len(p)
    side = np.where(used(right), -1, 1)
    side[ids] = 1
    return (np.vstack([p,p[ids]]), np.where(right[:,None] & seam[t],copies[t],t),
            np.r_[side, -np.ones(len(ids))], np.r_[ids, copies[ids]])


def yoke(pos, t, fit):
    """Fair out the fold at each armhole left by lowering the T pose. All joint positions stay fixed."""
    from scipy.sparse import coo_matrix
    x,y,z = pos.T
    sides = np.abs(x)
    shoulder = fit.j['armL'][1]
    strength = ramp(.155,.22,sides)*ramp(shoulder-.19,shoulder-.06,y)*ramp(shoulder+.15,shoulder+.085,y)
    a, b = t.ravel(), np.roll(t,1,axis=1).ravel()
    graph = coo_matrix((np.ones(len(a)), (a,b)), shape=(len(pos),len(pos))).tocsr()
    graph = graph + graph.T
    count = np.maximum(1, graph @ np.ones(len(pos)))
    for _ in range(4):
        pos += .46*strength[:,None]*((graph @ pos)/count[:,None]-pos)


def level(fit, p, t, corners):
    side = None
    if fit.player:
        p, t, side, seam = skirts(p,t,fit.center)
    pos, bi, bw = fit.place(p,side)
    if fit.player:
        # The decimator leaves a sawtooth along the split. Dress the exposed
        # edges into a slight overlap below the belt, preserving the source UVs.
        x, y, z = pos[seam].T
        fold = ramp(.42, .53, y) * ramp(.875, .8, y) * ramp(.055, .115, abs(z))
        pos[seam,0] -= fold * (.95*x + .009*side[seam])
        pos[seam,2] += fold * .003 * np.sign(z) * side[seam]
    yoke(pos,t,fit)
    if fit.player:
        fit_investigator(pos, bi, bw, fit)
    ix, uv, tris = mo.split_corners(p, t, corners)
    ao = .62 + .38 * mo.occlusion(p*SCALE, mo.normals(p,t), t, rays=12, reach=.22)
    lod = dict(pos=pos[ix], nrm=mo.normals(pos,t)[ix], bi=bi[ix], bw=bw[ix],
               ao=ao[ix], uv=uv, tris=tris, part=bi[ix,0])
    return lod, p[ix]


def bake(name, rig):
    player = name == 'investigator'
    limits = (8100, 4100, 1800) if player else (7200, 3500, 1600)
    if name == 'peaslee':  # the chair, table and open book share his 9,000-triangle allowance
        limits = (5350, 2650, 1200)
    assert limits[0] <= rig['triangles']
    source = CAST[name]['selected']
    path = BUILD / (source + '.glb')
    if hashlib.sha256(path.read_bytes()).hexdigest() != CAST[name]['sha256']:
        raise ValueError(f'Check the Studio export for {source} before fitting')
    body = Source(path)
    fit = Fit(rig, body.P, grip=.069 if source != name else .092, player=player)
    p,t = body.welded()
    # The same 6 mm remesh and largest-component selection as Wilbur. Collapse in the T pose.
    p,t = largest_closed(p*SCALE,t,.006)
    p /= SCALE
    spare = ((p[:,1] > .855) | (abs(p[:,0]-fit.center) > .36)).astype(float)
    p,t = mo.decimate(p,t,limits[0]-4,spare=spare,first=2.15)
    owner = fit.place(p)[1][:,0]
    density = np.array([DENSITY.get(n, 1.55 if n[-1].isdigit() and n[:-2] in ("index","middle","ring","little","thumb") else 1.) for n in fit.names])[owner]
    p,t,cuv = mo.unwrap(p,t,gutter=2/PAGE,boost=density[t].mean(1))
    first, source_pos = level(fit,p,t,cuv)
    # Transfer the material in source space, where the underside of the sleeve is still clear of the coat.
    surf = paint.Surface(dict(first, pos=source_pos*SCALE), PAGE)
    rgb = np.zeros((PAGE,PAGE,3))
    rgb[surf.mask] = body.colour(surf.pos[surf.mask]/SCALE)
    rgb, glow = paint.pad_islands(rgb, np.zeros_like(surf.mask,float), surf.mask, rounds=3)
    palette, texels = paint.to_palette(rgb,glow,colours=208)
    lods = [first]
    for limit in limits[1:]:
        lite = mo.lighter(p,t,cuv,limit-4)
        if len(lite[1]) > limit:
            lite = mo.lighter(p,t,cuv,limit-4,seams=False)
        lods.append(level(fit,*lite)[0])
    pos = np.concatenate([l['pos'] for l in lods])
    box = np.r_[pos.min(0),pos.max(0)].tolist()
    assert np.allclose([box[1],box[4]], [rig['sole'],rig['top']], atol=1e-5)
    assert all(len(l['tris']) <= lim for l,lim in zip(lods,limits))
    blob = s7m.Blob()
    meta = dict(id=name, plan='figure', height=box[4]-box[1], radius=.5, box=box, bones=fit.joints,
                lods=[s7m.mesh_block(blob,l,box) for l in lods],
                pages=[s7m.page_block(blob,'base',palette,texels)], clips=[])
    if not player:
        meta["eyes"] = EYES[name]
    DEST.mkdir(parents=True,exist_ok=True)
    packed = rig_hands(meta,blob,rig)
    (DEST / (name + '.s7m')).write_bytes(tailor(packed) if player else packed)
    print(name, [len(l['tris']) for l in lods], surf.stretch(), flush=True)
    preview.sheet(first['pos'], first['tris'], first['nrm'], size=376, span=2.14, centre=(0,.98,0),
                  texture=palette[texels],uv=first['uv']).save(BUILD / (name + '-fit.png'))


if __name__ == '__main__':
    rigs = json.loads((BUILD / 'bind.json').read_text())
    for name in sys.argv[sys.argv.index('--')+1:] or rigs:
        bake(name, rigs[name])
