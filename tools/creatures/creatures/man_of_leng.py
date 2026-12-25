"""
A Man of Leng ("The Dream-Quest of Unknown Kadath"): its skeleton and what the game reads of its body. The sheet is
docs/creature_models/man_of_leng.md, its table docs/CREATURE_REVIEWS.md (Phase 16). The tale's merchants of the black galleys: "the
mouths of the men who came from it to trade were too wide, and the way their turbans were humped up in two points above their foreheads
was in especially bad taste. And their shoes were the shortest and queerest ever seen"; under them "the horned and hooved almost-humans"
that "danced evilly" in Leng's frescoes; on the moon they bear torches and heat "curious iron spears in the leaping flames".

Its body was generated with Tripo AI from the sheet's words (the sheet has the prompt and the task ids) and rigged by Tripo on its biped
rig (the author's rule for bipeds): tall and lean, grey, the wide mouth half open, a dark turban humped over two horns, a plain dark robe
to below the knees, short black shoes. tripo_body.py brings the rigged download to build/man_of_leng/body.npz, and tripo.py reads it.
`J` is Tripo's joints read into the biped kit's frame, the skin Tripo's weights; the jaw is added by hand, and the robe's skirts, which
Tripo bound to the legs, are hung on the garment's eight double columns as the K'n-yan dweller's are (drape.py), so the robe never parts
between the legs. The spear and the torch are parts of their own (man_of_leng_arms.py). Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import biped
import drape
import tripo

ID = 'man_of_leng'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.98, 0.396  # data/bodies.ts
TRIS = (5000, 2500, 1150)  # a jointed standard enemy's budget (docs/CREATURE_MODELS.md, Triangles)
EXTRA_TRIS = 260  # the spear and the torch (man_of_leng_arms.py)
PAGE = 256
OWN_MATTER = True  # its page's own colour measured into the meta (build.py): the dark cloth and the grey skin, not the sprite's rust
SKINS = ['base']
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}
DENSITY = {'head': 1.8, 'jaw': 1.6, 'handL': 1.3, 'handR': 1.3}  # (the sheet: the too-wide mouth, the turban's two points)

J = {  # the kit's joints (the left side's and the middle's), read from Tripo's rig on the body (tripo.Body.frame), metres
    'hips': (0.0, 1.097, -0.005), 'spine': (0.0, 1.179, -0.004), 'chest': (0.0, 1.303, -0.004), 'neck': (0.0, 1.62, -0.004),
    'head': (0.0, 1.682, 0.019), 'crown': (0.0, 1.98, 0.038), 'clav': (0.066, 1.574, -0.012), 'shoulder': (0.17, 1.535, -0.027),
    'elbow': (0.244, 1.257, -0.043), 'wrist': (0.3, 0.974, 0.013), 'knuckle': (0.329, 0.858, 0.039),
    'f1': ((0.327, 0.859, 0.065), (0.229, 0.674, 0.067)), 'f2': ((0.33, 0.856, 0.013), (0.162, 0.637, -0.022)),
    'th': ((0.29, 0.943, 0.038), (0.259, 0.831, 0.089)), 'palm': (-0.969, -0.232, -0.083),
    'thigh': (0.108, 1.033, -0.012), 'knee': (0.135, 0.576, 0.012), 'ankle': (0.178, 0.12, -0.058), 'heel': -0.11,
    'ball': (0.244, 0.027, 0.073), 'toe': (0.244, 0.016, 0.152),
    # by hand (Tripo's rig has none): the jaw's hinge under the ear, the chin under the wide mouth
    'jaw': (0.0, 1.725, 0.035), 'chin': (0.0, 1.655, 0.13),
}

# the robe's skirts, measured on the body: each row a height and its half breadths across and along, from the hips to the hem
ROWS = [(1.05, 0.186, 0.163), (0.85, 0.206, 0.176), (0.65, 0.224, 0.19), (0.5, 0.237, 0.2), (0.42, 0.24, 0.203)]
ROBE_Z = 0.008
TOP = 1.06  # where the skirts leave the hips
TAILS = drape.tails(ROWS, ROBE_Z, TOP, ROWS[-1][0])
PUSHES = drape.pushes()
_LEGS = ('hips', 'thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR', 'toeL', 'toeR')


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _girth(p):
    """Each point's angle about the robe's axis (degrees), its distance from it, and the robe's own reach at that angle and height."""
    a = np.degrees(np.arctan2(p[:, 0], p[:, 2] - ROBE_Z)) % 360.0
    r = np.hypot(p[:, 0], p[:, 2] - ROBE_Z)
    t = np.radians(a)
    ax = np.interp(np.clip(p[:, 1], ROWS[-1][0], ROWS[0][0]), [q[0] for q in ROWS][::-1], [q[1] for q in ROWS][::-1])
    az = np.interp(np.clip(p[:, 1], ROWS[-1][0], ROWS[0][0]), [q[0] for q in ROWS][::-1], [q[2] for q in ROWS][::-1])
    return a, r, np.hypot(ax * np.sin(t), az * np.cos(t))


