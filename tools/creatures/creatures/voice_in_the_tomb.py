"""
The Voice in the Tomb ("The Statement of Randolph Carter", 1920): a bodiless form with no figure (docs/CREATURE_MODELS.md, "The formats":
`form`; decided 2026-12-06, docs/CREATURE_REVIEWS.md items 8 to 10). The sheet is docs/creature_models/voice_in_the_tomb.md.

The tale shows no body to anyone: a voice, "deep; hollow; gelatinous; remote; unearthly; inhuman; disembodied", heard to "well up from
the innermost depths of that damnable open sepulcher". What is seen above is the place: "three immense granite slabs", one pried up; "a
black aperture, from which rushed an effluence of miasmal gases so nauseous that we started back in horror"; stone steps going down; and
the wire. So: two slabs lying, the third laid aside on its neighbour, the black aperture between them with the first step in it, the wire
out of it and over the stone, and the gases standing over the aperture where the capsule stands (the fight's measures do not move): the
gases are what a blade passes through. No figure, no hand, no shadows, no legions.

The stone and the wire are ribbons that are whole (veil 1), kept under the 0.62 of a strip's length where the shader frays it, on bones
that never move. It faces +z; its left is +x; metres. 2.34 m capsule, 0.572 m round (data/bodies.ts: spectre, scale 2.6). Rooted
(`model.rooted`): the game does not turn it to its prey, since a slab does not turn.
"""

from __future__ import annotations

import numpy as np

from formkit import Ribbon, ellipse_at, panel_rows, path_rows, stations
from rig import Skeleton, euler

ID = 'voice_in_the_tomb'
PLAN = 'form'
HEIGHT, RADIUS = 2.34, 0.572
PAGE = 256
SKINS = ['base']

WISPS = 7  # an odd count: no side of it mirrors another
VENT = (0.0, 0.06, 0.0)
JOINTS = (0.38, 0.95, 1.55)  # each wisp's chain, by height
# the plume's cross-section by height (y, half across x, half along z): no wider than the aperture across, so it sinks back into it clear of the slabs
RINGS = [(2.30, 0.33, 0.50), (1.60, 0.34, 0.50), (0.95, 0.32, 0.48), (0.38, 0.30, 0.48), (0.06, 0.30, 0.50)]
TIPS = [2.28, 1.72, 2.06, 1.48, 2.20, 1.86, 1.62]  # where each wisp ends: ragged
ROOTS = [0.07, 0.10, 0.06, 0.12, 0.08, 0.11, 0.07]
SHARE = 0.8  # of its seventh of the round each wisp covers: the rest is gap, and the core shows through
STONE = 0.10  # a slab's thickness as it lies
MOST = 0.4  # how far along its strip a whole ribbon is said to run: under the shader's fray (0.62), and its shimmer under a centimetre
APERTURE = (0.40, 0.62)  # half across x, half along z
SLABS = {  # name: (centre x, centre z, half across, half along, turned degrees, the height of its top)
    'slabL': (0.76, 0.0, 0.34, 0.66, 0.0, STONE), 'slabR': (-0.76, 0.0, 0.34, 0.66, 0.0, STONE),
    'slabUp': (0.90, 0.10, 0.36, 0.66, 13.0, 2 * STONE + 0.005),  # the third, pried up and laid aside across its neighbour
}
WIRE = [(-0.21, 0.03, 0.545), (-0.365, 0.035, 0.52), (-0.385, 0.118, 0.51), (-0.60, 0.118, 0.44), (-0.86, 0.118, 0.36), (-1.115, 0.118, 0.30),
        (-1.135, 0.014, 0.30), (-1.34, 0.014, 0.46), (-1.52, 0.014, 0.40)]  # out of the aperture's corner (clear of the gases), over the stone, to its end on the ground


def angle(k):
    return 2 * np.pi * (k + 0.35) / WISPS


def joint(k, y):
    return ellipse_at(RINGS, y, angle(k)) * np.array([0.9, 1.0, 0.9])


