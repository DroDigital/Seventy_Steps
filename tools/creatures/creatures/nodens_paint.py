"""
Nodens's page (docs/creature_models/nodens.md, Phase 21a): the textures Tripo AI painted on each piece, themselves (swim_page.py), found again where
the piece was laid. "The grey and awful form of primal Nodens", "hoary": his stone-grey flesh and cloth, the pale scallop, the slate dolphins and the
bone-white locks are as they were generated, with every light and highlight Tripo laid on them (the author, 2026-12-24: "yes i want the after"; the
first page, the same day, had them evened out, and he was one flat grey). What is done to them:

  the cast    the hue alone: his flesh came a cold blue-grey, and under the game's moon went bluer; every piece is brought part of the way to one warm grey
  the burnt   where a whole patch is so light that the moon, or the lantern a pace off, burns it white and its form with it (his left arm, the bowl of
              the shell, a dolphin's head), the patch is brought down together, so that what is lit and what is dark within it stay as far apart

Two things are laid on that: the "weedy locks" are wetter and greener toward their ends (a stain that lets the hank's own strands through), and the
"golden flames", which are lit of themselves. One lock, one flame and one dolphin have a place on the page (nodens_whole.twins): each is painted by
where it is on itself, not where it hangs.

Since 2026-12-28 he wears the generator's own pictures (nodens_wear.py), and the cast, the one hoary white and the locks' weed are done on those
(mends/nodens.py). Of this page only the flames are seen; the rest is only what build.py lays on the undressed model, and wear.py takes off again.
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
from swim_page import Wide, cast, own, unit

STONE = (1.05, 1.00, 0.925)  # the cast all of him is brought to: a grey a little warm
FLESH, BOWL, SLATE = 0.47, 0.48, 0.36  # how light a wide patch of him, of the shell and of a dolphin may be before moon or lantern burns it
WEED, WET = np.array([0.76, 0.86, 0.62]), 0.66  # what the weed's stain lets through of each channel; how dark a lock's wet end is
FOOT, GOLD, TIP = _hex(0xDA9A34), _hex(0xF0BC4C), _hex(0xFAE6A4)  # a flame, foot to tip: "golden", at the foot too


def _noise(p):
    """Smooth noise over these places: of (how fine, its seed)."""
    return lambda fine, seed: _mist(p, fine, seed)


@lru_cache(maxsize=None)
def _wide(name, shade):
    return Wide(pieces.made(name), shade)


def _shaded(ao, least):
    """The page's own hollows, lightly: Tripo painted its own."""
    return (least + (1.0 - least) * ao)[:, None]


def _god(p, n, ao, mist):
    q = plan.man_back(p)
    col = own(pieces.made('god'), q, n, 0.0025) * _wide('god', 0.05).burnt(q, FLESH)
    return col * cast(col, STONE, 0.75) * _shaded(ao, 0.84)


def _shell(p, n, ao, mist):
    q = p - [0.0, plan.SHELL_BOTTOM, 0.0]
    col = own(pieces.made('shell'), q, n, 0.016) * _wide('shell', 0.07).burnt(q, BOWL)
    return col * cast(col, STONE, 0.5) * _shaded(ao, 0.62)


def _dolphin(p, n, ao, side):
    q = plan.dolphin_back(p, side)
    m = unit(n @ plan._rolled(side) * ([1.0, 1.0, 1.0] if side == 'L' else [-1.0, 1.0, 1.0]))
    col = own(pieces.made('dolphin'), q, m, 0.005) * _wide('dolphin', 0.05).burnt(q, SLATE)
    return col * cast(col, STONE, 0.45) * _shaded(ao, 0.80)


def _lock(p, ao, name):
    x, y, t = locks.local(name, p)
    q = np.column_stack([x, 1.0 - t, y])
    col = own(pieces.made('lock'), q, np.column_stack([x, 0.0 * t, y]), 0.004)
    col = col * cast(col, STONE, 0.6)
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
