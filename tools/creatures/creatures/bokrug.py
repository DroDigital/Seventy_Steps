"""
Bokrug ("The Doom That Came to Sarnath": "a sea-green stone idol chiselled in the likeness of Bokrug, the great water-lizard"; "an
exceedingly ancient idol coated with seaweed"): his skeleton and what the game reads of his body. The sheet is
docs/creature_models/bokrug.md, his table docs/CREATURE_REVIEWS.md §64 (Phase 16d).

He is the idol, walking. In his first phase he is as he was chiselled: sea-green stone long under water, the belly on the ground, the fin
laid flat along the back, the eyes blank. At half his life, as the lake rises to him, he wakes: the stone's colour goes out of him from
the jaws back (`TURN`), the fin stands up spine by spine, and he goes high on his forelegs, his throat filling, his tail off the ground
and sculling. His death sets him in stone again (data/bossDeathsDeep.ts).

His body, his fin and his weed were generated with Tripo AI apart; bokrug_body.py shapes and joins them, bokrug_skin.py binds them to
these bones, bokrug_morphs.py swells his throat and his flanks, bokrug_paint.py lays his two pages. Two carriages (`base`), and what a
clip keys is laid over the one its phase has. A sprawling quadruped (jointed.py: his forelegs are its arms); his left is +x, he faces +z;
metres.
"""

from __future__ import annotations

from types import SimpleNamespace

import numpy as np

import bokrug_body as made_by
import bokrug_charts
import bokrug_fin
import bokrug_skin
import bokrug_weed
import jointed
import tripo
from bokrug_morphs import MORPHS  # noqa: F401
from rig import Skeleton

ID = 'bokrug'
PLAN = 'jointed'
HEIGHT, RADIUS = 4.95, 2.7  # data/bodies.ts
OVER = 0.32  # the fin's spines and the scutes over his capsule (his entity's `model.over`)
TRIS = (14000, 6800, 3000)
PAGE = 1024
KIND = 'horror'
OWN_MATTER = True
SKINS = ['base', 'woken']  # the second is his own after half his life, turned to by the shape `wake` (TURN)
TURN = {'page': 'woken', 'morph': 'wake', 'from': (0.0, 1.9, 3.9), 'reach': 10.8}  # out from the jaws, over the length of him
VIEW = (11.8, (0.0, 2.6, -1.4))

_L = bokrug_skin.LEGS
J = {  # joints at rest on the built body (its left side's), metres
    'hips': (0.0, 1.75, -1.75), 'spine': (0.0, 1.80, -0.85), 'chest': (0.0, 1.90, 0.25), 'neck': (0.0, 2.05, 1.15), 'nape': (0.0, 2.20, 1.75),
    'head': (0.0, 2.30, 2.25), 'muzzle': (0.0, 2.50, 3.95), 'jaw': (0.0, *bokrug_skin.HINGE), 'chin': (0.0, 1.55, 3.65),
    'tail': [(0.0, y, z) for y, z in ((1.83, -2.35), (1.80, -2.95), (1.74, -3.50), (1.68, -4.05), (1.63, -4.60), (1.59, -5.14), (1.56, -5.68), (1.54, -6.20), (1.52, -6.97))],
    'blade': (0.55, 2.35, 0.45),
    'fore': _L['fore'][0], 'hind': _L['hind'][0],
}
TAIL = [f'tail{k}' for k in range(1, 9)]
FIN = list(bokrug_fin.SPINES)
WEED = [b for name in bokrug_weed.STRANDS for b in bokrug_weed.bones(name)]
TRUNK = ['hips', 'spine', 'chest', 'neck', 'nape', 'head']
SEAMS = {'forelegL': (-0.9, -0.4, 0), 'forelegR': (0.9, -0.4, 0)}  # where a limb is opened to lie flat on the page: its inner side
DENSITY = {'head': 1.9, 'jaw': 1.8, 'nape': 1.3, **{b + s: 1.2 for b in ('paw', 'toes') for s in 'LR'}, **{b: 0.8 for b in WEED}, **{b: 0.95 for b in FIN},
           **{b: 0.85 for b in TAIL[3:]}}


