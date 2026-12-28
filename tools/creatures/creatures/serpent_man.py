"""
A serpent man of Valusia, standing ("The Haunter of the Dark"; the game's form: `canonLooks: false`): its skeleton and what the game
reads of its body. The sheet is docs/creature_models/serpent_man.md, its table docs/CREATURE_REVIEWS.md (Phase 15). The tale gives only
the name ("salvaged from their ruins by the serpent-men of Valusia"); the frames give a thin upright figure with a long muzzle, a short
dark wrap and splayed feet. No tail: neither the tale nor the frames give it one (Tripo's first three gave it one and were not taken).
Its eldritch form, a hooded coil, is another body (serpent_man_eldritch.py).

Its body was generated with Tripo AI from the sheet's prompt (the sheet has it and the task ids) and rigged by Tripo on its biped rig
(the author's rule for bipeds): tripo_body.py brings the rigged download to build/serpent_man/body.npz, and tripo.py reads it. `J` is
Tripo's joints read into the biped kit's frame, the skin Tripo's weights; the jaw, which Tripo's rig has not, is added by hand, and the
neck, one bone in Tripo's rig, is three links (the sheet), its skin shared out along it. The forked tongue is made by hand on its own
bone (serpent_man_tongue.py). Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import biped
import tripo

ID = 'serpent_man'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.98, 0.264  # data/bodies.ts
TRIS = (5000, 2500, 1150)  # a jointed standard enemy's budget (docs/CREATURE_MODELS.md, Triangles)
EXTRA_TRIS = 48  # the tongue (serpent_man_tongue.py)
PAGE = 256
OWN_MATTER = True  # its page's own colour measured into the meta (build.py): the old olive scales
SKINS = ['base']
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}
DENSITY = {'head': 1.6, 'jaw': 1.5, 'neck': 1.2, 'neck2': 1.2, 'neck3': 1.2, 'chest': 1.1}  # (the sheet: the eye line, the chin, the belly)

J = {  # its joints at rest, the left side's: Tripo's rig read on the body (tripo.Body.frame), metres
    'hips': (0.0, 1.099, -0.049), 'spine': (0.0, 1.234, -0.027), 'chest': (0.0, 1.388, -0.004), 'neck': (0.0, 1.667, -0.073),
    'head': (0.0, 1.845, -0.043), 'crown': (0.0, 1.98, 0.013), 'clav': (0.077, 1.613, -0.043), 'shoulder': (0.186, 1.605, -0.089),
    'elbow': (0.418, 1.388, -0.112), 'wrist': (0.576, 1.233, 0.084), 'knuckle': (0.669, 1.119, 0.164),
    'f1': ((0.665, 1.124, 0.196), (0.664, 0.993, 0.237)), 'f2': ((0.674, 1.114, 0.133), (0.678, 0.986, 0.15)),
    'th': ((0.582, 1.192, 0.137), (0.591, 1.066, 0.234)), 'palm': (-0.762, -0.646, -0.038),
    'thigh': (0.108, 1.056, -0.066), 'knee': (0.155, 0.603, 0.093), 'ankle': (0.116, 0.166, -0.197), 'heel': -0.26,
    'ball': (0.189, 0.035, -0.012), 'toe': (0.189, 0.021, 0.066),
    # by hand (Tripo's rig has none): the jaw's hinge at the back of the skull, its tip under the snout
    'jaw': (0.0, 1.83, -0.06), 'chin': (0.0, 1.785, 0.15),
}


def _ramp(lo, hi, v):
    return np.clip((v - lo) / (hi - lo), 0.0, 1.0)


def _shares(body):
    """What Tripo's rig gave the head and the neck and is the jaw's: the lower jaw, under the line of the mouth, before the throat."""
    p = body.P
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    jaw = _ramp(-0.04, 0.0, z) * _ramp(1.834, 1.824, y) * _ramp(1.76, 1.775, y) * _ramp(0.075, 0.055, np.abs(x))
    return [('head', 'jaw', jaw), ('neck', 'jaw', jaw)] + _links(p)


NECKS = 3  # the sheet: a three-link neck


def _links(p):
    """Tripo's one neck bone's skin shared out along the three links: each third of the neck to its own, blended where they meet."""
    a, b = np.array(J['neck']), np.array(J['head'])
    t = (p - a) @ (b - a) / float((b - a) @ (b - a))
    return [('neck', 'neck3', _ramp(0.58, 0.75, t)), ('neck', 'neck2', _ramp(0.25, 0.42, t))]


_BODY = []


def made():
    """The body as Tripo made it, at its height (read once)."""
    if not _BODY:
        _BODY.append(tripo.Body(ID, HEIGHT))
    return _BODY[0]


class Standing(tripo.Fitted):
    """Its skeleton, its skin the body's own (tripo.Fitted), the jaw's share given by hand."""

    @property
    def body(self):
        return made()

    def shares(self, body):
        return _shares(body)


def _own(sk):
    import serpent_man_tongue as tongue
    sk.bone('tongue', 'jaw', *tongue.BONE)


def skeleton():
    sk = biped.skeleton(J, extra=_own, necks=NECKS)
    sk.__class__ = Standing
    return sk


_SK = []


def skeleton_once():
    """One skeleton for the poses that need it to place a hand (serpent_man_blows.py): made once."""
    if not _SK:
        _SK.append(skeleton())
    return _SK[0]


def body():
    """The mesh build.py collapses: the download's, its texture seams welded (tripo.py)."""
    return made().welded()


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as its parts' capsules); each forearm's ending
    8 cm short of the wrist, so that a blade at the wrist takes the clawed hand (modelGore.ts)."""
    c = tripo.clay(skeleton(), made(), skip=('tongue',))
    for p in c.prims:
        if p.bone in ('foreL', 'foreR'):
            d = p.b - p.a
            p.b = p.b - d * (0.08 / np.linalg.norm(d))
    return c


def extras(sk, body_p, body_t):
    import serpent_man_tongue as tongue
    return tongue.made()


def spare(sk, points, owner):
    """What the collapse keeps more of: the long muzzle and its eyes, and the claws."""
    names = np.array(sk.names)[owner]
    return 0.2 * ((np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.0)) | np.isin(names, ['f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR']))


def mx(p):
    return (-p[0], p[1], p[2])


_PALM = np.array(J['wrist']) + (np.array(J['knuckle']) - np.array(J['wrist'])) * 0.6 + np.array(J['palm']) * 0.03
_TIP = np.array(J['f1'][1])
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', (0.070, 1.931, 0.076)), 'eyeR': ('head', (-0.066, 1.927, 0.080)),  # on the front of the eyes in its picture
    'eyes': ('head', (0.0, 1.89, 0.09)),  # between them: where the fix's whine gathers and the fang leaves
    'brow': ('head', (0.0, 1.92, 0.07)), 'muzzle': ('head', (0.0, 1.86, 0.175)),
    'mouth': ('jaw', (0.0, 1.81, 0.15)),  # where the venom bead leaves
    'throat': ('neck2', (0.0, 1.73, 0.03)),
    'palmL': ('handL', tuple(_PALM)), 'palmR': ('handR', mx(_PALM)),
    'clawL': ('f1L', tuple(_TIP)), 'clawR': ('f1R', mx(_TIP)),
    'heelL': ('footL', (J['ankle'][0], 0.0, J['heel'])), 'heelR': ('footR', mx((J['ankle'][0], 0.0, J['heel']))),
    'ballL': ('footL', (J['ball'][0], 0.0, J['ball'][2])), 'ballR': ('footR', mx((J['ball'][0], 0.0, J['ball'][2]))),
    'footL': ('footL', (J['ball'][0], 0.0, -0.12)), 'footR': ('footR', mx((J['ball'][0], 0.0, -0.12))),
    'chest': ('chest', (0.0, 1.45, 0.12)), 'belly': ('spine', (0.0, 1.2, 0.1)),
}

STRIKES = {  # what delivers each blow (check.py)
    'valusia_nip': ('mouth', 'muzzle'), 'valusia_butt': ('brow', 'muzzle'), 'valusia_weave': ('throat', 'mouth', 'muzzle'),
    'valusia_weave_2': ('mouth', 'muzzle'),
}
LOOSES = {}  # (the venom leaves its mouth and the fang its eyes: no hand throws them)
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger', 'evade': 'run'}

PARTS = {
    'hips': ['hips'],
    'chest': ['spine', 'chest', 'clavL', 'clavR'],
    'neck': ['neck', 'neck2', 'neck3'],
    'head': ['head'],
    'jaw': ['jaw', 'tongue'],
    'armL': ['armL'], 'armR': ['armR'],
    'foreL': ['foreL'], 'foreR': ['foreR'],
    'handL': ['handL', 'thL', 'f1L', 'f2L'], 'handR': ['handR', 'thR', 'f1R', 'f2R'],
    'thighL': ['thighL'], 'thighR': ['thighR'],
    'shinL': ['shinL'], 'shinR': ['shinR'],
    'footL': ['footL', 'toeL'], 'footR': ['footR', 'toeR'],
}
SEVER = {'neck': 'kill', 'armL': 'kill', 'armR': 'kill', 'foreL': 'kill', 'foreR': 'kill', 'handL': 'kill', 'handR': 'kill',
         'thighL': 'kill', 'thighR': 'kill', 'shinL': 'kill', 'shinR': 'kill'}  # the sheet: limbs or head

CHAINS = []
FOLLOW = [(('chest', 'neck', 'head'), 3, 0.45)]  # the long neck behind the trunk's turn, as a snake's

CARRY = {'hips': (0.0, -0.02, 0.0), 'neck': (-4.0, 0.0, 0.0), 'head': (4.0, 0.0, 0.0)}  # upright, the neck carried a little forward, the muzzle level
HANG = {'L': (0.19, -0.5, 0.19), 'R': (-0.19, -0.5, 0.19)}  # each wrist from its shoulder: the long loose arms
_RIGS = {}


def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J, free=('tongue',))
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


def base(sk, mod=None, hang=True):
    """The carried pose: upright and thin, the long neck a little forward, the long loose arms hanging clear of the sides with the
    claws half curled, the splayed feet apart."""
    b = rig(sk).rest()
    b['elbowL'], b['elbowR'] = (0.9, 0.0, -0.4), (-0.9, 0.0, -0.4)
    b['wristL'], b['wristR'] = (4.0, 0.0, 0.0), (4.0, 0.0, 0.0)
    b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (24.0,), (24.0,), (8.0,), (8.0,)
    b['footL'], b['footR'] = np.array([0.15, J['ankle'][1], -0.12]), np.array([-0.15, J['ankle'][1], -0.12])
    b['kneeL'], b['kneeR'] = (0.2, 0.0, 1.0), (-0.2, 0.0, 1.0)
    b['footL_rot'], b['footR_rot'] = (0.0, -14.0, 0.0), (0.0, 14.0, 0.0)
    from keykit import Channels
    carried = Channels(b)
    for name, v in CARRY.items():
        carried.add(name, v)
    for s in 'LR':
        b['hand' + s] = rig(sk).shoulder(sk, carried, s) + HANG[s]
        if hang:
            b['hang' + s] = np.array(HANG[s])
    return b


def solve(sk, ch):
    """The rig's, the neck's bend (its clips key it whole, `neck`) shared evenly by its links, each link's own added; and the tongue slid
    out along its length by `tongue_out` (metres) as well as turned by `tongue`."""
    for name, v in CARRY.items():
        ch.add(name, v)
    whole = ch.v('neck')
    for name in biped.neck_links(NECKS):
        ch[name] = whole / NECKS + (ch.v(name) if name != 'neck' else 0.0)
    rot, pos, said = rig(sk).solve(sk, ch)
    import serpent_man_tongue as tongue
    pos['tongue'] = tongue.WAY * float(ch.v('tongue_out', (0.0,))[0])
    return rot, pos, said


def poses(sk):
    import sys
    return biped.extremes(sys.modules[__name__], sk)


def clips(sk):
    import sys
    import serpent_man_clips
    return serpent_man_clips.clips(sk, sys.modules[__name__])
