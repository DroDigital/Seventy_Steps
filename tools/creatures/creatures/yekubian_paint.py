"""
The Yekubian's page (docs/creature_models/yekubian.md, Phase 18a). The skin Tripo AI painted on each piece is found again where that piece was
laid (yekubian_whole.cloud); of the trunk's only its fine wrinkles are kept, for it was painted lit from one side, and the grooves between
its rings, half smoothed away on so few triangles, are drawn in from the dense shell. Over them the tale's and the sheet's own colours: "a
gigantic, pale-grey worm", wet, a little pink where it creases, darker down the back; the rim of the disc and "a curious purple comb" dull
purple, the "purple central orifice" deep; the "flexible red spikes" dark red with paler roots; the legs and the arms grey going to black at
the claws, each arm growing out of the hide at its shoulder; the fan a thin veined grey membrane. Its box is dark polished steel with a
broken night sky in every plate, each its own, the plate it holds to you a little the brightest. Nothing glows.

Since 2026-12-28 it wears the generator's own pictures (yekubian_wear.py, mends/yekubian.py), the box with its sky too. Of this page only the
red spikes and the fringe are seen; the rest is only what build.py lays on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

import mesh_ops
import tripo_paint as tp
import yekubian_body as trunk_
import yekubian_box as box_
import yekubian_rig as rig_
import yekubian_whole as whole
from yekubian_body import smooth


def _hex(c):
    return np.array([(c >> 16) & 255, (c >> 8) & 255, c & 255]) / 255


# the game lifts a grey body's own colours by up to 2.5 (render/spriteTone.ts BOOST_MOST), so every hue here is laid at under half the
# strength it is meant to be seen at: at the full one its comb and rim stood violet by moon, its creases magenta; and the hide leans a
# little warm, as the Dhole's and the moon-beast's: a grey with no hue at all is given the night's, and stood blue
PALE, DULL = _hex(0xcbc6ba), _hex(0xada8a0)  # the hide, and where it is duller
BACK = _hex(0x74706b)  # darker down the back
PINK, DEEP = _hex(0xb8a19b), _hex(0x685a57)  # in the creases, and at the bottom of them
WET = _hex(0xf2f0ea)
DISC, FOLD = _hex(0xa3958e), _hex(0x5e4e4f)  # the blank face, pinker and duller than the hide, and the folds of it: it looks straight into a lantern, and as pale as the hide (0xccc3bb) it burnt to the white of an eye
RIM = _hex(0x68525d)  # its rim, a dull purple
HOLE, PIT = _hex(0x3d2c38), _hex(0x12080f)  # the orifice, and down it (at 0x4b3346 its lip stood violet beside the duller face)
COMB, TORN = _hex(0x604c56), _hex(0x2e242b)  # the comb, and its torn edge
FAN, VEIN, FRAY = _hex(0x8f8b86), _hex(0x4a4445), _hex(0x5e5a5a)  # the tail's membrane
RED, ROOT, POINT = _hex(0x522624), _hex(0xae9f98), _hex(0x2a100f)  # a spike
STRAND, STRAND_TIP = _hex(0xaea4a2), _hex(0x5c4d54)  # a cilium
LIMB, JOINT, CLAW = _hex(0x8d8984), _hex(0x64605e), _hex(0x151315)  # an arm or a leg: hide at its root, greyer down it, its claws black
STEEL, SEAM = _hex(0x626770), _hex(0x1b1e24)
CLOUD, SKY, STORM = _hex(0xf4f5f2), _hex(0x7f8a97), _hex(0x1c2027)  # what its box shows
MIRROR = (0.38, 0.12, 0.08)  # how bright it shows it: at the least, more on a plate that looks up, more on the one it holds to you (at 0.62, 0.22 and 0.20 it burnt by moon like a lamp)
SHOULDER = (0.10, 0.18)  # how far down an arm the trunk's own hide goes whole, and where it is gone (metres)
LEVEL = (0.62, 0.80)  # how bright the hide is laid, dry and where it is wet: at 0.70-0.88 its whole front burnt white by lantern, at a blow's length
NEAR = 200  # points about a point whose mean its own shade is told from
RINGS = 130  # and its own height


def _fine(lum, points):
    """Each point's shade against the mean about it: the wrinkles, without the light they were painted in."""
    tree = cKDTree(points)
    mean = np.zeros(len(points))
    for at in range(0, len(points), 4000):
        mean[at:at + 4000] = lum[tree.query(points[at:at + 4000], k=NEAR)[1]].mean(1)
    return lum / np.maximum(mean, 1e-3)


