"""
Standard Flying Polyp model (`public/creatures/models/flying_polyp.s7m`, 2.520 m tall, 0.792 m radius,
5,000 / 2,500 / 1,150 tris, 256 px body page + 256 px `formveil` page, 73 bones <= 128 cap,
`soft` + `formveil` + `unseen`, 5 basal suction pads, 8 extruding `SCALES` tendrils, eyeless/wingless, footless).
"""

from __future__ import annotations

import numpy as np

from rig import Skeleton
import tripo

import flying_polyp_body as bd
import flying_polyp_kit as kit

ID = 'flying_polyp'
PLAN = 'soft'
HEIGHT, RADIUS = bd.HEIGHT, bd.RADIUS
TRIS = (5000, 2500, 1150)
PAGE = 256
VEIL_PAGE = 256
OWN_MATTER = True
SKINS = ['base']
WAYS = {'unwrap': 'smart66'}
ACROSS_SEAMS = (1, 2)
CLOSED = (1, 2)
VIEW = (3.8, (0.0, 1.25, 0.0))

CORE_BONES = bd.core_bones()
POD_SPECS = bd.pod_specs()
POD_PARTS = bd.pod_parts()
POD_BONES = bd.pod_bones()
PAD_BONES = bd.pad_bones()
VEIL_LAYOUT = bd.veil_layout()


class FlyingPolypRig(tripo.Fitted):
    @property
    def body(self):
        return bd.whole()

    def dense(self):
        if getattr(self, '_w', None) is None:
            from scipy.spatial import cKDTree
            self._w = bd.weights_dense(self)
            self._near = cKDTree(bd.whole().P)
        return self._w


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0.0, 0.0, 0.0))
    for name, (parent, a, b) in CORE_BONES.items():
        sk.bone(name, parent, a, b)
    kit.add_veils_and_pods_to_skeleton(sk, CORE_BONES, POD_SPECS, VEIL_LAYOUT, HEIGHT)
    sk.__class__ = FlyingPolypRig
    return sk


def body():
    return bd.body()


_EXTRAS, _EXTRA_CAPS = bd.extra_meshes()
EXTRA_TRIS = sum(len(pc['tris']) for pc in _EXTRAS)


def extras(sk, body_p, body_t):
    return _EXTRAS


def ribbons(sk):
    return kit.build_ribbons(VEIL_LAYOUT, HEIGHT)


def veil_capsules(sk):
    return kit.build_veil_capsules(VEIL_LAYOUT, HEIGHT)


def clay():
    sk = skeleton()
    skip = tuple(POD_BONES) + tuple(PAD_BONES) + tuple(bd.veil_bones()) + tuple(bd.creep_bones())
    c = tripo.clay(sk, bd.whole(), skip=skip)
    for b, a, bpt, r in _EXTRA_CAPS:
        c.cone(b, np.asarray(a, float), np.asarray(bpt, float), r, r)
    return c


ANCHORS = {
    'crown': ('crown', (0.0, HEIGHT * 0.96, 0.0)),
    'throat': ('siphon', (0.0, 1.65, 0.62)),
    'front': ('core', (0.0, HEIGHT * 0.42, RADIUS * 0.72)),
    'flankL': ('core', (RADIUS * 0.72, HEIGHT * 0.45, 0.0)),
    'flankR': ('core', (-RADIUS * 0.72, HEIGHT * 0.45, 0.0)),
    'gustF': ('gust0a', (0.0, 1.21, 2.08)),
    'gustL': ('gust1a', (1.72, 1.21, 1.38)),
    'gustR': ('gust6a', (-1.72, 1.21, 1.38)),
    **{sp['tip_anchor']: (sp['bones'][-1], tuple(float(v) for v in sp['joints'][-1])) for sp in POD_SPECS},
}

_TIPS = tuple(sp['tip_anchor'] for sp in POD_SPECS)

STRIKES = {
    'polyp_gust': ('gustF', 'gustL', 'gustR'),
    'polyp_snare': _TIPS[:4],
    'polyp_flail': ('tipL0', 'tipL1', 'tipR0', 'tipR1'),
    'polyp_flail_2': ('tipL0', 'tipL1', 'tipR0', 'tipR1'),
    'polyp_stamp': ('front', 'crown'),
}
LOOSES = {'polyp_squall': 'throat'}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'mass': ['root'] + list(CORE_BONES),
    'veils': bd.veil_bones(),
    'creep': bd.creep_bones(),
    **{sp['part']: list(sp['bones']) for sp in POD_SPECS},
}

SOFT_PARTS = POD_PARTS
DENSITY = {'siphon': 1.3}
SCALES = list(POD_BONES)
SEVER = {p: 'kill' for p in POD_PARTS}
CHAINS = []

FORM = {
    'light': [],
    'matter': {'kind': 'gases', 'from': ['veils'], 'at': 'tip'},
    'distortion': {'kind': 'shimmer', 'parts': ['veils', 'creep']},
}


def unseen():
    import flying_polyp_clips as fc
    return {
        'hidden': list(POD_PARTS),
        'body': 0.52,
        'shows': fc.SHOWS,
    }


MORPHS, _EVAL_MORPH_PT = kit.make_morphs(
    HEIGHT, RADIUS, POD_BONES + bd.veil_bones() + bd.creep_bones()
)
_CACHE = {}


def solve(sk, ch):
    return kit.solve_polyp(
        sk, ch, POD_SPECS, VEIL_LAYOUT, _EVAL_MORPH_PT,
        bd.siphon_pt(), HEIGHT, RADIUS, bd.bone_radii(), _CACHE,
    )


def clips(sk):
    import flying_polyp_clips as fc
    return fc.clips(sk)
