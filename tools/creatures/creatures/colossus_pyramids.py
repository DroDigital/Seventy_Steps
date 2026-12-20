"""
Colossus Beneath the Pyramids (`public/creatures/models/colossus_pyramids.s7m`, 14.000 m tall, 4.200 m radius,
14,600 / 10,600 / 7,200 tris, 1024 px page, 77 bones <= 256 cap, `jointed` crouching Sphinx-Colossus +
custom twin 5-headed hippo-sized monstrous forepaws with darting `SCALES` tentacles, unlit dark eyes, ZERO glow).
"""

from __future__ import annotations

import numpy as np

import jointed
from rig import Skeleton, euler
import tripo

import colossus_pyramids_body as bd
import colossus_pyramids_parts as parts

ID = 'colossus_pyramids'
PLAN = 'jointed'
KIND = 'horror'
HEIGHT, RADIUS = bd.HEIGHT, bd.RADIUS
TRIS = (14600, 10600, 7200)
PAGE = 1024
OWN_MATTER = True
SKINS = ['base']
WAYS = {'unwrap': 'smart66'}
ACROSS_SEAMS = ()  # The god still fills the screen at the second level. Keep the fur and muzzle charts separate.
CLOSED = ()  # already voxel-closed manifold (`voxel = 0.091 m`); avoid 6 mm `mesh_close` OOM on 14 m hull!
VIEW = (18.5, (0.0, 6.8, 0.0))

CORE_BONES = bd.CORE_BONES
_PAW_PCS, _PAW_CAPS = parts.pieces_and_caps()
EXTRA_TRIS = 3760 + sum(len(pc['tris']) for pc in _PAW_PCS)
TENT_BONES = [sp[k] for sp in bd.ALL_PAW_SPECS for k in ('ta_name', 'tb_name')]


class _MeshBody:
    @property
    def P(self):
        return bd.body()[0]


_MESH_BODY = _MeshBody()


class ColossusRig(tripo.Fitted):
    # Preserve the solved contacts through the whole chain. The small mouths use the usual tolerance.
    rot_tolerance = {bone: np.radians(.015) for bone in (*CORE_BONES, 'pawL', 'pawR')}

    @property
    def body(self):
        return _MESH_BODY

    def weights(self, points, clay=None, sigma=None, limit=4):
        w = bd.weights_dense(self, points)
        order = np.argsort(-w, 1)[:, :limit]
        top = np.take_along_axis(w, order, 1)
        top[top < 0.02] = 0.0
        top /= np.maximum(top.sum(1, keepdims=True), 1e-9)
        return order.astype(np.uint8), top, w.argmax(1)

    def dense(self):
        return bd.weights_dense(self, _MESH_BODY.P)


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0.0, 0.0, 0.0))
    for name, (parent, a, b) in CORE_BONES.items():
        sk.bone(name, parent, a, b, kin=('head',) if name == 'jaw' else ())
    bd.add_paw_bones(sk)
    sk.__class__ = ColossusRig
    return sk


def body():
    return bd.body()


def extras(sk, body_p, body_t):
    return _PAW_PCS + list(parts.hands())


def clay():
    sk = skeleton()
    skip = ('pelvis', 'spine', 'chest', 'neck', 'jaw') + tuple(sp[k] for sp in bd.ALL_PAW_SPECS for k in ('h_name', 'j_name', 'ta_name', 'tb_name')) + ('pawL', 'pawR')
    c = tripo.clay(sk, _MESH_BODY, skip=skip)
    # True sculpted Sphinx trunk capsules matching tightened `CORE_BONES` (avoid raw overhead `neck` bloat)
    c.cone('pelvis', np.array([0.0, 4.75, -2.70]), np.array([0.0, 5.20, -1.59]), 1.60, 1.60)
    c.cone('spine', np.array([0.0, 5.20, -1.59]), np.array([0.0, 6.20, 0.48]), 1.75, 1.75)
    c.cone('chest', np.array([0.0, 6.20, 0.48]), np.array([0.0, 7.60, 2.30]), 2.00, 2.00)
    c.cone('neck', np.array([0.0, 7.60, 2.30]), np.array([0.0, 9.65, 3.45]), 1.60, 1.60)
    # Hinged lower jaw capsule
    c.cone('jaw', np.array([0.0, 10.05, 4.02]), np.array([0.0, 9.72, 5.72]), 0.76, 0.64)
    for b, a, bpt, r in _PAW_CAPS:
        c.cone(b, np.asarray(a, float), np.asarray(bpt, float), float(r), float(r))
    return c