def mx(p):
    return (-p[0], p[1], p[2])


def charted(points, tris, part):
    return bokrug_charts.charted(list(PARTS), points, tris, part)


class Lizard(Skeleton):
    """His skeleton; its skin the joined body's, bound shell by shell (bokrug_skin.py): the weights are asked for with the mesh's faces."""

    MESHED = True

    def dense(self):
        """The joined body's own weights (N, bones), for the capsules."""
        if getattr(self, '_w', None) is None:
            P, T, _ = made_by.joined()
            self._w = bokrug_skin.weights(self.names, P, T)
        return self._w

    def weights(self, points, clay=None, sigma=None, limit=4, faces=None):
        w = bokrug_skin.weights(self.names, points, faces)
        order = np.argsort(-w, 1)[:, :limit]
        top = np.take_along_axis(w, order, 1)
        top[top < 0.02] = 0.0
        top /= top.sum(1, keepdims=True)
        return order.astype(np.uint8), top, w.argmax(1)

    def __reduce__(self):  # (the self-hit workers read a plain skeleton: hitpool.py)
        return (Skeleton, (), {k: v for k, v in self.__dict__.items() if k != '_w'})


def _over(z):
    """The trunk's bone a spine of the fin stands on, by where its foot is."""
    for bone, end, _ in bokrug_skin.LINE:
        if end is None or z < end:
            return bone
    raise ValueError(z)


def skeleton():
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    for name, parent, tail in (('hips', 'root', 'spine'), ('spine', 'hips', 'chest'), ('chest', 'spine', 'neck'), ('neck', 'chest', 'nape'), ('nape', 'neck', 'head'),
                               ('head', 'nape', 'muzzle'), ('jaw', 'head', 'chin')):
        sk.bone(name, parent, J[name], J[tail])
    for k, name in enumerate(TAIL):
        sk.bone(name, TAIL[k - 1] if k else 'hips', J['tail'][k], J['tail'][k + 1])
    for s, side in (('L', lambda p: p), ('R', mx)):
        a, b, c, d, e = (side(p) for p in J['fore'])
        sk.bone('scap' + s, 'chest', side(J['blade']), a, kin=('neck', 'spine'))
        sk.bone('arm' + s, 'scap' + s, a, b, kin=('chest', 'neck', 'spine'))
        sk.bone('fore' + s, 'arm' + s, b, c)
        sk.bone('paw' + s, 'fore' + s, c, d)
        sk.bone('toes' + s, 'paw' + s, d, e)
        a, b, c, d = (side(p) for p in J['hind'])
        sk.bone('thigh' + s, 'hips', a, b, kin=('spine', 'tail1'))
        sk.bone('shin' + s, 'thigh' + s, b, c)
        sk.bone('foot' + s, 'shin' + s, c, d)
    for name, (foot, tip) in bokrug_fin.SPINES.items():
        sk.bone(name, _over(foot[2]), foot, tip)
    for name, (_, holds, _, _) in bokrug_weed.STRANDS.items():
        line, chain = bokrug_weed.joints(name), bokrug_weed.bones(name)
        for k, b in enumerate(chain):
            sk.bone(b, chain[k - 1] if k else holds, line[k], line[k + 1])
    sk.__class__ = Lizard
    return sk


def body():
    """The joined body, so moved that the builder's smoothing gives it back as it was drawn."""
    from hypnos_body import sharpened
    P, T, _ = made_by.joined()
    return sharpened(P, T), T


def clay():
    """No clay: a capsule about what each bone holds of the joined body (build.py reads them as his parts' capsules); the weed has none."""
    return tripo.clay(skeleton(), SimpleNamespace(P=made_by.joined()[0]), skip=WEED)