@lru_cache(maxsize=1)
def _hollow():
    """The trunk's dense shell, and how far each point of it lies under the skin about it (metres): its grooves."""
    P, T = mesh_ops.decimate(*trunk_.shell(), 90000)
    n = mesh_ops.normals(P, T)
    tree = cKDTree(P)
    deep = np.zeros(len(P))
    for at in range(0, len(P), 4000):
        near = tree.query(P[at:at + 4000], k=RINGS)[1]
        deep[at:at + 4000] = np.einsum('nk,nk->n', P[near].mean(1) - P[at:at + 4000], n[at:at + 4000])
    return P, n, deep


def _read(points, normals, cloud, value, k=5, facing=0.02):
    """`value` of the cloud (points, normals) at each point: the mean of its nearest that face its way."""
    P, N = cloud
    d, i = cKDTree(np.concatenate([P, N * facing], 1)).query(np.concatenate([points, normals * facing], 1), k=k)
    w = 1.0 / (d + 0.003)
    w /= w.sum(1, keepdims=True)
    v = np.asarray(value)[i]
    return (v * (w if v.ndim == 2 else w[..., None])).sum(1)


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


def _over(col, to, share):
    return col + (to - col) * np.clip(share, 0.0, 1.0)[:, None]


def _toned(raw, to, spread):
    """A piece's own lights and darks about their middle one, in one hue."""
    lum = tp.luma(raw)
    mid = max(float(np.median(lum)), 1e-3)
    return to * (1.0 - spread + spread * np.clip(lum / mid, 0.0, 1.9))[:, None]


def _trunk(p, n, ao, mist, cloud):
    s, a, b = trunk_.rest().near(p)
    P, N, rgb, _ = cloud
    fine = np.clip(_read(p, n, (P, N), _fine(tp.luma(rgb), P)), 0.45, 1.45)
    Q, M, deep = _hollow()
    deep = _read(p, n, (Q, M), deep, 4)
    groove, crest = smooth(0.0015, 0.0150, deep), smooth(-0.0060, -0.0170, deep)
    round_ = np.arctan2(a, b)  # 0 along its back
    hide = smooth(0.24, 0.40, s) * smooth(3.16, 3.04, s)  # (between the disc and the fan)
    face = smooth(0.17, 0.08, s)
    fan = smooth(3.06, 3.18, s)

    col = np.tile(PALE, (len(p), 1))
    col = _over(col, DULL, 0.8 * smooth(0.40, 0.70, mist(1.5, 3)))
    dorsal = smooth(1.65, 0.20, np.abs(round_) + 0.5 * (mist(2.0, 13) - 0.5))
    col = _over(col, BACK, 0.86 * dorsal * (1.0 - 0.6 * fan))
    crease = np.clip(0.75 * groove + 0.9 * np.clip((0.97 - fine) / 0.35, 0.0, 1.0), 0.0, 1.0) * (1.0 - fan) * (1.0 - face)
    col = _over(col, PINK, 0.60 * smooth(0.05, 0.45, crease) * (1.0 - 0.5 * dorsal))
    col = _over(col, DEEP, 0.62 * smooth(0.45, 1.0, crease))
    col = col * (0.30 + 0.70 * fine)[:, None]

    # wet: on the crests of its rings and in streaks along its back, broken
    streak = smooth(0.45, 0.80, 0.5 + 0.5 * np.sin(5.0 * round_ + 2.0 * np.pi * mist(1.2, 11) + 1.1 * s))
    up = smooth(-0.20, 0.65, n[:, 1])
    wet = np.clip(crest * up * (0.25 + 0.75 * streak), 0.0, 1.0) * hide * smooth(0.25, 0.60, np.abs(round_))  # (not along the comb's foot)
    col = _over(col, WET, 0.62 * wet)

    # the disc: blank, a skin drawn in to the hole in folds that part toward its purple rim, and the hole
    r = np.hypot(a, b)
    col = _over(col, DISC * (0.74 + 0.52 * mist(7.0, 19))[:, None], 0.94 * face)
    ray = smooth(0.50, 0.92, 0.5 + 0.5 * np.sin(13.0 * np.arctan2(b, a) + 4.0 * mist(8.0, 53)))
    col = _over(col, FOLD, 0.62 * face * ray * smooth(0.245, 0.150, r + 0.05 * (mist(5.0, 23) - 0.5)))
    col = _over(col, FOLD, 0.45 * face * smooth(0.165, 0.125, r))
    rim = smooth(0.205, 0.262, r + 0.03 * (mist(12.0, 7) - 0.5)) * smooth(0.21, 0.10, s)
    col = _over(col, RIM * (0.80 + 0.45 * mist(14.0, 9))[:, None], 0.92 * rim)
    lip = smooth(0.150, 0.095, r) * smooth(0.24, 0.17, s)
    col = _over(col, HOLE, 0.95 * lip)
    inside = smooth(0.115, 0.085, r) * smooth(0.030, 0.085, s) * smooth(0.30, 0.24, s)
    col = _over(col, PIT, inside)

    # the fan: ribs, and veins that part between them out to a frayed edge
    way = np.degrees(np.arctan2(a, np.maximum(s - rig_.FAN_AT, 0.02)))
    out = np.clip((s - 3.10) / 0.46, 0.0, 1.0)
    rib = np.max([smooth(3.6, 1.2, np.abs(way - w)) for w in (*rig_.FAN_WAY, 0.0, 29.0, -29.0)], 0)
    vein = smooth(0.80, 0.97, 0.5 + 0.5 * np.cos(np.radians(way) * (22.0 + 20.0 * (out > 0.5)) + 4.0 * mist(7.0, 61)))
    web = FAN * (0.80 + 0.40 * mist(5.0, 67))[:, None]
    web = _over(web, VEIN, 0.70 * vein * smooth(0.05, 0.3, out))
    web = _over(web, PALE, 0.55 * rib)
    web = _over(web, FRAY, 0.7 * smooth(0.72, 1.0, out + 0.25 * (mist(16.0, 71) - 0.5)))
    col = _over(col, web, 0.94 * fan)
    level = LEVEL[0] + (LEVEL[1] - LEVEL[0]) * np.clip(wet + 0.25 * face, 0.0, 1.0)
    return col * (level * (0.70 + 0.32 * ao))[:, None]