def skeleton() -> Skeleton:
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    sk.bone('tomb', 'root', (0.0, 0.0, 0.0), (0.0, STONE, 0.0))
    sk.bone('wire', 'root', WIRE[3], WIRE[5])
    sk.bone('vent', 'root', VENT, (0.0, JOINTS[0], 0.0))
    for k in range(WISPS):
        parent = 'vent'
        for j, y in enumerate(JOINTS):
            sk.bone(f'gas{k}{"abc"[j]}', parent, joint(k, y))
            parent = f'gas{k}{"abc"[j]}'
    parent = 'vent'
    for j, y in enumerate((0.5, 1.1, 1.65)):
        sk.bone('core' + 'abc'[j], parent, (0.0, y, 0.0))
        parent = 'core' + 'abc'[j]
    return sk


GAS = [f'gas{k}{c}' for k in range(WISPS) for c in 'abc'] + ['corea', 'coreb', 'corec']
ANCHORS = {  # a named point on a bone, in the rest pose
    'aperture': ('vent', (0.0, 0.12, 0.0)),  # the mouth of the tomb: the voice wells up from it, the gases rush from it
    'wireEnd': ('wire', WIRE[-1]),
}
STRIKES = {}  # neither blow has a hit volume: the voice takes the mind, the gases are a bank of air
LOOSES = {}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}
PARTS = {'gases': ['vent'] + GAS, 'tomb': ['tomb'], 'wire': ['wire']}  # what the game reads: `by` in data/bossMovesFirst.ts, and what a blade parts
FORM = {  # the layers beside its ribbons (formbuild.py): the gases thin upward into the air, and shimmer; no light
    'matter': {'kind': 'gases', 'from': [f'gas{k}' for k in range(WISPS)] + ['core'], 'at': 'tip'},
    'distortion': {'kind': 'shimmer', 'parts': ['gases']},
}
# what meets by design (formhit.py): the gases come out of the aperture and sink back through it; a slab's sides join its top
JOINED = [(g, 'aperture') for g in [f'gas{k}' for k in range(WISPS)] + ['core']] + [(n, n + 'Side') for n in SLABS]
SEVER = {}
# Nothing of it hangs on a spring (no `CHAINS`): a weight on a spring is left behind by the rush and by the sinking, and turns a wisp over
# on itself (formhit.py found it); what never rests in it is keyed (the clips' waves), with the shader's shimmer over it.
CHAINS = []


def capsules(sk):
    """A capsule about each bone (the overlay draws them; a blade's path is found against them): two ends, a radius."""
    out = {'tomb': ((0.0, 0.03, -0.3), (0.0, 0.03, 0.3), 0.12), 'wire': (WIRE[3], WIRE[5], 0.03), 'vent': (VENT, (0.0, JOINTS[0], 0.0), 0.30)}
    for k in range(WISPS):
        ends = [joint(k, y) for y in JOINTS] + [ellipse_at(RINGS, TIPS[k], angle(k))]
        for j in range(3):
            out[f'gas{k}{"abc"[j]}'] = (tuple(ends[j]), tuple(ends[j + 1]), 0.14)
    for j, (a, b) in enumerate(((0.5, 1.1), (1.1, 1.65), (1.65, 2.05))):
        out['core' + 'abc'[j]] = ((0.0, a, 0.0), (0.0, b, 0.0), 0.14)
    return out


def whole(rows):
    """A ribbon that is all there (stone, wire): its veil 1, and its length said to end at MOST so the shader neither frays nor shimmers it."""
    return [tuple((p, skin, 1.0, t * MOST) for p, skin, _, t in row) for row in rows]


def _corners(cx, cz, hx, hz, deg):
    c, s = np.cos(np.radians(deg)), np.sin(np.radians(deg))
    return [np.array([cx + c * x + s * z, 0.0, cz - s * x + c * z]) for x, z in ((-hx, -hz), (hx, -hz), (hx, hz), (-hx, hz))]


