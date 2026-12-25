"""
A man-lizard of Venus ("In the Walls of Eryx", Kenneth Sterling and H. P. Lovecraft): its skeleton and what the game reads of its body.
The sheet is docs/creature_models/venusian_man_lizard.md, its table docs/CREATURE_REVIEWS.md (Phase 18). The tale: seen close "they
seemed less truly reptilian - only the flat head and the green, slimy, frog-like skin carrying out the idea. They walked erect on their
odd, thick stumps, and their suction-discs made curious noises in the mud. These were average specimens, about seven feet in height, and
with four long, ropy pectoral tentacles"; one of them "with a snout like a tapir's"; "haven't any skill except building - and using
swords and poison darts".

Its body was generated with Tripo AI from the sheet's words (the sheet has the prompt and the task ids) and rigged by Tripo on its biped
rig (the author's rule for bipeds); venusian_man_lizard_body.py makes it whole again on two sucker stumps Tripo made apart, and
venusian_man_lizard_skin.py holds it. `J` is Tripo's joints read into the biped kit's frame, the stumps' and the jaw's by hand. What
grows out of it is venusian_man_lizard_tentacles.py's, what it carries venusian_man_lizard_arms.py's: the sword rides the right fist and
the tube and the pouch the hips, until a clip says where else they are (`_things`): a dart is blown with both palms about the tube, and
while they are, one of the tentacles on its breast holds the sword. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import biped
import chain_arc
import tripo
from rig import between, qinv, qmul, qrot, slerp

import venusian_man_lizard_arms as arms
import venusian_man_lizard_hold as grasp
import venusian_man_lizard_skin as skin
import venusian_man_lizard_snout as snout
import venusian_man_lizard_talk as ropes
import venusian_man_lizard_tentacles as grown

ID = 'venusian_man_lizard'
PLAN = 'jointed'
HEIGHT, RADIUS = 2.07, 0.414  # data/bodies.ts
TRIS = (5000, 2500, 1150)  # a jointed standard enemy's budget (docs/CREATURE_MODELS.md, Triangles)
EXTRA_TRIS = 260  # the sword, the tube and the pouch (venusian_man_lizard_arms.py)
PAGE = 256
OWN_MATTER = True  # its page's own colour measured into the meta (build.py): frog green
SKINS = ['base']
VIEW = (2.5, (0.0, 1.0, 0.1))
DENSITY = {'head': 1.6, 'jaw': 1.5, 'lidL': 1.8, 'lidR': 1.8, 'handL': 1.2, 'handR': 1.2, 'snout0': 1.3, 'snout1': 1.3, 'snout2': 1.3}

J = {  # the kit's joints (the left side's and the middle's), read from Tripo's rig on the posed body (its Body.frame), metres
    'hips': (0.0, 1.148, -0.21), 'spine': (0.0, 1.302, -0.159), 'chest': (0.0, 1.465, -0.125), 'neck': (0.0, 1.8, -0.09),
    'head': (0.0, 1.9, 0.02), 'crown': (0.0, 2.045, 0.13), 'clav': (0.06, 1.714, -0.06), 'shoulder': (0.283, 1.696, -0.193),
    'elbow': (0.491, 1.373, -0.271), 'wrist': (0.606, 1.232, 0.045), 'knuckle': (0.656, 1.061, 0.217),
    'f1': ((0.648, 1.082, 0.262), (0.554, 0.971, 0.349)), 'f2': ((0.663, 1.04, 0.171), (0.591, 0.906, 0.246)),
    'th': ((0.581, 1.208, 0.149), (0.498, 1.13, 0.35)), 'palm': (-0.948, -0.317, -0.037),
    'thigh': (0.163, 1.104, -0.142), 'knee': (0.258, 0.632, -0.013),
    # by hand: the stump's ankle over its sucker's middle, the sucker's rims; the jaw's hinge, the chin under the wide mouth
    'ankle': (0.25, 0.1, -0.2), 'heel': -0.365, 'ball': (0.25, 0.0, -0.125), 'toe': (0.25, 0.0, -0.035),
    'jaw': (0.0, 1.89, 0.05), 'chin': (0.0, 1.87, 0.35),
}


def _own(sk):
    sk.bone('throat', 'neck', skin.THROAT, (0.0, 1.79, 0.2), kin=('head', 'jaw', 'chest'))
    for s in 'LR':
        x, y, z = biped.side(skin.EYE, s)
        sk.bone('lid' + s, 'head', (x * 0.8, y - 0.02, z - 0.04), (x, y, z))
    snout.add(sk)
    grown.add(sk)
    arms.add(sk, J)


def skeleton():
    sk = biped.skeleton(J, extra=_own)
    sk.__class__ = skin.Slimy
    return sk


_SK = []


def _sk():
    """One skeleton for what this module makes of itself (the pieces)."""
    if not _SK:
        _SK.append(skeleton())
    return _SK[0]


def body():
    """The mesh build.py collapses: the body made again on voxels, then each tentacle, so every level collapses them."""
    P, T = skin.SHAPED.P, _faces()
    p, t = grown.dressed().mesh(_sk(), len(P))
    return np.concatenate([P, p]), np.concatenate([T, t])


def _faces():
    import venusian_man_lizard_body as made_by
    q = np.asarray(made_by.shaped()[1], int)
    return np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]) if q.shape[1] == 4 else q


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as its parts' capsules), about each chain's bones
    its girth there, and about what it carries; each forearm's ends short of the wrist, so a blade there takes the hand."""
    sk = _sk()
    held = ('sword', 'tube', 'pouch')
    c = tripo.clay(sk, skin.SHAPED, skip=(*grown.ALL, *snout.BONES, *held))
    for p in c.prims:
        if p.bone in ('foreL', 'foreR'):
            d = p.b - p.a
            p.b = p.a + d * (1.0 - 0.08 / np.linalg.norm(d))
    for bone, a, b, r in (*grown.capsules(), *snout.capsules(), *arms.capsules(J)):
        c.cone(bone, np.asarray(a, float), np.asarray(b, float), r, r)
    return c


