"""
The Yekubian's page (docs/creature_models/yekubian.md, Phase 18a; its own texture again, 2026-12-24). Each piece wears the colours Tripo AI made it
in, found again where it was laid (yekubian_whole.cloud) and evened (`tripo_colours.own`): "a gigantic, pale-grey worm", its rings and wrinkles, the
purple comb with its paler foot, the legs and the arms going black at the claws. The trunk came a violet grey and the arms a bone white: both are
brought to one pale grey that leans a little warm (`tripo_match`; a violet one stood blue and magenta by moon), and each arm goes over to the trunk's
own hide at its root, so that it grows out of the flank. The comb's purple and the red at the legs' joints are let down, or the night's grade keeps
them neon; the disc is laid duller than the hide, because it looks straight into a lantern and burnt to the white of an eye; its rim is the comb's
purple and its orifice a deep one. Made here, for Tripo made none: the folds that draw the disc in to it, the "flexible red spikes", the cilia, and
the broken night sky in every plate of its box, the plate it holds to you a little the brightest. Nothing glows.
"""

from __future__ import annotations

import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

import yekubian_body as trunk_
import yekubian_box as box_
import yekubian_rig as rig_
import yekubian_whole as whole
from tripo_colours import luma, own
from tripo_match import cast, matched
from yekubian_body import smooth


def _hex(c):
    return np.array([(c >> 16) & 255, (c >> 8) & 255, c & 255]) / 255


GREY, PURPLE = np.array([1.06, 1.0, 0.89]), np.array([1.10, 0.94, 1.02])  # what its hide leans to, and its comb
WET = _hex(0xf2f0ea)
RIM = _hex(0x65545c)  # the disc's rim, a dull purple
HOLE, PIT = _hex(0x392e35), _hex(0x100a0c)  # the orifice, and down it: hardly purple, for what lies so dark goes violet by lantern
RED, ROOT, POINT = _hex(0x522624), _hex(0xae9f98), _hex(0x2a100f)  # a spike
STRAND, STRAND_TIP = _hex(0xaea4a2), _hex(0x5c4d54)  # a cilium
STEEL = _hex(0x626770)
CLOUD, SKY, STORM = _hex(0xf4f5f2), _hex(0x7f8a97), _hex(0x1c2027)  # what its box shows
MIRROR = (0.38, 0.12, 0.08)  # how bright it shows it: at the least, more on a plate that looks up, more on the one it holds to you
CALM = {'trunk': 0.24, 'comb': 0.20, 'arm': 0.24, 'fore': 0.24, 'leg': 0.13}  # no piece more saturated than this: the night's grade keeps a stronger purple or red vivid
SHOULDER = (0.10, 0.18)  # how far down an arm the trunk's own hide goes whole, and where it is gone (metres)

# each piece: what it leans to and how far it is brought to it, its middle brightness, how it is evened, and how much of its light its deepest crease keeps
PIECES = {
    'trunk': (GREY, 0.9, dict(middle=0.40, reach=0.30, share=0.75, knee=1.25, top=1.55), 0.62),
    'comb': (PURPLE, 0.8, dict(middle=0.24, reach=0.10, share=0.3, knee=1.5, top=2.0, ), 0.70),
    'arm': (GREY, 0.9, dict(middle=0.33, reach=0.10, share=0.4, knee=1.3, top=1.7), 0.65),
    'fore': (GREY, 0.9, dict(middle=0.31, reach=0.10, share=0.4, knee=1.3, top=1.8, rich=0.6), 0.65),
    'leg': (GREY, 0.8, dict(middle=0.28, reach=0.10, share=0.4, knee=1.4, top=1.8), 0.65),
}


