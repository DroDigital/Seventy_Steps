"""
Azathoth's page (docs/creature_models/azathoth.md, Phase 20d): the colours Tripo AI made each piece with, found again where that piece was laid
(tripo_colours.py `own`; the author's rule, docs/DECISIONS.md 2026-12-24), with the light it painted in taken out and the four pieces brought to one
brightness. What the tale asks beyond that is laid over: the orange heat is drawn out of the domes ("black Azathoth"), the insides of his mouths are a
dead violet going to nothing, and far in are teeth, rows of them, too many, of which nothing is seen till the mouths stand wide. No eye, no star, and
nothing on the page glows (the whirl is the game's: src/render/shaders/whirl.ts).

Since 2026-12-28 he wears the generator's own pictures (azathoth_wear.py, mends/azathoth.py), and the teeth are painted into the mouth's. Of this page
only what is swallowed down in his throats is seen (azathoth_throats.py); the rest is only what build.py lays on the undressed model, and wear.py
takes off again.
"""

from __future__ import annotations

import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

import azathoth_pieces as pieces
import azathoth_rig as rig_
import azathoth_whole as whole
import mesh_ops
import tripo
import wear_sheet
from azathoth_pieces import smooth
from azathoth_throats import swallowed
from shells import STAYS, coloured


def _hex(c):
    return np.array([(c >> 16) & 255, (c >> 8) & 255, c & 255]) / 255


NIGHT = _hex(0x090808)  # the hollow, and what is far down in a fold
GUM, DEAD, THROAT = _hex(0x4c3f4c), _hex(0x3a2b43), _hex(0x07060a)
TOOTH = _hex(0x9c927a)
MIDDLE = 0.20  # how light the middle of him is: every piece's is brought to it
OWN = {  # how far about a point (piece heights) its broad light is judged, and how strong a colour is let stand (how much of that light is taken out: `STAYS`)
    'mass': dict(reach=0.30, most=0.10), 'mouth': dict(reach=0.25, most=0.10),
    'rope': dict(reach=0.14, most=0.10), 'dome': dict(reach=0.45, most=0.030)}


def _over(col, to, share):
    return col + (to - col) * np.clip(share, 0.0, 1.0)[:, None]


def _pieces(surf):
    """The number of the shell each texel is of: the mesh's connected shells (its points welded), each the piece its points lie by."""
    lod = surf.lod
    _, at = np.unique(np.round(lod['pos'], 5), axis=0, return_inverse=True)
    at = at.ravel()
    tris = at[lod['tris']]
    a, b = np.concatenate([tris[:, 0], tris[:, 1]]), np.concatenate([tris[:, 1], tris[:, 2]])
    label = connected_components(coo_matrix((np.ones(len(a), np.int8), (a, b)), shape=(at.max() + 1, at.max() + 1)), directed=False)[1][at]
    of = whole.told(lod['pos'])[0]
    votes = np.zeros((label.max() + 1, of.max() + 1), np.float32)
    np.add.at(votes, (label, of), 1.0)
    mine = votes.argmax(1)[label]
    names = np.full(surf.mask.shape, -1)
    names[surf.mask] = mine[lod['tris'][surf.tri[surf.mask], 0]]
    return names


def _raw(p, kind, place):
    """Where each texel was on its piece as generated, and which way it faced there."""
    q, t = pieces.whole(kind)[:2]
    d, i = cKDTree(place(q)).query(p, k=4)
    w = 1.0 / (d + 0.004)
    w = (w / w.sum(1, keepdims=True))[:, :, None]
    n = mesh_ops.normals(np.asarray(q, float), np.asarray(t, int))
    return (q[i] * w).sum(1), (n[i] * w).sum(1)


def _own(raw, faced, kind):
    """The piece's own colour there, and how light it is against the middle of the piece."""
    return coloured(pieces.piece(kind)[:3], raw, faced, MIDDLE, **STAYS, **OWN[kind])


def _folds(col, ao, share=0.55):
    return _over(col, NIGHT, share * smooth(0.60, 0.25, ao))


def _mass(raw, faced, ao):
    r = np.hypot(raw[:, 0], raw[:, 2])
    return _over(_folds(_own(raw, faced, 'mass')[0], ao), NIGHT, 0.92 * smooth(0.62, 0.40, r) * smooth(0.55, 0.35, raw[:, 1]))  # the hollow


