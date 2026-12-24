"""Polyp Swarm. The five pads and fourteen striking limbs keep their wind and their attack timing."""

from __future__ import annotations

import numpy as np

from rig import Skeleton, euler, qinv, qmul, qrot
from sdf import Clay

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
CLOSED = ()  # the three sacs are already fused and closed before the first collapse
STAGES = {'phase': (0, 1), 'death': (1, 1), 'polyp_burst': (1, 1), 'polyp_whistle': (1, 1)}
VIEW = (8.8, (0.0, 2.85, 0.0))

CORE_BONES = bd.core_bones()
POD_SPECS = bd.pod_specs()
POD_PARTS = bd.pod_parts()
POD_BONES = bd.pod_bones()
PAD_BONES = bd.pad_bones()
VEIL_LAYOUT = bd.veil_layout()


CURLS = bd.feelers()
CURL_BONES = [b for sp in CURLS for b in sp['bones']]


class FlyingPolypBossRig(Skeleton):
    def __reduce__(self):
        # The self-hit workers load only the skeleton. The mesh already has its weights.
        return Skeleton, (), dict(self.__dict__)


    def weights(self, points, clay):
        # The same field carries each lip and its teeth, and moves each tentacle root.
        w = kit.mass_weights(points, self, bd.bone_radii())
        indices = np.argsort(-w, axis=1)[:, :4]
        return indices.astype(np.uint8), np.take_along_axis(w, indices, 1), indices[:, 0]


def skeleton() -> Skeleton:
    sk = FlyingPolypBossRig()
    sk.bone('root', None, (0.0, 0.0, 0.0))
    for name, (parent, a, b) in CORE_BONES.items():
        sk.bone(name, parent, a, b)
    kit.add_veils_and_pods_to_skeleton(sk, CORE_BONES, POD_SPECS + CURLS, VEIL_LAYOUT, HEIGHT)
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


def clay():
    # Short rounded capsules along the curved line of the body. Wind and fine feelers
    # cannot take a blow. Leave the low, broad belly in the investigator's reach.
    c = Clay()
    c.cone('base', (.22, .76, -.49), (.36, 1.53, -.55), .46)
    c.cone('core', (-.75, 1.80, .48), (.85, 1.98, .46), .91)
    c.cone('mid', (-.32, 2.92, -.22), (.39, 3.06, -.22), 1.39)
    c.cone('crown', (-.19, 3.95, .15), (.19, 4.12, .28), 1.16)
    c.cone('siphon', (0, 3.38, 1.03), (0, 3.94, 1.06), .54)
    for bone, a, b, r in _EXTRA_CAPS:
        c.cone(bone, a, b, r)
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
    **{sp['part']: list(sp['bones']) for sp in POD_SPECS + CURLS},
}

SOFT_PARTS = POD_PARTS
LOOSE_PARTS = tuple(sp['part'] for sp in CURLS)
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
        'body': 0.68,
        'shows': fbc.SHOWS,
        'lapses': fbc.LAPSES,
    }


MORPHS, _EVAL_MORPH_PT = kit.make_morphs(
    HEIGHT, RADIUS, POD_BONES + CURL_BONES + bd.veil_bones() + bd.creep_bones()
)
MORPHS.update(gape=bd.opening(0), split=bd.opening(1), tear=bd.opening(2), lids=bd.opening(3), trail=bd.trail)
_CACHE = {}


def solve(sk, ch):
    rot, pos, notes = kit.solve_polyp(
        sk, ch, POD_SPECS, VEIL_LAYOUT, _EVAL_MORPH_PT,
        bd.siphon_pt(), HEIGHT, RADIUS, bd.bone_radii(), _CACHE,
    )
    # Each feeler leaves the moving skin, trails the wind, then curls independently.
    # Work in world space so the upper hooks always turn down below the vault.
    wq, wp = sk.world(rot, pos)
    if 'curls' not in _CACHE:
        _CACHE['curls'] = kit.make_surface_tracker(sk, bd.bone_radii(), HEIGHT, CURLS, _EVAL_MORPH_PT)
    roots = _CACHE['curls'](ch, wq, wp)
    for sp, (root, outward) in zip(CURLS, roots):
        idx = sk.index(sp['parent'])
        q = wq[idx]
        rest = sp['joints']
        pos[sp['bones'][0]] = qrot(qinv(q), root - wp[idx]) - (rest[0] - sk.head[idx])
        azimuth = np.arctan2(outward[0], outward[2])
        bind = euler(0, -sp['angle'], 0)
        for bone in sp['bones']:
            pitch, yaw = ch['bend_' + bone]
            # Yaw about up, pitch about the tangent. Avoid a roll flip when a tip doubles back.
            world = qmul(euler(-np.degrees(pitch), np.degrees(azimuth + yaw), 0), bind)
            rot[bone] = qmul(qinv(q), world)
            q = world
    return rot, pos, notes


def clips(sk):
    import flying_polyp_boss_clips as fbc
    return fbc.clips(sk)
