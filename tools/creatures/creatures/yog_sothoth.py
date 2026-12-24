"""
Yog-Sothoth (The Horror in the Museum: "only a congeries of iridescent globes, yet stupendous in its malign suggestiveness"; The Dunwich Horror:
"Yog-Sothoth is the gate. Yog-Sothoth is the key and guardian of the gate"): his skeleton and what the game reads of him. Sheet:
docs/creature_models/yog_sothoth.md (Phase 20d).

He has no body: seven great globes, sixty small, and one at the middle of them, each a ball on a bone of its own (yog_sothoth_globes.py), carried
about as a throng is (yog_sothoth_throng.py). His clips are yog_sothoth_clips.py's, _blows.py's and _fall.py's. What a globe looks like is the
game's: src/render/shaders/globes.ts, which reads a globe's three swells as its size, the light in it, and what stands in it (`globes` in his
meta). Nothing of him was generated or modelled: a ball is a ball. The simulation's front is +z, his left +x; metres.
"""

from __future__ import annotations

import numpy as np
from scipy.spatial import cKDTree

import yog_sothoth_globes as g
import yog_sothoth_throng as throng
from rig import Skeleton
from sdf import Clay

ID, PLAN, KIND = 'yog_sothoth', 'soft', 'horror'
HEIGHT, RADIUS = 20.0, 7.6  # data/bodies.ts (the sheet's H / R)
OVER = 0.0
TRIS = (20000, 9000, 4500)
PAGE = 256  # (there is nothing on it: yog_sothoth_paint.py)
OWN_MATTER = True
OWN_MEASURE = True
SKINS = ['base']
WAYS = {'unwrap': 'own'}  # each half of a ball laid flat, and every ball on the first one's place
VIEW = (24.0, (0.0, 9.0, 0.0))


class Globes(Skeleton):
    """His skeleton: every point of a ball is its own bone's, whole."""

    MESHED = True

    def weights(self, points, clay=None, sigma=None, limit=4, faces=None):
        if getattr(self, '_near', None) is None:
            own = [g.joined(level) for level in range(len(TRIS))]
            self._near = cKDTree(np.concatenate([p for p, _, _ in own]))
            self._of = np.concatenate([b for _, _, b in own])
        bone = np.array([self.index(n) for n in g.ALL])[self._of[self._near.query(np.asarray(points, float))[1]]]
        order = np.zeros((len(bone), limit), np.uint8)
        order[:, 0] = bone
        top = np.zeros((len(bone), limit))
        top[:, 0] = 1.0
        return order, top, bone

    def __reduce__(self):  # (the self-hit workers read a plain skeleton: hitpool.py)
        return (Skeleton, (), {k: v for k, v in self.__dict__.items() if k not in ('_near', '_of')})


def skeleton() -> Skeleton:
    sk = g.bones(Skeleton())
    sk.__class__ = Globes
    sk.pos_tolerance = 0.012  # (a globe of metres is carried to a centimetre)
    return sk


def body():
    P, T, _ = g.joined()
    return P, T


def few(_target):
    return body()


def lighter(level, points, tris, corner_uv, _target):
    """A farther level: every ball of fewer sides, laid on the page as the nearest level's first of its kind was (each half's place, turn and
    size there found again from its corners)."""
    start, page = 0, {}
    for _, kind, p, t in g.meshes(0):
        if kind not in page:
            page[kind] = _laid(g.corner_uvs(p, t), corner_uv[start:start + len(t)])
        start += len(t)
    P, T, _ = g.joined(level)
    out, done = [], {}
    for _, kind, p, t in g.meshes(level):
        if kind not in done:
            flat = g.corner_uvs(p, t)
            half = (flat.mean(1)[:, 0] > 1.1).astype(int)
            done[kind] = np.stack([np.c_[uv, np.ones(3)] @ page[kind][h] for uv, h in zip(flat, half)])
        out.append(done[kind])
    return P, T, np.concatenate(out)


