"""
How the High Priest's second body gives way before its own paws (docs/creature_models/high_priest.md; Phase 16c, 2026-12-22). It is soft,
and what it holds is not: where a paw, its forearm, the flute or the lamp would be pressed into the breast, or into the mask over that,
everything above the haunch is drawn back out of their way, as long as that helps, and no farther. So a thrust brings its weight on only as
far as the lamp goes out before it. What hangs over a paw is left to hang over it. `before` measures a clip whole and spreads what it finds
over the frames about it (the `gives` channel, metres), so that the hill sways back from what comes at it and never starts; the clips that ask
for it name it (high_priest_eldritch_clips.py `GIVING`).
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

import high_priest_eldritch_join as join
import high_priest_mask as mask
import high_priest_props as props
from high_priest_eldritch_hang import Carried, one
from motion import channels
from rig import qrot

MOST = 0.30  # metres it can be drawn back
STEPS = np.linspace(0.0, MOST, 16)  # how far is tried
WORTH = 0.3  # how much a paw must come out of it for each metre it is drawn back
PRESSED, LAID = 0.02, 0.035  # how deep a paw may lie in the hill, and in the mask
ROOM = 0.07  # and how far from its breast it keeps the arm that holds the flute to its mask: the mask's fall hangs between them
HILL, CLOTH = 0.30, 0.14  # how deep a point is looked for in either
WITHIN = 0.6  # a point is under the skin where its nearest place lies so nearly straight above it (the cosine)
CELL = 0.05  # one point is read of each such cell
HELD, SPREAD = 2, 6  # frames a peak is held, and a change is spread over, to either side
TRUNK = (*join.TRUNK, 'belly', 'throat', 'flankL', 'flankR', 'hump')
_KEPT = {}


def thinned(p, on):
    """One point of each CELL of those `on`."""
    i = np.flatnonzero(on)
    return i[np.unique(np.floor(p[i] / CELL).astype(int), axis=0, return_index=True)[1]]


def skin():
    """The joined body's points and the ways out of its skin."""
    P, T = join.joined()[:2]
    n = np.zeros_like(P)
    face = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    for k in range(3):
        np.add.at(n, T[:, k], face)
    return P, n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)


def _sets(sk, morphs):
    """What is soft, the `hill` and the `mask` over it, and what is hard, each paw with its lobes and its forearm toward the wrist."""
    if 'hill' not in _KEPT:
        P, n = skin()
        w = sk.dense()
        names = np.array(sk.names)
        own = names[w.argmax(1)]
        hill = (w[:, np.isin(names, TRUNK)].sum(1) > 0.8) & (P[:, 1] > 0.45)
        sets = {'hill': hill, 'breast': hill & (w[:, np.isin(names, ('neck', 'head', 'throat'))].sum(1) < 0.4),
                'mask': np.isin(own, mask.NAMES) & (n[:, 2] > 0.2)}
        for s in 'LR':
            near = np.linalg.norm(P - sk.head[sk.index('paw' + s)], axis=1) < 0.28
            sets['paw' + s] = np.isin(own, ['paw' + s, *(f'toe{s}{k}' for k in (1, 2, 3))]) | (own == 'fore' + s) & near
        for name, on in sets.items():
            i = thinned(P, on)
            _KEPT[name] = Carried(sk, P[i], n[i], *join.top(w[i]), morphs if name in ('hill', 'breast') else {})
    return {name: _KEPT[name] for name in ('hill', 'breast', 'mask', 'pawL', 'pawR')}


def _prop(pose, name, rest):
    """Points of the flute or the lamp where it stands."""
    if name not in _KEPT:
        p = props.placed(props.made({'flute': props.FLUTE, 'lamp': props.LAMP}[name], 520)[0], rest['at'], rest['way'], rest['up'])
        _KEPT[name] = p[thinned(p, np.ones(len(p), bool))]
    return pose.at(name) + qrot(pose.turn(name), _KEPT[name] - pose.sk.head[pose.sk.index(name)])


def _under(hard, tree, n, deepest, ahead):
    """How far the points `hard` lie under the skin of `tree` (its ways out `n`) with that drawn back by each of STEPS, less than nought before
    it; and which of them are near enough to tell. (steps, points) each."""
    at = (hard[None] + ahead * STEPS[:, None, None]).reshape(-1, 3)
    away, j = tree.query(at, distance_upper_bound=deepest)
    near = np.isfinite(away)
    deep = np.zeros(len(at))
    deep[near] = -((at[near] - tree.data[j[near]]) * n[j[near]]).sum(1)
    near &= (np.abs(deep) > WITHIN * away) | (away < CELL)
    return deep.reshape(len(STEPS), -1), near.reshape(len(STEPS), -1)


def how_far(pose, ch, morphs, held):
    """Metres everything above the haunch is best drawn back in this pose; `held`: {'flute' or 'lamp': its place at rest}."""
    sets = _sets(pose.sk, morphs)
    ahead = qrot(pose.turn('root'), np.array([0.0, 0.0, 1.0]))
    hard = [sets['pawL'].at(pose, ch), sets['pawR'].at(pose, ch), *(_prop(pose, name, rest) for name, rest in held.items())]
    pressed = np.zeros(len(STEPS))
    piping = one(ch, 'piping') > 0.5  # (the neck and the mask then stay at the flute)
    for name, deepest, allowed in ((('breast', HILL, -ROOM),) if piping else (('hill', HILL, PRESSED), ('mask', CLOTH, LAID))):
        p, n = sets[name].faced(pose, ch)
        tree = cKDTree(p)
        for points in hard:
            deep, near = _under(points, tree, n, deepest, ahead)
            most = np.where(near, deep, 0.0).max(1) - allowed
            if name == 'mask':  # (what lies for the most part behind it is hung over, not pressed into it)
                most[(deep * near).sum(1) > 0.03 * near.sum(1)] = 0.0
            pressed = np.maximum(pressed, most)
    return float(STEPS[(pressed + WORTH * STEPS).argmin()])


def _eased(raw):
    """What each frame asks, its peaks held and its changes spread; the ends stay as asked (a chain's links meet there)."""
    n, far = len(raw), HELD + SPREAD
    wide = np.concatenate([np.full(far, raw[0]), raw, np.full(far, raw[-1])])
    held = np.max([np.roll(wide, k) for k in range(-HELD, HELD + 1)], 0)
    w = np.hanning(2 * SPREAD + 3)[1:-1]
    soft = np.convolve(held, w / w.sum(), 'same')[far:-far]
    end = np.clip(1.0 - np.arange(n) / 10.0, 0.0, 1.0)
    end = end * end * (3.0 - 2.0 * end)
    return np.clip(soft + (raw[0] - soft[0]) * end + (raw[-1] - soft[-1]) * end[::-1], 0.0, MOST)


def before(clip, mod, sk):
    """`clip`, drawn back before what its paws hold. It is measured the first time a frame of it is asked for."""
    kept = {}

    def drawn(f, ch):
        if not kept:
            kept['at'] = np.zeros(clip.frames + 1)  # (it is measured with nothing drawn back)
            asked = []
            for g in range(clip.frames + 1):
                of = channels(mod, clip, g)
                held = {name: rest for name, rest in (('flute', mod.FLUTE), ('lamp', mod.LAMP)) if mod._away(of, name) < 0.5}
                asked.append(how_far(mod._laid(sk, of)[3], of, mod.MORPHS, held))
            kept['at'] = _eased(np.array(asked))
        ch['gives'] = np.array([np.interp(f, np.arange(clip.frames + 1), kept['at'])])
    return clip.layer(drawn)
