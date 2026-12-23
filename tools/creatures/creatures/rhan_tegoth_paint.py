"""
Rhan-Tegoth's page (docs/creature_models/rhan_tegoth.md, Phase 18b). The skin Tripo AI painted on each piece is found again where that piece was
laid (rhan_tegoth_whole.cloud) and kept for its lights and darks; the colours are the tale's and the sheet's: near black and wet, blue in the
lights and brown in the shadows; the skin between the filaments a dull tan; "black paws and crab-like claws", polished; the "serpent-locks"
striped in spirals; three "fishy eyes", a clouded yellow about great black pupils; the gills, the end of the proboscis and every little mouth
dark red inside; and the hide he feeds on the colour of old paper, "riddled with a million punctures". Nothing glows.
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
import tripo_paint as tp
from rhan_tegoth_arc import unit
from rhan_tegoth_pieces import smooth


def _hex(c):
    return np.array([(c >> 16) & 255, (c >> 8) & 255, c & 255]) / 255


SKIN, SHADE = _hex(0x625140), _hex(0x211a14)  # the hide between the filaments, a dull tan, and where it goes dark
WET = _hex(0x8b949c)  # where it is wet
FACE, FOLD = _hex(0x63543f), _hex(0x1e1813)  # the head's, and the folds about its eyes
TRUNK, RING = _hex(0x634f3e), _hex(0x2f241c)  # the proboscis, and the wrinkles round it
RED, DEEP = _hex(0x6e221c), _hex(0x2b0b0a)  # inside
EYE, VEIN, IRIS, PUPIL = _hex(0xb8a970), _hex(0x6a4230), _hex(0x94742c), _hex(0x090908)
LIMB, UNDER = _hex(0x4a4139), _hex(0x63533f)  # a limb, and where the tan comes through at its root
PAW, HORN, EDGE = _hex(0x26221f), _hex(0x131315), _hex(0x6d747b)  # a paw, the claw, and the light along it
STRIPE, PALE = _hex(0x221b17), _hex(0x7a6243)  # a lock's two stripes
ROOT, HAIRS = _hex(0x17130f), (_hex(0x37312c), _hex(0x4a3d31), _hex(0x2c2e35), _hex(0x574530), _hex(0x3f3530))  # the fur: its roots, and its five colours
PAPER, STAIN, HOLE = _hex(0x978561), _hex(0x5a4529), _hex(0x1a110a)
SHINE = 0.20  # how much of the wet's light is laid on the hide (the game's own light does the rest)


LIE = np.array([0.0, -0.743, -0.669])  # the way the coat lies on him: down and back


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


def _near(points, normals, cloud, k=5, facing=0.03):
    """The numbers and the shares of the generated points nearest each texel that face its way."""
    d, i = cKDTree(np.concatenate([cloud[0], cloud[1] * facing], 1)).query(np.concatenate([points, normals * facing], 1), k=k)
    w = 1.0 / (d + 0.002)
    return i, w / w.sum(1, keepdims=True)


def _lum(cloud, i, w):
    """The piece's own light and dark about its middle one, 0 to about 2."""
    lum = tp.luma(cloud[2])
    return (lum[i] * w).sum(1) / max(float(np.median(lum)), 1e-3)


def _soft(lum, share, top=1.45):
    """A piece's own lights and darks laid on its colour by `share`: its brightest held down, so that no lamp burns it white."""
    return (1.0 - share + share * np.minimum(lum, top))[:, None]


def _hide(p, n, ao, mist, cloud, far=1.0):
    i, w = _near(p, n, cloud)
    lum = np.clip(_lum(cloud, i, w), 0.25, 2.2)
    blotch = smooth(0.38, 0.68, mist(2.2, 3)) * 0.65 + 0.35 * smooth(0.42, 0.62, mist(6.0, 5))
    col = _over(np.tile(SKIN, (len(p), 1)), SHADE, 0.72 * blotch + 0.25 * far)
    along = p - 0.82 * (p @ LIE)[:, None] * LIE
    col = _over(col, HAIRS[0] * 0.55, 0.80 * smooth(0.44, 0.58, mist(15.0, 9, along)))  # (the coat's shorter growth, under the long)
    col = col * _soft(lum, 0.58)
    wet = smooth(1.15, 1.75, lum) * smooth(-0.2, 0.6, n[:, 1])
    return _over(col, WET, SHINE * wet) * (0.55 + 0.45 * ao)[:, None], lum