def _laid(flat, uv):
    half = (flat.mean(1)[:, 0] > 1.1).astype(int)
    return [np.linalg.lstsq(np.c_[flat[half == h].reshape(-1, 2), np.ones((half == h).sum() * 3)], uv[half == h].reshape(-1, 2), rcond=None)[0] if (half == h).any() else None for h in (0, 1)]


def twins(points, tris):
    return g.twins(points, tris)


def unwrap(points, tris):
    return g.corner_uvs(points, tris)


def clay():
    """A ball about each globe (build.py reads them as its parts' capsules). The after-images and the disc are nowhere to be struck."""
    c = Clay()
    for n, at, r in zip(g.NAMES, g.HOME, g.SIZE):
        c.ball(n, tuple(at), float(r) * 0.97)
    return c


def globes(sk):
    """What the game's shader is told of them (src/render/models/modelGlobes.ts): the part of the after-images and the phase it is drawn from, the
    disc's bone, and every ball: its bone, its middle and how large."""
    balls = [(n, at, r) for n, at, r in zip(g.NAMES, g.HOME, g.SIZE)] + [(n, g.HOME[k], g.SIZE[k]) for k, n in enumerate(g.ECHOES)] + [('ring', g.RING_AT, 1.0)]
    return {'echo': 'echo', 'from': 2, 'ring': 'ring', 'balls': [[sk.index(n), *(round(float(v), 4) for v in at), round(float(r), 4)] for n, at, r in balls]}


def _groups():
    out = {}
    for i, n in enumerate(g.SMALL_NAMES):
        out.setdefault(f'small_{"ab"[i % 2]}{(i // 2) // 8}', []).append(n)
    return out


ANCHORS = {**{f'globe_{k}': (f'globe_{k}', tuple(map(float, g.HOME[k]))) for k in range(7)}, 'middle': ('middle', tuple(map(float, g.HOME[7]))),
           'ring': ('ring', tuple(map(float, g.RING_AT))), 'crown': ('globe_0', (0.2, 16.2, -0.4)), 'foot': ('globe_6', (0.0, 0.1, 5.2))}
PARTS = {**{f'globe_{k}': [f'globe_{k}'] for k in range(7)}, 'middle': ['middle', 'root'], **_groups(), 'echo': list(g.ECHOES), 'ring': ['ring']}
LOOSE_PARTS = tuple(PARTS)  # "globes pass through one another": that is what he is, and no fault
LOOSE_LEFT = True  # (nothing of him is measured for passing through itself)
SCALES = list(g.ALL)
STRIKES = {  # what each blow strikes with, inside the game's hit sphere on every frame it is open (check.py)
    'yog_iris': ('globe_1', 'globe_4', 'globe_5', 'globe_6'), 'yog_spheres': ('globe_3', 'globe_4', 'globe_5', 'globe_6'), 'yog_keeper': ('globe_0',),
    'yog_maw_burst': ('globe_4', 'globe_5', 'globe_6', 'globe_3'),
}
LOOSES = {}
STAGES = {'phase': (0, 1), 'phase@2': (1, 2), 'yog_volley': (1, 1), 'yog_globes': (1, 1), 'yog_starfall': (2, 2), 'yog_maw': (2, 2), 'yog_maw_burst': (2, 2), 'death': (2, 2)}
CHAINS = []
SEVER = {}  # (no blade parts him: there is nothing between the globes to be parted)
_CLIPS = []


def solve(sk, ch):
    return throng.solve(sk, ch)


def clips(_sk):
    if not _CLIPS:
        import yog_sothoth_blows
        import yog_sothoth_clips
        import yog_sothoth_fall
        for part in (yog_sothoth_clips, yog_sothoth_blows, yog_sothoth_fall):
            _CLIPS.extend(part.clips())
    return list(_CLIPS)