def _dome(raw, faced, ao):
    """(Its smooth top has nothing to break the light: a little darker than the rest, it is as black as they are.)"""
    return _folds(_own(raw, faced, 'dome')[0] * 0.86, ao)


def _rope(raw, faced, ao):
    return _folds(_own(raw, faced, 'rope')[0], ao)


def _mouth(raw, faced, ao, n):
    """The folds and the lips are the piece's own; inside, that goes to a dead violet and to nothing, and the teeth are far in, row behind row."""
    col, lum = _own(raw, faced, 'mouth')
    x, y, z = raw.T
    many = len(raw)
    ring = np.hypot(x / 0.175, (y - 0.56) / 0.215)  # 1 at the lips' inner edge
    to = np.stack([-x, 0.56 - y, np.full(many, 0.12)], 1)
    faces = np.einsum('nk,nk->n', n, to / np.linalg.norm(to, axis=1, keepdims=True))  # (the inside looks to its middle, and out)
    inside = smooth(1.42, 1.16, ring) * smooth(0.0, 0.35, faces) * smooth(-0.20, -0.12, z)
    phi = np.arctan2((y - 0.56) / 0.215, x / 0.175)
    deep = 0.35 - 0.11 * np.sin(phi) - z  # metres of the piece in from the lips' edge, which slopes: the lower stands out
    phi = phi / (2 * np.pi)
    flesh = _over(np.tile(GUM, (many, 1)), DEAD, smooth(0.04, 0.20, deep)) * (0.50 + 0.50 * np.clip(lum, 0.4, 1.4))[:, None]
    wall = _over(col, flesh, 0.35 + 0.65 * smooth(0.02, 0.14, deep))  # (its own at the edge, the violet from there in)
    wall = _over(wall, THROAT, 0.96 * smooth(0.20, 0.38, deep))
    for row, (at, many) in enumerate(((0.085, 26), (0.145, 31), (0.205, 23))):
        u = phi * many + 0.37 * row + 0.25 * np.sin(phi * 40.0 + row)
        size = 0.55 + 0.45 * np.sin(np.floor(u) * 2.4 + row)  # (no two alike)
        tooth = smooth(0.46, 0.30, np.abs(u - np.floor(u) - 0.5) * (1.0 + 7.0 * np.maximum(deep - at, 0.0) / 0.05)) * smooth(0.020 + 0.018 * size, 0.012 + 0.016 * size, np.abs(deep - at))
        wall = _over(wall, TOOTH * (0.78 - 0.20 * row), 0.92 * tooth)
    out = _folds(col, ao)
    return np.where((inside > 0.5)[:, None], wall, _over(out, wall, inside))


_WORN = {}


def _as_worn(p, kind, place):
    """The piece's picture there, in the light he wears it in (mends/azathoth.py), so that the dark comes over it without an edge."""
    if kind not in _WORN:
        _WORN[kind] = tripo.Body('azathoth_' + kind, 1.0)
        _WORN[kind].tex = wear_sheet.original('azathoth_' + kind)
    return _WORN[kind].colour(_raw(p, kind, place)[0])


PAINTS = {'mass': _mass, 'dome': _dome, 'rope': _rope, 'mouth': _mouth}


def paint(surf, kit, skin, mod, sk):
    page = np.zeros(surf.pos.shape)
    which = _pieces(surf)
    for k, (name, kind, place, _) in enumerate(whole.laid()):
        m = surf.mask & (which == k)
        if m.any():
            more = (surf.nrm[m] @ rig_.mouth_frame(int(name[6:]))[1].T,) if kind == 'mouth' else ()  # (which way it faces, on the piece)
            page[m] = PAINTS[kind](*_raw(surf.pos[m], kind, place), surf.ao[m], *more)
            if kind != 'mouth':
                gone = swallowed(surf.pos[m])
                page[m] = np.where((gone > 0.4)[:, None], _over(_as_worn(surf.pos[m], kind, place), THROAT, 0.94 * smooth(0.5, 1.0, gone)), page[m])
    return np.clip(page, 0.0, 1.0), np.zeros(surf.mask.shape)
