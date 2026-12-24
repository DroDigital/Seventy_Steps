"""
The Daemon Pipers ("two amorphous idiot flute-players", The Rats in the Walls): their skeleton and what the game reads of their body. Sheet:
docs/creature_models/daemon_pipers.md (Phase 20c).

The heap with its two necks, the paw and the flute were each generated with Tripo AI (the sheet has the tasks) and brought unrigged (tripo_body.py):
cut, brought down, stood and weighted in daemon_pipers_rig.py with shells.py. Their pose is daemon_pipers_pose.py's, how they move
daemon_pipers_tune.py's, their clips daemon_pipers_clips.py's, _blows.py's and _fall.py's, their page daemon_pipers_paint.py's. Face +z, `a` at their
right, `b` at their left (+x); metres.
"""

from __future__ import annotations

import numpy as np

import daemon_pipers_rig as rig_
import shells
import tripo
from rig import Skeleton
from shells import mist, smooth

ID, PLAN, KIND = 'daemon_pipers', 'soft', 'horror'
HEIGHT, RADIUS = 2.52, 0.616  # data/bodies.ts (the sheet's H / R)
OVER = 0.3
TRIS = (17000, 8200, 3500)
PAGE = 1024
OWN_MATTER = True  # its page's own colour measured into the meta: wet clay, no blood
SKINS = ['base']
VIEW = (3.4, (0.0, 1.25, 0.3))
HEAP = ['root', 'mass', *rig_.HEAPS, *(f'lobe{k}' for k in range(rig_.LOBES)), *(f'fold{k}' for k in range(4))]
NECKS = {s: [*rig_.neck_bones(s), 'lip_' + s] for s in rig_.SIDES}
ARMS = {n: rig_.arm_bones(n) for n in rig_.ARMS}
DENSITY = {**{b: 0.85 for b in HEAP}, **{b: 1.05 for s in NECKS for b in NECKS[s]}, 'lip_a': 1.6, 'lip_b': 1.6, 'flute_a': 1.7, 'flute_b': 1.7,
           **{b: 1.3 if b.startswith('paw') else 1.0 for v in ARMS.values() for b in v}}


def skeleton() -> Skeleton:
    return shells.skin(rig_.bones(Skeleton()), rig_.LAID)


body, few, twins, lighter = rig_.LAID.body, rig_.LAID.few, rig_.LAID.twins, rig_.LAID.lighter


def clay():
    """A capsule about what each bone holds of the body (build.py reads them as its parts' capsules)."""
    sk = skeleton()
    return tripo.clay(sk, sk.body)


# --- its outline, that is never the same ---


def _well(k):
    """One way its skin wells up and falls in: smooth, of its own seed, over the heap and the foot of the necks."""
    def offsets(p, n, bones, w):
        flesh = np.char.startswith(bones, 'lobe') | np.char.startswith(bones, 'heap') | np.char.startswith(bones, 'fold') | (bones == 'mass')
        low = np.char.startswith(bones, 'neck') & (np.char.endswith(bones, '1') | np.char.endswith(bones, '2') | np.char.endswith(bones, '3'))
        on = ((flesh + 0.6 * low) * w).sum(1) * smooth(0.02, 0.22, p[:, 1])
        v = smooth(0.30, 0.72, mist(p + 3.7 * k, 1.9 + 0.35 * (k % 3), 41 + 7 * k, 2)) - 0.5
        out = p * [1.0, 0.0, 1.0]
        out /= np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-6)
        way = 0.55 * n + 0.75 * out
        return way * (0.155 * v * on)[:, None]
    return offsets


MORPHS = {f'well{k}': _well(k) for k in range(6)}


# --- what the game reads ---


def _at(p):
    return tuple(float(round(v, 4)) for v in p)


def _down(side, much):
    at, way, _ = rig_.flute_frame(side)
    return _at(at + way * much)


ANCHORS = {  # a named point on a bone, in the rest pose: a flute's is its end, where the crack is and the note gets out
    'flute_a': ('flute_a', _down('a', rig_.FLUTE_LONG['a'] - rig_.FLUTE_IN)), 'flute_b': ('flute_b', _down('b', rig_.FLUTE_LONG['b'] - rig_.FLUTE_IN)),
    'crack_a': ('flute_a', _down('a', 0.95)), 'crack_b': ('flute_b', _down('b', 0.84)),
    'paw_a': ('paw_a1', _at(rig_.held('a1')[0])), 'paw_b': ('paw_b1', _at(rig_.held('b1')[0])),
    'parting': ('heap3', (0.0, 1.20, 0.0)), 'mass': ('heap1', (0.0, 0.50, 0.40)),
}
PARTS = {
    'mass': HEAP, 'neck_a': NECKS['a'], 'neck_b': NECKS['b'], 'flute_a': ['flute_a'], 'flute_b': ['flute_b'],
    'paw_a': [b for n, v in ARMS.items() if n[0] == 'a' for b in v], 'paw_b': [b for n, v in ARMS.items() if n[0] == 'b' for b in v],
}
LOOSE_PARTS = ('mass', 'neck_a', 'neck_b', 'paw_a', 'paw_b', 'flute_a', 'flute_b')  # one flesh with no shape: it goes into itself, and closes on what it holds
SOFT_PARTS = ('mass', 'neck_a', 'neck_b', 'paw_a', 'paw_b')
SCALES = [*rig_.HEAPS, *(f'lobe{k}' for k in range(rig_.LOBES)), *(b for s in NECKS for b in NECKS[s]), *(b for v in ARMS.values() for b in v), 'flute_a', 'flute_b']
STRIKES = {}  # nothing of theirs strikes: what they do is heard
LOOSES = {'pipers_phrase': 'flute_a', 'pipers_phrase_2': 'flute_b', 'pipers_phrase_3': 'flute_a', 'pipers_chord': 'flute_a', 'pipers_chord_2': 'flute_b'}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}
STAGES = {**{n: (1, 1) for n in ('idle@1', 'pipers_chord', 'pipers_chord_2', 'pipers_hush', 'pipers_echo', 'death')}, 'phase': (0, 1)}
CHAINS = []
STEADY = {(rig_.SHOULDERS[a], f'paw_{a}'): [b for b in rig_.arm_bones(a) if not b.startswith('paw')] for a in rig_.ARMS}  # (steadylimbs.py)
EASED = [b for a in rig_.ARMS for b in rig_.arm_bones(a)[-2:]]  # (easeturns.py: a paw drawn off and set back in a frame or two)
CADENCE = 1.6
RUN = (2.6, 3.6)
TURN_STEPS = [f'lobe{k}' for k in range(rig_.LOBES)]
SEVER = {}  # (nothing to cut: there is no part of it that is a part)
_CLIPS = []


def solve(sk, ch):
    import daemon_pipers_pose
    return daemon_pipers_pose.solve(sk, ch)


def clips(sk):
    if not _CLIPS:
        import daemon_pipers_blows
        import daemon_pipers_clips
        import daemon_pipers_fall
        for part in (daemon_pipers_clips, daemon_pipers_blows, daemon_pipers_fall):
            _CLIPS.extend(part.clips())
    return list(_CLIPS)
