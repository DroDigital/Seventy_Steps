"""
The Great Race Yithian ("The Shadow out of Time"; docs/creature_models/yithian.md, Phase 14a):
Ten-foot rugose elastic cone (3.230 m tall, 0.884 m radius, `soft` with 4 basal glide/elastic morphs, 57 bones <= 128 cap)
topped by strictly all four canonical apex members:
- 2 flexible 1-ft-thick clawed nipper stalks (`clawL`, `clawR`) with `clawR` clasping the camera-like electrical weapon (`weapon`)
- 1 dorsal-rear stalk branching into four flared dull-crimson trumpet feeding organs (`trumpets`)
- 1 front neck stalk crowned by the irregular 3-eyed matte yellowish globe (`head`), four ash-grey crown flower stalks (`flowers`),
  and eight slender drooping greenish tendrils (`tendrils`).
"""

from __future__ import annotations

from math import cos, radians, sin, tau

import numpy as np

import jointed
import tripo
from rig import Skeleton

import yithian_body as made_by
import yithian_parts as parts

ID = 'yithian'
PLAN = 'soft'
KIND = 'standard'
HEIGHT, RADIUS = made_by.HEIGHT, 0.884  # data/bodies.ts: `cone` at scale 3.4
TRIS = (5000, 2500, 1150)  # standard enemy budget
PAGE = 256
OWN_MATTER = True
SKINS = ['base']
WAYS = {'unwrap': 'smart66'}
ACROSS_SEAMS = (1, 2)
CLOSED = ()  # clean procedural manifold parts decimate cleanly across seams without voxel-eating thin 7 mm tendrils
VIEW = (4.8, (0.0, 1.55, 0.0))
DENSITY = {'head': 1.5, 'weapon': 1.4, 'clawL': 1.15, 'clawR': 1.15}
EXTRA_TRIS = parts.TRIS


class _Body:
    """Wrapper exposing `.P` for `tripo.Fitted` and `tripo.clay`."""

    def __init__(self):
        self.P = made_by.body()[0]


_WRAP = []


def _wrap():
    if not _WRAP:
        _WRAP.append(_Body())
    return _WRAP[0]


class Yithian(tripo.Fitted):
    """Our 57-bone Yithian cone & four apex members weighted analytically."""

    def dense(self):
        if getattr(self, '_w', None) is None:
            from scipy.spatial import cKDTree
            self._w = made_by.weights(self.names)[0]
            self._near = cKDTree(self.body.P)
        return self._w

    @property
    def body(self):
        return _wrap()


