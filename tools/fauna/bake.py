"""
Makes a small life's model (docs/FAUNA_MODELS.md) from its Tripo sculpt: `python3 -I tools/fauna/bake.py cat [--quick] [--sheet out.png]` writes
public/creatures/life/cat.s7m (its names: KINDS), in the creatures' own format (tools/creatures/s7m.py), at three levels of detail. The sculpt is `build/<id>.glb`, the
very file sources.json records. Its surface is Tripo's, collapsed along the cuts of its own unwrap, and wears Tripo's picture as it came: made smaller,
and its colours counted down to the 256 the format holds, neither baked nor painted. `--quick` keeps the levels last made and does the clips again.
Run with -I: it reads a download. A body made in code (`Kind.made`: coded.py, docs/FAUNA_REALMS.md) goes the same way, from its own mesh and its own picture;
`--clay out.png` draws that alone as it stands, and stops there; `--remake` makes it anew.
"""

from __future__ import annotations

import hashlib
import importlib
import json
import sys
import time
from collections.abc import Callable
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
BUILD = HERE / 'build'
DEST = HERE.parents[1] / 'public' / 'creatures' / 'life'
for p in (HERE, HERE.parent / 'mounts', HERE.parent / 'creatures' / 'creatures', HERE.parent / 'creatures'):
    sys.path.insert(0, str(p))
import horse_shape  # noqa: E402
import keykit  # noqa: E402
import mesh_ops as mo  # noqa: E402
import s7m  # noqa: E402
from glb import Sculpt  # noqa: E402
from PIL import Image  # noqa: E402

KINDS = {  # the module that knows each: `kind(name)` gives a Kind
    'cat': 'cat_kind', 'rat': 'rat', 'crow_fly': 'fliers', 'gull_fly': 'fliers', 'whippoorwill_fly': 'fliers', 'bat': 'fliers', 'moth': 'fliers',
    'rabbit': 'rabbit', 'rabbit_far': 'rabbit', 'fox': 'fox', 'heron_perch': 'heron', 'heron_fly': 'heron', 'bullfrog': 'bullfrog', 'crab': 'crab',
    'crab_pale': 'crab', 'fish': 'swimmers', 'dolphin': 'swimmers', 'seal': 'seal', 'lizard': 'lizard', 'grazer': 'grazer', 'grazer_a': 'grazer', 'grazer_c': 'grazer',
    'pigeon_perch': 'pigeon', 'pigeon_fly': 'pigeon', 'magah_perch': 'magah', 'magah_fly': 'magah',
    'penguin': 'penguin',
    'deer': 'deer', 'deer_buck': 'deer', 'deer_young': 'deer', 'kangaroo': 'kangaroo', 'buopoth': 'buopoth', 'buopoth_young': 'buopoth',
    'bat_hang': 'roost', 'crow_perch': 'perchers', 'gull_perch': 'perchers', 'whippoorwill_perch': 'perchers',
}
FIRST = 60000  # triangles its two million are brought down to first
SKIN = 16000  # triangles of the body the weights are laid on

START = time.time()


@dataclass
class Kind:
    """What the baker asks of a body."""
    size: float  # times the sculpt's own (the Studio makes its longest side one metre) it is baked at: metres
    placed: Callable | None  # its points (metres) carried to where they are in the game's axes, once it stands or flies as it should
    skeleton: Callable
    weights: Callable | None  # (points, triangles, skeleton) -> each point's share of each bone (none: a body made in code, whose clay knows)
    clips: Callable  # (skeleton) -> the clips, solved (small.solved, keykit.solve_clip)
    sheet: list  # moments to look at: (clip, frame, how the eye looks)
    limits: tuple  # triangles at each level of detail
    page: int = 512  # its picture's texels across
    mended: Callable | None = None  # (points, triangles) -> the points, after what the sculptor did badly is put right
    height: float | None = None  # metres tall as the game counts it (none: as it stands)
    grounded: bool = True  # it stands on y = 0 (else it flies, the middle of its body at the origin)
    anchors: dict = field(default_factory=dict)
    chains: list = field(default_factory=list)
    eyes: tuple | None = None  # (reach in metres, how far they are lit of themselves 0..1, (r, g, b) 0..1 -> whether it is an eye's): about the anchors `eyeL`, `eyeR`
    sculpt: str | None = None  # the sculpt it is made of, if not the one of its own name
    made: Callable | None = None  # () -> a coded.Body, where it is made in code and not of a sculpt: it stands where it should, and its clay gives the weights