ANCHORS = {
    'crown': ('head', (0.0, 13.75, 4.13)),
    'mouth': ('jaw', (0.0, 8.85, 5.26)),
    'palmL': ('pawL', (2.48, 0.08, 3.95)),
    'palmR': ('pawR', (-2.48, 0.08, 3.95)),
    'footL': ('footL', (1.73, 0.08, -3.45)),
    'footR': ('footR', (-1.73, 0.08, -3.45)),
}

STRIKES = {
    'colossus_paw': ('palmR',),
    'colossus_grasp': ('palmL',),
    'colossus_lumber': ('palmL', 'palmR'),
    'colossus_hammer': ('palmL', 'palmR'),
    'colossus_jaws': ('mouth',),
    'colossus_heave': ('palmL', 'palmR', 'footL', 'footR'),
}
LOOSES = {}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

# Order matters: `footL` and `footR` MUST be last so `hurtShapes.test.ts:326` checks grounded hind feet!
PARTS = {
    'mass': ['root', 'pelvis', 'spine', 'chest', 'neck'],
    'head': ['head', 'jaw'],
    'tail': ['tail0', 'tail1', 'tail2', 'tail3'],
    'armL': ['clavL', 'armL', 'foreL'],
    'armR': ['clavR', 'armR', 'foreR'],
    'pawL': ['pawL'] + [sp[k] for sp in bd.PAW_SPECS_L for k in ('h_name', 'j_name')],
    'pawR': ['pawR'] + [sp[k] for sp in bd.PAW_SPECS_R for k in ('h_name', 'j_name')],
    'feelers': TENT_BONES + [b for name in bd.CURLS for b in (name, name + 'tip')],
    'thighL': ['thighL'],
    'thighR': ['thighR'],
    'shinL': ['shinL'],
    'shinR': ['shinR'],
    'footL': ['footL'],
    'footR': ['footR'],
}

SOFT_PARTS = ('pawL', 'pawR')
LOOSE_PARTS = ('feelers',)
SCALES = TENT_BONES
SEVER = {}  # crumbling sand death in bossDeathsWaking.ts (`colossus_pyramids`, no `gore`)
CHAINS = []


def _mass_mask(bones, w):
    m_bones = ('pelvis', 'spine', 'chest', 'neck')
    return (w * np.isin(bones, m_bones)).sum(1)


def _breathe(p, n, bones, w):
    chest = np.exp(-((p[:, 1] - 6.8) / 2.6) ** 2) * np.exp(-((p[:, 2] - 1.5) / 3.2) ** 2)
    return n * (0.22 * chest * _mass_mask(bones, w))[:, None]


def _heave(p, n, bones, w):
    t = np.clip((p[:, 1] - 2.0) / 8.0, 0.0, 1.0)
    return np.stack([0.16 * n[:, 0], 0.28 * t, 0.16 * n[:, 2]], -1) * _mass_mask(bones, w)[:, None]


def _crumble(p, n, bones, w):
    t = np.clip((p[:, 1] - 0.5) / 13.0, 0.0, 1.0)
    shudder = np.sin(p[:, 0] * 3.1 + p[:, 1] * 2.4)
    return np.stack([0.18 * shudder * t, -0.52 * p[:, 1] * t, 0.18 * shudder * t], -1) * _mass_mask(bones, w)[:, None]


MORPHS = {'breathe': _breathe, 'heave': _heave, 'crumble': _crumble}

_LIMBED = []


def _limbed(sk):
    if not _LIMBED:
        _LIMBED.append(
            jointed.Limbed(
                sk,
                trunk=['pelvis', 'spine', 'chest', 'neck', 'head'],
                arms={'L': ('clavL', 'armL', 'foreL', 'pawL'), 'R': ('clavR', 'armR', 'foreR', 'pawR')},
                legs={'L': ('thighL', 'shinL', 'footL'), 'R': ('thighR', 'shinR', 'footR')},
                free=('jaw', 'tail0', 'tail1', 'tail2', 'tail3'),
            )
        )
    return _LIMBED[0]


def solve(sk, ch):
    return _limbed(sk).solve(sk, ch)


def clips(sk):
    import colossus_pyramids_clips as cc
    return cc.clips(sk)


STAGES = {'phase': (0, 1), **{name: (1, 1) for name in (
    'death', 'colossus_jaws', 'colossus_heave', 'colossus_dunes', 'colossus_columns')}}
