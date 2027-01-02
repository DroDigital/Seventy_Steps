"""
The old general's page (docs/creature_models/cats_of_ulthar.md): the texture Tripo AI painted on the body it made, worn as it was made (tripo_page.py; the
author, 2026-12-24): the broken dark bars on warm brown, the pale chin and breast, the green-gold eyes, and every highlight Tripo laid on them
(the author, the same day: "I actually liked all the highlights"): nothing of it is evened or held down. Laid over it, and why:

  the whiskers  Tripo's straws are not on the body as built, so the fur's colour is looked for on the body without them; each whisker laid back is the grey
  the muzzle    "silvered at the muzzle" (the sheet): the grizzle Tripo gave it, a little of its orange let go
  the eyes      as painted, wet, the crease's shade kept off them
  the mouth     the inside, which Tripo closed: dark, and pink toward the lip

Since 2026-12-28 he wears the generator's own picture (wear.py), whiskers and all. Of this page only the inside of the mouth is seen; the rest is only what
build.py lays on the undressed model, and wear.py takes off again.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import cats_of_ulthar_body as made_by
import cats_of_ulthar_whiskers as whiskers
import tripo_page as page
import tripo_paint as tp

MIDDLE = 0.235  # the coat's middle brightness: a brown tabby at a lantern's distance, its bars still told
FINE = 0.0014  # metres: how far about a texel its colour is taken (a texel is about four of Tripo's hairs)
WHISKER = np.array([0x8A, 0x80, 0x70]) / 255  # (paler, the moon broke them into blue-white dashes)
SILVER = np.array([0.74, 0.71, 0.66])
MOUTH, LIP = np.array([0x2A, 0x12, 0x12]) / 255, np.array([0x7A, 0x3E, 0x3A]) / 255
EYE, EYE_R = (0.0385, 0.436, 0.318), 0.0135
WHOLE = dict(share=0.0, knee=50.0, top=100.0)  # tripo_page.worn told to even nothing and hold nothing down


@lru_cache(maxsize=1)
def _bare():
    """The body as made without its whiskers' triangles: where the fur's own colour is found."""
    from copy import copy

    from scipy.spatial import cKDTree
    b = copy(made_by.made())
    mid = b.P[b.T].mean(1)
    near = np.flatnonzero(made_by._face(mid))
    off = cKDTree(made_by.shaped()[0]).query(mid[near], workers=-1)[0] > 0.0024
    keep = np.ones(len(b.T), bool)
    keep[near[off]] = False
    b.T, b.UV, b._tree = b.T[keep], b.UV[keep], None
    return b


def _find(p, n):
    """The colour about each place: the mean of a few of Tripo's hairs."""
    rng = np.random.default_rng(7)
    b = _bare()
    return np.mean([b.colour(p + rng.normal(0.0, FINE, p.shape)) for _ in range(5)], 0)


def _whisker(p):
    """Which places lie on a whisker rather than on him."""
    from scipy.spatial import cKDTree
    out = np.full(len(p), np.inf)
    for _, a, b, c in whiskers.lines():
        for u, v in ((a, b), (b, c)):
            t = np.clip(((p - u) @ (v - u)) / ((v - u) @ (v - u)), 0.0, 1.0)
            out = np.minimum(out, np.linalg.norm(p - u - t[:, None] * (v - u), axis=1))
    return (out < 0.0016) & (cKDTree(made_by.shaped()[0]).query(p)[0] > 0.0010)


def paint(surf, kit, skin, mod, sk):
    m, p = surf.mask, surf.pos
    x, y, z = p[..., 0], p[..., 1], p[..., 2]
    col, raw = page.worn(surf, _find, MIDDLE, **WHOLE)
    grizzle = tp.ramp(0.300, 0.335, z) * tp.ramp(0.428, 0.408, y) * tp.ramp(0.330, 0.350, y)
    col = page.toward(col, SILVER, 0.55 * grizzle)
    lip = made_by.lip(x, z)
    within = (np.abs(y - lip) < 0.0042) & (np.abs(x) < made_by.CORNER) & (z > made_by.DEEP - 0.004) & (np.abs(surf.nrm[..., 1]) > 0.55)
    deep = tp.ramp(0.346, 0.325, z)
    col = np.where(within[..., None], page.mixed(np.broadcast_to(LIP, col.shape), MOUTH, deep), col)
    col = col * page.shade(surf, 0.80)
    for s in (1.0, -1.0):
        c = np.asarray(EYE) * [s, 1.0, 1.0]
        ball = tp.ramp(EYE_R * 1.1, EYE_R * 0.85, np.linalg.norm(p - c, axis=-1)) * (z > c[2] - 0.012)
        col = page.mixed(col, raw, ball)
    out = col[m]
    out[_whisker(p[m])] = WHISKER
    col[m] = out
    return np.clip(col, 0, 1) * m[..., None], np.zeros(m.shape)
