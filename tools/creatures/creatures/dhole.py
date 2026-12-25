"""
The bhole (docs/creature_models/dhole.md, Phase 16b; the id keeps the sprite's spelling): Tripo's bleached worm laid along one line, a coil
on the ground with its tail's end, and the length that rises out of it at the back and leans over to a deep, soft, toothless mouth
(dhole_body.py). Twenty-nine bones along the line and no joint in it (dhole_rig.py); the skin swells, pinches and mouths of itself
(dhole_morphs.py). Its carried clips are dhole_clips.py, its blows dhole_blows.py, its stagger and its end dhole_fall.py, its page
dhole_paint.py. Left +x, ahead +z; metres.
"""

from __future__ import annotations

import sys

import numpy as np

import dhole_body as made
import dhole_morphs
import dhole_rig as rig_
from sdf import Clay

ID, PLAN = 'dhole', 'jointed'
HEIGHT, RADIUS = 3.9375, 1.5
TRIS = (5000, 2500, 1150)
PAGE = 256
OWN_MATTER = True
SKINS = ['base']
VIEW = (5.4, (0.0, 1.9, 0.3))
LINE, LEN, COIL, TAIL = rig_.LINE, rig_.LEN, rig_.COIL, rig_.TAIL
DENSITY = {**{n: 1.7 for n in LEN[-2:]}, **{n: 1.15 for n in LEN[7:-2]}, **{n: 0.85 for n in COIL[3:]}, **{n: 0.85 for n in TAIL}}
SPARE_FIRST = 1.8
SEAMS = {'coil': (0.0, -1.0, 0.0), 'tail': (0.0, -1.0, 0.0), 'body': (0.0, -0.55, 0.85), 'maw': (0.0, -1.0, 0.1)}  # each stretch of it opened along its underside

skeleton = rig_.skeleton
solve = rig_.solve
body = made.shell
MORPHS = dhole_morphs.TABLE

END = LEN[-3:]  # the blunt end: its last three quarters of a metre
PARTS = {'coil': ['root', *COIL], 'body': [n for n in LEN if n not in END], 'maw': END, 'tail': TAIL}
SEVER = {'body': 'kill', 'maw': 'kill'}  # (it has no limb: a killing cut parts the length itself)
CHAINS = []
CLOTH = SOFT_PARTS = tuple(PARTS)  # a boneless, viscous body: where it lies on itself, both give
LOOSE_PARTS = ('tail',)  # its thin end, tucked against the coil and dragged under the length: where they press is not seen in play
SETTLE = {**{n: round(0.45 + 0.05 * i, 2) for i, n in enumerate(rig_.BACK)}, **{n: round(0.3 + 0.012 * i, 3) for i, n in enumerate(LEN)}}  # setting off, the coil
# unwinds from the length outward to the tail's end, and winds in again as it stops
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}
CARRY = {}


def _sides():
    """Points round the length at its bones' middles: under it, on its back and on either side, for what falls or sweeps across."""
    out = {}
    for i in range(3, len(LEN)):
        s = np.array([0.5 * (rig_.S_UP[i] + rig_.S_UP[i + 1])])
        c, a, b, r = LINE.at(s)[0], LINE.at(s, 'Al')[0], LINE.at(s, 'Bl')[0], float(LINE.half(s)[0])
        for name, way in (('under', b), ('back', -b), ('left', a), ('right', -a)):
            out[f'{name}{i + 1}'] = (LEN[i], tuple(np.round(c + r * way, 4).tolist()))
    return out


def _on(bone, s):
    return (bone, tuple(np.round(LINE.at(np.array([s]))[0], 4).tolist()))


ANCHORS = {'mouth': _on('maw', LINE.lip - 0.15), 'lip': _on('maw', LINE.lip), 'tip': _on(TAIL[-1], 0.05), **_sides()}
SWEEP = tuple(n for n in ANCHORS if n[:4] in ('unde', 'back', 'left', 'righ'))
STRIKES = {
    'dhole_maw': ('lip', 'mouth'),
    'dhole_length': tuple(n for n in SWEEP if n.startswith('under')),
    'dhole_writhe': SWEEP, 'dhole_writhe_2': SWEEP,
    'dhole_writhe_3': ('lip', 'under13', 'under14', 'under15'),
}
LOOSES = {'dhole_slime': 'mouth'}


def clay():
    """A capsule about each bone (what is struck, and what strikes): the last short of the mouth, as the hole is empty."""
    c = Clay()
    for names, s in ((LEN, rig_.S_UP), (rig_.BACK, rig_.S_DOWN)):
        for i, name in enumerate(names):
            a, b = LINE.at(s[i:i + 2])
            if name == 'maw':
                b = a + (b - a) * 0.2
            r = float(LINE.half(np.array([0.5 * (s[i] + s[i + 1])]))[0]) * 0.94
            c.cone(name, a, b, r, r)
    return c


def spare(sk, points, owner):
    """The lip and the mouth keep their faces longest."""
    s, d = LINE.near(points)
    return made.smooth(LINE.lip - 0.6, LINE.lip - 0.15, s)


def base(sk=None, mod=None, hang=True):
    import dhole_clips
    return dhole_clips.rest()


_CLIPS = []


def clips(sk):
    if not _CLIPS:
        import dhole_blows
        import dhole_clips
        import dhole_fall
        _CLIPS.extend(dhole_clips.made(sk) + dhole_blows.made(sk) + dhole_fall.made(sk))
    return list(_CLIPS)


def paint(surf, kit, skin, mod, sk):
    import dhole_paint
    return dhole_paint.paint(surf, kit, skin, sys.modules[__name__], sk)
