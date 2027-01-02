"""
Rhan-Tegoth's page (docs/creature_models/rhan_tegoth.md, Phase 18b; its own texture again, 2026-12-24). Each piece wears the colours Tripo AI made it
in, found again where that piece was laid (rhan_tegoth_whole.cloud): the blue-black warted globe, the head, its red gills and its proboscis, the
claws, the locks and their spiral stripe, each filament of the fur with its red mouth, the hide like old paper. The light painted into them is evened,
their highlights are held, and all the pieces, which came some grey, some a strong blue, are brought to one wet brown (`tripo_match`): a grey or a
blue the moon turns to ultramarine all over. By the sheet, too, the shadows go "brown" and the filaments' mouths red, and what the texture has in hair
lines is drawn broad enough to be seen: the locks' "spiral stripes", the wrinkles round the proboscis, the rings of the limbs. The three eyes are made
here, a clouded yellow about great black pupils, and so are the holes in what he feeds on, "riddled with a million punctures". Nothing glows.

Since 2026-12-28 he wears the generator's own pictures (rhan_tegoth_wear.py), his three eyes with them, and the locks' stripe and the holes are drawn
on those (mends/rhan_tegoth.py). Of this page nothing is seen: it is only what build.py lays on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

import rhan_tegoth_fur as fur
import rhan_tegoth_limbs as limbs
import rhan_tegoth_pieces as pieces
import rhan_tegoth_rig as rig_
import rhan_tegoth_whole as whole
import tripo_colours
import tripo_page as page_
import tripo_paint as tp
from rhan_tegoth_arc import unit
from rhan_tegoth_pieces import smooth
from tripo_match import cast, matched


def _hex(c):
    return np.array([(c >> 16) & 255, (c >> 8) & 255, c & 255]) / 255


DARK = np.array([1.16, 0.985, 0.74])  # what every piece of him leans to: a wet brown
TAN = _hex(0x7a6243)  # the locks' paler stripe, and the proboscis between its wrinkles
BROWN, RED = _hex(0x4b3826), _hex(0x6a2620)  # what his shadows go to, and the little mouths
EYE, VEIN, IRIS, PUPIL = _hex(0xb8a970), _hex(0x6a4230), _hex(0x94742c), _hex(0x090908)
PAPER, HOLE = _hex(0x978561), _hex(0x1a110a)
# each piece: how bright its middle is laid (near black he could not be made out in his own hall), how much of its painted light is evened, how far it is
# brought to DARK (the paper is another stuff and keeps its own), how much of each place's own hue is left it (the limb came blue and orange, the crown
# blue; what is red is left red), how much of its fine light is evened
LAID = {
    'globe': (0.21, 0.0, 0.8, 0.6, 0.0),
    'head': (0.23, 0.70, 0.8, 0.35, 0.2),
    'fold': (0.21, 0.60, 0.7, 0.6, 0.0),
    'shaft': (0.20, 0.50, 0.9, 0.25, 0.65),
    'claw': (0.14, 0.45, 0.8, 0.6, 0.0),
    'lock': (0.19, 0.30, 0.8, 0.5, 0.0),
    'fur': (0.18, 0.0, 0.8, 1.0, 0.0),
    'hide': (0.36, 0.50, 0.0, 1.0, 0.0),
}


def _pieces(surf, sk):
    """The name of the shell each texel is of: the mesh's connected shells (its points welded), each the piece its points lie by."""
    lod = surf.lod
    _, at = np.unique(np.round(lod['pos'], 5), axis=0, return_inverse=True)
    at = at.ravel()
    tris = at[lod['tris']]
    a, b = np.concatenate([tris[:, 0], tris[:, 1]]), np.concatenate([tris[:, 1], tris[:, 2]])
    label = connected_components(coo_matrix((np.ones(len(a), np.int8), (a, b)), shape=(at.max() + 1, at.max() + 1)), directed=False)[1][at]
    shells = whole.meshes()
    tree, of = cKDTree(np.concatenate([s[1] for s in shells])), np.repeat(np.arange(len(shells)), [len(s[1]) for s in shells])
    votes = np.zeros((label.max() + 1, len(shells)), np.float32)
    np.add.at(votes, (label, of[tree.query(lod['pos'])[1]]), 1.0)
    mine = votes.argmax(1)[label]
    names = np.full(surf.mask.shape, -1)
    names[surf.mask] = mine[lod['tris'][surf.tri[surf.mask], 0]]
    return names, [s[0] for s in shells]


def _over(col, to, share):
    return col + (to - col) * np.clip(share, 0.0, 1.0)[:, None]


def _soft(lum, share, top=1.45):
    """(for hastur_paint.py) A piece's own lights and darks laid on its colour by `share`: its brightest held down, so that no lamp burns it white."""
    return (1.0 - share + share * np.minimum(lum, top))[:, None]