def skeleton() -> Skeleton:
    sk = Skeleton()
    # 1. Viscous basal pedestal, four directional skirt pads, and conical trunk (10 bones)
    sk.bone('root', None, (0.0, 0.0, 0.0))
    sk.bone('base', 'root', (0.0, 0.02, 0.0), (0.0, 0.26, 0.0))
    sk.bone('skirtF', 'base', (0.0, 0.05, 0.24), (0.0, 0.03, 0.72))
    sk.bone('skirtB', 'base', (0.0, 0.05, -0.24), (0.0, 0.03, -0.72))
    sk.bone('skirtL', 'base', (0.24, 0.05, 0.0), (0.72, 0.03, 0.0))
    sk.bone('skirtR', 'base', (-0.24, 0.05, 0.0), (-0.72, 0.03, 0.0))
    sk.bone('coneLo', 'base', (0.0, 0.26, 0.0), (0.0, 0.68, 0.0))
    sk.bone('coneMid', 'coneLo', (0.0, 0.68, 0.0), (0.0, 1.16, 0.0))
    sk.bone('coneHi', 'coneMid', (0.0, 1.16, 0.0), (0.0, 1.50, 0.0))
    sk.bone('apex', 'coneHi', (0.0, 1.50, 0.0), (0.0, 1.64, 0.0))

    # 2. Left & right 1-ft-thick ridgy claw stalks & giant chitinous pincers (14 bones)
    for s, sx in (('L', 1.0), ('R', -1.0)):
        cpts = [
            (0.16 * sx, 1.58, 0.04),
            (0.32 * sx, 1.76, 0.10),
            (0.50 * sx, 1.98, 0.18),
            (0.62 * sx, 2.18, 0.30),
            (0.64 * sx, 2.28, 0.44),
        ]
        sk.bone('armBase' + s, 'apex', cpts[0], cpts[1])
        sk.bone('stalk' + s + '0', 'armBase' + s, cpts[1], cpts[2])
        sk.bone('stalk' + s + '1', 'stalk' + s + '0', cpts[2], cpts[3])
        sk.bone('stalk' + s + '2', 'stalk' + s + '1', cpts[3], cpts[4])
        wpt = np.asarray(cpts[4], float)
        sk.bone('wrist' + s, 'stalk' + s + '2', tuple(wpt), tuple(wpt + [0.0, 0.0, 0.06]))
        sk.bone('pincerA' + s, 'wrist' + s, tuple(wpt + [0.0, 0.042, 0.02]), tuple(wpt + [-0.09 * sx, 0.044, 0.50]))
        sk.bone('pincerB' + s, 'wrist' + s, tuple(wpt + [0.0, -0.042, 0.02]), tuple(wpt + [-0.09 * sx, -0.044, 0.50]))

    # 3. Archaic camera-like electrical weapon clasped cleanly in clawR (1 bone)
    sk.bone('weapon', 'wristR', (-0.66, 2.28, 0.64), (-0.66, 2.28, 0.90))

    # 4. Dorsal-rear flexible stalk branching into four crimson trumpets (8 bones)
    tpts = [(0.0, 1.58, -0.12), (0.0, 1.88, -0.22), (0.0, 2.22, -0.32), (0.0, 2.52, -0.36)]
    sk.bone('trumpBase', 'apex', tpts[0], tpts[1])
    sk.bone('trumpStalk0', 'trumpBase', tpts[1], tpts[2])
    sk.bone('trumpStalk1', 'trumpStalk0', tpts[2], tpts[3])
    sk.bone('trumpStalk2', 'trumpStalk1', tpts[3], (0.0, 2.58, -0.40))
    hub = np.asarray(tpts[3], float)
    dirs = [(0.14, 0.16, -0.12), (-0.14, 0.16, -0.12), (0.16, 0.04, -0.22), (-0.16, 0.04, -0.22)]
    for k, dv in enumerate(dirs):
        u = np.asarray(dv, float) / np.linalg.norm(dv)
        sk.bone(f'trumpet{k}', 'trumpStalk2', tuple(hub + u * 0.04), tuple(hub + u * 0.38))

    # 5. Front neck stalk, irregular 3-eyed yellow globe, 4 crown flowers, and 8 tendrils (24 bones -> 57 total)
    npts = [(0.0, 1.58, 0.04), (0.0, 1.90, 0.09), (0.0, 2.22, 0.14), (0.0, 2.52, 0.18)]
    sk.bone('neck0', 'apex', npts[0], npts[1])
    sk.bone('neck1', 'neck0', npts[1], npts[2])
    sk.bone('neck2', 'neck1', npts[2], npts[3])
    sk.bone('headGlobe', 'neck2', npts[3], (0.0, 2.98, 0.19))
    hc = np.array([0.0, 2.74, 0.19], float)
    for k, ang_deg in enumerate((45.0, 135.0, -135.0, -45.0)):
        a = radians(ang_deg)
        sx, sz = sin(a), cos(a)
        sk.bone(f'flower{k}', 'headGlobe', tuple(hc + [0.11 * sx, 0.19, 0.11 * sz]), tuple(hc + [0.27 * sx, 0.44, 0.27 * sz]))
    for k in range(8):
        a = tau * k / 8.0 + 0.19
        sx, sz = sin(a), cos(a)
        p0 = hc + np.array([0.21 * sx, -0.18, 0.21 * sz])
        p1 = hc + np.array([0.28 * sx, -0.32, 0.28 * sz])
        p2 = hc + np.array([0.33 * sx, -0.58, 0.33 * sz])
        sk.bone(f'tendril{k}', 'headGlobe', tuple(p0), tuple(p1))
        sk.bone(f'tendTip{k}', f'tendril{k}', tuple(p1), tuple(p2))

    sk.__class__ = Yithian
    return sk


def body():
    return made_by.body()