def log(*said):
    print(f'[{time.time() - START:5.1f} s]', *said, flush=True)


def source(name):
    """The sculpt's file, once it is the one sources.json records."""
    kept = json.loads((HERE / 'sources.json').read_text())['life'][name]
    path = BUILD / f'{name}.glb'
    if not path.exists():
        raise SystemExit(f"{path} is not here: export model {kept['model_id']} from Tripo Studio as a GLB (docs/FAUNA_MODELS.md)")
    if hashlib.sha256(path.read_bytes()).hexdigest() != kept['sha256']:
        raise SystemExit(f'{path} is not the export sources.json records (the Studio writes a model in other bytes at each export: if it is the same model, record this one)')
    return kept


def joined(p, t, uv):
    """The sculpt with the points that its unwrap parted made one again, and the triangles that are then no more than a line left out."""
    _, first, at = np.unique(np.round(p / 1e-6), axis=0, return_index=True, return_inverse=True)
    t = at.ravel()[t]
    flat = (t[:, 0] == t[:, 1]) | (t[:, 1] == t[:, 2]) | (t[:, 2] == t[:, 0])
    return np.asarray(p[first], float), t[~flat], uv[~flat]


def whole(p, t, uv):
    """The sculpt without what floats loose beside it: its largest piece."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    _, piece = connected_components(coo_matrix((np.ones(len(t) * 2), (t[:, [0, 1]].ravel(), t[:, [1, 2]].ravel())), shape=(len(p),) * 2), directed=False)
    keep = piece[t[:, 0]] == np.bincount(piece).argmax()
    used, t = np.unique(t[keep], return_inverse=True)
    return p[used], t.reshape(-1, 3), uv[keep]


def made(kind, name, anew=False):
    """A body made in code, kept until its own file or the kit's is changed."""
    import inspect
    import pickle
    kept = BUILD / f'{name}_coded.pkl'
    own = max(Path(inspect.getfile(f)).stat().st_mtime for f in (kind.made, importlib.import_module('coded').Body))
    if kept.exists() and not anew and kept.stat().st_mtime > own:
        return pickle.loads(kept.read_bytes())
    body = kind.made()
    BUILD.mkdir(exist_ok=True)
    kept.write_bytes(pickle.dumps(body))
    return body


def levels(kind, name, anew=False):
    """The levels of detail as the format has them, the weights carried onto each from one body they were laid on."""
    from scipy.spatial import cKDTree
    if kind.made:
        sculpt = made(kind, name, anew)
        p, t, uv = sculpt.P * kind.size, sculpt.T, sculpt.UV
    else:
        sculpt = Sculpt(kind.sculpt or name, 1.0, BUILD)
        p, t, uv = whole(*joined(sculpt.P * kind.size, sculpt.T, sculpt.UV))
    p = kind.placed(p) if kind.placed else p
    if kind.mended:
        p = kind.mended(p, t)
    if kind.grounded:
        p[:, 1] -= p[:, 1].min()
    log('stands,', len(p), 'points')
    p, t, uv = mo.lighter(p, t, uv, FIRST)  # (as many as two million triangles, brought down once: every level is made from this one)
    log('collapsed to', len(t))
    sk = kind.skeleton()
    bp, bt, _ = mo.lighter(p, t, uv, SKIN)
    w = (kind.weights or sculpt.weights)(bp, bt, sk)
    near = cKDTree(bp)
    log('weighed on', len(bt), 'triangles')
    out = []
    reach = 0.36 * float(np.ptp(p, axis=0).min() if kind.grounded else np.ptp(p, axis=0)[2] / 2)
    for i, limit in enumerate(kind.limits):
        q, qt, quv = mo.lighter(p, t, uv, limit)
        n = mo.normals(q, qt)
        ao = 0.55 + 0.45 * mo.occlusion(q, n, qt, rays=24, reach=min(0.20, reach))
        far, at = near.query(q, k=4)
        share = 1.0 / np.maximum(far, 1e-6)
        qw = (w[at] * (share / share.sum(1, keepdims=True))[:, :, None]).sum(1)
        bi, bw = horse_shape.four(qw)
        of, u, tris = mo.split_corners(q, qt, quv)
        out.append(dict(pos=q[of], nrm=n[of], uv=u, ao=ao[of], bi=bi[of], bw=bw[of], part=np.zeros(len(of), np.uint8), tris=tris))
        log('level', i, len(of), 'points', len(tris), 'triangles')
    return out, {'base': sculpt.tex, **getattr(sculpt, 'coats', {})}