def _near(points, normals, cloud, k=5, facing=0.03):
    """The numbers and the shares of the generated points nearest each texel that face its way."""
    d, i = cKDTree(np.concatenate([cloud[0], cloud[1] * facing], 1)).query(np.concatenate([points, normals * facing], 1), k=k)
    w = 1.0 / (d + 0.002)
    return i, w / w.sum(1, keepdims=True)


def _globe(cloud):
    """The globe's colours under one light: Tripo lit it blue from one side and brown from beneath, and its underside stands again, turned over, where
    its first head was; so each of the two is evened by itself, its broad colour as well as its broad light, and they meet without a line."""
    p, n, c, raw = cloud[:4]
    out = np.empty_like(c)
    turned = np.arange(len(p)) >= len(p) - _again(raw)
    middle = np.median(c, axis=0)
    for on in (turned, ~turned):
        q = np.concatenate([p[on], 0.30 * n[on]], 1)
        some = np.random.default_rng(5).permutation(len(q))[:4000]
        d, i = cKDTree(q[some]).query(q, k=48)
        w = np.exp(-(d / 0.30) ** 2) + 1e-6
        broad = (c[on][some][i] * w[:, :, None]).sum(1) / w.sum(1, keepdims=True)
        out[on] = c[on] * (middle / np.maximum(broad, 0.03)) ** 0.85
    return out


def _again(raw):
    """How many of the globe's points are its underside turned over: they were laid after the others (whole.cloud)."""
    high = np.flatnonzero(raw[:, 1] > pieces.TURNED[1])
    return len(raw) - int(high.min())


def _own(kind, p, n, cloud):
    """The piece's own colours at each texel, evened and brought to its place among the others, and how light each is of its middle."""
    middle, share, pull, left, fine = LAID[kind]
    col = _globe(cloud) if kind == 'globe' else cloud[2]
    laid = (cloud[0], cloud[1], matched(col, cast(col), DARK, pull), np.zeros((len(col), 1)))
    col, lum, _ = tripo_colours.own(p, n, laid, middle, reach=0.30, share=share, knee=1.5, top=2.2)
    red = smooth(0.30, 0.50, (col[:, 0] - col[:, 1:].max(1)) / np.maximum(col[:, 0], 1e-3))
    col = page_.toward(col, DARK, (1.0 - left) * (1.0 - red * (kind in ('globe', 'head', 'fold'))))  # (the gills and the lips stay red)
    return col * np.maximum(lum, 0.15)[:, None] ** -fine, lum


def _browned(col, lum):
    """Brown in the shadows, the lights left the blue they are."""
    return page_.toward(col, BROWN, 0.5 * smooth(1.05, 0.45, lum))


def _marked(kind, col, near, at, tube, mist):
    """What the texture has in hair lines, or not at all, drawn broad enough to be seen at ten feet: the locks' "spiral stripes", the wrinkles round
    the proboscis, the rings of the limbs. `at`, the place on the piece as generated of each of the points `near` a texel."""
    i, w = near
    if kind == 'head':
        t, off = whole.prob_at((at[i] * w[:, :, None]).sum(1))
        on = smooth(0.185, 0.135, off) * smooth(-0.10, 0.12, t) * smooth(1.02, 0.90, t)
        ring = smooth(0.45, 0.95, 0.5 + 0.5 * np.sin(2 * np.pi * (11.0 * t + 1.2 * (mist(9.0, 21) - 0.5))))
        return page_.toward(col, TAN, 0.55 * on) * (1.0 + on * (0.30 - 0.60 * ring))[:, None]
    u = (at[i] * w).sum(1)
    if kind == 'lock':
        turn = np.arctan2(tube.y[i[:, 0]], tube.x[i[:, 0]])
        band = smooth(0.40, 0.64, 0.5 + 0.5 * np.sin(turn + 2 * np.pi * 6.5 * u + 0.7 * (mist(12.0, 91) - 0.5)))
        return _over(page_.toward(col, TAN, 0.6 * band) * (0.62 + 0.88 * band)[:, None], RED, smooth(0.965, 0.990, u))
    ring = smooth(0.50, 0.95, 0.5 + 0.5 * np.sin(2 * np.pi * (30.0 * u + 0.8 * (mist(10.0, 73) - 0.5))))
    return col * (1.08 - 0.34 * ring)[:, None]