def _head(p, n, ao, mist, cloud):
    i, w = _near(p, n, cloud)
    raw = (cloud[3][i] * w[:, :, None]).sum(1)
    lum = np.clip(_lum(cloud, i, w), 0.2, 2.4)
    col = _over(np.tile(FACE, (len(p), 1)), SHADE, 0.7 * smooth(0.40, 0.66, mist(4.0, 7)))
    t, off = whole.prob_at(raw)
    on = smooth(0.185, 0.135, off) * smooth(-0.10, 0.12, t)
    col = _over(col, SHADE, 0.45 * smooth(-0.05, 0.55, n[:, 1]) * (1.0 - on))  # (the crown is turned to every light)
    ring = 0.5 + 0.5 * np.sin(2 * np.pi * (11.0 * t + 1.2 * (mist(9.0, 21) - 0.5)))
    col = _over(col, _over(np.tile(TRUNK, (len(p), 1)), RING, 0.60 * smooth(0.45, 0.95, ring)), on)
    near = np.min([np.linalg.norm(raw - np.asarray(at), axis=1) / r for at, r in pieces.EYES], 0)
    col = _over(col, FOLD, 0.85 * smooth(1.75, 1.12, near) * (0.45 + 0.55 * smooth(0.35, 0.65, mist(16.0, 31))))
    col = _over(col, RED, 0.62 * smooth(1.22, 1.04, near))  # (the wet rim an eye sinks behind)
    col = col * _soft(lum, 0.55, 1.35)
    inside, line = _gill(raw, n, lum, mist)
    col = _over(col, inside, line)
    mouth = smooth(0.90, 1.0, t) * smooth(0.075, 0.045, off)
    col = _over(_over(col, RED * 0.8, 0.8 * smooth(0.94, 1.0, t) * on), DEEP * 0.7, np.maximum(mouth, smooth(0.975, 1.0, t) * smooth(0.11, 0.08, off)))
    wet = smooth(1.2, 1.9, lum) * smooth(-0.3, 0.5, n[:, 1]) * (1.0 - line)
    return _over(col, WET, 0.7 * SHINE * wet) * (0.55 + 0.45 * ao)[:, None]


def _gill(raw, n, lum, mist):
    """The inside of a fold, ribbed and dark red, by the piece as generated: (its colour, how far it is one)."""
    side = np.sign(raw[:, 0])
    on = smooth(0.315, 0.375, np.abs(raw[:, 0])) * smooth(pieces.FOLD_TOP + 0.03, pieces.FOLD_TOP - 0.07, raw[:, 1])
    inward = smooth(0.35, -0.25, n[:, 0] * side)
    rib = smooth(0.25, 0.85, 0.5 + 0.5 * np.sin(2 * np.pi * (15.0 * raw[:, 1] + 5.0 * raw[:, 2]) + 4.0 * (mist(8.0, 41) - 0.5)))
    red = _over(np.tile(RED, (len(raw), 1)), DEEP, 0.75 * rib) * (0.55 + 0.45 * np.clip(lum, 0.3, 1.8))[:, None]
    return red, on * (0.30 + 0.70 * inward)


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


def _shaft(p, n, mist, cloud):
    i, w = _near(p, n, cloud)
    lum, u = np.clip(_lum(cloud, i, w), 0.3, 2.2), (cloud[3][i] * w).sum(1)
    col = _over(np.tile(LIMB, (len(p), 1)), UNDER, smooth(0.42, 0.05, u + 0.35 * (mist(5.0, 71) - 0.5)))
    ring = 0.5 + 0.5 * np.sin(2 * np.pi * (30.0 * u + 0.8 * (mist(10.0, 73) - 0.5)))
    col = _over(col, SHADE, 0.40 * smooth(0.50, 0.95, ring) + 0.3 * smooth(0.45, 0.7, mist(4.0, 77)))
    col = _over(col, PAW, smooth(0.72, 1.0, u)) * _soft(lum, 0.45, 1.35)
    return _over(col, WET, 0.6 * SHINE * smooth(1.15, 1.8, lum) * smooth(-0.3, 0.6, n[:, 1] + 0.3))


def _claw(p, n, mist, cloud):
    i, w = _near(p, n, cloud, facing=0.02)
    lum, raw = np.clip(_lum(cloud, i, w), 0.3, 2.4), (cloud[3][i] * w[:, :, None]).sum(1)
    horn = np.maximum(limbs.jaw_share(raw, 'A'), limbs.jaw_share(raw, 'B'))
    col = _over(np.tile(PAW, (len(p), 1)), HORN, horn) * _soft(lum, 0.60, 1.6)
    streak = smooth(0.55, 0.92, 0.5 + 0.5 * np.sin(9.0 * raw[:, 1] * 2 * np.pi * 0.35 + 5.0 * raw[:, 0] + 3.0 * mist(6.0, 81)))
    col = _over(col, EDGE, 0.34 * horn * streak * smooth(0.0, 0.7, n[:, 1] * 0.4 + np.abs(n[:, 0])))
    return _over(col, WET, 0.6 * SHINE * smooth(1.2, 1.9, lum) * (1.0 - horn))