def _off_hands(names, body, w):
    """Tripo's rig ran the fingers' bones down into the thighs and bound the robe's sides under the hands to them (some 42,000 of the
    body's points, half their weight on the hands): the hands' weight taken off every point within the robe's girth or below the
    fingertips, and left to what else holds it (the thigh on its side where nothing does). Else the robe follows the fists."""
    p = body.P
    _, r, rr = _girth(p)
    hand = [names.index(b) for s in 'LR' for b in ('hand' + s, 'th' + s, 'f1' + s, 'f2' + s)]
    off = ((r < 1.15 * rr) | (p[:, 1] < 0.72)) & (p[:, 1] < TOP)
    out = np.array(w, float)
    out[np.ix_(off, hand)] = 0.0
    bare = off & (out.sum(1) < 1e-6)
    side = np.where(p[:, 0] >= 0.0, names.index('thighL'), names.index('thighR'))
    out[np.nonzero(bare)[0], side[bare]] = 1.0
    return out / out.sum(1, keepdims=True)


def _skirts(names, body, w):
    """The robe's skirts off the legs Tripo bound them to and onto the garment's columns (drape.made's rule: each point the two columns
    either side of it by its angle, the upper bones above the fold and the lower below it), eased in from the hips."""
    p = body.P
    a, r, rr = _girth(p)
    legs = w[:, [names.index(n) for n in _LEGS]].sum(1)
    cloth = (r > 0.45 * rr) & (r < 1.5 * rr) & (p[:, 1] < TOP) & (p[:, 1] > ROWS[-1][0] - 0.06) & (legs > 0.6)
    share = cloth * _smooth(TOP, TOP - 0.07, p[:, 1])
    fold = TAILS[0][1][1] + (TAILS[0][2][1] - TAILS[0][1][1]) * biped.FOLD
    low = _smooth(fold + 0.05, fold - 0.05, p[:, 1])
    j, k = (a // 45.0).astype(int) % 8, (a % 45.0) / 45.0
    out = w * (1.0 - share)[:, None]
    for col, by in ((j, 1.0 - k), ((j + 1) % 8, k)):
        for tail, part in (('', 1.0 - low), ('2', low)):
            idx = np.array([names.index(f'tail{drape.NAMES[c]}{tail}') for c in range(8)])[col]
            np.add.at(out, (np.arange(len(p)), idx), share * by * part)
    return out / out.sum(1, keepdims=True)


def _shares(body):
    """The chin and the lower lip, under the wide mouth's line from cheek to cheek, go to the jaw."""
    p = body.P
    s = _smooth
    jaw = s(0.06, 0.09, p[:, 2]) * s(1.703, 1.693, p[:, 1]) * s(1.636, 1.65, p[:, 1]) * s(0.085, 0.06, np.abs(p[:, 0]))
    return [('head', 'jaw', jaw), ('neck', 'jaw', jaw)]


_BODY = []


def made():
    """The body as Tripo made it, at its height (read once)."""
    if not _BODY:
        _BODY.append(tripo.Body(ID, HEIGHT))
    return _BODY[0]


class Robed(tripo.Fitted):
    """Its skeleton, its skin the body's own (tripo.Fitted), the jaw's share given by hand, the skirts on the columns."""

    @property
    def body(self):
        return made()

    def shares(self, body):
        return _shares(body)

    def dense(self):
        if getattr(self, '_w', None) is None:
            super().dense()
            self._w = _skirts(self.names, self.body, _off_hands(self.names, self.body, self._w))
        return self._w


def _own(sk):
    import man_of_leng_arms as arms
    biped.long_skirts(sk, TAILS)
    (sa, sb), (ta, tb) = arms.bones(J)
    sk.bone('spear', 'handR', tuple(sa), tuple(sb))
    sk.bone('torch', 'handL', tuple(ta), tuple(tb))


def skeleton():
    sk = biped.skeleton(J, extra=_own)
    sk.__class__ = Robed
    return sk


def body():
    """The mesh build.py collapses: the download's, its texture seams welded (tripo.py)."""
    return made().welded()


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as its parts' capsules); but the legs, whose
    body went to the robe's skirts, are a man's legs within it (what keeps the cloth out, modelDrape.ts), each forearm ends short of
    the wrist so a blade there takes the hand (and what it holds with it), and the spear and the torch are their shafts."""
    import man_of_leng_arms as arms
    sk = skeleton()
    c = tripo.clay(sk, made(), skip=('spear', 'torch', 'thighL', 'thighR', 'shinL', 'shinR'))
    for s, x in (('L', 1.0), ('R', -1.0)):
        hip, knee, ankle = (np.array([x * J[k][0], J[k][1], J[k][2]]) for k in ('thigh', 'knee', 'ankle'))
        c.cone('thigh' + s, hip, knee, 0.08, 0.065)
        c.cone('shin' + s, knee, ankle + [0.0, 0.05, 0.0], 0.06, 0.05)
    for p in c.prims:
        if p.bone in ('foreL', 'foreR'):
            d = p.b - p.a
            p.b, p.ra, p.rb = p.a + d * (1.0 - 0.1 / np.linalg.norm(d)), 0.075, 0.07
    (sa, sb), (ta, tb) = arms.bones(J)
    butt = sa - (sb - sa) * ((1.0 - arms.SPEAR_GRIP) / arms.SPEAR_GRIP)
    c.cone('spear', butt, sb, 0.025, 0.025)
    c.cone('torch', ta - (tb - ta) * (arms.TORCH_GRIP / (1.0 - arms.TORCH_GRIP)), tb, 0.035, 0.06)
    return c


def extras(sk, body_p, body_t):
    import man_of_leng_arms as arms
    return arms.made(J)


def spare(sk, points, owner):
    """What the collapse keeps more of: the face with its wide mouth, the turban's two points, and the hands."""
    names = np.array(sk.names)[owner]
    face = np.isin(names, ['head', 'jaw']) & ((points[:, 2] > 0.05) | (points[:, 1] > 1.86))
    return 0.2 * (face | np.isin(names, ['f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR']))


def mx(p):
    return (-p[0], p[1], p[2])


def _on(a, b, t):
    a, b = np.asarray(a, float), np.asarray(b, float)
    return a + (b - a) * t


def _arms():
    import man_of_leng_arms as arms
    (sa, sb), (ta, tb) = arms.bones(J)
    point = tuple(sb)
    head = tuple(_on(sa, sb, 0.86))  # the longer head's broad, below its point
    butt = tuple(sa - (sb - sa) * ((1.0 - arms.SPEAR_GRIP) / arms.SPEAR_GRIP) * 0.96)
    return point, head, butt, tuple(tb), tuple(_on(ta, tb, 0.8))


_EYE = (0.036, 1.79, 0.135)
_PALM = tuple(_on(J['wrist'], J['knuckle'], 0.5) + np.array(J['palm']) * 0.03)
_TIP = tuple(J['f1'][1])
_HEEL, _BALL = (J['ankle'][0], 0.0, J['heel']), (J['ball'][0], 0.0, J['ball'][2])

ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', _EYE), 'eyeR': ('head', mx(_EYE)),
    'brow': ('head', (0.0, 1.83, 0.15)),
    'horns': ('head', (0.0, 1.92, 0.15)),  # the turban's two points, over the horns: what butts
    'mouth': ('jaw', (0.0, 1.69, 0.145)),
    'chest': ('chest', (0.0, 1.4, 0.17)),
    'palmL': ('handL', _PALM), 'palmR': ('handR', mx(_PALM)),
    'handL': ('handL', _PALM), 'handR': ('handR', mx(_PALM)),  # (where the game's moves say the torch and the javelin leave from: the palms)
    'tipL': ('f1L', _TIP), 'tipR': ('f1R', mx(_TIP)),
    'point': ('spear', _arms()[0]), 'blade': ('spear', _arms()[1]), 'butt': ('spear', _arms()[2]),
    'flame': ('torch', _arms()[3]), 'brand': ('torch', _arms()[4]),
    'heelL': ('footL', _HEEL), 'heelR': ('footR', mx(_HEEL)),
    'ballL': ('footL', _BALL), 'ballR': ('footR', mx(_BALL)),
    'footL': ('footL', (J['ankle'][0], 0.0, 0.03)), 'footR': ('footR', mx((J['ankle'][0], 0.0, 0.03))),
    'hemF': ('tailF2', (0.0, 0.42, ROBE_Z + 0.2)),
}

