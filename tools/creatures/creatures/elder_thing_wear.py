"""
The Elder Thing's two originals where they lie on it (tools/creatures/wear.py): the pieces cut out of them (elder_thing_pieces.py), laid as elder_thing_whole.py
lays them. Those that go to and fro over a part of it, one side its looking-glass image (the barrel, the neck, the crown, the legs with what is over them
under them), are two sources each, one of each hand. The cilia and the device are the repository's own.
"""

from __future__ import annotations

from math import radians

import numpy as np
from scipy.spatial import cKDTree

import elder_thing_parts as parts
from elder_thing_pieces import HIGH, PIECES, under_foot, under_shank
from elder_thing_ways import folded
from elder_thing_whole import LAID, SHELLS
from wear_bodies import Body
from wear_laid import laid_by, original
from wear_set import as_told, bent, fused

NEAR = 0.0035  # metres: a place of an original so near a piece's skin is one the piece was cut with
HANDS = {  # which triangles of a skin drawn anew are of the one hand, by the middle of each
    'barrel': lambda q: np.abs(folded(q)) < radians(18.0), 'neck': lambda q: folded(q) > 0.0, 'crown': lambda q: folded(q) > 0.0,
    'shank': lambda q: under_shank(q * HIGH)[0] < 0.0, 'foot': lambda q: under_foot(q * HIGH)[0] < 0.0,
}
MANY = {'barrel': 90000, 'neck': 24000, 'crown': 40000, 'globe': 4000, 'shank': 20000, 'foot': 24000, 'sprig': 8000}


def _drawn(shell):
    """A skin drawn anew: a source, or one of each hand."""
    P, T, R = PIECES.drawn(shell.kind)
    source, at = original(PIECES.of[shell.kind].source, HIGH), shell.place(P)
    if shell.kind not in HANDS:
        return [bent(source, R, at, T, many=MANY[shell.kind])]
    one = HANDS[shell.kind](P[T].mean(1))
    return [bent(source, R, at, T[on], many=MANY[shell.kind] // 2) for on in (one, ~one)]


def _cut(shell):
    """A piece cut out as it was."""
    near = cKDTree(PIECES.whole(shell.kind)[0] * HIGH)
    source, many = original(PIECES.of[shell.kind].source, HIGH), MANY.get(shell.kind, 24000)
    return [laid_by(source, lambda q: shell.place(q / HIGH), many, lambda q: near.query(q)[0] < NEAR)]


def laid(mod, sk):
    sources, first = [], {}
    for shell in SHELLS:
        if shell.kind != 'cilia':
            first[shell.name] = len(sources)
            sources += _drawn(shell) if PIECES.of[shell.kind].made else _cut(shell)
    told = [(P, first.get(name, -2)) for level in range(3) for name, P, _, _, _ in LAID.meshes(level)]
    device = np.concatenate([e['points'] for e in parts.pieces()])
    hands = [(first[shell.name], first[shell.name] + 1) for shell in SHELLS if shell.kind in HANDS]
    return fused(as_told(Body(sources, mod.HEIGHT, apart=True), [*told, (device, -2)]), *hands)
