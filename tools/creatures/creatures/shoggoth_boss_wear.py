"""
The Elder Shoggoth's originals where they lie on it (tools/creatures/wear.py): the mound as it was closed, and the one tentacle made alone, bent along each of
its twelve pseudopods as shoggoth_boss_pods.py bends it. Its pustules, its throat and the mouths its flesh opens are the repository's own, in matter of the
generator's (shoggoth_paint.py); the eyes the generator made all over it are lit where they are green, as the pustules are.
"""

from __future__ import annotations

import numpy as np

import shoggoth_boss_body as bd
import shoggoth_boss_pods as pods
from shoggoth_paint import alight
from wear_bodies import Body
from wear_laid import laid_by, original
from wear_set import by_place
from wear_source import Source


def lit(rgb, pos, way):
    return alight(rgb)


DROPPED = {'base': ...}
EYES = {'base': [(mo['surface'], 0.98 * mo['rad']) for mo in bd.mouth_specs() + bd.tear_specs()]}
LIT = {'base': lit}


def mound(b):
    """A shoggoth's mound as generated, brought to the size its hull was closed at (shoggoth_kit.closed_tripo): `b`, its body's module."""
    raw, (sx, sy) = b.raw(), b.scales()
    P = (raw.P - [0.0, raw.P[:, 1].min(), 0.0]) * [sx, sy, sx]
    P[:, 1] *= b.closed()[0][:, 1].max() / P[:, 1].max()
    return Source(raw.creature, P, raw.T, raw.UV)


def bent(sp):
    """The tentacle's points as generated -> where they stand on the pseudopod `sp` (pods.dress, without its steps)."""
    fy, fz, fr = pods._profile()
    lo, hi = pods._light()[3]
    s, c, _, us, vs, length = pods._curve(sp)
    root = pods.SINK / length

    def place(p):
        u = (hi - p[:, 0]) / (hi - lo)
        t = u * (1.0 + root) - root
        y, z = p[:, 1] - np.polyval(fy, u), p[:, 2] - np.polyval(fz, u)
        y = -y if sp.get('flip') else y
        turn = np.radians(sp.get('twist', 0.0) + sp.get('turns', 0.0) * np.clip(t, 0.0, 1.0))
        grow = pods.girth(sp, t) / np.maximum(np.polyval(fr, u), 0.012)
        at = lambda v: np.stack([np.interp(t * length, s, v[:, k]) for k in range(3)], 1)  # noqa: E731
        return at(c) + (grow * (y * np.cos(turn) - z * np.sin(turn)))[:, None] * at(us) + (grow * (y * np.sin(turn) + z * np.cos(turn)))[:, None] * at(vs)
    return place


def tentacles(specs):
    return [laid_by(original(pods.TENTACLE, pods.SOURCE_HEIGHT), bent(sp)) for sp in specs]


def code_made(b):
    """Points all over the pustules and the throat of `b`, a shoggoth's body's module: they are the repository's own, wherever on the mound they lie."""
    r, out = np.random.default_rng(1), []
    for pc in b.extra_meshes()[0]:
        if pc['bones'][0] in (*b.EYE_BONES, 'mawThroat'):
            tri = np.asarray(pc['points'], float)[pc['tris']]
            out.append(np.einsum('tkc,tcd->tkd', r.dirichlet(np.ones(3), (len(tri), 60)), tri).reshape(-1, 3))
    return np.concatenate(out)


def laid(mod, sk):
    mod.MATCHED = True  # (what is painted of it has the originals' own colours: shoggoth_paint.py)
    return by_place(Body([mound(bd)] + tentacles(bd.POD_SPECS), mod.HEIGHT, apart=True), code_made(bd))