def clay():
    c = tripo.clay(skeleton(), _wrap())
    tight = {
        'base': (0.58, 0.50),
        'skirtF': (0.28, 0.16), 'skirtB': (0.28, 0.16),
        'skirtL': (0.28, 0.16), 'skirtR': (0.28, 0.16),
        'coneLo': (0.50, 0.40), 'coneMid': (0.34, 0.28), 'coneHi': (0.23, 0.20), 'apex': (0.20, 0.18),
        'trumpBase': (0.095, 0.088), 'trumpStalk0': (0.088, 0.080),
        'trumpStalk1': (0.080, 0.072), 'trumpStalk2': (0.072, 0.068),
        'neck0': (0.095, 0.088), 'neck1': (0.088, 0.082), 'neck2': (0.082, 0.078),
        'headGlobe': (0.25, 0.24),
        'weapon': (0.048, 0.048),
    }
    for s in 'LR':
        tight.update({
            'armBase' + s: (0.095, 0.088),
            'stalk' + s + '0': (0.088, 0.080),
            'stalk' + s + '1': (0.080, 0.072),
            'stalk' + s + '2': (0.072, 0.068),
            'wrist' + s: (0.062, 0.056),
            'pincerA' + s: (0.036, 0.022),
            'pincerB' + s: (0.036, 0.022),
        })
    for k in range(4):
        tight[f'trumpet{k}'] = (0.032, 0.070)
        tight[f'flower{k}'] = (0.020, 0.042)
    for k in range(8):
        tight[f'tendril{k}'] = (0.016, 0.014)
        tight[f'tendTip{k}'] = (0.013, 0.008)
    for p in c.prims:
        if p.bone in tight:
            p.ra, p.rb = tight[p.bone]
    return c


def extras(sk, body_p, body_t):
    return parts.pieces(None)


def spare(sk, points, owner):
    names = np.array(sk.names)[owner]
    return 0.24 * np.isin(names, ['headGlobe', 'weapon', 'pincerAL', 'pincerAR', 'pincerBL', 'pincerBR'])


ANCHORS = {
    'crown': ('headGlobe', (0.0, 3.18, 0.19)),
    'eye': ('headGlobe', (0.0, 2.75, 0.44)),
    'clawL': ('pincerAL', (0.55, 2.28, 0.90)),
    'clawR': ('pincerAR', (-0.55, 2.28, 0.90)),
    'muzzle': ('weapon', (-0.66, 2.28, 0.91)),
    'trumpets': ('trumpStalk2', (0.0, 2.66, -0.52)),
}

STRIKES = {
    'yith_nip': ('clawR',),
    'yith_nip_2': ('clawL',),
    'yith_clamp': ('clawL', 'clawR'),
    'yith_arc': ('muzzle', 'clawL', 'clawR'),
}
LOOSES = {'yith_bolt': 'muzzle'}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'base': ['base', 'skirtF', 'skirtB', 'skirtL', 'skirtR'],
    'cone': ['coneLo', 'coneMid', 'coneHi', 'apex'],
    'clawL': ['armBaseL', 'stalkL0', 'stalkL1', 'stalkL2', 'wristL', 'pincerAL', 'pincerBL'],
    'clawR': ['armBaseR', 'stalkR0', 'stalkR1', 'stalkR2', 'wristR', 'pincerAR', 'pincerBR'],
    'weapon': ['weapon'],
    'trumpets': ['trumpBase', 'trumpStalk0', 'trumpStalk1', 'trumpStalk2', 'trumpet0', 'trumpet1', 'trumpet2', 'trumpet3'],
    'head': ['neck0', 'neck1', 'neck2', 'headGlobe'],
    'flowers': ['flower0', 'flower1', 'flower2', 'flower3'],
    'tendrils': [f'tendril{k}' for k in range(8)] + [f'tendTip{k}' for k in range(8)],
}
SOFT_PARTS = ('base', 'cone', 'tendrils')
SEVER = {'head': 'kill', 'clawL': 'kill', 'clawR': 'kill', 'trumpets': 'kill', 'weapon': 'kill'}

