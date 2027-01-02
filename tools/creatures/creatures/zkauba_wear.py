"""
Zkauba's originals where they lie on him as he goes about in his robe, mask and mittens (tools/creatures/wear.py): each piece where shelled.py laid it. The
balls of his eyes, behind the wax, are the repository's own; and the head about them wears a dark picture, which his second body does not
(mends/zkauba.py, `_hidden`).
"""

from __future__ import annotations

import numpy as np

from wear_bodies import ZKAUBA, Body
from wear_laid import of_whole
from wear_set import as_told

PIECES = tuple('zkauba_hidden' if piece == 'zkauba_head' else piece for piece in ZKAUBA)
WAX, MITTENS = 0.36, 0.13  # how far each is seen without a light on it (zkauba_paint.py, `PALLOR`)


def pale(rgb, pos, way):
    """The wax of his face and his white mittens, a little lit: by a lantern alone there was no face to be seen under that hat."""
    x, y = np.abs(pos[:, 0]), pos[:, 1]
    lit = np.where((y > 1.48) & (pos[:, 2] > 0.0) & (x < 0.1), WAX, np.where((y < 0.9) & (x > 0.33), MITTENS, 0.0))
    return lit * np.clip((rgb.mean(1) - 0.10) / 0.32, 0.0, 1.0)


DROPPED = {'base': ...}  # (his painter lights the whole of the wax, which is no larger than an eye may be: it was taken for one, and painted over)
LIT = {'base': pale}


def laid(mod, sk):
    whole = sk.whole()
    out, parts = [], []
    for shell, source in zip(whole.shells, of_whole(whole, PIECES)):
        eye = shell.name.startswith('eye')
        parts.append((shell.P, -2 if eye else len(out)))
        if not eye:
            out.append(source)
    return as_told(Body(out, mod.HEIGHT, apart=True), parts)