def _lock(p, n, mist, cloud, tube):
    i, w = _near(p, n, cloud)
    lum, u = np.clip(_lum(cloud, i, w), 0.4, 1.9), (cloud[3][i] * w).sum(1)
    turn = np.arctan2(tube.y[i[:, 0]], tube.x[i[:, 0]])
    band = 0.5 + 0.5 * np.sin(turn + 2 * np.pi * 6.5 * u + 0.7 * (mist(12.0, 91) - 0.5))
    col = _over(np.tile(STRIPE, (len(p), 1)), PALE, smooth(0.42, 0.62, band) * (0.85 - 0.25 * u)) * _soft(lum, 0.50, 1.35)
    col = _over(col, RED, smooth(0.965, 0.990, u))
    return _over(_over(col, DEEP, smooth(0.985, 1.0, u)), WET, 0.5 * SHINE * smooth(1.1, 1.7, lum) * smooth(0.0, 0.7, n[:, 1]))


def _hair(p, n, mist, row):
    joints, _, skin, k, _, _ = row
    d = joints[2] - joints[0]
    u = np.clip((p - joints[0]) @ d / (d @ d), 0.0, 1.0)
    col = _over(np.tile(ROOT, (len(p), 1)), HAIRS[skin], smooth(0.10, 0.62, u))
    col = col * (0.80 + 0.35 * smooth(0.35, 0.65, mist(20.0, 101)))[:, None]
    col = _over(col, WET, 0.16 * smooth(0.45, 0.80, u) * smooth(0.95, 0.80, u) * smooth(0.0, 0.8, n[:, 1]))
    mouth = smooth(0.90, 0.97, u)
    return _over(col, RED, np.maximum(0.9 * mouth, smooth(0.45, 0.75, n @ unit(d)) * smooth(0.7, 0.9, u)))


def _paper(p, n, mist, cloud):
    i, w = _near(p, n, cloud, facing=0.01)
    lum = np.clip(_lum(cloud, i, w), 0.25, 1.7)
    col = _over(np.tile(PAPER, (len(p), 1)), STAIN, 0.85 * smooth(0.42, 0.66, mist(4.0, 111)))
    col = _over(col, STAIN * 0.6, 0.6 * smooth(0.56, 0.74, mist(9.0, 113)))
    crease = 1.0 - np.abs(2.0 * mist(7.0, 117) - 1.0)  # (it has been folded and wrung before now)
    col = _over(col, STAIN * 0.5, 0.65 * smooth(0.93, 0.99, crease))
    holes = np.maximum(smooth(0.62, 0.40, lum), smooth(0.63, 0.70, mist(34.0, 119)) * smooth(0.30, 0.55, mist(3.0, 121)))
    return _over(col * _soft(lum, 0.55, 1.3), HOLE, 0.92 * holes)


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
            page[m] = _hair(p, n, mist, rows[name])
        elif name == 'globe':
            page[m] = _hide(p, n, ao, mist, clouds[name])[0]
        elif name == 'head':
            page[m] = _head(p, n, ao, mist, clouds[name])
        elif stem == 'eye':
            page[m] = _eye(p, name, mist)
        elif stem == 'fold':
            i, w = _near(p, n, clouds[name])
            lum, raw = np.clip(_lum(clouds[name], i, w), 0.2, 2.4), (clouds[name][3][i] * w[:, :, None]).sum(1)
            red, line = _gill(raw, n * [np.sign(p[:, 0].mean()), 1.0, 1.0], lum, mist)
            page[m] = _over(np.tile(_over(FACE[None], SHADE, np.array([0.45]))[0], (len(p), 1)) * _soft(lum, 0.55, 1.35), red, 0.85 * line)
        elif stem == 'shaft':
            page[m] = _shaft(p, n, mist, clouds[name])
        elif stem == 'claw':
            page[m] = _claw(p, n, mist, clouds[name])
        elif stem == 'lock':
            page[m] = _lock(p, n, mist, clouds[name], limbs.tube('lock'))
        else:
            page[m] = _paper(p, n, mist, clouds['hide'])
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