def eyes(kind, lod, tex):
    """Which texels of Tripo's picture are its eyes: those about where they are in its head, of the colour an eye is."""
    mask = np.zeros(tex.shape[:2], bool)
    reach, _, is_eye = kind.eyes
    corners, uv = lod['pos'][lod['tris']], lod['uv'][lod['tris']]
    h, w = mask.shape
    rng = np.random.default_rng(1)
    for name in ('eyeL', 'eyeR'):
        near = np.linalg.norm(corners.mean(1) - kind.anchors[name][1], axis=1) < reach
        share = rng.dirichlet((1, 1, 1), (4000, int(near.sum())))
        at = np.einsum('nkc,kct->nkt', share, uv[near]).reshape(-1, 2)
        mask[np.clip(((1 - at[:, 1]) * h).astype(int), 0, h - 1), np.clip((at[:, 0] * w).astype(int), 0, w - 1)] = True
    return mask & is_eye(*np.moveaxis(tex[..., :3] / 255.0, 2, 0))


FOR_EYES = 16  # colours of the 256 that are an eye's alone, where it has any that shine


def page(tex, across, eye=None, lit=0.0):
    """Tripo's picture, smaller, in 256 colours of its own: (palette, texels). `eye`: which of it is its eyes, which keep colours of their own, lit."""
    small = Image.fromarray(tex).resize((across, across), Image.LANCZOS)
    few = small.quantize(256 if eye is None else 256 - FOR_EYES, method=Image.Quantize.MEDIANCUT, kmeans=3, dither=Image.Dither.NONE)
    palette = np.array(few.getpalette()[:768], np.uint8).reshape(-1, 3)
    palette = np.concatenate([palette, np.zeros((len(palette), 1), np.uint8)], 1)
    texels = np.array(few)
    if eye is None:
        return palette, texels
    palette = palette[:256 - FOR_EYES]
    there = np.asarray(Image.fromarray(eye.astype(np.uint8) * 255).resize((across, across), Image.BOX)) > 90
    theirs = np.asarray(small)[there][:, :3]
    own = Image.fromarray(theirs[None]).quantize(FOR_EYES, method=Image.Quantize.MEDIANCUT, kmeans=3, dither=Image.Dither.NONE)
    of = np.array(own.getpalette(), np.uint8).reshape(-1, 3)[:FOR_EYES]
    texels[there] = len(palette) + np.asarray(own)[0]
    log('eyes', int(there.sum()), 'texels')
    return np.concatenate([palette, np.concatenate([of, np.full((len(of), 1), round(lit * 255), np.uint8)], 1)]), texels


def matter(lod, tex):
    """The mean colour of what is seen of it, 0..1: what the game tones it from (src/render/creatureMatter.ts)."""
    a, b, c = (lod['pos'][lod['tris'][:, k]] for k in range(3))
    area = np.linalg.norm(np.cross(b - a, c - a), axis=1)
    at = lod['uv'][lod['tris']].mean(1)
    h, w = tex.shape[:2]
    rgb = tex[np.clip(((1 - at[:, 1]) * h).astype(int), 0, h - 1), np.clip((at[:, 0] * w).astype(int), 0, w - 1)]
    return [round(float(v), 3) for v in (rgb * area[:, None]).sum(0) / area.sum() / 255]


