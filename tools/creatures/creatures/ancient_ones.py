"""
One of the Ancient Ones (Through the Gates of the Silver Key: "gigantic hieroglyphed pedestals more hexagonal than otherwise and surmounted by
cloaked, ill-defined Shapes"): its skeleton and what the game reads of its body. Sheet: docs/creature_models/ancient_ones.md (Phase 20c).

Its cloth, stone, mitre, sceptre and the fold that holds it were generated apart with Tripo AI (the sheet has the tasks) and brought unrigged
(tripo_body.py): cut, brought down, stood and weighted in ancient_ones_rig.py with shells.py. Its pose is ancient_ones_pose.py's, how it moves
ancient_ones_rite.py's, its clips ancient_ones_clips.py's, _blows.py's and _fall.py's, its page ancient_ones_paint.py's, the light round its head
ancient_ones_veil.py's. Faces +z, its left +x; metres.
"""

from __future__ import annotations

import numpy as np

import ancient_ones_rig as rig_
import ancient_ones_veil as veil
import shells
import tripo
from rig import Skeleton

ID, PLAN, KIND = 'ancient_ones', 'soft', 'horror'
HEIGHT, RADIUS = 2.88, 0.64  # data/bodies.ts (the sheet's H / R)
OVER = 0.1  # the two points of its mitre
TRIS = (17000, 8200, 3500)
PAGE = 1024
VEIL_PAGE, FORM = veil.PAGE, veil.FORM
OWN_MATTER = True  # its page's own colour measured into the meta: pale cloth, no blood
SKINS = ['base']
VIEW = (3.6, (0.0, 1.45, 0.2))
HEM = [b for k in range(rig_.HEMS) for b in rig_.hem_bones(k)]
DENSITY = {**{b: 1.0 for b in ('root', 'stone', 'seat', *rig_.SPINE, 'kneeL', 'kneeR')}, 'stone': 1.05, 'head': 1.5, 'nimbus': 1.0, **{b: 1.2 for b in rig_.CAPES}, 'mitre1': 1.7, 'mitre2': 1.7,
           **{b: 0.95 for b in (*rig_.ARM, *rig_.DRAPES)}, 'knot': 1.3, 'sceptre': 1.6, **{b: 0.9 for b in HEM}}


def skeleton() -> Skeleton:
    return shells.skin(rig_.bones(Skeleton()), rig_.LAID)


body, few, twins, lighter = rig_.LAID.body, rig_.LAID.few, rig_.LAID.twins, rig_.LAID.lighter


def clay():
    """A capsule about what each bone holds of the body (build.py reads them as its parts' capsules)."""
    sk = skeleton()
    return tripo.clay(sk, sk.body)


def ribbons(sk):
    return veil.ribbons(sk)


def veil_capsules(sk):
    return veil.capsules(sk)


# --- what the game reads ---


def _at(p):
    return tuple(float(round(v, 4)) for v in p)


HEAD_AT = np.array([rig_.GRIP[0], rig_.ROD_FOOT + 0.90 * rig_.ROD_LONG, rig_.GRIP[2] + 0.055])  # the middle of what is carved on the sceptre
ANCHORS = {  # a named point on a bone, in the rest pose
    'sceptre_head': ('sceptre', _at(HEAD_AT)), 'sceptre': ('sceptre', _at(HEAD_AT - [0.0, 0.62, 0.0])), 'foot': ('sceptre', _at(HEAD_AT - [0.0, 0.90 * rig_.ROD_LONG, 0.0])),
    'hood': ('head', (0.0, 1.98, 0.06)), 'mitre': ('mitre2', _at(rig_.CROWN + [0.0, 0.70, 0.02])), 'pedestal': ('stone', (0.0, 0.36, 0.58)), 'heart': ('spine4', (0.0, 1.50, 0.02)),
}
PARTS = {
    'stone': ['root', 'stone'], 'cloth': ['seat', *rig_.SPINE, 'kneeL', 'kneeR'], 'hood': ['head', *rig_.CAPES], 'mitre': ['mitre1', 'mitre2'],
    'fold': [*rig_.ARM, *rig_.DRAPES], 'sceptre': ['sceptre'], 'hem': HEM, 'nimbus': ['nimbus'],
}
LOOSE_PARTS = ('cloth', 'hood', 'fold', 'hem', 'mitre')  # nobody is in it: cloth goes into cloth, and a sleeping hood lies on its own breast
SOFT_PARTS = ('cloth', 'fold')
SCALES = [*rig_.SPINE, 'seat', 'head', 'mitre1', 'mitre2', 'nimbus', 'knot', *rig_.DRAPES]
STRIKES = {'ancients_sceptre': ('sceptre_head',)}  # what a blow strikes with, inside the game's hit sphere on every frame it is open (check.py)
LOOSES = {}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}
STAGES = {**{n: (1, 1) for n in ('idle@1', 'ancients_pillar', 'ancients_pedestals', 'death')}, 'phase': (0, 1)}
CHAINS = [{'bones': [f'drape{k}b'], 'stiff': 34.0 + 5.0 * k, 'damp': 4.8, 'weight': 0.2, 'sway': [1.6, 0.17 + 0.03 * k]} for k in range(3)]
CADENCE = 0.9
SEVER = {}  # (its death, data/bossDeathsDeep.ts: it sinks into its pedestal; no blade parts it)
_CLIPS = []


def capsules(sk):
    """Which way the last bone of what hangs goes (formhit.py: a chain's end has no child to say it)."""
    return {f'drape{k}b': [_at(rig_.drape_line(k)[1]), _at(rig_.drape_line(k)[2]), 0.05] for k in range(3)}


def solve(sk, ch):
    import ancient_ones_pose
    return ancient_ones_pose.solve(sk, ch)


def clips(sk):
    if not _CLIPS:
        import ancient_ones_blows
        import ancient_ones_clips
        import ancient_ones_fall
        for part in (ancient_ones_clips, ancient_ones_blows, ancient_ones_fall):
            _CLIPS.extend(part.clips())
    return list(_CLIPS)