def extras(sk, body_p, body_t):
    return arms.made(J)


def spare(sk, points, owner):
    """What the collapse keeps more of: the flat face, its eyes and the snout, the fingers, the suckers' rims."""
    names = np.array(sk.names)[owner]
    face = np.isin(names, ['head', 'jaw', 'lidL', 'lidR', *snout.BONES]) & (points[:, 2] > 0.08)
    fingers = np.isin(names, [d + s for d in biped.DIGITS for s in 'LR'])
    return 0.2 * (face | fingers)


def mx(p):
    return (-p[0], p[1], p[2])


_PALM = tuple(np.asarray(arms.fist(J, 'L')[0]) - arms.fist(J, 'L')[3] * 0.02)
_ANKLE = J['ankle']
_HEEL, _BALL = (_ANKLE[0], 0.0, J['heel']), (J['ball'][0], 0.0, J['ball'][2])
_SOLE = (_ANKLE[0], 0.0, _ANKLE[2] + 0.02)


def _tip(name, share=1.0):
    j = grown.BY_NAME[name]['joints']
    return tuple(float(v) for v in j[-2] + (j[-1] - j[-2]) * share)


ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', skin.EYE), 'eyeR': ('head', mx(skin.EYE)),
    'mouth': ('head', (0.0, 1.89, 0.37)), 'brow': ('head', (0.0, 2.0, 0.2)),
    'snout': (snout.BONES[-1], tuple(float(v) for v in snout.JOINTS[-1])),
    'breast': ('chest', (0.0, 1.55, 0.13)), 'tentacles': ('chest', (0.0, 1.42, 0.26)),  # (where they hang from, and before it where they sway)
    **{f'tip{n[-1]}': (grown.bones(n)[-1], _tip(n)) for n in grown.TENTACLES},
    'palmL': ('handL', _PALM), 'palmR': ('handR', mx(_PALM)),
    'gripL': ('handL', tuple(arms.fist(J, 'L')[0])), 'gripR': ('handR', tuple(arms.fist(J, 'R')[0])),  # (the middle of what each fist closes on)
    'sword': ('sword', arms.on('sword', J, arms.POINT * 0.97)), 'edge': ('sword', arms.on('sword', J, arms.POINT * 0.68)),
    'hilt': ('sword', arms.on('sword', J, arms.HILT)),
    'tube': ('tube', arms.on('tube', J, 0.0)), 'muzzle': ('tube', arms.on('tube', J, arms.TUBE_LONG)),
    'pouch': ('pouch', arms.on('pouch', J, 0.03)),
    'heelL': ('footL', _HEEL), 'heelR': ('footR', mx(_HEEL)),
    'ballL': ('toeL', _BALL), 'ballR': ('toeR', mx(_BALL)),
    'footL': ('footL', _SOLE), 'footR': ('footR', mx(_SOLE)),
}