def slab(name, cx, cz, hx, hz, deg, top, bone='tomb'):
    """A slab as it lies: its top, one quad, and its four sides, a strip round it (two ribbons that meet along its upper edge)."""
    q = _corners(cx, cz, hx, hz, deg)
    up, low = np.array([0.0, top, 0.0]), np.array([0.0, top - STONE + 0.004, 0.0])
    skin = {bone: 1.0}
    lid = [((q[0] + up, skin, 1.0, 0.0), (q[1] + up, skin, 1.0, 0.0)), ((q[3] + up, skin, 1.0, 1.0), (q[2] + up, skin, 1.0, 1.0))]
    side = [((q[i % 4] + up - [0, 0.003, 0], skin, 1.0, i / 4), (q[i % 4] + low, skin, 1.0, i / 4)) for i in range(5)]
    return [Ribbon(name, 'tomb', whole(lid)), Ribbon(name + 'Side', 'tomb', whole(side))]


def ribbons(sk) -> list[Ribbon]:
    """Its layers: the stone (two slabs lying, the third laid aside, the aperture), the wire, and the gases over the aperture."""
    out = []
    for name, spec in SLABS.items():
        out += slab(name, *spec)
    hx, hz = APERTURE
    pit = [(np.array([sx * hx, 0.012, z]), {'tomb': 1.0}, 1.0, t) for z, t in ((-hz, 0.0), (hz, 1.0)) for sx in (-1, 1)]
    out.append(Ribbon('aperture', 'tomb', whole([(pit[0], pit[1]), (pit[2], pit[3])])))
    out.append(Ribbon('wire', 'wire', whole(path_rows(WIRE, [0.05] * len(WIRE), across=(0, 0, 1), skin=lambda p: {'wire': 1.0}, veil=(1, 1, 1)))))
    for k in range(WISPS):
        out.append(Ribbon(f'gas{k}', 'gases', panel_rows(RINGS, angle(k), SHARE * np.pi / WISPS, ROOTS[k], TIPS[k], gas_skin, rows=13,
                                                         veil=(0.86, 0.7, 0.08), seed=40 + k, point=0.3)))
    core = [(0.02, 0.07, 0.04), (0.05, 0.4, -0.02), (-0.03, 0.8, 0.03), (-0.06, 1.2, -0.03), (0.02, 1.6, 0.02), (0.05, 1.9, -0.01), (0.0, 2.1, 0.0)]
    rise = stations([(0.06, 'vent'), (0.5, 'corea'), (1.1, 'coreb'), (1.65, 'corec')])
    out.append(Ribbon('core', 'gases', path_rows(core, [0.15, 0.15, 0.14, 0.13, 0.12, 0.09, 0.03], across=(1, 0, 0.4), skin=lambda p: rise(p[1]), veil=(0.8, 0.6, 0.0), seed=50)))
    return out


def gas_skin(y, a):
    """A point of the plume: each joint's height is shared between the two wisps' chains whose middles it lies between, by its angle round
    the aperture, so neighbours' facing edges move as one (formhit.py); under the first joint it rides the vent."""
    at = (a / (2 * np.pi) * WISPS - 0.35) % WISPS
    k0 = int(np.floor(at)) % WISPS
    k1, t = (k0 + 1) % WISPS, at - np.floor(at)
    out = {}
    for bone, w in stations([(VENT[1], 'vent')] + [(y_, 'abc'[j]) for j, y_ in enumerate(JOINTS)])(y).items():
        if bone == 'vent':
            out['vent'] = out.get('vent', 0.0) + w
        else:
            for k, v in ((k0, 1.0 - t), (k1, t)):
                if v > 1e-3:
                    out[f'gas{k}{bone}'] = out.get(f'gas{k}{bone}', 0.0) + w * v
    return out


def solve(sk, ch):
    """A clip's channels are each bone's own turn (pitch, yaw, roll: degrees, the game's 'YXZ') and `sink`, the vent's offset from rest."""
    rot, pos = {}, {}
    for name in sk.names:
        v = ch.v(name)
        if np.any(v):
            rot[name] = euler(*v)
    if 'sink' in ch:
        pos['vent'] = ch.v('sink')
    return rot, pos, []


def clips(sk):
    import sys
    import voice_in_the_tomb_clips
    return voice_in_the_tomb_clips.clips(sk, sys.modules[__name__])