def drawn(p, tris, uv, tex, n, yaw, pitch, size, across=None, line=None, ground=None):
    """A body from one side, as a picture: `across` metres wide, its y = 0 `line` of the way down, the ground under that darker if `ground`."""
    across = across or 1.12 * float(np.ptp(p, axis=0).max())
    line = (0.5 + float(p[:, 1].max() + p[:, 1].min()) / 2 / across) if line is None else line
    h, w = tex.shape[:2]
    cy, sy, cx, sx = np.cos(yaw), np.sin(yaw), np.cos(pitch), np.sin(pitch)
    x, z = p[:, 0] * cy - p[:, 2] * sy, p[:, 0] * sy + p[:, 2] * cy
    y, d = p[:, 1] * cx - z * sx, p[:, 1] * sx + z * cx
    im, deep = np.full((size, size, 3), 200, np.uint8), np.full((size, size), -1e9)
    k = size / across
    X, Y = x * k + size / 2, size * line - y * k
    if ground:
        im[int(size * line):] = 170
    for c, tri in enumerate(tris):
        tx, ty = X[tri], Y[tri]
        x0, x1, y0, y1 = int(max(0, tx.min())), int(min(size - 1, tx.max() + 1)), int(max(0, ty.min())), int(min(size - 1, ty.max() + 1))
        den = (ty[1] - ty[2]) * (tx[0] - tx[2]) + (tx[2] - tx[1]) * (ty[0] - ty[2])
        if abs(den) < 1e-9 or x1 < x0 or y1 < y0:
            continue
        gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
        a = ((ty[1] - ty[2]) * (gx - tx[2]) + (tx[2] - tx[1]) * (gy - ty[2])) / den
        b = ((ty[2] - ty[0]) * (gx - tx[2]) + (tx[0] - tx[2]) * (gy - ty[2])) / den
        e = 1 - a - b
        zz = a * d[tri[0]] + b * d[tri[1]] + e * d[tri[2]]
        on = (a >= -0.001) & (b >= -0.001) & (e >= -0.001) & (zz > deep[gy, gx])
        if not on.any():
            continue
        own = uv[tri] if len(uv) == len(p) else uv[c]  # (a place to a point, or to each corner)
        u = a[on, None] * own[0] + b[on, None] * own[1] + e[on, None] * own[2]
        nn = a[on, None] * n[tri[0]] + b[on, None] * n[tri[1]] + e[on, None] * n[tri[2]]
        lit = 0.55 + 0.75 * np.clip(nn @ np.array([0.35 * cy + 0.5 * sy, 0.7, 0.5 * cy - 0.35 * sy]), 0, 1)
        rgb = tex[np.clip(((1 - u[:, 1]) * h).astype(int), 0, h - 1), np.clip((u[:, 0] * w).astype(int), 0, w - 1)]
        im[gy[on], gx[on]] = np.clip(rgb * lit[:, None], 0, 255)
        deep[gy[on], gx[on]] = zz[on]
    return Image.fromarray(im)


def rounded(lod, p):
    """The normals of a level as it is posed, its charts' seams closed: as the game draws it, which has them from the whole mesh."""
    _, one = np.unique(np.round(lod['pos'], 5), axis=0, return_inverse=True)
    one = one.reshape(-1)
    whole = np.zeros((one.max() + 1, 3))
    whole[one] = p
    return mo.normals(whole, one[lod['tris']])[one]


