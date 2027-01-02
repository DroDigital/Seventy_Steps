"""
Pickman's page (docs/creature_models/pickman.md): the texture Tripo AI painted on the body it made, worn as it was made (tripo_page.py; the author,
2026-12-24): the leathery greens and greys with the mould's lights on them, the dark claws and their shine, the raw throat, and every highlight Tripo laid
on them ("I actually liked all the highlights"): nothing of it is evened or held down. Laid over it, and why:

  the cold      the blue-white of a sky the generator lit him by, on all he turns up to it, under which the moon and a lantern made him a white thing:
                those places take the olive going to grey-green that he has everywhere else ("mould-caked", "rubbery"), each as light as it was
  the eyes      Tripo gave the left one a white window and the right one the bloodshot red; one creature has one pair: the right one's, on both
  the mouth     the inside, which Tripo closed: dark, and raw toward the lip
  the javelin   the iron's own texture, as Tripo made it for the men of Leng (pickman_spear.py)

Since 2026-12-28 he wears the generator's own picture (mends/pickman.py), where the olive and the one pair of eyes are now. Of this page only the inside
of the mouth and the javelin are seen; the rest is only what build.py lays on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

import numpy as np

import pickman_body as made_by
import pickman_spear as iron
import tripo_page as page
import tripo_paint as tp

MIDDLE = 0.29  # the skin's middle brightness as Tripo painted it: not a shade is taken from it
FINE = 0.0022  # metres: how far about a texel its colour is taken
WHOLE = dict(share=0.0, knee=50.0, top=100.0)  # tripo_page.worn told to even nothing and hold nothing down
MOUTH, LIP = np.array([0x22, 0x0E, 0x0E]) / 255, np.array([0x6E, 0x2E, 0x28]) / 255
EYES = {'L': np.array([0.0777, 1.7128]), 'R': np.array([-0.0850, 1.7104])}  # the middle of each as painted, across and up
EYE_R = 0.021
OLIVE = np.array([0.480, 0.470, 0.305])  # the hue of his lit skin where the generator's sky did not lie on it
COLD = (0.72, 0.96, 0.76)  # blue against brightness: where the cold begins, where it is whole, and how far it is then swung to the olive


def _find(p, n):
    """The colour about each place: the mean of a few of Tripo's texels, the left eye's looked for in the right one."""
    rng = np.random.default_rng(7)
    b, tree = made_by.made(), made_by.shaped()[0]
    p = np.array(p, float)
    eye = np.flatnonzero((np.hypot(p[:, 0] - EYES['L'][0], p[:, 1] - EYES['L'][1]) < EYE_R) & (p[:, 2] > 0.15))
    if len(eye):
        from scipy.spatial import cKDTree
        front = tree[(tree[:, 2] > 0.15) & (tree[:, 0] < 0.0)]
        u = np.stack([EYES['R'][0] - (p[eye, 0] - EYES['L'][0]), EYES['R'][1] + (p[eye, 1] - EYES['L'][1])], 1)
        p[eye] = front[cKDTree(front[:, :2]).query(u)[1]]
    return np.mean([b.colour(p + rng.normal(0.0, FINE, p.shape)) for _ in range(5)], 0)


def _within(p):
    """How far inside his mouth a place lies (1 deep in it, 0 outside)."""
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    cut = np.abs(made_by._arch(x, y, z) - 1.0) * made_by.JAW[1] < made_by.LIPS + 0.0022
    return cut & (np.abs(x) < 0.09) & (y > 1.548) & (y < 1.612) & (z > made_by.MOUTH_DEEP - 0.004) & (z < 0.292)


def paint(surf, kit, skin, mod, sk):
    m, p = surf.mask, surf.pos
    spear = m & (surf.bone == sk.index('spear'))
    col, _ = page.worn(surf, _find, MIDDLE, where=m & ~spear, **WHOLE)
    col = np.where(_within(p)[..., None] & (m & ~spear)[..., None], page.mixed(np.broadcast_to(LIP, col.shape), MOUTH, tp.ramp(0.275, 0.235, p[..., 2])), col)
    blue = col[..., 2] / np.maximum(page.luma(col), 1e-3)
    col = np.where((m & ~spear)[..., None], page.toward(col, OLIVE, COLD[2] * tp.ramp(COLD[0], COLD[1], blue)), col)
    col = col * page.shade(surf, 0.80)
    if spear.any():
        col[spear] = np.clip(iron.colour(p[spear], *mod.held(sk)), 0, 1)
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