STRIKES = {  # what delivers each blow (check.py)
    'leng_jab': ('point', 'blade'),
    'leng_torch': ('flame', 'brand'),
    'leng_butt': ('horns', 'brow'),
    'leng_rush': ('point', 'blade'),
    'leng_dance': ('flame', 'brand'),
    'leng_dance_2': ('point', 'blade'),
    'leng_dance_3': ('ballL', 'ballR', 'footL', 'footR'),
}
LOOSES = {'leng_javelin': 'palmR', 'leng_brand': 'flame'}  # the javelin leaves the right fist, the torch flies from the left
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger', 'evade': 'run'}
SCALES = ['spear', 'torch']  # the spear thrown and the torch lobbed, and another taken up (scales.py)

PARTS = {
    'hips': ['hips'],
    'robe': list(drape.BONES),
    'chest': ['spine', 'chest', 'clavL', 'clavR'],
    'head': ['neck', 'head'],
    'jaw': ['jaw'],
    'armL': ['armL'], 'armR': ['armR'],
    'foreL': ['foreL'], 'foreR': ['foreR'],
    'handL': ['handL', 'thL', 'f1L', 'f2L'], 'handR': ['handR', 'thR', 'f1R', 'f2R'],
    'spear': ['spear'], 'torch': ['torch'],  # (below their hands: a cut that takes the hand takes what it holds, modelGore.ts)
    'thighL': ['thighL'], 'thighR': ['thighR'],
    'shinL': ['shinL'], 'shinR': ['shinR'],
    'footL': ['footL', 'toeL'], 'footR': ['footR', 'toeR'],
}
CLOTH = ('robe',)  # what a limb may press up to CLOTH_DEPTH (selfhit.py): the robe's skirts