CHAINS = [
    {'bones': [f'tendril{k}', f'tendTip{k}'], 'stiff': 95.0, 'damp': 7.0, 'weight': 0.14, 'sway': [4.6, 0.2 * k]}
    for k in range(8)
] + [
    {'bones': [f'flower{k}'], 'stiff': 115.0, 'damp': 8.5, 'weight': 0.10, 'sway': [4.2, 0.4 * k]}
    for k in range(4)
]
FOLLOW = [
    (('coneLo', 'coneMid', 'coneHi', 'apex', 'neck0', 'neck1', 'neck2', 'headGlobe'), 3, 0.30),
]
FOLLOW_SKIP = ('yith_bolt', 'yith_beam', 'yith_nip', 'yith_nip_2', 'yith_clamp', 'yith_arc')


def _morph_breathe(p, n, bones, w):
    """Rhythmic elastic cone expansion and horizontal ridge heave along `coneLo..coneHi`."""
    y = p[:, 1]
    band = np.clip((y - 0.24) / 0.20, 0.0, 1.0) * np.clip((1.58 - y) / 0.20, 0.0, 1.0)
    r = np.hypot(p[:, 0], p[:, 2])
    rx = np.where(r > 1e-6, p[:, 0] / np.maximum(r, 1e-6), 0.0)
    rz = np.where(r > 1e-6, p[:, 2] / np.maximum(r, 1e-6), 0.0)
    amp = 0.036 * band * (0.75 + 0.25 * np.sin(y / made_by.CONE_H * np.pi * 24.0))
    return np.stack([rx * amp, np.zeros_like(amp), rz * amp], -1)


def _morph_quiver(p, n, bones, w):
    """Subtle high-frequency organic shudder along elastic cone rings and apex stalks."""
    y = p[:, 1]
    env = np.clip((y - 0.28) / 0.35, 0.0, 1.0) * np.clip((2.90 - y) / 0.40, 0.0, 1.0)
    shudder = 0.014 * env * np.sin(y * 22.0 + p[:, 0] * 14.0 - p[:, 2] * 14.0)
    return n * shudder[:, None]


def _basal_wave(p, trig_fn):
    """Peristaltic basal glide ripple across the viscous lower pedestal (`y < 0.34`), keeping floor vertices >= 0."""
    y, z = p[:, 1], p[:, 2]
    r = np.hypot(p[:, 0], z)
    rx = np.where(r > 1e-6, p[:, 0] / np.maximum(r, 1e-6), 0.0)
    rz = np.where(r > 1e-6, z / np.maximum(r, 1e-6), 0.0)
    base_env = np.clip((0.36 - y) / 0.28, 0.0, 1.0) * np.clip((r - 0.10) / 0.30, 0.0, 1.0)
    phase = trig_fn(z * 5.2)
    rad = 0.042 * base_env * phase
    # Lift upward slightly on wave crest only so bottom never sinks below y=0
    lift = 0.020 * base_env * np.clip(phase, 0.0, 1.0) * np.clip((y - 0.015) / 0.05, 0.0, 1.0)
    return np.stack([rx * rad, lift, rz * rad], -1)


MORPHS = {
    'breathe': _morph_breathe,
    'quiver': _morph_quiver,
    'ripple': lambda p, n, b, w: _basal_wave(p, np.sin),
    'ripple2': lambda p, n, b, w: _basal_wave(p, np.cos),
}

_LIMBS = {}


def limbs(sk) -> jointed.Limbed:
    """57-bone pure FK rig: trunk `base -> coneLo -> coneMid -> coneHi -> apex`, all remaining 51 bones `free`."""
    if id(sk) not in _LIMBS:
        trunk = ['base', 'coneLo', 'coneMid', 'coneHi', 'apex']
        free = [n for n in sk.names if n not in ('root', *trunk)]
        _LIMBS[id(sk)] = jointed.Limbed(sk, trunk=trunk, arms={}, legs={}, digits={}, free=free)
    return _LIMBS[id(sk)]


def base(sk, mod=None, hang=True):
    b = limbs(sk).rest()
    b['hips'] = np.array([0.0, 0.0, 0.0])
    return b


def solve(sk, ch):
    return limbs(sk).solve(sk, ch)


def clips(sk):
    import sys
    import yithian_clips
    return yithian_clips.clips(sk, sys.modules[__name__])
