"""
Elder Shoggoth model (`public/creatures/models/shoggoth_boss.s7m`, 6.30 m tall, 3.24 m radius, 14000/6800/3000 tris,
1024 px page, 92 bones <= 256 cap, colossal footless soft horror with 12 stowed/erupting pseudopods).
"""

from __future__ import annotations

import numpy as np

import tripo
from rig import Skeleton

import shoggoth_boss_body as bd
import shoggoth_kit as sk_kit

ID = 'shoggoth_boss'
KIND = 'horror'
PLAN = 'soft'
HEIGHT, RADIUS = bd.HEIGHT, bd.RADIUS
TRIS = (14000, 6800, 3000)
PAGE = 1024
OWN_MATTER = True
SKINS = ['base']
VIEW = (8.8, (0.0, 3.1, 0.0))

CORE_BONES = {
    'core': ('root', (0.0, 1.9, 0.0), (0.0, 4.1, 0.0)),
    'belly': ('core', (0.0, 0.5, 0.0), (0.0, 2.2, 0.0)),
    'chest': ('core', (0.0, 3.6, 0.0), (0.0, 5.0, 0.0)),
    'crown': ('chest', (0.0, 5.0, 0.0), (0.0, 6.2, 0.0)),
    'crestL': ('chest', (0.65, 4.2, 0.25), (1.45, 4.8, 0.45)),
    'crestR': ('chest', (-0.65, 4.2, 0.25), (-1.45, 4.8, 0.45)),
    'flankFL': ('core', (0.85, 2.5, 1.15), (2.05, 2.6, 1.65)),
    'flankFR': ('core', (-0.85, 2.5, 1.15), (-2.05, 2.6, 1.65)),
    'flankL': ('core', (1.05, 2.4, -0.15), (2.35, 2.4, -0.15)),
    'flankR': ('core', (-1.05, 2.4, -0.15), (-2.35, 2.4, -0.15)),
    'skirtF': ('belly', (0.0, 0.7, 1.0), (0.0, 0.25, 2.8)),
    'skirtB': ('belly', (0.0, 0.7, -1.0), (0.0, 0.25, -2.8)),
    'skirtL': ('belly', (1.0, 0.7, 0.0), (2.8, 0.25, 0.0)),
    'skirtR': ('belly', (-1.0, 0.7, 0.0), (-2.8, 0.25, 0.0)),
}


class ElderShoggothRig(tripo.Fitted):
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
    sk.bone('mawBase', 'core', (mx, my, mz * 0.68), (mx, my, mz), kin=('belly', 'skirtF', 'flankFL', 'flankFR'))
    sk.bone('mawLipU', 'mawBase', (mx, my + 0.56, mz * 0.85), (mx, my + 0.82, mz * 0.96), kin=('chest', 'core'))
    sk.bone('mawLipD', 'mawBase', (mx, my - 0.56, mz * 0.85), (mx, my - 0.82, mz * 0.96), kin=('belly', 'skirtF'))
    sk.bone('mawLipL', 'mawBase', (mx + 0.56, my, mz * 0.85), (mx + 0.82, my, mz * 0.96), kin=('flankFL', 'flankL'))
    sk.bone('mawLipR', 'mawBase', (mx - 0.56, my, mz * 0.85), (mx - 0.82, my, mz * 0.96), kin=('flankFR', 'flankR'))
    sk_kit.add_pods_to_skeleton(sk, bd.POD_SPECS)
    sk.__class__ = ElderShoggothRig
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
    mx, my, mz = bd.maw_center()
    c.cone('mawBase', np.array([mx, my, mz * 0.68]), np.array([mx, my, mz]), 0.65, 0.58)
    for b, a, bpt, r in _CAPS:
        c.cone(b, np.asarray(a, float), np.asarray(bpt, float), r, r)
    return c


ANCHORS = {
    'crown': ('crown', (0.0, 6.20, 0.0)),
    'front': ('belly', (0.0, 2.05, 2.40)),
    'flankL': ('flankL', (2.35, 2.45, -0.15)),
    'flankR': ('flankR', (-2.35, 2.45, -0.15)),
    'gullet': ('mawBase', (0.0, float(bd.maw_center()[1]), float(bd.maw_center()[2]))),
    'skirt': ('skirtF', (0.0, 0.25, 2.80)),
    **{sp['tip_anchor']: (sp['bones'][-1], tuple(sp['joints'][-1])) for sp in bd.POD_SPECS},
}

_TIPS = tuple(sp['tip_anchor'] for sp in bd.POD_SPECS)
_FRONT_TIPS = ('tipL0', 'tipL1', 'tipL2', 'tipR0', 'tipR1', 'tipR2')

STRIKES = {
    'shoggoth_pseudopods': _TIPS,
    'shoggoth_engulf': _FRONT_TIPS,
    'shoggoth_crush': ('front',),
    'shoggoth_eyes': ('front', 'flankL', 'flankR'),
    'shoggoth_maw_burst': ('front', 'gullet'),
    'shoggoth_train': ('front',),
}
LOOSES = {}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'mass': list(CORE_BONES),
    'maw': list(bd.MAW_BONES),
    **{sp['part']: list(sp['bones']) for sp in bd.POD_SPECS},
}

SOFT_PARTS = bd.POD_PARTS
HIDES = {'stowed': (bd.POD_PARTS, 'mass')}
SEVER = {}
CHAINS = []

MORPHS = sk_kit.make_morphs(HEIGHT, bd.maw_center(), bd.MAW_R, bd.POD_SPECS, extra_train=True)


def solve(sk, ch):
    return sk_kit.solve_shoggoth(sk, ch, bd.POD_SPECS)


def clips(sk):
    import shoggoth_boss_clips
    return shoggoth_boss_clips.clips(sk)
