"""
The slid robe borne out behind by the haunch of the High Priest's second body (docs/creature_models/high_priest.md; Phase 16c, 2026-12-22).
The silk lies about it in a ring of folds, but the haunch goes back in the ring as the hill rears and hauls, and would stand out through
the rim. So each fold behind is pushed out by as much as the hide has come through it there, and lies against it; its hem, on the floor,
goes a little way after. Before, the breast leans out over the rim, and nothing is moved.
"""

from __future__ import annotations

import numpy as np

import high_priest_eldritch_join as join
import high_priest_eldritch_slid as slid
from high_priest_eldritch_gives import TRUNK, skin, thinned
from high_priest_eldritch_hang import Carried, one
from rig import qmat, qrot

BEHIND = (3, 4, 5, 6, 7)  # the folds that lie behind it
ASIDE = 0.19  # metres to either side of a fold's middle that it is pushed by: half way to the next
BELOW = 0.12  # and under its top: the hide above goes free
STANDS_OFF, EASE = 0.02, 0.02  # how far the silk stands off the hide; how softly it begins to be pushed
HEM = 0.35  # how much of it its hem goes
HIGH = np.arange(0.20, 0.62, 0.01)  # heights the silk is read at
_KEPT = {}


def _haunch(sk, morphs):
    """Points of the hide that may meet the ring."""
    if 'haunch' not in _KEPT:
        p, n = skin()
        w = sk.dense()
        i = thinned(p, (w[:, np.isin(sk.names, TRUNK)].sum(1) > 0.8) & (p[:, 1] > 0.1) & (p[:, 1] < 1.0) & (p[:, 2] < 0.15))
        _KEPT['haunch'] = Carried(sk, p[i], n[i], *join.top(w[i]), morphs)
    return _KEPT['haunch']


def _fold(k):
    """A fold's way out, the way along it, its top, and how far out its silk stands at each of HIGH, where it stands least, at rest."""
    if k not in _KEPT:
        a = 2 * np.pi * k / slid.FOLDS
        way, side = np.array([np.sin(a), 0.0, np.cos(a)]), np.array([np.cos(a), 0.0, -np.sin(a)])
        half = slid.TURNS // slid.FOLDS // 2
        lines = slid.laid('rest')[(np.arange(-half, half + 1, 3) + round(slid.TURNS * k / slid.FOLDS)) % slid.TURNS]
        far = np.hypot(*(lines - slid.MIDDLE)[:, :, [0, 2]].transpose(2, 0, 1))
        near = np.abs(lines[:, None, :, 1] - HIGH[None, :, None]) < 0.03
        stands = np.where(near, far[:, None], 0.0).max(2)
        _KEPT[k] = way, side, float(np.median(lines[:, :, 1].max(1))), np.where(stands > 0, stands, 9.0).min(0)
    return _KEPT[k]


def girt(pose, ch, morphs):
    """The folds behind, pushed out for one frame; not as the robe first comes down (`risen`), when it is still being let fall."""
    sk = pose.sk
    much = 1.0 - min(1.0, max(0.0, one(ch, 'morph_risen')))
    if much < 1e-3:
        return
    turn = pose.turn('robe')
    p = (_haunch(sk, morphs).at(pose, ch) - pose.at('robe')) @ qmat(turn) + sk.head[sk.index('robe')]
    for k in BEHIND:
        way, side, top, out = _fold(k)
        q = p - slid.MIDDLE
        on = (np.abs(q @ side) < ASIDE) & (q @ way > 0.2) & (p[:, 1] > top - BELOW) & (p[:, 1] < top)
        if not on.any():
            continue
        d = float((np.hypot(q[on, 0], q[on, 2]) - np.interp(p[on, 1], HIGH, out)).max()) + STANDS_OFF
        if d <= -EASE:
            continue
        d = much * (d if d >= EASE else (d + EASE) ** 2 / (4 * EASE))
        fold, hem = f'fold{k}', f'hem{k}'
        lay = pose.turn(hem), pose.at(hem) + qrot(turn, way * d * HEM)
        pose.lay(fold, pose.turn(fold), pose.at(fold) + qrot(turn, way * d))
        pose.lay(hem, *lay)