ANCHORS = {  # a named point on a bone, in the rest pose
    'muzzle': ('head', (0.0, 2.40, 3.92)), 'lip': ('head', (0.0, 2.30, 3.60)), 'chin': ('jaw', (0.0, 1.60, 3.62)), 'mouth': ('head', (0.0, 2.02, 3.30)),
    'brow': ('head', (0.0, 3.02, 2.75)), 'eyeL': ('head', made_by.at(*made_by.EYE)), 'eyeR': ('head', mx(made_by.at(*made_by.EYE))), 'crown': ('head', (0.0, 3.08, 2.45)),
    'throat': ('neck', (0.0, 1.10, 1.95)), 'breast': ('chest', (0.0, 0.55, 0.95)), 'belly': ('spine', (0.0, 0.36, -0.10)), 'loin': ('hips', (0.0, 0.62, -1.15)),
    'fin': (FIN[3], tuple(bokrug_fin.SPINES[FIN[3]][1])),
    'pawL': ('pawL', (1.86, 0.0, 1.05)), 'pawR': ('pawR', (-1.86, 0.0, 1.05)), 'palmL': ('pawL', (1.86, 0.0, 0.62)), 'palmR': ('pawR', (-1.86, 0.0, 0.62)),
    'clawsL': ('toesL', (2.00, 0.0, 1.62)), 'clawsR': ('toesR', (-2.00, 0.0, 1.62)),
    'handL': ('toesL', (1.96, 0.0, 1.30)), 'handR': ('toesR', (-1.96, 0.0, 1.30)),  # his contacts: the forefeet, by their toes, and the hind
    'footL': ('footL', (1.40, 0.0, -2.40)), 'footR': ('footR', (-1.40, 0.0, -2.40)),  # (render/models/modelSteps.ts: 'hand' is a fore)
    **{f'tail{k}': (f'tail{k}', tuple(0.5 * (np.array(J['tail'][k - 1]) + J['tail'][k]))) for k in range(1, 9)}, 'tailTip': ('tail8', (0.0, 1.52, -6.90)),
}
STRIKES = {  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
    'bokrug_jaws': ('muzzle', 'mouth', 'chin'), 'bokrug_lunge': ('breast', 'muzzle', 'chin'),
    'bokrug_thrash': ('tail4', 'tail5', 'tail6', 'tail7', 'tail8', 'tailTip'),
    'bokrug_doom_burst': ('mouth', 'throat', 'breast'),
}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}

PARTS = {
    'belly': ['root', 'hips', 'spine', 'chest', 'neck'],
    'head': ['nape', 'head'],
    'jaws': ['jaw'],
    'forelegL': ['scapL', 'armL', 'foreL'], 'forelegR': ['scapR', 'armR', 'foreR'],
    'forefootL': ['pawL', 'toesL'], 'forefootR': ['pawR', 'toesR'],
    'hindL': ['thighL', 'shinL', 'footL'], 'hindR': ['thighR', 'shinR', 'footR'],
    'tail': TAIL,
    'fin': FIN,
    'weed': WEED,
}
SEVER = {}  # (his death is his own, data/bossDeathsDeep.ts: he sets in stone and goes down whole)
STRETCH = bokrug_charts.stretch(list(PARTS))  # what the page's charts bear (mesh_alt.py)
CLOTH = ('fin', 'weed')  # what a limb may press up to CLOTH_DEPTH (selfhit.py): a web of skin, and weed
SOFT_PARTS = ('fin', 'tail')
LOOSE_PARTS = ('weed', 'fin')  # the weed lies on the hide it is set in, and the fin is laid down along the back in folds: neither is seen for a fault

