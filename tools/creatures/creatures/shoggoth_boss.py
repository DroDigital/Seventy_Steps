"""
Elder Shoggoth model (`public/creatures/models/shoggoth_boss.s7m`, 6.30 m tall, 3.24 m radius, 14000/6800/3000 tris,
1024 px page, 117 bones <= 256 cap, colossal footless soft horror with unbroken resting front, 24 rigged 3D
eye-pustules, concealed `mawThroat`, and 12 gradually extruding pseudopods via `SCALES`).
"""

from __future__ import annotations

import numpy as np

from rig import Skeleton
import tripo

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
    for name, (parent, a, b) in bd.CORE_BONES.items():
        sk.bone(name, parent, a, b)
    sk_kit.add_maw_eyes_pods_to_skeleton(
        sk, bd.maw_center(), HEIGHT, bd.MAW_R, bd.EYE_SPECS, bd.POD_SPECS, bd.CORE_BONES,
        flank_names=('flankFL', 'flankFR')
    )
    sk.__class__ = ElderShoggothRig
    return sk


def body():
    return bd.body()


_EXTRAS, _POD_CAPS, _SMALL_CAPS = bd.extra_meshes()
EXTRA_TRIS = sum(len(pc['tris']) for pc in _EXTRAS)


def extras(sk, body_p, body_t):
    return _EXTRAS


def clay():
    sk = skeleton()
    skip = tuple(bd.POD_BONES) + tuple(bd.EYE_BONES) + tuple(bd.MAW_BONES[1:])
    c = tripo.clay(sk, bd.whole(), skip=skip)
    mx, my, mz = bd.maw_center()
    c.cone('mawBase', np.array([mx, my, mz * 0.68]), np.array([mx, my, mz]), 0.65, 0.58)
    for b, a, bpt, r in _POD_CAPS + _SMALL_CAPS:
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
    'mass': list(bd.CORE_BONES),
    'maw': list(bd.MAW_BONES),
    'eyes': list(bd.EYE_BONES),
    **{sp['part']: list(sp['bones']) for sp in bd.POD_SPECS},
}

SOFT_PARTS = bd.POD_PARTS
DENSITY = {b: 1.4 for b in bd.EYE_BONES}
SCALES = bd.POD_BONES + bd.EYE_BONES + ['mawThroat']
SEVER = {}
CHAINS = []

MORPHS, _EVAL_MORPH_PT = sk_kit.make_morphs(
    HEIGHT, bd.maw_center(), bd.MAW_R, bd.POD_SPECS, bd.EYE_SPECS, extra_train=True
)
_TRACK_CACHE = {}


def solve(sk, ch):
    return sk_kit.solve_shoggoth(
        sk, ch, bd.POD_SPECS, bd.EYE_SPECS, _EVAL_MORPH_PT, bd.maw_center(),
        HEIGHT, bd.BONE_RADII, bd.MAW_R, cache=_TRACK_CACHE
    )


def clips(sk):
    import shoggoth_boss_clips
    return shoggoth_boss_clips.clips(sk)