def _comb(p, n, ao, mist, cloud):
    raw = _read(p, n, cloud[:2], cloud[2], 16, 0.008)
    s, _, b = trunk_.rest().near(p)
    import yekubian_crest as crest_
    high = np.clip((b - crest_.ridge(s)) / crest_.TALL, 0.0, 1.0)
    col = _toned(raw, COMB, 0.60)
    col = _over(col, TORN, 0.75 * smooth(0.35, 0.95, high + 0.25 * (mist(9.0, 5) - 0.5)))
    col = _over(col, BACK * 0.9, 0.7 * smooth(0.16, 0.0, high))
    return col * (0.92 * (0.74 + 0.28 * ao))[:, None]


def _limb(p, n, ao, mist, cloud, black):
    """An arm's or a leg's piece: `black` how far down to its claws each texel is, 0..1."""
    raw = _read(p, n, cloud[:2], cloud[2], 24, 0.020)
    col = _toned(raw, LIMB, 0.60)
    col = _over(col, _toned(raw, DULL, 0.45), smooth(0.42, 0.12, black))
    col = _over(col, JOINT, 0.40 * smooth(0.40, 0.70, mist(4.5, 43)))
    dark = smooth(0.35, 0.92, black + 0.14 * (mist(7.0, 59) - 0.5))
    col = _over(col, CLAW * (0.7 + 0.9 * np.clip(tp.luma(raw) / max(float(np.median(tp.luma(raw))), 1e-3), 0.0, 1.8))[:, None], 0.96 * dark)
    col = _over(col, WET, 0.16 * smooth(0.35, 0.9, n[:, 1]))
    return col * (0.76 * (0.72 + 0.30 * ao))[:, None]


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
    names = np.array(sk.names)[surf.bone]
    for piece in np.unique(pieces[surf.mask]):
        m = surf.mask & (pieces == piece)
        p, n, ao = surf.pos[m], surf.nrm[m], surf.ao[m]

        def mist(scale, seed, on=m):
            return np.asarray(kit.noise(scale, seed=seed))[on]
        stem = piece.rstrip('0123456789').rstrip('LR')
        if piece == 'trunk':
            page[m] = _trunk(p, n, ao, mist, clouds['trunk'])
        elif stem == 'comb':
            page[m] = _comb(p, n, ao, mist, clouds[piece])
        elif stem == 'arm':
            page[m] = _rooted(_limb(p, n, ao, mist, clouds[piece], np.zeros(len(p))), p, ao, mist, clouds['trunk'], piece[len(stem):])
        elif stem == 'fore':
            s = piece[len(stem):]
            _, _, wrist = rig_.arm(s)
            hand = np.char.startswith(names[m], 'hand') * 0.52 + np.char.startswith(names[m], 'dig') * 0.95 + np.char.startswith(names[m], 'thumb') * 0.95
            page[m] = _limb(p, n, ao, mist, clouds[piece], np.maximum(hand, 0.42 * smooth(0.30, 0.0, np.linalg.norm(p - wrist, axis=1))))
        elif stem == 'leg':
            page[m] = _limb(p, n, ao, mist, clouds[piece], np.clip(1.0 - p[:, 1] / 0.40, 0.0, 1.0))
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