CHAINS = [  # what never rests, the game's own springs: the weed; the tail's end, late behind every turn
    *[{'bones': bokrug_weed.bones(n), 'stiff': 26.0 if n.startswith('beard') or n == 'lock' else 60.0, 'damp': 4.5 if n.startswith('beard') or n == 'lock' else 9.0,
       'weight': 0.3 if n.startswith('beard') or n == 'lock' else 0.15, 'sway': [2.6, 0.27 + 0.013 * i] if n.startswith('beard') or n == 'lock' else [0.8, 0.2]}
      for i, n in enumerate(bokrug_weed.STRANDS)],
    {'bones': TAIL[5:], 'stiff': 46.0, 'damp': 9.0, 'weight': 0.0, 'sway': [2.0, 0.21]},
]
STAGES = {'phase': (0, 1), 'arrive': (0, 0), 'bokrug_mire': (0, 0), 'bokrug_doom': (1, 1), 'bokrug_doom_burst': (1, 1), 'death': (1, 1)}  # clips not both phases have (seams.py)
FOLLOW = [  # follow-through (motion.py): so vast a neck and head come after the breast, and the tail after itself
    (('chest', 'neck', 'nape', 'head'), 4, 0.35),
    (('hips_rot', *TAIL), 5, 0.4),
]
FOLLOW_SKIP = ('bokrug_jaws', 'bokrug_jaws@1', 'bokrug_thrash', 'bokrug_thrash@1')  # (their frames are the game's)
SETTLE = {n: round(0.30 + 0.07 * i, 2) for i, n in enumerate(TAIL)}  # setting off, the tail goes over from its root to its end
_LIMBS = {}


def limbs(sk) -> jointed.Limbed:
    if id(sk) not in _LIMBS:
        _LIMBS[id(sk)] = jointed.Limbed(
            sk, trunk=TRUNK,
            arms={s: ('scap' + s, 'arm' + s, 'fore' + s, 'paw' + s) for s in 'LR'},
            legs={s: ('thigh' + s, 'shin' + s, 'foot' + s) for s in 'LR'},
            free=['jaw', *TAIL],
        )
    return _LIMBS[id(sk)]


def folded(share=1.0):
    """The fin's turns, {bone: (pitch, 0, roll)}, laid down along the back by a share of the way: each spine over those behind it, its end as high
    over the hide as the spines lying under it are thick, and leaning a little to one side or the other of the last."""
    out = {}
    spines = [(np.asarray(a, float), np.asarray(b, float)) for a, b in bokrug_fin.SPINES.values()]
    for i, (name, (foot, tip)) in enumerate(zip(FIN, spines)):
        long = float(np.linalg.norm(tip - foot))
        at = foot[2] - 0.985 * long
        under = sum(1 for a, _ in spines[i + 1:] if a[2] > at)
        end = np.array([0.0, float(_back(at)) + 0.10 + 0.085 * under, at])
        was = np.degrees(np.arctan2(tip[2] - foot[2], tip[1] - foot[1]))
        now = np.degrees(np.arctan2(end[2] - foot[2], end[1] - foot[1]))
        out[name] = np.array([share * (now - was), 0.0, share * (2.2 if i % 2 else -2.2)])
    return out


def _back(z):
    """The back's line on past the fin's own reach, down the tail."""
    top = ((-6.97, 1.62), (-5.6, 1.98), (-4.0, 2.12), (-3.2, 2.20))
    return np.interp(z, [p[0] for p in top] + [p[0] for p in bokrug_fin.BACK[1:]], [p[1] for p in top] + [p[1] for p in bokrug_fin.BACK[1:]])