STRIKES = {  # what delivers each blow (check.py)
    'eryx_thrust': ('sword', 'edge'),
    'eryx_cut': ('sword', 'edge'),
    'eryx_tread': ('footR',),
    'eryx_tread_2': ('footL',),
}
LOOSES = {'eryx_dart': 'muzzle'}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}
SCALES = ['throat', 'chest', 'lidL', 'lidR']  # a frog's throat never still, the breast filled before a dart, the eyes sunk in a blink (scales.py)

PARTS = {
    'hips': ['hips'],
    'belly': ['spine'],
    'breast': ['chest', 'clavL', 'clavR'],
    'head': ['neck', 'head', 'throat'],
    'eyes': ['lidL', 'lidR'],
    'jaw': ['jaw'],
    'snout': list(snout.BONES),
    'tentacles': [b for n in grown.TENTACLES for b in grown.bones(n)],
    'armL': ['armL'], 'armR': ['armR'],
    'foreL': ['foreL'], 'foreR': ['foreR'],
    'handL': ['handL', 'thL', 'f1L', 'f2L'], 'handR': ['handR', 'thR', 'f1R', 'f2R'],
    'sword': ['sword'], 'tube': ['tube'], 'pouch': ['pouch'],  # (the sword below its hand: a cut that takes the arm takes it too, modelGore.ts)
    'thighL': ['thighL'], 'thighR': ['thighR'],
    'shinL': ['shinL'], 'shinR': ['shinR'],
    'footL': ['footL', 'toeL'], 'footR': ['footR', 'toeR'],  # (its suckers: what treads, data/foeMovesLesser.ts `by`)
}
APART = ('eyes',)  # two small dull yellow eyes on a page all green: they keep their own entries of its palette (paint.py)
SOFT_PARTS = ('tentacles', 'snout')  # they lie over what is under them
LOOSE_PARTS = ('tentacles',)  # four ropes that never stop moving over its own breast: their brushing it cannot be seen in play (the author, 2026-12-20)

SEVER = {'head': 'kill', 'armL': 'kill', 'armR': 'kill', 'foreL': 'kill', 'foreR': 'kill', 'handL': 'kill', 'handR': 'kill'}

CHAINS = [  # what never rests, on top of what each clip has them say: the tentacles' outer halves answer how the game moves it
    *[{'bones': grown.bones(n)[2:], 'stiff': 85.0 + 8.0 * k, 'damp': 8.0, 'weight': 0.15, 'sway': [1.6, 0.33 + 0.05 * k]} for k, n in enumerate(grown.TENTACLES)],
    {'bones': list(snout.BONES[1:]), 'stiff': 150.0, 'damp': 11.0, 'weight': 0.1, 'sway': [1.0, 0.4]},
]
FOLLOW = [(('hips_rot', 'spine', 'chest', 'neck', 'head'), 2, 0.25), (('head', 'snout0', 'snout1', 'snout2'), 3, 0.5)]
FOLLOW_SKIP = ('eryx_thrust', 'eryx_cut', 'eryx_tread', 'eryx_tread_2', 'eryx_dart')  # (a blow's own keys say what leads and what comes after)

