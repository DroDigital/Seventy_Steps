"""
Nodens's page (docs/creature_models/nodens.md, Phase 21a): the textures Tripo AI painted on each piece, themselves (swim_page.py), found again where
the piece was laid. "The grey and awful form of primal Nodens", "hoary": his stone-grey flesh and cloth, the pale scallop, the slate dolphins and the
bone-white locks are as they were generated, and only brought to one look, since each piece came with a light and a cast of its own:

  the light   what one side of him had over the other, and the bright patches of a sky that is not the game's, are evened out
  the cast    his flesh came a cold blue-grey, and under the game's moon went bluer: it is brought most of the way to the shell's and the locks' warmth
  the level   every piece is set where the investigator's lantern, a pace off, does not bleach it

Two things are laid on that: the "weedy locks" are wetter and greener toward their ends (a stain that lets the hank's own strands through), and the
"golden flames", which are lit of themselves. One lock, one flame and one dolphin have a place on the page (nodens_whole.twins): each is painted by
where it is on itself, not where it hangs.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import nodens_locks as locks
import nodens_pieces as pieces
import nodens_plan as plan
import nodens_whole as whole
import region_skin as rs
from rhan_tegoth_paint import _hex, _mist, _over
from swim_page import Even, levels, own, unit

STONE = (1.05, 1.00, 0.925)  # the cast all of him is brought to: a grey a little warm
FLESH, FACE, CLOTH, MANE, PEARL, CRUST, DOLPHIN, LOCK = 0.335, 0.300, 0.270, 0.400, 0.300, 0.370, 0.235, 0.440  # how light each piece's middle is
WEED, WET = np.array([0.76, 0.86, 0.62]), 0.66  # what the weed's stain lets through of each channel; how dark a lock's wet end is
FOOT, GOLD, TIP = _hex(0xC8782A), _hex(0xE8AC3C), _hex(0xF6DC90)  # a flame, foot to tip


def _noise(p):
    """Smooth noise over these places: of (how fine, its seed)."""
    return lambda fine, seed: _mist(p, fine, seed)


@lru_cache(maxsize=None)
def _even(name, shade):
    return Even(pieces.made(name), shade)


def _shaded(ao, least):
    """The page's own hollows, lightly: Tripo painted its own."""
    return (least + (1.0 - least) * ao)[:, None]


def _god(p, n, ao, mist):
    q = plan.man_back(p)
    x, y, z = q.T
    cloth = (y + 0.02 * np.abs(x) < 1.375) & (np.abs(x) < 0.42)
    face = y > 2.03
    mane = face & ((y > 2.305 + 0.55 * np.maximum(0.0, z)) | (z < 0.045) | ((y < 2.180) & (z > 0.03)))
    mane &= ~((np.abs(np.abs(x) - 0.13) < 0.03) & (np.abs(y - 2.24) < 0.045) & (z > -0.03) & (z < 0.05))  # (the ears)
    skin, brow = ~cloth & ~face, face & ~mane
    col = own(pieces.made('god'), q, n, 0.004) * _even('god', 0.11).sides(q)
    col = col * np.where(face[:, None], _even('god', 0.05).patches(q, (brow, mane), 0.6), _even('god', 0.11).patches(q, (skin, cloth), 0.55))
    for kind, light, share in ((skin, FLESH, 0.75), (brow, FACE, 0.75), (cloth, CLOTH, 0.75), (mane, MANE, 0.9)):
        col[kind] = col[kind] * levels(col[kind], light, STONE, share)
    return col * _shaded(ao, 0.74)


def _shell(p, n, ao, mist):
    q = p - [0.0, plan.SHELL_BOTTOM, 0.0]
    within = np.einsum('ij,ij->i', n, np.array([0.0, 1.0, 0.1]) - q) > 0.0
    col = 0.45 * own(pieces.made('shell'), q, n, 0.016) + 0.55 * own(pieces.made('shell'), q, n, 0.055)  # (half of it read wide: its crust, blotch by blotch, hid the ribs)
    col = col * _even('shell', 0.16).patches(q, (within, ~within), 0.6)
    for kind, light in ((within, PEARL), (~within, CRUST)):  # (its bowl lies open to the moon, which made a lamp of it)
        if kind.any():
            col[kind] = col[kind] * levels(col[kind], light, STONE, 0.5)
    return col * _shaded(ao, 0.50)


def _dolphin(p, n, ao, side):
    q = plan.dolphin_back(p, side)
    m = unit(n @ plan._rolled(side) * ([1.0, 1.0, 1.0] if side == 'L' else [-1.0, 1.0, 1.0]))
    col = own(pieces.made('dolphin'), q, m, 0.006) * _even('dolphin', 0.10).sides(q)
    return col * levels(col, DOLPHIN, STONE, 0.45) * _shaded(ao, 0.70)


def _lock(p, ao, name):
    x, y, t = locks.local(name, p)
    q = np.column_stack([x, 1.0 - t, y])
    col = own(pieces.made('lock'), q, np.column_stack([x, 0.0 * t, y]), 0.004)
    col = col * levels(col, LOCK, STONE, 0.6)
    a = np.arctan2(y, x)
    mist = _noise(np.column_stack([np.cos(a) * 0.05, t * 0.72, np.sin(a) * 0.05]))
    weed = 0.80 * rs.smooth(0.46, 0.66, mist(5.0, 41) + 0.22 * (t - 0.35))
    col = col * (1.0 + (WEED - 1.0) * weed[:, None])
    return col * (1.0 + (WET - 1.0) * rs.smooth(0.35, 1.0, t))[:, None] * _shaded(ao, 0.62)


def _flame(p, shell):
    foot, up, high = shell[5], shell[7], shell[8]
    t = np.clip((p - foot) @ up / (locks.FLAME_LOW * high), 0.0, 1.0)
    return _over(_over(np.tile(FOOT, (len(p), 1)), GOLD, rs.smooth(0.0, 0.35, t)), TIP, rs.smooth(0.45, 1.0, t))


def paint(surf, kit, skin, mod, sk):
    page, glow = np.zeros(surf.pos.shape), np.zeros(surf.mask.shape)
    of, level = whole.told(surf.lod['pos'], np.asarray(surf.lod['tris'], int))
    shells, tongues = whole.meshes(level), {f[0]: f for f in locks.flames(level)}
    which = np.full(surf.mask.shape, -1)
    which[surf.mask] = of[np.asarray(surf.lod['tris'], int)[surf.tri[surf.mask], 0]]
    for k in np.unique(which[surf.mask]):
        m, name = which == k, shells[k][0]
        p, n, ao = surf.pos[m], unit(surf.nrm[m]), surf.ao[m]
        if name == 'god':
            page[m] = _god(p, n, ao, _noise(p))
        elif name == 'shell':
            page[m] = _shell(p, n, ao, _noise(p))
        elif name.startswith('dolphin'):
            page[m] = _dolphin(p, n, ao, name[-1])
        elif name.startswith('flame'):
            page[m], glow[m] = _flame(p, tongues[name]), 1.0
        else:
            page[m] = _lock(p, ao, name)
    return np.clip(page, 0.0, 1.0) * surf.mask[..., None], glow
