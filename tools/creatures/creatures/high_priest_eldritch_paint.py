"""
The page of the High Priest's second body (docs/creature_models/high_priest.md; Phase 16c, 2026-12-22). The silk is the robed body's
own, read where it was made and laid by the one rule both bodies share (high_priest_cloth.laid), so that nothing changes colour at the
change; the mask's inner face and the inside of the robe lie dark. The hide is Tripo's, its browns carried to the tale's "greyish-white",
darker and a little green in its folds, wet above and dull beneath, and dark where it goes in under the mask. The flute is Tripo's carved
ivory, the lamp Tripo's clay; only the lamp's flame is lit of itself. It has no eyes, and nothing of what the mask covers is drawn.

Since 2026-12-28 he wears the generator's own pictures (high_priest_eldritch_wear.py, mends/high_priest_eldritch.py). Of this page only
the lamp's flame is seen; the rest is only what build.py lays on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np

import high_priest_cloth as cloth
import high_priest_eldritch_body as hill
import high_priest_eldritch_join as join
import high_priest_eldritch_limb as limb
import high_priest_eldritch_shade as shade
import high_priest_eldritch_slid as slid
import high_priest_eldritch_veil as veil
import high_priest_mask as mask
import high_priest_props as props
import tripo_paint as tp
from region_skin import smooth

GREY = np.array([0xc4, 0xc2, 0xb6]) / 255  # the greyish-white the hide is carried to: the moon-beast's own, a warm one, for the Dreamlands' light is violet
FOLD = np.array([0x5c, 0x64, 0x5c]) / 255  # its folds
PULL = 0.94  # how far each hue of Tripo's hide goes to that grey
LEVEL = 0.62  # how bright it is laid: at 0.70 the lit forelimb burnt to white in the Dreamlands' light, where he is met
SPAN = (0.52, 1.30)  # Tripo's own shading kept between these shares of its middle
SLID = np.array([1.10, 1.14, 1.10])  # the slid robe a tenth brighter than the same silk hanging, for its low folds catch less light: matched on frames 111 and 112 in the running game
LINED, SUNK = 0.40, 0.22  # the mask's inner face, and the robe's inside, to their outer colours
EDGE = (0.012, 0.045)  # but for its edge, which is one line of pale silk from either side: pale to the first distance from it, dark from the second
VEILED = 0.30  # how much darker the hide is close under the mask
IVORY, CLAY = 0.92, 1.0
FLAME = np.array([[0xff, 0xb4, 0x4a], [0xff, 0xec, 0xb0]]) / 255  # at its foot, at its tip


def _tripo(p):
    """Tripo's hide at points of the skin; where it made none (under its own veil, in its silk) what lies about, run together."""
    from scipy.sparse import coo_matrix, diags
    from scipy.spatial import cKDTree
    P, T = hill.skin()
    raw, sure = _read(P)
    e = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]])
    a = coo_matrix((np.ones(2 * len(e)), (np.r_[e[:, 0], e[:, 1]], np.r_[e[:, 1], e[:, 0]])), (len(P), len(P))).tocsr()
    a = diags(1.0 / np.maximum(np.asarray(a.sum(1)).ravel(), 1e-9)) @ a
    for _ in range(6):  # (its cut edges are drawn back, then let run out over a hand's breadth)
        sure = np.minimum(sure, np.minimum.reduceat(sure[a.indices], a.indptr[:-1]))
    for _ in range(60):
        sure = a @ sure
    run = raw * sure[:, None] + np.median(raw[sure > 0.5], 0) * (1.0 - sure[:, None])
    for _ in range(260):
        run = raw * sure[:, None] + (a @ run) * (1.0 - sure[:, None])
    d, i = cKDTree(P).query(p, k=3)
    w = 1.0 / np.maximum(d, 1e-4)
    w /= w.sum(1, keepdims=True)
    known = (sure[i] * w).sum(1)[:, None]
    return _read(p)[0] * known + (run[i] * w[:, :, None]).sum(1) * (1.0 - known)


def _read(p):
    """Tripo's colour where each point of the skin takes it, and how surely there is hide there."""
    from scipy.spatial import cKDTree
    body = hill.hide()
    tree = cKDTree(body.P[np.unique(body.T)])
    trunk, arm, part = hill.source(p)
    part = smooth(0.25, 0.75, part)
    high = smooth(1.38, 1.22, p[:, 1])  # (what is mirrored up under the veil is not trusted)
    mine = smooth(0.030, 0.012, tree.query(trunk)[0]) * high * smooth(0.52, 0.66, p[:, 1]) * (1.0 - part)
    its = smooth(0.030, 0.012, tree.query(arm)[0]) * part
    sure = mine + its
    return (body.colour(trunk) * mine[:, None] + body.colour(arm) * its[:, None]) / np.maximum(sure, 1e-6)[:, None], sure


