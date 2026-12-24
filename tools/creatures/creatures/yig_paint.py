"""
Yig's page (docs/creature_models/yig.md, the reference synthesis: "Dark olive-bronze with ochre diamond bands down the back, the
rattlesnake of the tale; the belly plates bone-pale"). One hide from the head to the rattle, the torso part's: above the waist the
texture Tripo AI painted on the torso part (the hooded horned head, the plated chest, the long clawed arms) as it is; below it the coil
and the tail wear that same texture, read off the torso's back for their upper side and off its plated belly for their under side, laid
along the spine (mirrored back and forth so it never jumps); the wings keep the a4's veins and folds but are brought to the torso's
colours (each channel's mean and spread matched to the torso's arms). The rattle a dry horn ringed darker, the forked tongue near black.
"""

from __future__ import annotations

import numpy as np

import tripo_paint as tp

HORN = np.array([0x6c, 0x60, 0x48]) / 255
NEAR = (0.06, 0.02)  # the torso's colour comes in as a point comes within these of its surface (metres)
BACK = {'x': 0.42, 'y': (2.0, 3.0), 'span': 1.0}  # the torso's back the coil's upper side is read off: half its width, its heights,
BELLY = {'x': 0.28, 'y': (1.7, 2.5), 'span': 0.8}  # the plated belly its under side is read off; metres of spine to one pass
LIFT = 1.3  # the coil's upper side lifted over the back it is read off (his darkest hide: the coil was lost on the floor)
ARMS = ((1.2, 1.2), 2.2)  # the torso's arms (outside |x|, over this height) and under this height: the wings are brought to their colours
_READ = {}


def _along(p, bone, mod):
    """How far along the spine each point lies (metres, roughly): up the trunk, round the coil, out along the tail."""
    y = p[..., 1]
    ang = np.arctan2(p[..., 0], p[..., 2] + 0.35)
    coil = 5.0 - ang * 0.95
    tail = 12.0 + y * 1.3
    names = np.array(mod.CNAMES)
    on_coil = np.isin(bone, names)
    on_tail = np.isin(bone, np.array([*mod.TNAMES, 'rattle']))
    return np.where(on_tail, tail, np.where(on_coil, coil, -y))


def _side(p, n, bone, mod):
    """Each point's place round the body, -1 to 1 from one flank to the other: across the trunk and the tail, out from the turn's middle
    on the coil."""
    ring = np.asarray(mod.RING['centre'], float)
    d = np.stack([p[:, 0] - ring[0], p[:, 2] - ring[1]], 1)
    d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-6)
    out = n[:, 0] * d[:, 0] + n[:, 2] * d[:, 1]
    return np.clip(np.where(np.isin(bone, np.array(mod.CNAMES)), out, n[:, 0]), -1.0, 1.0)


def _back(P):
    return (P[:, 2] < -0.9) & (P[:, 1] > 1.9) & (P[:, 1] < 3.1) & (np.abs(P[:, 0]) < 0.55)


def _belly(P):
    return (P[:, 2] > -0.3) & (P[:, 1] > 1.6) & (P[:, 1] < 2.6) & (np.abs(P[:, 0]) < 0.35)


def _patch(name, keep):
    """The torso's surface over one patch, as a lookup from (x, y) to the depth there (read once)."""
    from scipy.spatial import cKDTree
    import yig_body as made_by
    if name not in _READ:
        P = made_by.made().P
        q = P[keep(P)]
        _READ[name] = (cKDTree(q[:, :2]), q[:, 2])
    return _READ[name]


def _read(name, keep, spec, side, s):
    """The torso's colour on one patch at points `side` across it and `s` metres along the spine (mirrored at each end)."""
    import yig_body as made_by
    tree, depth = _patch(name, keep)
    lo, hi = spec['y']
    t = (s / spec['span']) % 2.0
    t = np.where(t > 1.0, 2.0 - t, t)
    xy = np.stack([side * spec['x'], lo + (hi - lo) * t], 1)
    z = depth[tree.query(xy)[1]]
    return made_by.made().colour(np.column_stack([xy, z]))


def _stats(c):
    return c.mean(0), c.std(0) + 1e-4


def _to_torso(c):
    """Wing colours brought to the torso's: each channel's mean and spread matched to the torso's arms (worked out once)."""
    import yig_body as made_by
    import yig_wings as wings
    if 'match' not in _READ:
        P = made_by.made().P
        (out, low), high = ARMS
        arms = made_by.made().colour(P[(np.abs(P[:, 0]) > out) & (P[:, 1] > low) & (P[:, 1] < high)][::7])
        own = wings.colour(wings.placed(1.0)[::5], 1.0)
        _READ['match'] = (_stats(own), _stats(arms))
    (m0, s0), (m1, s1) = _READ['match']
    return np.clip((c - m0) / s0 * s1 + m1, 0.0, 1.0)


def paint(surf, kit, skin, mod, sk):
    import yig_body as made_by
    import yig_pieces as pieces
    import yig_wings as wings
    m, p, n = surf.mask, surf.pos, surf.nrm
    bone = np.array(sk.names)[surf.bone]
    upright = np.isin(bone, ['hips', 'spine', 'chest', 'neck', 'nape', 'head', 'jaw'])
    back = np.where(upright, -n[..., 2], n[..., 1])  # the dorsal side: behind on the reared trunk, up on the coil
    flat, nf, bf = p[m], n[m], bone[m]
    s = _along(flat, bf, mod)
    side = _side(flat, nf, bf, mod)
    top = np.clip(_read('back', _back, BACK, side, s) * LIFT, 0.0, 1.0)
    under = _read('belly', _belly, BELLY, side, s)
    hide = top + (under - top) * tp.ramp(0.15, 0.55, -back[m])[:, None]
    own = made_by.made().colour(flat)
    on = tp.ramp(NEAR[0], NEAR[1], made_by.near(flat))
    which = wings.which(flat)
    for sx in (1.0, -1.0):
        mine = which == sx
        if mine.any():
            own[mine] = _to_torso(wings.colour(flat[mine], sx))
            on[mine] = 1.0
    hide = hide + (own - hide) * on[:, None]
    col = np.zeros(p.shape)
    col[m] = hide
    rattle = bone == 'rattle'
    ring = np.sin(np.linalg.norm(p - np.asarray(mod.RATTLE[0]), axis=-1) * 2 * np.pi / 0.055) > 0.55
    col = np.where(rattle[..., None], np.where(ring[..., None], HORN * 0.55, HORN), col)
    col = np.where(np.isin(bone, ['tongue1', 'tongue2'])[..., None], np.array(pieces.TONGUE_COLOUR) / 255, col)
    col *= (0.78 + 0.26 * surf.ao)[..., None]
    glow = np.zeros(m.shape)
    return np.clip(col, 0, 1) * m[..., None], glow * m
