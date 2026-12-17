"""
Swarm of Flying Polyps boss model (`public/creatures/models/flying_polyp_boss.s7m`, 5.840 m tall hard ceiling,
2.000 m radius, 14,000 / 6,800 / 3,000 tris, 1024 px body page + 256 px `formveil` page, 101 bones <= 256 cap,
`soft` + `formveil` + `unseen`, 5 basal suction pads, 14 extruding `SCALES` tendrils, eyeless/wingless, footless).
"""

from __future__ import annotations

import numpy as np

from rig import Skeleton
import tripo

import flying_polyp_boss_body as bd
import flying_polyp_kit as kit

ID = 'flying_polyp_boss'
PLAN = 'soft'
KIND = 'horror'
HEIGHT, RADIUS = bd.HEIGHT, bd.RADIUS
OVER = 0  # strictly <= 5.84 m under the 6.0 m basalt vault
TRIS = (14000, 6800, 3000)
PAGE = 1024
VEIL_PAGE = 256
OWN_MATTER = True
SKINS = ['base']
WAYS = {'unwrap': 'smart66'}
ACROSS_SEAMS = (1, 2)
CLOSED = (1, 2)
VIEW = (8.8, (0.0, 2.85, 0.0))

CORE_BONES = bd.core_bones()
POD_SPECS = bd.pod_specs()
POD_PARTS = bd.pod_parts()
POD_BONES = bd.pod_bones()
PAD_BONES = bd.pad_bones()
VEIL_LAYOUT = bd.veil_layout()


class FlyingPolypBossRig(tripo.Fitted):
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
    sk.__class__ = FlyingPolypBossRig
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
    return {}


MASS_CORE = ('base', 'core', 'mid', 'crown')


def _mass_radius(P, y: float, band: float = 0.30) -> float:
    """Solid flesh radius (90th percentile about the vertical axis) of the built mesh, Swarm lobes included, at height `y`."""
    near = np.abs(P[:, 1] - y) < band
    if near.sum() < 8:
        return 0.2
    return float(min(np.percentile(np.hypot(P[near, 0], P[near, 2]), 90), RADIUS * 0.9))


def clay():
    sk = skeleton()
    skip = tuple(POD_BONES) + tuple(PAD_BONES) + tuple(bd.veil_bones()) + tuple(bd.creep_bones()) + MASS_CORE
    c = tripo.clay(sk, bd.whole(), skip=skip)
    # The spire and its fused Swarm lobes, fitted to the built mesh (the raw Tripo body lacks the lobes): with no veil
    # capsules, these are what a blade meets, so they must reach the flesh the picture shows.
    P = bd.body()[0]
    for name in MASS_CORE:
        _, a, b = CORE_BONES[name]
        a, b = np.asarray(a, float), np.asarray(b, float)
        c.cone(name, a, b, _mass_radius(P, a[1]), _mass_radius(P, b[1]))
    for b, a, bpt, r in _EXTRA_CAPS:
        c.cone(b, np.asarray(a, float), np.asarray(bpt, float), r, r)
    return c


ANCHORS = {
    'crown': ('crown', (0.0, HEIGHT * 0.96, 0.0)),
    'throat': ('siphon', tuple(float(v) for v in bd.siphon_pt())),
    'front': ('core', (0.0, HEIGHT * 0.42, RADIUS * 0.72)),
    'flankL': ('core', (RADIUS * 0.72, HEIGHT * 0.45, 0.0)),
    'flankR': ('core', (-RADIUS * 0.72, HEIGHT * 0.45, 0.0)),
    'gustF': ('gust0a', (0.0, 1.40, 3.45)),
    'gustL': ('gust1a', (2.75, 1.40, 2.05)),
    'gustR': ('gust8a', (-2.75, 1.40, 2.05)),
    **{sp['tip_anchor']: (sp['bones'][-1], tuple(float(v) for v in sp['joints'][-1])) for sp in POD_SPECS},
}

_TIPS = tuple(sp['tip_anchor'] for sp in POD_SPECS)

STRIKES = {
    'polyp_wind': ('gustF', 'gustL', 'gustR'),
    'polyp_grip': _TIPS[:6],
    'polyp_lash': _TIPS[:8],
    'polyp_gale_burst': ('front', 'flankL', 'flankR'),
    'polyp_burst': _TIPS,
}
LOOSES = {}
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
SEVER = {}  # bespoke death in bossDeathsWaking.ts (`flying_polyp#boss`, no `gore`)
CHAINS = []

FORM = {
    'light': [],
    'matter': {'kind': 'gases', 'from': ['veils'], 'at': 'tip'},
    'distortion': {'kind': 'shimmer', 'parts': ['veils', 'creep']},
}


def unseen():
    import flying_polyp_boss_clips as fbc
    return {
        'hidden': list(POD_PARTS),
        'body': 0.54,
        'shows': fbc.SHOWS,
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
    import flying_polyp_boss_clips as fbc
    return fbc.clips(sk)