def sheet(out, lod, tex, sk, solved, at, grounded, coats):
    """Moments of its clips side by side, to look at: `at` [(clip, frame, how the eye looks (yaw, pitch), and the coat if not the first)]."""
    from PIL import ImageDraw
    size, tiles = 420, []
    across = 1.18 * float(np.ptp(lod['pos'], axis=0).max()) * (1.0 if grounded else 0.88)
    hangs = float(lod['pos'][:, 1].max()) < 0.25 * across  # (nearly all of it is under where it holds on)
    line = 0.86 if grounded else 0.08 if hangs and float(lod['pos'][:, 1].min()) < -0.5 * across else 0.5  # how far down the picture its y = 0 is
    for name, frame, (yaw, pitch), *coat in at:
        c = next(c for c in solved if c['name'] == name)
        f = min(frame, c['frames'])
        wq, wp = sk.world({b: c['rot'][f, i] for i, b in enumerate(sk.names)}, {b: c['pos'][f, i] for i, b in enumerate(sk.names)})
        p = np.zeros_like(lod['pos'])
        for k in range(4):
            for i in range(len(sk.names)):
                of = (lod['bi'][:, k] == i) & (lod['bw'][:, k] > 0)
                if of.any():
                    p[of] += lod['bw'][of, k][:, None] * (turned_all(wq[i], lod['pos'][of] - sk.head[i]) + wp[i])
        tile = drawn(p, lod['tris'], lod['uv'], coats[coat[0]] if coat else tex, rounded(lod, p), yaw, pitch, size, across, line, grounded)
        ImageDraw.Draw(tile).text((6, 4), f'{name} {f}', fill=(20, 20, 60))
        tiles.append(tile)
    cols = 5
    whole_ = Image.new('RGB', (cols * size, (len(tiles) + cols - 1) // cols * size), (90, 90, 90))
    for i, tile in enumerate(tiles):
        whole_.paste(tile, (i % cols * size, i // cols * size))
    whole_.save(out)


def turned_all(q, v):
    """Rows of points turned by one turn."""
    from rig import qmat
    return v @ np.asarray(qmat(q)).T


def main(argv):
    name = argv[0]
    kind = importlib.import_module(KINDS[name]).kind(name)
    if '--clay' in argv:
        import coded
        coded.sheet(made(kind, name, True), argv[argv.index('--clay') + 1])
        return log('clay')
    if not kind.made:
        source(kind.sculpt or name)
    cache = BUILD / f'{name}_levels.npy'
    if '--quick' in argv and cache.exists():
        lods, tex = np.load(cache, allow_pickle=True)
    else:
        lods, tex = levels(kind, name, '--remake' in argv)
        kept = np.empty(2, object)
        kept[:] = [lods, tex]
        np.save(cache, kept, allow_pickle=True)
    coats = tex if isinstance(tex, dict) else {'base': tex}
    tex = coats.pop('base')
    sk = kind.skeleton()
    solved = kind.clips(sk)
    log(len(solved), 'clips')
    if '--sheet' in argv:
        sheet(argv[argv.index('--sheet') + 1], lods[0], tex, sk, solved, kind.sheet, kind.grounded, coats)
        log('sheet')
    pos = np.concatenate([lod['pos'] for lod in lods])
    box = [round(float(v), 5) for v in (*(pos.min(0) - 0.002), *(pos.max(0) + 0.002))]
    blob = s7m.Blob()
    meta = {
        'id': name, 'plan': 'jointed', 'height': round(kind.height or float(pos[:, 1].max()), 4), 'radius': 0.2, 'box': box,
        'bones': [{'name': n, 'parent': sk.parent[i], 'at': [round(float(v), 5) for v in sk.head[i]]} for i, n in enumerate(sk.names)],
        'anchors': [{'name': n, 'bone': sk.index(b), 'at': [round(float(v), 5) for v in at]} for n, (b, at) in kind.anchors.items()],
        'chains': [{**c, 'bones': [sk.index(b) for b in c['bones']]} for c in kind.chains],
        'parts': [{'name': 'body', 'bones': list(range(len(sk.names))), 'capsules': []}],
        'lods': [s7m.mesh_block(blob, lod, box) for lod in lods],
        'matter': matter(lods[0], tex), 'skins': {'base': [0], **{n: [k + 1] for k, n in enumerate(coats)}},
    }
    meta['pages'] = [s7m.page_block(blob, 'base', *(page(tex, kind.page, eyes(kind, lods[0], tex), kind.eyes[1]) if kind.eyes else page(tex, kind.page)))]
    meta['pages'] += [s7m.page_block(blob, n, *page(other, kind.page)) for n, other in coats.items()]
    meta['clips'] = [keykit.clip_block(blob, sk, c) for c in solved]
    DEST.mkdir(parents=True, exist_ok=True)
    data = s7m.pack(meta, blob)
    (DEST / f'{name}.s7m').write_bytes(data)
    log(f'{DEST / name}.s7m', len(data), 'bytes, height', meta['height'], 'matter', meta['matter'])


if __name__ == '__main__':
    sys.modules['bake'] = sys.modules['__main__']  # (the kinds ask for `Kind` by this name)
    main(sys.argv[1:])
