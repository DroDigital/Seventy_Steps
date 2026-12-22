"""
What of the High Priest's second body moves without a bone (docs/creature_models/high_priest.md; Phase 16c, 2026-12-22): the moon-beasts
"could expand and contract at will", so the hide swells and draws in whole (`swell`, `draw`) and a wave goes up its back in three rolls
one after another (`wave1..3`); the mask is sucked in against what is under it, and blown out from it (`suck`, `blow`); the robe lies
higher on the frame it goes from the first body to this one (`risen`: high_priest_eldritch_slid.py); and the flute or the lamp is put
away, drawn to a speck in the flesh of the paw (`flute`, `lamp`). Each is an offset of the rest pose's points (morphs.py). Metres.
"""

from __future__ import annotations

import numpy as np

import high_priest_eldritch_body as hill
import high_priest_eldritch_join as join
import high_priest_eldritch_slid as slid
import high_priest_eldritch_veil as veil
import high_priest_mask as mask
from region_skin import smooth

SWELL, DRAW = 0.085, 0.060  # how far the hide goes out, and in, where it goes furthest
WAVES = (0.74, 1.02, 1.30)  # the height each roll of the wave stands at on the hide at rest,
ROLL, TALL = 0.125, 0.085  # its half breadth, and how far it stands out
SUCK, BLOW = 0.016, 0.17  # how near the hide the mask is drawn; how far it is blown out before
HIDE = (*join.TRUNK, 'belly', 'throat', 'flankL', 'flankR', 'hump')


def _of(bones, w, names):
    return (w * np.isin(bones, names)).sum(1)


def _bulk(p, bones, w):
    """How much a point is of the bulk that swells: most at its middle, none at the head, under the silk, or at a forelimb's root."""
    share = _of(bones, w, HIDE)
    return share ** 2 * smooth(0.22, 0.62, p[:, 1]) * smooth(1.78, 1.34, p[:, 1])


def _swell(p, n, bones, w):
    x, z = p[:, 0], p[:, 2]
    lumps = 1.0 + 0.28 * np.sin(3 * np.arctan2(x, z) + 5.0 * p[:, 1] + 0.7) + 0.16 * np.sin(5 * np.arctan2(x, z) - 7.0 * p[:, 1])
    return n * (SWELL * _bulk(p, bones, w) * lumps)[:, None]


def _draw(p, n, bones, w):
    turn = np.arctan2(p[:, 0], p[:, 2])
    creased = 1.0 + 0.45 * np.sin(2 * np.pi * (p[:, 1] + 0.05 * np.cos(turn) + 0.03 * np.sin(3 * turn)) / 0.155)  # (its rolls close up)
    return -n * (DRAW * _bulk(p, bones, w) * creased)[:, None]


def _wave(at):
    def fn(p, n, bones, w):
        turn = np.arctan2(p[:, 0], p[:, 2])
        up = p[:, 1] - at - 0.05 * np.sin(2 * turn + 0.6)
        behind = 0.25 + 0.75 * smooth(0.35, -0.25, np.cos(turn))
        return n * (TALL * np.exp(-(up / ROLL) ** 2) * behind * _of(bones, w, HIDE) ** 2)[:, None]
    fn.__doc__ = f'One roll of the wave that goes up its back, {at} m up the hide at rest: most behind, less at the breast.'
    return fn


def _suck(p, n, bones, w):
    """The mask drawn in against what is under it: each point toward the hide nearest behind it, none of the crown, less at the hem."""
    from scipy.spatial import cKDTree
    out = np.zeros_like(p)
    on = _of(bones, w, [*mask.NAMES, 'maskIn']) > 0.5
    if not on.any():
        return out
    P = hill.skin()[0]
    q = p[on]
    middle = np.stack([np.full(len(q), 0.015), q[:, 1] - 0.03, np.interp(q[:, 1], [1.2, 1.6, 1.9, 2.3], [0.0, 0.05, 0.18, 0.33])], 1)
    d, i = cKDTree(P[::3]).query(q)
    to = P[::3][i] - q
    size = np.maximum(d, 1e-6)
    share = smooth(2.10, 1.98, q[:, 1]) * (0.35 + 0.65 * smooth(1.10, 1.45, q[:, 1]))
    fluted = 1.0 + 0.25 * np.sin(24.0 * (q[:, 0] - middle[:, 0]))  # (it goes in between folds, not flat)
    out[on] = to / size[:, None] * (np.maximum(size - SUCK, 0.0) * np.clip(share * fluted, 0.0, 1.0))[:, None]
    return out


def _blow(p, n, bones, w):
    """The mask blown out from within: the fall before bellied like a sail, the sides and the fold behind lifted at their hems."""
    out = np.zeros_like(p)
    on = _of(bones, w, [*mask.NAMES, 'maskIn']) > 0.5
    q = veil.own(p[on])
    before = veil.falls_before(p[on])
    down = np.clip((1.95 - q[:, 1]) / 0.95, 0.0, 1.0)
    sail = np.sin(np.pi * down ** 0.75) * np.exp(-((q[:, 0] - 0.02) / 0.20) ** 2) + 0.45 * down ** 2
    ahead = np.stack([(q[:, 0] - 0.02) * 0.9, 0.10 * down, np.full(len(q), 1.0)], 1)
    away = np.stack([q[:, 0] - 0.02, np.full(len(q), 0.10), q[:, 2] - 0.12], 1)
    away /= np.maximum(np.linalg.norm(away, axis=1, keepdims=True), 1e-6)
    lift = 0.75 * BLOW * smooth(1.88, 1.45, q[:, 1])
    out[on] = np.where(before[:, None], ahead * (BLOW * sail)[:, None], away * lift[:, None])
    return out


def _risen(p, n, bones, w):
    out = np.zeros_like(p)
    on = _of(bones, w, [*slid.NAMES, 'robeIn']) > 0.5
    if on.any():
        out[on] = slid.risen(p[on])
    return out


def _stow(*names):
    def fn(p, n, bones, w):
        import high_priest_eldritch as mod
        joint = {'flute': mod.FLUTE['at'], 'lamp': mod.LAMP['at'], 'flame': mod._LAMP_MOUTH}
        out = np.zeros_like(p)
        for name in names:
            on = _of(bones, w, [name]) > 0.5
            out[on] = (np.asarray(joint[name], float) - p[on]) * 0.97 + [0.0, 0.0005, 0.0]  # (every point moved: the self-hit pass leaves out what moves)
        return out
    fn.__doc__ = f'{names[0]} put away: drawn to a speck about its own joint, which the solver then carries in the heel of the paw.'
    return fn


MORPHS = {
    'swell': _swell, 'draw': _draw, **{f'wave{k + 1}': _wave(at) for k, at in enumerate(WAVES)}, 'suck': _suck, 'blow': _blow, 'risen': _risen,
    'flute': _stow('flute'), 'lamp': _stow('lamp', 'flame'),
}
HIDES = {'flute': (('flute',), 'pawR'), 'lamp': (('lamp',), 'pawR')}  # put away, it is struck nowhere