def _pieces(surf, sk):
    """The name of the piece each texel is of: the mesh's connected shells (its points welded: a page's seams split them), each the piece
    its points lie by."""
    lod = surf.lod
    _, at = np.unique(np.round(lod['pos'], 5), axis=0, return_inverse=True)
    at = at.ravel()
    tris = at[lod['tris']]
    a, b = np.concatenate([tris[:, 0], tris[:, 1]]), np.concatenate([tris[:, 1], tris[:, 2]])
    label = connected_components(coo_matrix((np.ones(len(a), np.int8), (a, b)), shape=(at.max() + 1, at.max() + 1)), directed=False)[1][at]
    _, _, which, called = whole.dense(sk.names)
    tree = cKDTree(whole.dense(sk.names)[0])
    near = which[tree.query(lod['pos'], k=5)[1]]
    votes = np.zeros((label.max() + 1, len(called)))
    for k in range(near.shape[1]):
        np.add.at(votes, (label, near[:, k]), 1.0)
    of = votes.argmax(1)[label]
    names = np.full(surf.mask.shape, '', dtype='<U16')
    names[surf.mask] = np.array(called)[of[lod['tris'][surf.tri[surf.mask], 0]]]
    return names


def _calm(col, most):
    """Colours let down to the saturation `most`, each as light as it was."""
    high, grey = col.max(-1), luma(col)[..., None]
    over = np.maximum((high - col.min(-1)) / np.maximum(high, 1e-6) / most, 1.0)[..., None]
    calm = grey + (col - grey) / over
    return calm


def _over(col, to, share):
    return col + (to - col) * np.clip(share, 0.0, 1.0)[:, None]


def _worn(kind, p, n, ao, cloud):
    """A piece in its own colours."""
    lean, share, how, least = PIECES[kind]
    laid = (cloud[0], cloud[1], matched(cloud[2], cast(cloud[2]), lean, share), np.zeros((len(cloud[0]), 1)))
    return _calm(own(p, n, laid, **how)[0], CALM[kind]) * (least + (1.0 - least) * ao)[:, None]


def _trunk(p, n, ao, mist, cloud):
    """The trunk, and the disc's rim and its hole."""
    s, a, b = trunk_.rest().near(p)
    col = _worn('trunk', p, n, ao, cloud)
    r = np.hypot(a, b)
    face = smooth(0.17, 0.08, s)
    ray = smooth(0.35, 0.95, 0.5 + 0.5 * np.cos(17.0 * np.arctan2(b, a) + 3.0 * mist(4.0, 21)))
    folds = 0.50 * ray * smooth(0.245, 0.150, r + 0.05 * (mist(5.0, 23) - 0.5)) + 0.35 * smooth(0.165, 0.125, r)
    col = col * (1.0 - face * (0.22 + 0.78 * np.clip(folds, 0.0, 0.75)))[:, None]
    rim = smooth(0.205, 0.262, r + 0.03 * (mist(12.0, 7) - 0.5)) * smooth(0.21, 0.10, s)
    col = _over(col, RIM * 0.75 * (0.80 + 0.45 * mist(14.0, 9))[:, None], 0.75 * rim)
    col = _over(col, HOLE * 0.8, 0.95 * smooth(0.150, 0.095, r) * smooth(0.24, 0.17, s))
    return _over(col, PIT, smooth(0.115, 0.085, r) * smooth(0.030, 0.085, s) * smooth(0.30, 0.24, s))


def _rooted(col, p, ao, mist, cloud, which):
    """An arm's own colours, with the hide of the trunk it stands on laid over its root, folds and mottling and all, so that it grows out of
    the flank: read where each point lies over the trunk's skin."""
    root, elbow, _ = rig_.arm(which)
    line = trunk_.rest()
    s, a, b = line.near(p)
    out = a[:, None] * np.array([1.0, 0.0, 0.0]) + b[:, None] * line.at(s)[2]
    out = out / np.linalg.norm(out, axis=1, keepdims=True)
    skin = line.at(s)[0] + np.hypot(*rig_.SHOULDER[which[1:]]) * out  # (as far from the trunk's middle as its root is)
    hide = _trunk(skin, out, ao, mist, cloud)
    far = (p - root) @ (elbow - root) / np.linalg.norm(elbow - root) + 0.05 * (mist(9.0, 91) - 0.5)
    return _over(col, hide, smooth(SHOULDER[1], SHOULDER[0], far))


def _spike(u, n, mist, k):
    col = _over(np.tile(ROOT, (len(u), 1)), RED, smooth(0.05, 0.34, u + 0.10 * (mist(24.0, 3 + k) - 0.5)))
    col = _over(col, POINT, 0.85 * smooth(0.62, 1.0, u))
    ring = 0.5 + 0.5 * np.sin(2 * np.pi * u * 13.0)
    col = col * (0.80 + 0.26 * ring)[:, None]
    return _over(col, WET * [1.0, 0.88, 0.86], 0.24 * smooth(0.45, 0.95, n[:, 1]) * smooth(0.55, 0.9, ring))


