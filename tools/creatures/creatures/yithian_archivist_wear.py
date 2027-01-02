"""
The archivist's originals where they lie on him (tools/creatures/wear.py): the Yithian's own (yithian_wear.py), and what he carries: Simon Orne's satchel cut
in its bag and its flap, three times, and Orne's strap laid eight times round for each of the two; the Yekubian's box, in a picture of its own, for the books'
cases; Hastur's clasp, in two more, for the machine's mirror and its wheels (mends/yithian_archivist.py); and the Man-Lizard's
tube, in one more, for his pen.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import archivist_pieces as pieces
import archivist_rig as rig
import tripo
import yithian_wear as race
from wear_bodies import Body
from wear_laid import original
from wear_set import fused
from wear_source import Carried, Source

CARRIED = ('yithian_case', 'hastur_clasp', 'eryx_tube')
STRETCH = (0.585, 0.215)  # of Orne's strap: from how high on him, and how long
LAPS = 8


@lru_cache(maxsize=1)
def _orne():
    """Simon Orne as the satchel was cut from him, wearing the picture he wears himself."""
    b = tripo.Body('yithian_orne', 1.0)
    return b, Source('simon_orne', b.P, b.T, b.UV)


def _strap(k, skin):
    """Orne's strap, the length of it that archivist_whole.py laid, round and round: its places on him and here."""
    b, orne = _orne()
    mid = b.P[b.T].mean(1)
    on = (mid[:, 1] > STRETCH[0]) & (mid[:, 1] < sum(STRETCH)) & (mid[:, 0] > -0.12) & (mid[:, 0] < 0.08) & (mid[:, 2] > -0.02)
    tri, uv = b.P[b.T[on]], b.UV[on].mean(1)
    face = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    face /= np.maximum(np.linalg.norm(face, axis=1, keepdims=True), 1e-12)
    h, w = b.tex.shape[:2]
    c = b.tex[np.clip(((1 - uv[:, 1]) * h).astype(int), 0, h - 1), np.clip((uv[:, 0] * w).astype(int), 0, w - 1), :3] / 255.0
    leather = (c[:, 0] > 1.4 * c[:, 2]) & (c[:, 0] > 0.10) & (face[:, 2] > 0.3)
    p, face = tri[leather].mean(1), face[leather]
    across = p[:, 0] - np.polyval(np.polyfit(p[:, 1], p[:, 0], 2), p[:, 1])
    wide = np.percentile(np.abs(across), 85)
    near = np.abs(across) < 1.15 * wide
    p, face, across = p[near], face[near], np.clip(across[near] / wide, -1.0, 1.0)

    n = 30
    at, way, side, off = rig.loop(k, skin.P, skin.T, n)
    s = (np.concatenate([((p[:, 1] - STRETCH[0]) / STRETCH[1] + m) / LAPS for m in range(LAPS)]) * n) % n
    i, f = np.floor(s).astype(int) % n, (s % 1.0)[:, None]
    along = lambda v: v[i] * (1 - f) + v[(i + 1) % n] * f  # noqa: E731
    middle, o = along(at) + along(side) * (np.tile(across, LAPS) * rig.STRAP[0])[:, None], along(off)
    raw, faced = np.tile(p, (LAPS, 1)), np.tile(face, (LAPS, 1))
    return Carried(orne, np.concatenate([middle + o * rig.STRAP[1], middle - o * rig.STRAP[1]]), np.concatenate([o, -o]), np.tile(raw, (2, 1)), np.tile(faced, (2, 1)))


def laid(mod, sk):
    whole = sk.whole()
    out, skin = race.shells(whole, race.PIECES + CARRIED)
    for k, s in enumerate(whole.shells):
        if s.name[:3] == 'bag' or s.name[:4] == 'flap':
            L, W, _, R = s.cloud
            raw = (np.asarray(R, float) + [pieces.MIDDLE, 0.0, pieces.BACK]) @ pieces.FRAME + pieces.FOOT
            out[k] = Carried(_orne()[1], L, W, raw)
        elif s.name[:5] == 'strap':
            out[k] = _strap(int(s.name[5:]), whole.shells[whole.names.index('skin')])
        elif s.name in ('mirror', 'pen') or s.name[:5] == 'wheel':
            L, W, _, R = s.cloud
            piece = original(f'yithian_{s.name}' if s.name in ('mirror', 'pen') else 'yithian_wheel')
            out[k] = Carried(piece, np.asarray(L, float), np.asarray(W, float), np.asarray(R, float))
    return fused(Body(out, mod.HEIGHT, apart=True), skin)
