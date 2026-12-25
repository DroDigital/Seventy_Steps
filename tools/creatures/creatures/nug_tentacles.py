"""
What grows out of Nug's mass beside the body Tripo AI made (docs/creature_models/nug.md, Reference synthesis): six crown feelers rising
among the hooked horns, two stalked eyes over the eye cluster, two short tentacles hung under the belly between the forelimbs and two
from the rump. Each is a chain of the module's own, dressed in a part Tripo made alone (chain_tubes.py): the feelers and the hung
tentacles in the ringed pale tentacle with black globe eyes along its back and pale suckers beneath (`p1`, brought to
build/nug_tentacle), the stalks in the thin warty eye stalk ending in one great eye (`p2`, build/nug_eyestalk). A feeler's suckers face
the way it curls, a stalk's eye ahead. Rest lines laid on the grown body's surface (measured on it: its crown at 5.55 m, the eye
cluster over the maw, the belly's underside at 1.4 m, the rump's back at z -1.95). Left +x, ahead +z; metres.
"""

from __future__ import annotations

import numpy as np

import chain_tubes

TUBES = {
    'tentacle': dict(creature='nug_tentacle', height=1.0, light=2400, cut=0.03, thick_root=True),
    'stalk': dict(creature='nug_eyestalk', height=1.0, light=2600, cut=0.03),
}


def _unit(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


def _curve(root, way, length, bend, curl, n):
    """n + 1 joints from `root`, leaving along `way` and turning toward `bend` by `curl` degrees in all, more toward its end."""
    way, bend = _unit(way), _unit(bend)
    step = length / n
    turns = np.radians(curl) * np.arange(1, n + 1) / (n * (n + 1) / 2)
    pts, d = [np.asarray(root, float)], way
    for k in range(n):
        pts.append(pts[-1] + d * step)
        axis = np.cross(d, bend)
        if np.linalg.norm(axis) > 1e-6:
            axis = _unit(axis)
            a = turns[k]
            d = d * np.cos(a) + np.cross(axis, d) * np.sin(a) + axis * (axis @ d) * (1 - np.cos(a))
    return np.array(pts)


def _taper(root, tip, power=0.85):
    return lambda t: tip + (root - tip) * np.clip(1.0 - np.asarray(t, float), 0.0, 1.0) ** power


#  name, root, way, length, bend, curl (deg), bones, girth at root and tip (the crown's two tallest leant out and curled over, so no tip
#  stands above the 7 m the sprite's frames allow the body: 2026-12-21)
_FEELERS = (
    ('feel0', (0.28, 5.47, -0.15), (0.45, 1.0, -0.35), 2.8, (0.7, 0.0, -0.3), 105.0),
    ('feel1', (-0.27, 5.30, -0.2), (-0.3, 1.0, -0.3), 2.6, (-0.7, 0.0, -0.4), 100.0),
    ('feel2', (0.94, 5.0, -0.33), (0.6, 1.0, -0.1), 2.4, (0.8, -0.3, 0.3), 110.0),
    ('feel3', (-0.88, 4.62, -0.34), (-0.6, 1.0, -0.1), 2.3, (-0.8, -0.3, 0.3), 120.0),
    ('feel4', (0.5, 4.97, -0.76), (0.2, 0.8, -0.7), 2.2, (0.3, -0.2, -1.0), 100.0),
    ('feel5', (-0.54, 4.71, -0.76), (-0.25, 0.8, -0.7), 2.0, (-0.3, -0.2, -1.0), 110.0),
)
_STALKS = (
    ('eyeL', (0.53, 5.48, 0.5), (0.3, 1.0, 0.5), 1.5, (0.0, -0.3, 1.0), 50.0),
    ('eyeR', (-0.5, 5.38, 0.5), (-0.35, 1.0, 0.45), 1.35, (0.0, -0.3, 1.0), 55.0),
)
_HANGERS = (
    ('belL', (0.45, 1.48, 0.45), (0.1, -1.0, 0.3), 1.0, (0.0, 0.0, 1.0), 60.0),
    ('belR', (-0.65, 1.48, 0.4), (-0.1, -1.0, 0.3), 0.95, (0.0, 0.0, 1.0), 65.0),
    ('rumpL', (0.35, 2.02, -1.9), (0.15, -0.8, -0.6), 1.8, (0.0, -1.0, 0.0), 70.0),
    ('rumpR', (-0.45, 2.07, -1.82), (-0.15, -0.8, -0.6), 1.7, (0.0, -1.0, 0.0), 75.0),
)
FEELER_BONES, STALK_BONES, HANGER_BONES = 6, 4, 5


def _chain(spec, parent, kind, n, girth, face, sink, flip):
    name, root, way, length, bend, curl = spec
    return {'name': name, 'kind': kind, 'parent': parent, 'joints': _curve(root, way, length, bend, curl, n), 'girth': girth,
            'face': face(spec), 'sink': sink, 'flip': flip, 'kin': (parent,), 'bend': bend}


CHAINS = (
    [_chain(s, 'head', 'tentacle', FEELER_BONES, _taper(0.2, 0.04), lambda s: (s[4], (0.25, 0.95), 'pale'), 0.3, k % 2 == 1)
     for k, s in enumerate(_FEELERS)]
    + [_chain(s, 'head', 'stalk', STALK_BONES, _taper(0.075, 0.07, 1.0), lambda s: ((0.0, -0.15, 1.0), (0.9, 1.0), 'dark'), 0.2, k == 1)
       for k, s in enumerate(_STALKS)]
    + [_chain(s, 'spine' if s[0].startswith('bel') else 'hips', 'tentacle', HANGER_BONES, _taper(0.13, 0.03),
              lambda s: (s[4], (0.25, 0.95), 'pale'), 0.25, k % 2 == 0) for k, s in enumerate(_HANGERS)]
)
FEELERS = [c['name'] for c in CHAINS if c['name'].startswith('feel')]
STALKS = [c['name'] for c in CHAINS if c['name'].startswith('eye')]
HANGERS = [c['name'] for c in CHAINS if c['name'].startswith(('bel', 'rump'))]
BY_NAME = {c['name']: c for c in CHAINS}


def bones(name):
    return chain_tubes.bones(BY_NAME[name])


ALL = [b for c in CHAINS for b in chain_tubes.bones(c)]
_DRESSED = []


def dressed():
    """The chains dressed in their parts (made once), told apart from the body as it is built on (nug_body.shaped)."""
    if not _DRESSED:
        import nug_body
        _DRESSED.append(chain_tubes.Dressed(TUBES, CHAINS, lambda: nug_body.shaped()[0]))
    return _DRESSED[0]


def add(sk):
    chain_tubes.add(sk, CHAINS)


def capsules():
    return chain_tubes.capsules(CHAINS)
