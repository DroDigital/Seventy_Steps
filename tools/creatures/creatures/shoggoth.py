"""
Standard Shoggoth model (`public/creatures/models/shoggoth.s7m`, 2.94 m tall, 1.512 m radius, 5000/2500/1150 tris,
256 px page, 62 bones <= 128 cap, footless soft mound with unbroken resting front, 16 rigged 3D eye-pustules,
concealed `mawThroat`, and 6 gradually extruding pseudopods via `SCALES`).
"""

from __future__ import annotations

import numpy as np

from rig import Skeleton
import tripo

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
    for name, (parent, a, b) in bd.CORE_BONES.items():
        sk.bone(name, parent, a, b)
    sk_kit.add_maw_eyes_pods_to_skeleton(
        sk, bd.maw_center(), HEIGHT, bd.MAW_R, bd.EYE_SPECS, bd.POD_SPECS, bd.CORE_BONES
    )
    sk.__class__ = ShoggothRig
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
    c.cone('mawBase', np.array([mx, my, mz * 0.68]), np.array([mx, my, mz]), 0.28, 0.26)
    for b, a, bpt, r in _POD_CAPS + _SMALL_CAPS:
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
    'mass': list(bd.CORE_BONES),
    'maw': list(bd.MAW_BONES),
    'eyes': list(bd.EYE_BONES),
    **{sp['part']: list(sp['bones']) for sp in bd.POD_SPECS},
}

SOFT_PARTS = bd.POD_PARTS
DENSITY = {b: 1.5 for b in bd.EYE_BONES}
SCALES = bd.POD_BONES + bd.EYE_BONES + ['mawThroat']
SEVER = {p: 'kill' for p in bd.POD_PARTS}
CHAINS = []

MORPHS, _EVAL_MORPH_PT = sk_kit.make_morphs(
    HEIGHT, bd.maw_center(), bd.MAW_R, bd.POD_SPECS, bd.EYE_SPECS, extra_train=False
)
_TRACK_CACHE = {}


def solve(sk, ch):
    return sk_kit.solve_shoggoth(
        sk, ch, bd.POD_SPECS, bd.EYE_SPECS, _EVAL_MORPH_PT, bd.maw_center(),
        HEIGHT, bd.BONE_RADII, bd.MAW_R, cache=_TRACK_CACHE
    )


def clips(sk):
    import shoggoth_clips
    return shoggoth_clips.clips(sk)