SEVER = {'head': 'kill', 'armL': 'kill', 'armR': 'kill', 'foreL': 'kill', 'foreR': 'kill', 'handL': 'kill', 'handR': 'kill'}  # (the robe keeps the thighs)

CHAINS = []  # (the turban is wound tight and the robe hangs on its columns: nothing else to swing)
DRAPE = drape.record(ROWS, ROBE_Z, stiff=40.0, weight=1.0, sway=(1.0, 0.2))
FOLLOW = [(('chest', 'neck', 'head'), 3, 0.3)]

CARRY = {'hips': (0.0, -0.03, 0.0), 'hips_rot': (3.0, 0.0, 0.0)}  # "a slight stoop", the knees soft above the short hooves

_RIGS = {}


def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J, PUSHES, free=('spear', 'torch'))  # (each may turn a little in its fist: its own channel)
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


HANG = {'L': (0.02, -0.16, 0.28), 'R': (-0.08, -0.24, 0.24)}  # each wrist from its shoulder: the torch up before it, the spear at its side


def base(sk, mod=None, hang=True):
    """The carried pose: a slight stoop, the torch held up before the left shoulder, its head above the turban's brim, the iron spear
    upright in the right fist beside it, its point over the turban and its butt clear of the hem; the short feet a little apart."""
    from keykit import Channels
    b = rig(sk).rest()
    b['elbowL'], b['elbowR'] = (0.4, 0.0, -0.4), (-0.4, 0.0, -0.4)
    b['wristL'], b['wristR'] = (0.0, 40.0, 0.0), (-14.0, -24.0, 0.0)  # (man_of_leng_hold.py: each shaft upright, the palm turned up a little)
    b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (80.0,), (80.0,), (40.0,), (40.0,)
    b['footL'], b['footR'] = np.array([0.15, J['ankle'][1], -0.05]), np.array([-0.15, J['ankle'][1], -0.05])
    b['kneeL'], b['kneeR'] = (0.1, 0.0, 1.0), (-0.1, 0.0, 1.0)
    b['footL_rot'], b['footR_rot'] = (0.0, -8.0, 0.0), (0.0, 8.0, 0.0)
    carried = Channels(b)
    for name, v in CARRY.items():
        carried.add(name, v)
    for s in 'LR':
        b['hand' + s] = rig(sk).shoulder(sk, carried, s) + HANG[s]
        if hang:
            b['hang' + s] = np.array(HANG[s])
    return b


def solve(sk, ch):
    return rig(sk).solve(sk, ch, CARRY)


def poses(sk):
    import sys
    return biped.extremes(sys.modules[__name__], sk)


def clips(sk):
    import sys
    import man_of_leng_clips
    return man_of_leng_clips.clips(sk, sys.modules[__name__])
