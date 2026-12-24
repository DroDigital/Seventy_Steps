"""
The triton's own keys (docs/creature_models/tritons.md, Phase 21a): his tail bent as one line of three curves, the wave that runs down it as he
swims, his fluke's lobes, the conch taken to his lips, and the body laid over in the water to lash with the tail. Degrees, metres; his left is +x, he
faces +z.
"""

from __future__ import annotations

from math import tau

import numpy as np

import tritons_conch as conch
from rig import qrot, quat
from swim_poses import fit, full, points, reach
from tritons_body import TAILS

U = (np.arange(TAILS) + 0.5) / TAILS
# three curves down the tail that sum to one everywhere, each made to carry the whole of the bend it is given
_BASIS = np.stack([np.clip(1.0 - np.abs(U - c) / 0.42, 0.0, 1.0) ** 1.3 for c in (0.10, 0.48, 0.88)])
_BASIS = _BASIS / _BASIS.sum(1, keepdims=True)
POINT_WAY = np.subtract(conch.at(conch.POINT), conch.at(conch.FOOT))  # along the shell to its point, in the hand at rest
MOUTH_WAY = (0.0, -1.0, 0.0)  # the way its mouth opens there


def tail(root=0.0, mid=0.0, end=0.0, side=(0.0, 0.0, 0.0), twist=0.0):
    """The tail's thirty values: each third of it bent so many degrees back (+) or ahead (-) in all, `side` each bent to his left (+) or his right,
    and the whole twisted about its length by `twist` at its end."""
    back = np.array([root, mid, end], float) @ _BASIS
    left = np.array(side, float) @ _BASIS
    return np.stack([back, np.full(TAILS, twist / TAILS), left], 1).ravel()


def wave(phase, size, ahead=0.62, root=0.18, side=0.0):
    """A wave running down the tail: `phase` in turns, `size` degrees a bone at the end, `root` of it at the hips, `ahead` turns of it in the tail."""
    amp = size * (root + (1.0 - root) * U ** 1.4)
    v = amp * np.sin(tau * (phase - ahead * U))
    return np.stack([v, np.zeros(TAILS), side * amp * np.sin(tau * (phase - ahead * U) + 0.9)], 1).ravel()


def lobes(bend, spread=0.0):
    """Both lobes of the fluke bent back (+) or ahead (-) and spread apart: channels."""
    out = {}
    for s, m in (('L', 1.0), ('R', -1.0)):
        out['fluke' + s] = np.array([[bend * k, 0.0, spread * m * k] for k in (0.2, 0.35, 0.45)]).ravel()
    return out


def under(mod, sk, keys, side, ease=0.05, off=0.115, near=False, whole=None):
    """`keys` with the left hand spread on the shell's great whorl, on the side of it that `side` says (a way in the model). `whole`: the arm solved at once
    (swim_poses.fit), its elbow swung from the way `whole` says: where it must go round his own waist."""
    core, hold_ = points(mod, sk, keys, ['conchCore', 'conch'])
    way = (hold_ - core) / np.linalg.norm(hold_ - core)
    side = np.asarray(side, float) - way * (way @ side)
    side = side / np.linalg.norm(side)
    round_ = np.cross(side, way)
    round_ = round_ * (1.0 if round_ @ np.array([-1.0, 0.2, 0.3]) > 0 else -1.0)  # (its fingers reach on round the whorl, away from his left)
    keys = dict(keys, curlL=np.array([24.0]), thumbL=np.array([4.0]))
    if whole is not None:
        rig = mod.rig(sk)
        return fit(mod, sk, dict(keys, elbowL=np.asarray(whole, float)), 'L', 'palmL', core + off * side,
                   [('handL', rig.palm['L'], -side), ('handL', rig.way['handL'], round_ - 0.3 * way)], ease=0.25)
    return reach(mod, sk, keys, 'L', 'palmL', core + off * side, palm=-side, fingers=round_ - 0.3 * way, ease=ease, near=near)


def blowing(mod, sk, keys, up=0.0, gap=0.0, left=True, aside=34.0, after=None):
    """`keys` with the conch's point at his lips (`gap` metres short of them), the shell going out ahead of him `aside` degrees to his right and
    `up` above the level of his face, its mouth turned ahead and to his left; `left`: that hand spread beneath the great whorl of it; `after`: the pose the
    arms come from, held the same way."""
    near = after is not None
    if near:
        keys = dict(keys, **{k + s: after[k + s] for k in ('hang', 'elbow', 'roll', 'wrist', 'curl', 'thumb') for s in ('LR' if left else 'R')})
    rot, pos, _ = mod.rig(sk).solve(full(mod, sk, keys))
    wq, _ = sk.world(rot, pos)
    q = wq[sk.index('head')]
    way = lambda v: qrot(q, qrot(quat((0.0, 1.0, 0.0), -aside), qrot(quat((1.0, 0.0, 0.0), -up), np.asarray(v, float))))  # noqa: E731
    out = way((0.0, 0.0, 1.0))
    lips = points(mod, sk, keys, ['mouth'])[0]
    keys = reach(mod, sk, keys, 'R', 'conchPoint', lips + out * (0.002 + gap), rounds=5,
                 held=(('conch', POINT_WAY, -out), ('conch', MOUTH_WAY, way((0.94, 0.34, 0.0)))), ease=0.02, swivel=30.0 if near else 85.0, near=near)
    return under(mod, sk, keys, way((0.45, -1.0, 0.0)), near=near) if left else keys


def lash(r, heading, pitch, spin, up=0.0, turn=0.0, at=(0.0, 0.0, 0.0), curl=(0.0, 0.0, 0.0), side=(0.0, 0.0, 0.0), **more):
    """The carried pose `r` laid over in the water to use the tail: which way it is swung (`swim`: `pitch` -90 has the tail out level), the trunk
    bent back up toward the level by `up` degrees to its right (+) or left (-), the head turned `turn` to see where it goes."""
    out = dict(r, swim=np.array([heading, pitch, spin], float), hips=r['hips'] + np.asarray(at, float), hips_rot=np.zeros(3), tail=tail(*curl, side=side))
    out['spine'] = r['spine'] + np.array([0.0, 0.16 * turn, 0.26 * up])
    out['chest'] = r['chest'] + np.array([0.0, 0.18 * turn, 0.30 * up])
    out['neck'] = r['neck'] + np.array([0.0, 0.26 * turn, 0.20 * up])
    out['head'] = r['head'] + np.array([0.0, 0.40 * turn, 0.24 * up])
    out.update({k: np.asarray(v, float) for k, v in more.items()})
    return out