def _hide(p, n, ao, kit, on, sk):
    raw = _tripo(p)
    baked, ao = ao, shade.without_the_robe(sk, p)
    lum = tp.luma(raw)
    share = np.clip(lum / max(float(np.median(lum)), 1e-3), 0.0, 2.0)
    share = np.clip(1.0 + 0.62 * (share - 1.0), *SPAN)
    paw = np.maximum(*[(smooth(1.9, 2.4, limb.along(p * [s, 1.0, 1.0])[0]) * (s * p[:, 0] > 0.40)) for s in (1.0, -1.0)])
    share = share + (1.0 - share) * 0.45 * paw  # (Tripo's creases between the toes half painted out: swollen lobes, no fingers)
    grey = GREY * share[:, None]
    col = raw + (grey - raw) * PULL
    fold = np.maximum(np.clip((0.80 - ao) / 0.32, 0.0, 1.0), 0.9 * np.clip(hill.creased(p) / hill.ROLLS[0], 0.0, 1.0) ** 1.5)
    col = col + (FOLD * share[:, None] - col) * (0.74 * fold)[:, None]
    col *= (0.90 + 0.14 * n[:, 1])[:, None]  # wet above, dull beneath
    blotch, grain = kit.noise(5.5, seed=3, octaves=3)[on], kit.noise(46.0, seed=8, octaves=2)[on]
    col *= (1.0 + 0.30 * (blotch - np.median(blotch)) + 0.14 * (grain - np.median(grain)))[:, None]
    return col * LEVEL * (_shaded(p) * shade.lighter(ao, baked))[:, None]


def _settled(p, n, inner):
    """Whether each place of the mask is of its inner face, as most of the cloth about it that faces the same way is: the two faces lie so
    near each other that a place here and there was read as the other's, a dark speck on the pale silk."""
    from scipy.spatial import cKDTree
    some = np.arange(0, len(p), 4)
    tree = cKDTree(p[some])
    for _ in range(2):
        d, i = tree.query(p, k=48, distance_upper_bound=0.05)
        near = np.isfinite(d)
        i = some[np.where(near, i, 0)]
        same = near * np.clip((n[i] * n[:, None]).sum(2) - 0.3, 0.0, None)
        inner = (same * np.where(inner[i], 1.0, -1.0)).sum(1) > 0
    return inner


def _shaded(p):
    """In the veil's shade where the mask hangs over it or before it: a pale bulk behind the silk, never a hollow."""
    from scipy.spatial import cKDTree
    P, _, inner = veil.shell()
    P = P[~inner]
    P = P[~veil.falls_before(P)]
    d, i = cKDTree(P).query(p, k=8)
    share = np.exp(-(d / 0.09) ** 2) + 1e-9
    high = (share * P[i][:, :, 1]).sum(1) / share.sum(1) - p[:, 1]
    over = smooth(0.20, 0.02, d.min(1)) * (0.25 + 0.75 * smooth(-0.14, 0.10, high))
    before = np.exp(-((p[:, 0] - 0.02) / 0.20) ** 2) * smooth(0.10, 0.30, p[:, 2]) * smooth(1.15, 1.45, p[:, 1])
    return 1.0 - VEILED * np.maximum(over, 0.8 * before)


def _prop(name, p, rest):
    """A thing held, coloured where it was made."""
    own = (p - np.asarray(rest['at'])) @ props.basis(rest['way'], rest['up'])
    return props.colour(name, own), own


def paint(surf, kit, skin, mod, sk):
    m, p, n, ao = surf.mask, surf.pos, surf.nrm, surf.ao
    names = np.array(sk.names)[surf.bone]
    col, glow = np.zeros(p.shape), np.zeros(m.shape)
    silk = m & np.isin(names, mask.NAMES)
    robe = m & np.isin(names, slid.NAMES)
    held = {name: m & (names == name) for name in ('flute', 'lamp', 'flame')}
    hide = m & ~silk & ~robe & ~held['flute'] & ~held['lamp'] & ~held['flame']
    col[hide] = _hide(p[hide], n[hide], ao[hide], kit, hide, sk)
    inner = _settled(p[silk], n[silk], join.lining(p[silk], n[silk])) * smooth(*EDGE, veil.from_edge(p[silk]))
    col[silk] = cloth.laid(veil.colour(p[silk])) * (1.0 - (1.0 - LINED) * inner)[:, None]
    rgb, inside = slid.colour(p[robe])
    col[robe] = cloth.laid(rgb) * SLID * (1.0 - (1.0 - SUNK) * inside)[:, None]
    if held['flute'].any():
        col[held['flute']] = _prop(props.FLUTE, p[held['flute']], mod.FLUTE)[0] * IVORY
    if held['lamp'].any():
        col[held['lamp']] = _prop(props.LAMP, p[held['lamp']], mod.LAMP)[0] * CLAY
    if held['flame'].any():
        up = np.asarray(mod.LAMP['up'])
        high = np.clip(((p[held['flame']] - np.asarray(mod._LAMP_MOUTH)) @ up) / 0.075, 0.0, 1.0)
        col[held['flame']] = FLAME[0] + (FLAME[1] - FLAME[0]) * high[:, None]
        glow[held['flame']] = 1.0
    return np.clip(col, 0, 1) * m[..., None], glow * m