def _box(p, n, mist):
    """Each plate one flat sheet of dark metal: a broken night sky in it, torn clouds over a storm-dark foot, no two alike."""
    way = box_.face()[1]
    out = np.zeros((len(p), 3))
    key = np.round(n * 6.0).astype(int)
    _, plate = np.unique(key, axis=0, return_inverse=True)
    for k in range(plate.max() + 1):
        on = np.flatnonzero(plate == k)
        q, m = p[on], n[on].mean(0)
        m = m / np.linalg.norm(m)
        x = np.cross([0.0, 1.0, 0.0] if abs(m[1]) < 0.85 else [0.0, 0.0, 1.0], m)
        x = x / np.linalg.norm(x)
        y = np.cross(m, x)
        lean = 0.9 * np.sin(2.4 * k + 0.6)
        u, v = q @ x, q @ y
        u, v = (u - u.mean()) / 0.16, (v - v.mean()) / 0.15
        tall = v + lean * u + 0.9 * (mist(7.0, 81 + 3 * k)[on] - 0.5)
        torn = smooth(-0.10, 0.10, np.sin(3.1 * tall + 1.7 * k) + 1.6 * (mist(13.0, 83 + 5 * k)[on] - 0.5))
        sky = _over(np.tile(SKY, (len(on), 1)), CLOUD, torn * smooth(-0.9, 0.3, tall))
        sky = _over(sky, STORM, 0.9 * smooth(-0.15, -0.75, tall + 0.35 * torn))
        crack = smooth(0.10, 0.02, np.abs(u * np.cos(1.1 * k) + v * np.sin(1.1 * k) - 0.25 * np.sin(2.0 * k)))
        sky = _over(sky, STEEL, 0.8 * crack)
        bright = MIRROR[0] + MIRROR[1] * max(float(m[1]), 0.0) + (MIRROR[2] if m @ way > 0.9 else 0.0)
        out[on] = sky * bright
    return out


def paint(surf, kit, skin, mod, sk):
    page = np.zeros(surf.pos.shape)
    pieces, clouds = _pieces(surf, sk), whole.cloud()
    for piece in np.unique(pieces[surf.mask]):
        m = surf.mask & (pieces == piece)
        p, n, ao = surf.pos[m], surf.nrm[m], surf.ao[m]

        def mist(scale, seed, on=m):
            return np.asarray(kit.noise(scale, seed=seed))[on]
        stem = piece.rstrip('0123456789').rstrip('LR')
        if piece == 'trunk':
            page[m] = _trunk(p, n, ao, mist, clouds['trunk'])
        elif stem == 'arm':
            page[m] = _rooted(_worn('arm', p, n, ao, clouds[piece]), p, ao, mist, clouds['trunk'], piece[len(stem):])
        elif stem in PIECES:
            page[m] = _worn(stem, p, n, ao, clouds[piece])
        elif stem in ('spk', 'spike'):
            k = int(piece[len(stem):])
            page[m] = _spike(np.clip(_along(p, clouds, piece), 0.0, 1.0), n, mist, k) * (0.86 * (0.70 + 0.32 * ao))[:, None]
        elif stem == 'cil':
            u = np.clip(_along(p, clouds, piece), 0.0, 1.0)
            page[m] = _over(np.tile(STRAND, (len(u), 1)), STRAND_TIP, smooth(0.25, 0.95, u)) * 0.92
        else:
            page[m] = _box(p, n, mist)
    return np.clip(page, 0.0, 1.0), np.zeros(surf.mask.shape)


def _along(p, clouds, piece):
    """How far along the spike or the strand it is of each point is, 0 at the root."""
    at = [(q, u) for name, (q, _, _, u) in clouds.items() if name.split('.')[0] == piece]
    q, u = np.concatenate([a for a, _ in at]), np.concatenate([b for _, b in at])
    d, i = cKDTree(q).query(p, k=3)
    return u[i].mean(1)