CARRY = {'hips': (0.0, 0.04, 0.0), 'hips_rot': (4.0, 0.0, 0.0), 'spine': (0.0, 0.0, 0.0), 'chest': (-3.0, 0.0, 0.0),
         'neck': (-8.0, 0.0, 0.0), 'head': (4.0, 0.0, 0.0)}  # erect on its two posts ("they walked erect"), the flat head carried level


_RIGS = {}
FREE = ('throat', 'lidL', 'lidR', *snout.BONES, *grown.ALL, 'pouch')


def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J, free=FREE)
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


HANG = {'L': (0.215, -0.58, 0.22), 'R': (-0.215, -0.6, 0.17)}  # each wrist from its shoulder: the arms hung wide of its thighs, the open hand a little before it


BEND = {'L': (0.0, -6.0, -10.0), 'R': (0.0, 30.0, -21.0)}  # each wrist as it is carried (venusian_man_lizard_hold.py)
LOOSE = (24.0,)  # the blade let run on from the forearm, its point ahead and a little down


def base(sk, mod=None, hang=True):
    """The carried pose: erect on its two suckers, its arms held off its sides, the sword low at its right with its point ahead, the left
    hand open before it."""
    b = rig(sk).rest()
    b['elbowL'], b['elbowR'] = (0.7, 0.1, -0.7), (-0.8, 0.1, -0.6)
    b['bendL'], b['bendR'], b['loose'] = BEND['L'], BEND['R'], LOOSE
    b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (8.0,), (72.0,), (0.0,), (38.0,)
    for s, m in (('L', 1.0), ('R', -1.0)):
        b['foot' + s] = np.array([0.225 * m, _ANKLE[1], -0.135])
        b['foot' + s + '_rot'] = (0.0, 5.0 * m, 0.0)
        b['knee' + s] = (0.3 * m, 0.0, 1.0)
    b.update(ropes.carried())
    from keykit import Channels
    carried = Channels(b)
    for name, v in CARRY.items():
        carried.add(name, v)
    for s in 'LR':
        b['hand' + s] = rig(sk).shoulder(sk, carried, s) + HANG[s]
        if hang:
            b['hang' + s] = np.array(HANG[s])
    return b


def _reached(sk, rot, pos, ch):
    """A tentacle brought to a point the clip names (`<name>_to`, the model's metres), as an even bend bowed toward `<name>_bow`, by the
    share `<name>_on`: its bones turned from what it is saying toward it; its last bone hooked by `<name>_hook` degrees about the way
    across it (a tip closed round what it holds)."""
    said = [n for n in grown.TENTACLES if float(ch.v(n + '_on', (0.0,))[0]) > 1e-4]
    if not said:
        return
    wq, wp = sk.world(rot, pos)
    up = wq[sk.index('chest')]
    for n in said:
        share = min(1.0, float(ch.v(n + '_on')[0]))
        bones = grown.bones(n)
        k = sk.index(bones[0])
        span = sum(float(np.linalg.norm(sk.tail[b] - sk.head[sk.index(b)])) for b in bones[:-1])
        joints, _ = chain_arc.arc(wp[k], ch.v(n + '_to'), span, ch.v(n + '_bow', (0.0, -1.0, 0.4)), len(bones) - 1)
        ahead = joints[-1] - joints[-2]
        hook = float(ch.v(n + '_hook', (0.0,))[0])
        across = qrot(up, np.array([1.0, 0.0, 0.0]))  # (the breast's own breadth: a rope that hangs straight down has no way across of its own)
        across = across - ahead * float(across @ ahead) / float(ahead @ ahead)
        from rig import quat
        last = joints[-1] + qrot(quat(across, hook), ahead)
        laid = chain_arc.lay(sk, bones, [*joints, last], up)
        for b in bones:
            rot[b] = slerp(rot.get(b, np.array([0.0, 0.0, 0.0, 1.0])), laid[b], share)


