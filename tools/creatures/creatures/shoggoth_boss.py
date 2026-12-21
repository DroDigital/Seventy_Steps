"""
Elder Shoggoth model (`public/creatures/models/shoggoth_boss.s7m`, 6.30 m tall, 3.24 m radius, 16000/6800/3000 tris,
1024 px page, 117 bones <= 256 cap, colossal footless soft horror with unbroken resting front, 24 rigged 3D
eye-pustules, concealed `mawThroat`, and 12 gradually extruding pseudopods via `SCALES`). Reworked 2026-12-19 as jelly on a planted
foot (shoggoth_boss_body.FOOT, shoggoth_boss_jelly.py) with twelve pods no two alike, each dressed in a Tripo tentacle and writhing
(shoggoth_boss_pods.py), eyes of many sizes, five mouths and a violet sheen (shoggoth_boss_paint.py). Its pods join the body before
its collapse, so `extras` are its eyes and its throat alone, and each point's weights come from its own piece (`weights`).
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
TRIS = (16000, 6800, 3000)  # (the top level 14000 until 2026-12-19: the pods spared in the collapse are paid for here, not by the mass)
SPARE_FIRST = 1.5  # the pods kept at the density they have when the whole is collapsed to 1.5 times the budget (`spare`)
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

    def weights(self, points, clay=None, sigma=None, limit=4):
        """As Fitted's, but each point's weights are read from its own piece only (the mound, a pod, an eye, the throat: the one its
        nearest point lies on), so a pod's root sunk in the mass keeps the pod's bones and the mass's skin keeps the mass's."""
        from scipy.spatial import cKDTree
        w = self.dense()
        whole = bd.whole()
        q = np.asarray(points, float).reshape(-1, 3)
        group = whole.group[self._near.query(q)[1]]
        mean = np.zeros((len(q), w.shape[1]))
        for g in np.unique(group):
            own = np.nonzero(whole.group == g)[0]
            at = group == g
            mean[at] = w[own[cKDTree(whole.P[own]).query(q[at], k=3)[1]]].mean(1)
        order = np.argsort(-mean, 1)[:, :limit]
        top = np.take_along_axis(mean, order, 1)
        top[top < 0.02] = 0.0
        top /= top.sum(1, keepdims=True)
        return order.astype(np.uint8), top, mean.argmax(1)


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


def spare(sk, points, owner):
    """What the collapse keeps more of: the pods. Collapsed with the mass, each kept 200 to 370 triangles and came out a ragged flat
    blade (2026-12-19)."""
    return 0.2 * np.char.startswith(np.array(sk.names)[owner], 'pod')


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
    'front': ('core', (0.0, 2.05, 2.40)),  # (on the core since its belly was planted, 2026-12-19: it rode the core then as now)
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
    HEIGHT, bd.maw_center(), bd.MAW_R, bd.POD_SPECS, bd.EYE_SPECS, extra_train=True, grounded=True, mouths=bd.mouth_specs(), tears=bd.tear_specs()
)
_TRACK_CACHE = {}


def solve(sk, ch):
    return sk_kit.solve_shoggoth(
        sk, ch, bd.POD_SPECS, bd.EYE_SPECS, _EVAL_MORPH_PT, bd.maw_center(),
        HEIGHT, bd.BONE_RADII, bd.MAW_R, cache=_TRACK_CACHE, foot=bd.FOOT, steady=True
    )


def clips(sk):
    import shoggoth_boss_clips
    return shoggoth_boss_clips.clips(sk)
