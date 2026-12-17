"""
Standard Shoggoth model (`public/creatures/models/shoggoth.s7m`, 2.94 m tall, 1.512 m radius, 5000/2500/1150 tris,
256 px page, 45 bones <= 128 cap, footless soft body with 6 stowed/erupting pseudopods).
"""

from __future__ import annotations

import numpy as np

import tripo
from rig import Skeleton

import shoggoth_body as bd
import shoggoth_kit as sk_kit

ID = 'shoggoth'
PLAN = 'soft'
HEIGHT, RADIUS = bd.HEIGHT, bd.RADIUS
TRIS = (5000, 2500, 1150)
PAGE = 256
OWN_MATTER = True
SKINS = ['base']
WAYS = {'unwrap': 'smart66'}
ACROSS_SEAMS = (1, 2)
CLOSED = (1, 2)
VIEW = (4.2, (0.0, 1.45, 0.0))

CORE_BONES = {
    'core': ('root', (0.0, 0.90, 0.0), (0.0, 1.85, 0.0)),
    'belly': ('core', (0.0, 0.25, 0.0), (0.0, 1.05, 0.0)),
    'crown': ('core', (0.0, 1.85, 0.0), (0.0, 2.86, 0.0)),
    'skirtF': ('belly', (0.0, 0.35, 0.45), (0.0, 0.15, 1.25)),
    'skirtB': ('belly', (0.0, 0.35, -0.45), (0.0, 0.15, -1.25)),
    'skirtL': ('belly', (0.45, 0.35, 0.0), (1.25, 0.15, 0.0)),
    'skirtR': ('belly', (-0.45, 0.35, 0.0), (-1.25, 0.15, 0.0)),
    'flankL': ('core', (0.42, 1.32, 0.10), (1.02, 1.42, 0.20)),
    'flankR': ('core', (-0.42, 1.32, 0.10), (-1.02, 1.42, 0.20)),
}


class ShoggothRig(tripo.Fitted):
    @property
    def body(self):
        return bd.whole()

    def dense(self):
        if getattr(self, '_w', None) is None:
            from scipy.spatial import cKDTree
            w = bd.whole()
            self._w = bd.weights_dense(self)
            self._near = cKDTree(w.P)
        return self._w


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0.0, 0.0, 0.0))
    for name, (parent, a, b) in CORE_BONES.items():
        sk.bone(name, parent, a, b)
    mx, my, mz = bd.maw_center()
    sk.bone('mawBase', 'core', (mx, my, mz * 0.72), (mx, my, mz), kin=('belly', 'skirtF', 'flankL', 'flankR'))
    sk.bone('mawLipU', 'mawBase', (mx, my + 0.24, mz * 0.85), (mx, my + 0.34, mz * 0.96), kin=('crown', 'core'))
    sk.bone('mawLipD', 'mawBase', (mx, my - 0.24, mz * 0.85), (mx, my - 0.34, mz * 0.96), kin=('belly', 'skirtF'))
    sk.bone('mawLipL', 'mawBase', (mx + 0.24, my, mz * 0.85), (mx + 0.34, my, mz * 0.96), kin=('flankL', 'skirtL'))
    sk.bone('mawLipR', 'mawBase', (mx - 0.24, my, mz * 0.85), (mx - 0.34, my, mz * 0.96), kin=('flankR', 'skirtR'))
    sk_kit.add_pods_to_skeleton(sk, bd.POD_SPECS)
    sk.__class__ = ShoggothRig
    return sk


def body():
    return bd.body()


_EXTRAS, _CAPS = bd.pod_meshes()
EXTRA_TRIS = sum(len(pc['tris']) for pc in _EXTRAS)


def extras(sk, body_p, body_t):
    return _EXTRAS


def clay():
    sk = skeleton()
    c = tripo.clay(sk, bd.whole(), skip=tuple(bd.POD_BONES) + tuple(bd.MAW_BONES[1:]))
    # Ensure maw always owns a capsule even if mawBase texels are tight
    mx, my, mz = bd.maw_center()
    c.cone('mawBase', np.array([mx, my, mz * 0.72]), np.array([mx, my, mz]), 0.28, 0.26)
    for b, a, bpt, r in _CAPS:
        c.cone(b, np.asarray(a, float), np.asarray(bpt, float), r, r)
    return c


ANCHORS = {
    'crown': ('crown', (0.0, 2.86, 0.0)),
    'front': ('belly', (0.0, 1.15, 1.12)),
    'flankL': ('flankL', (1.05, 1.38, 0.20)),
    'flankR': ('flankR', (-1.05, 1.38, 0.20)),
    'gullet': ('mawBase', (0.0, float(bd.maw_center()[1]), float(bd.maw_center()[2]))),
    **{sp['tip_anchor']: (sp['bones'][-1], tuple(sp['joints'][-1])) for sp in bd.POD_SPECS},
}

_TIPS = tuple(sp['tip_anchor'] for sp in bd.POD_SPECS)
_FRONT_TIPS = ('tipL0', 'tipR0', 'tipL1', 'tipR1')

STRIKES = {
    'shog_lash': _TIPS,
    'shog_lash_2': _TIPS,
    'shog_engulf': _FRONT_TIPS,
    'shog_slam': ('front',),
    'shog_pustules': ('front', 'flankL', 'flankR'),
}
LOOSES = {'shog_slime': 'gullet'}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'mass': list(CORE_BONES),
    'maw': list(bd.MAW_BONES),
    **{sp['part']: list(sp['bones']) for sp in bd.POD_SPECS},
}

SOFT_PARTS = bd.POD_PARTS
HIDES = {'stowed': (bd.POD_PARTS, 'mass')}
SEVER = {p: 'kill' for p in bd.POD_PARTS}
CHAINS = []

MORPHS = sk_kit.make_morphs(HEIGHT, bd.maw_center(), bd.MAW_R, bd.POD_SPECS, extra_train=False)


def solve(sk, ch):
    return sk_kit.solve_shoggoth(sk, ch, bd.POD_SPECS)


def clips(sk):
    import shoggoth_clips
    return shoggoth_clips.clips(sk)