def _eye(p, name, mist):
    k = rig_.EYES.index(name)
    at, r = pieces.EYES[k]
    v = p - pieces.head_place(np.asarray(at))
    v = v / np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-9)
    off = np.degrees(np.arccos(np.clip(v @ unit(np.array([0.0, -0.16, 1.0])), -1.0, 1.0)))
    cloud = mist(22.0, 63)
    col = _over(np.tile(EYE, (len(p), 1)), VEIN, 0.75 * smooth(0.50, 0.72, mist(17.0, 61)) * smooth(40.0, 66.0, off))
    col = _over(col, VEIN * 0.5, 0.9 * smooth(54.0, 80.0, off))
    col = _over(col, IRIS * 0.55, smooth(57.0, 52.0, off))
    col = _over(col, IRIS * (0.75 + 0.6 * cloud)[:, None], smooth(52.0, 47.0, off))
    col = _over(col, PUPIL, smooth(39.0, 33.0, off))
    col = _over(col, _hex(0x4a4f4c), 0.26 * smooth(6.0, 38.0, off) * smooth(42.0, 38.0, off))  # (a film over it, as a dead fish's)
    gleam = np.degrees(np.arccos(np.clip(v @ unit(np.array([-0.30, 0.42, 0.86])), -1.0, 1.0)))
    return _over(col, _hex(0x9aa5a8), 0.60 * smooth(8.0, 5.0, gleam))


def _hair(p, n, row):
    """A filament as the tuft was made: its own colours along it and round it, to the red mouth at its end."""
    joints, _, skin, _, _, _ = row
    d = joints[2] - joints[0]
    u = np.clip((p - joints[0]) @ d / (d @ d), 0.0, 1.0)
    d = unit(d)
    side = unit(np.cross(d, [0.31, 0.12, 0.94]))
    turn = np.arctan2(n @ np.cross(d, side), n @ side)
    tube = fur.tube(skin % 2)
    way = np.arctan2(tube.y, tube.x)
    near = cKDTree(np.stack([tube.u, 0.05 * np.cos(way), 0.05 * np.sin(way)], 1))
    dist, i = near.query(np.stack([u, 0.05 * np.cos(turn), 0.05 * np.sin(turn)], 1), k=6)
    w = 1.0 / (dist + 0.01)
    own = matched(tube.C, cast(tube.C), DARK, LAID['fur'][2])
    col = (own[i] * (w / w.sum(1, keepdims=True))[:, :, None]).sum(1) * LAID['fur'][0] / float(np.median(tp.luma(tube.C)))
    col = tripo_colours.held(col, 1.5 * LAID['fur'][0], 2.2 * LAID['fur'][0]) * (0.72 + 0.28 * smooth(0.0, 0.5, u))[:, None]
    return _over(col, RED, np.maximum(0.8 * smooth(0.90, 0.97, u), smooth(0.45, 0.75, n @ d) * smooth(0.7, 0.9, u)))


def _paper(col, lum, mist):
    holes = np.maximum(smooth(0.62, 0.40, lum), smooth(0.63, 0.70, mist(34.0, 119)) * smooth(0.30, 0.55, mist(3.0, 121)))
    return _over(page_.toward(col, PAPER, 0.5), HOLE, 0.92 * holes)


def paint(surf, kit, skin, mod, sk):
    page = np.zeros(surf.pos.shape)
    which, called = _pieces(surf, sk)
    clouds, rows = whole.cloud(), {f'fur{r[3]}': r for r in fur.strands()}
    for k in np.unique(which[surf.mask]):
        m = surf.mask & (which == k)
        p, n, ao, name = surf.pos[m], surf.nrm[m], surf.ao[m], called[k]

        def mist(scale, seed, q=p):
            return _mist(q, scale, seed)
        stem = name.rstrip('0123456789LRfmh')
        if name in rows:
            page[m] = _hair(p, n, rows[name])
        elif stem == 'eye':
            page[m] = _eye(p, name, mist)
        else:
            kind = stem if stem in LAID else name if name in LAID else 'hide'
            col, lum = _own(kind, p, n, clouds[name if name in clouds else 'hide'])
            if kind in ('lock', 'head', 'shaft'):
                col = _marked(kind, col, _near(p, n, clouds[name]), clouds[name][3], limbs.tube('lock'), mist)
            page[m] = (_paper(col, lum, mist) if kind == 'hide' else page_.calm(_browned(col, lum), 0.48)) * (0.62 + 0.38 * ao)[:, None]
    return np.clip(page, 0.0, 1.0), np.zeros(surf.mask.shape)


def _mist(p, per_metre, seed, octaves=3):
    """Smooth noise at points of the body's own space, 0..1 (paint.Kit.noise, for a few points at a time)."""
    from paint import _value_noise
    out, amp, total = np.zeros(len(p)), 1.0, 0.0
    for o in range(octaves):
        out += amp * _value_noise((p * per_metre * 2 ** o)[None], seed + 17 * o)[0]
        total += amp
        amp *= 0.5
    return out / total