def _way(sk, bone, d, edge):
    """The world turn that points `bone` (its rest line) along `d`, its broad edge as near `edge` as that allows."""
    i = sk.index(bone)
    line = sk.tail[bone] - sk.head[i]
    q = between(line, d)
    d = np.asarray(d, float) / np.linalg.norm(d)
    have = qrot(q, arms.frames(J)[bone][2])
    want = np.asarray(edge, float) - d * float(np.asarray(edge, float) @ d)
    if np.linalg.norm(want) < 1e-6:
        return q
    want /= np.linalg.norm(want)
    from rig import quat
    a = float(np.degrees(np.arctan2(float(np.cross(have, want) @ d), float(have @ want))))
    return qmul(quat(d, a), q)


def _things(sk, rot, pos, ch):
    """Where the sword and the tube are when a clip takes them from where they are carried: by the share `<thing>_on`, the thing's own
    origin (the sword's grip, the tube's mouth end) at `<thing>_at` in the model, its line along `<thing>_way`, its edge toward
    `<thing>_edge`."""
    for thing, upper, edge in (('sword', 'handR', (0.0, 0.0, 1.0)), ('tube', 'hips', (1.0, 0.0, 0.0))):
        share = min(1.0, float(ch.v(thing + '_on', (0.0,))[0]))
        if share <= 1e-4:
            continue
        wq, wp = sk.world(rot, pos)
        i, u = sk.index(thing), sk.index(upper)
        q = slerp(wq[i], _way(sk, thing, ch.v(thing + '_way'), ch.v(thing + '_edge', edge)), share)
        p = wp[i] + (ch.v(thing + '_at') - wp[i]) * share
        rot[thing] = qmul(qinv(wq[u]), q)
        pos[thing] = qrot(qinv(wq[u]), p - wp[u]) - sk.offset(i)


def _solved(sk, ch):
    """The biped's pose, its wrists' own bends laid on and the sword as loose in its fist as the clip says."""
    from keykit import Channels
    rot, pos, said = rig(sk).solve(sk, Channels(ch), CARRY)
    grasp.hands(sk, J, rot, ch)
    rot['sword'] = grasp.loosened(J, float(ch.v('loose', (0.0,))[0]))
    return rot, pos, said


def solve(sk, ch):
    from keykit import Channels
    ch = Channels(ch)
    rot, pos, said = _solved(sk, ch)
    grips = {s: min(1.0, float(ch.v('tube' + s, (0.0,))[0])) for s in 'LR'}  # (a hand on the tube: how firmly, and how far along it from the mouth end)
    if max(grips.values()) > 1e-4:
        for _ in range(3):
            _things(sk, rot, pos, ch)
            wq, wp = sk.world(rot, pos)
            t = sk.index('tube')
            line = qrot(wq[t], sk.tail['tube'] - sk.head[t]) / arms.TUBE_LONG
            for s, share in grips.items():
                bone, at = ANCHORS['grip' + s]
                b = sk.index(bone)
                have = wp[b] + qrot(wq[b], np.asarray(at) - sk.head[b])
                want = wp[t] + line * float(ch.v('tube' + s)[1])
                key = 'hang' + s if 'hang' + s in ch else 'hand' + s
                ch[key] = ch.v(key) + (want - have) * share
            rot, pos, said = _solved(sk, ch)
    _reached(sk, rot, pos, ch)
    _things(sk, rot, pos, ch)
    return rot, pos, said


def poses(sk):
    import sys
    return biped.extremes(sys.modules[__name__], sk)


def clips(sk):
    import sys
    import venusian_man_lizard_clips
    return venusian_man_lizard_clips.clips(sk, sys.modules[__name__])