# How he is carried in each phase, laid over the rest pose: the trunk and the tail by their turns, the feet by where they stand
CARRIED = (
    {  # the idol: the belly on the ground, the elbows out, the head low and level, the jaws all but shut, the fin laid down, the tail lying behind
        'hips': (0.0, -0.33, 0.0), 'hips_rot': (1.0, 0.0, 0.0), 'spine': (1.0, 0.0, 0.0), 'chest': (3.0, 0.0, 0.0), 'neck': (9.0, 0.0, 0.0), 'nape': (4.0, 0.0, 0.0),
        'head': (-15.0, 0.0, 0.0), 'jaw': (-22.0, 0.0, 0.0),
        'tail1': (-7.0, -3.0, 0.0), 'tail2': (-7.0, -5.0, 0.0), 'tail3': (-4.0, -6.0, 0.0), 'tail4': (1.0, -4.0, 0.0), 'tail5': (4.0, 3.0, 0.0), 'tail6': (6.0, 8.0, 0.0),
        'tail7': (4.0, 10.0, 0.0), 'tail8': (2.0, 10.0, 0.0),
    },
    {  # woken: high on the forelegs, the neck arched and the head thrown up, the fin standing, the tail off the ground in an S
        'hips': (0.0, -0.16, -0.05), 'hips_rot': (-7.0, 0.0, 0.0), 'spine': (-5.0, 0.0, 0.0), 'chest': (-4.0, 0.0, 0.0), 'neck': (-13.0, 0.0, 0.0), 'nape': (-9.0, 0.0, 0.0),
        'head': (26.0, 0.0, 0.0), 'jaw': (-15.0, 0.0, 0.0),
        'tail1': (4.0, -5.0, 0.0), 'tail2': (3.0, -9.0, 0.0), 'tail3': (2.0, -10.0, 0.0), 'tail4': (1.0, -4.0, 0.0), 'tail5': (2.0, 7.0, 0.0), 'tail6': (3.0, 13.0, 0.0),
        'tail7': (3.0, 14.0, 0.0), 'tail8': (2.0, 12.0, 0.0),
    },
)
STANDS = (  # where each foot is set (his left's; the wrist and the ankle), and how it is turned
    {'hand': (1.96, 0.42, 0.62), 'hand_rot': (0.0, 6.0, 0.0), 'toes': (0.0, 0.0, 0.0), 'elbow': (1.0, 0.55, -0.55), 'foot': (1.34, 0.36, -2.24),
     'foot_rot': (0.0, -28.0, 0.0), 'knee': (1.0, 0.25, 0.75)},
    {'hand': (1.62, 0.56, 0.62), 'hand_rot': (22.0, 2.0, 0.0), 'toes': (-22.0, 0.0, 0.0), 'elbow': (0.9, 0.1, -0.75), 'foot': (1.34, 0.36, -2.24),
     'foot_rot': (0.0, -28.0, 0.0), 'knee': (1.0, 0.15, 0.8)},
)
ONWARD = (0.0, 0.6)  # how far before the middle of the ground he keeps he stands (m): the idol's head lies low over the front of it; woken he lifts it, and
# stood where he was his breast and his forefeet were a metre and more within that ground's edge, out of a blade's reach (2026-12-22)
SHAPED = ({'wake': 0.0, 'pouch': 0.0, 'breath': 0.0, 'eyes': 0.0}, {'wake': 1.0, 'pouch': 0.25, 'breath': 0.0, 'eyes': 0.0})


def base(sk, mod=None, hang=True, stage=0):
    """The carried pose of a phase."""
    b = limbs(sk).rest()
    for name, v in CARRIED[stage].items():
        b[name] = np.array(v, float)
    for name, v in folded(1.0 if stage == 0 else 0.0).items():
        b[name] = v
    stand = STANDS[stage]
    for s, m in (('L', 1.0), ('R', -1.0)):
        turn = np.array([1.0, m, m])
        b['hand' + s], b['foot' + s] = (np.array(stand[k]) * [m, 1.0, 1.0] for k in ('hand', 'foot'))
        b[f'hand{s}_rot'], b[f'foot{s}_rot'], b['toes' + s] = (np.array(stand[k]) * turn for k in ('hand_rot', 'foot_rot', 'toes'))
        b['elbow' + s], b['knee' + s] = (np.array(stand[k]) * [m, 1.0, 1.0] for k in ('elbow', 'knee'))
        b['clav' + s] = np.zeros(3)
    for name in ('hips', 'handL', 'handR', 'footL', 'footR'):
        b[name] = b[name] + [0.0, 0.0, ONWARD[stage]]
    for name, v in SHAPED[stage].items():
        b['morph_' + name] = np.array([v])
    return b


def solve(sk, ch):
    rot, pos, said = limbs(sk).solve(sk, ch)
    ground = float(ch.v('ground')[0]) if 'ground' in ch else 0.0  # (how high it is under him; lower the while he comes up from under it)
    return bokrug_weed.hung(sk, rot, pos, floor=0.05 + ground), pos, said


def clips(sk):
    import sys
    import bokrug_clips
    return bokrug_clips.clips(sk, sys.modules[__name__])
