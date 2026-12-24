"""
Charles le Sorcier ("The Alchemist"): his skeleton and what the game reads of his body. The sheet is
docs/creature_models/charles_le_sorcier.md, his table docs/CREATURE_REVIEWS.md §3 (decided 2026-12-04). The tale's man, as he stands in
the Gothic doorway: "clad in a skull-cap and long mediaeval tunic of dark colour. His long hair and flowing beard were of a terrible and
intense black hue, and of incredible profusion. His forehead, high beyond the usual dimensions; his cheeks, deep-sunken and heavily
lined with wrinkles; and his hands, long, claw-like, and gnarled, were of such a deathly, marble-like whiteness as I have never
elsewhere seen in man. His figure, lean to the proportions of a skeleton, was strangely bent and almost lost within the voluminous
folds of his peculiar garment." His eyes, "twin caves of abysmal blackness", keep no light. Nothing else is on him: no staff, no
fire (the painted frames' are not the tale's, §3); his phials are drawn from his tunic as he throws them and are the game's shots.

Remade 2026-12-19 (rework 2: the sheet's "Rework" has the references, the prompt and the task ids): his body was generated with Tripo
AI, rigged there as a biped and read by tripo.py, grown to his cap's crown; `J` is the kit's frame read where Tripo's rig put its
joints, the jaw by hand. The tunic's skirts, which Tripo bound to the legs, hang as cloth on the garment's eight columns (drape.py), the
legs walking inside; the beard, which Tripo made to his waist in one skin with the tunic, rides a chain of three bones of its own down
the breast (`beard`..`beard3`, what never rests); the bell sleeves Tripo hung a forearm's length below the wrists are taken up to a
full sleeve's hem (`_gathered`: hanging at his sides they stood through his hips). Two morphs are his change of phase's (`MORPHS`):
`withered`, the flesh gone from the face, the hands and the frame within the tunic, and `bristle`, the hair and the beard standing out.
A plantigrade biped (biped.py) carried bent (CARRY); his left is +x, he faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import biped
import drape
import tripo

ID = 'charles_le_sorcier'
PLAN = 'jointed'
HEIGHT, RADIUS = 1.89, 0.42  # data/bodies.ts: robed, scale 2.1
GROWN = 1.84  # his cap's crown, standing as made: the clay body's (1.837 m), so its clips still fit
DX = -0.004  # how far Tripo's rig and body stood to his right of the middle, taken off
TRIS = (14000, 6800, 3000)  # a horror's budget, its headroom used (docs/CREATURE_MODELS.md, Triangles: about 14,000, 2026-12-05)
PAGE = 1024  # a horror's page (docs/CREATURE_MODELS.md, Textures: 1024 px from 2026-12-05)
OWN_MATTER = True  # its page's own colour is what the game tones it from (2026-12-24)
SKINS = ['base']  # (no eldritch variant in his row)
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0)}
DENSITY = {'head': 1.7, 'jaw': 1.5, 'handL': 1.4, 'handR': 1.4, 'f1L': 1.3, 'f1R': 1.3, 'f2L': 1.3, 'f2R': 1.3, 'thL': 1.2, 'thR': 1.2}

J = {  # the kit's joints (the left side's and the middle's), read from Tripo's rig on the body (tripo.Body.frame), centred, metres
    'hips': (0.0, 0.981, -0.01), 'spine': (0.0, 1.082, 0.004), 'chest': (0.0, 1.218, 0.011), 'neck': (0.0, 1.52, 0.004),
    'head': (0.0, 1.65, 0.04), 'crown': (0.0, 1.84, 0.054), 'clav': (0.043, 1.455, 0.018), 'shoulder': (0.19, 1.441, -0.061),
    'elbow': (0.395, 1.269, -0.047), 'wrist': (0.609, 1.183, 0.087), 'knuckle': (0.688, 1.146, 0.136),
    'f1': ((0.682, 1.159, 0.165), (0.743, 1.072, 0.219)), 'f2': ((0.695, 1.134, 0.108), (0.712, 1.035, 0.14)),
    'th': ((0.616, 1.157, 0.131), (0.657, 1.075, 0.214)), 'palm': (-0.538, -0.816, 0.211),
    'thigh': (0.093, 0.967, -0.004), 'knee': (0.111, 0.55, -0.025), 'ankle': (0.147, 0.047, -0.047), 'heel': -0.098,
    'ball': (0.198, 0.032, 0.068), 'toe': (0.198, 0.019, 0.167),
    # by hand (Tripo's rig has none): the hinge before the ears, the chin in the beard under the mouth
    'jaw': (0.0, 1.63, 0.07), 'chin': (0.0, 1.548, 0.14),
}

# the tunic's skirts, measured on the body: each row a height and its half breadths across and along, from the hips to the hem above
# the shoes; closed all round (drape.py), on eight columns of two bones from the hips that the thighs push (biped.Rig) and the game's
# cloth hangs (DRAPE)
ROWS = [(0.95, 0.198, 0.131), (0.7, 0.212, 0.15), (0.45, 0.233, 0.177), (0.25, 0.251, 0.192), (0.17, 0.26, 0.201)]
ROBE_Z = -0.035  # the middle of the skirts, from before to behind
TOP, HEM = 0.95, 0.168  # where the skirts leave the hips, and the hem, the shoes below it
TAILS = drape.tails(ROWS, ROBE_Z, TOP, 0.17)
PUSHES = drape.pushes()
_LEGS = ('hips', 'thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR')

# the beard: a chain of three bones down the breast from under the chin to its end at his waist, the hair's own (CHAINS)
BEARD = ((0.0, 1.42, 0.14), (0.0, 1.23, 0.15), (0.0, 1.04, 0.14), (0.0, 0.86, 0.14))
BEARDS = ('beard', 'beard2', 'beard3')
_FRONT = ((0.84, 0.094), (0.9, 0.09), (1.0, 0.083), (1.1, 0.071), (1.2, 0.062), (1.23, 0.1), (1.44, 0.104), (1.48, 0.07), (1.52, 0.045))  # the
# tunic's front under the beard (a height, how far ahead): measured on the body a hand to each side of the beard


# the fingers (the author, 2026-12-19: "add bones to each finger"): each of three bones on Tripo's own joints and weights, the left
# hand's (knuckle, middle joint, last joint, tip); the kit's three digits (biped.DIGITS) stay in the skeleton, holding nothing
FINGERS = {
    'tb': ((0.616, 1.157, 0.131), (0.619, 1.141, 0.163), (0.637, 1.112, 0.183), (0.657, 1.075, 0.214)),
    'ix': ((0.674, 1.163, 0.175), (0.705, 1.142, 0.204), (0.725, 1.109, 0.222), (0.74, 1.064, 0.234)),
    'md': ((0.69, 1.156, 0.155), (0.72, 1.143, 0.177), (0.734, 1.11, 0.192), (0.747, 1.08, 0.203)),
    'rg': ((0.695, 1.138, 0.12), (0.723, 1.106, 0.138), (0.72, 1.068, 0.142), (0.712, 1.032, 0.159)),
    'pk': ((0.694, 1.13, 0.096), (0.717, 1.099, 0.109), (0.715, 1.068, 0.113), (0.712, 1.038, 0.121)),
}
_TRIPO = {'tb': 'Thumb', 'ix': 'Index', 'md': 'Mid', 'rg': 'Ring', 'pk': 'Pinky'}
SLEEVES = ('sleeveL', 'sleeveR')  # each bell sleeve's hanging cloth on a bone of its own under the forearm, swung by the game (CHAINS)
SLEEVE_HANG = 0.035, 0.085  # a point this far under its forearm's line begins to be the sleeve's, and this far is all its


def fingers(s):
    """The `s` hand's finger bones, each finger from its knuckle out."""
    return [f'{f}{k}{s}' for f in FINGERS for k in '123']


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def bearded(p):
    """How much of each point is the beard's (0..1): what stands before the tunic's front down the breast, from under the chin to its
    end; nought at the tunic's own cloth, so the beard's foot stays on it."""
    front = np.interp(p[:, 1], [q[0] for q in _FRONT], [q[1] for q in _FRONT])
    return (_smooth(front + 0.008, front + 0.03, p[:, 2]) * _smooth(0.15, 0.12, np.abs(p[:, 0])) * _smooth(0.83, 0.86, p[:, 1])
            * _smooth(1.5, 1.4, p[:, 1]))


def _skirts(names, body, w):
    """The tunic's skirts off the legs Tripo bound them to and onto the garment's columns (drape.made's rule: each point the two columns
    either side of it by its angle, the upper bones above the fold and the lower below it), eased in from the hips and at the hem; the
    shoes stay. Then the beard off the trunk and onto its chain, each point the two bones its height lies between."""
    p = body.P
    a = np.degrees(np.arctan2(p[:, 0], p[:, 2] - ROBE_Z)) % 360.0
    r = np.hypot(p[:, 0], p[:, 2] - ROBE_Z)
    ys = np.clip(p[:, 1], ROWS[-1][0], ROWS[0][0])
    ax = np.interp(ys, [q[0] for q in ROWS][::-1], [q[1] for q in ROWS][::-1])
    az = np.interp(ys, [q[0] for q in ROWS][::-1], [q[2] for q in ROWS][::-1])
    t = np.radians(a)
    rr = np.hypot(ax * np.sin(t), az * np.cos(t))
    legs = w[:, [names.index(n) for n in _LEGS]].sum(1)
    beard = bearded(p)
    cloth = (r > 0.45 * rr) & (r < 1.5 * rr) & (p[:, 1] > HEM - 0.01) & (p[:, 1] < TOP) & (legs > 0.6)
    share = cloth * _smooth(TOP, TOP - 0.07, p[:, 1]) * (1.0 - beard)
    fold = TAILS[0][1][1] + (TAILS[0][2][1] - TAILS[0][1][1]) * biped.FOLD
    low = _smooth(fold + 0.05, fold - 0.05, p[:, 1])
    j, k = (a // 45.0).astype(int) % 8, (a % 45.0) / 45.0
    out = w * (1.0 - share)[:, None]
    for col, by in ((j, 1.0 - k), ((j + 1) % 8, k)):
        for tail, part in (('', 1.0 - low), ('2', low)):
            idx = np.array([names.index(f'tail{drape.NAMES[c]}{tail}') for c in range(8)])[col]
            np.add.at(out, (np.arange(len(p)), idx), share * by * part)
    out *= (1.0 - beard)[:, None]
    for i, name in enumerate(BEARDS):  # (each bone holds from the middle of the one above to the middle of the one below)
        top = _smooth(BEARD[i][1] - 0.05, BEARD[i][1] + 0.05, p[:, 1]) if i else np.zeros(len(p))
        end = _smooth(BEARD[i + 1][1] - 0.05, BEARD[i + 1][1] + 0.05, p[:, 1]) if i < 2 else np.ones(len(p))
        out[:, names.index(name)] += beard * (end - top)
    return out / out.sum(1, keepdims=True)


def _under(body, s):
    """How far each point lies under the `s` arm's line, square to it in the body's plane (metres), how far along it (0 the shoulder,
    1 the wrist), and that way down."""
    m = 1.0 if s == 'L' else -1.0
    sh, wr = (np.array([m * J[k][0], J[k][1], J[k][2]]) for k in ('shoulder', 'wrist'))
    d = wr - sh
    t = (body.P - sh) @ d / (d @ d)
    down = np.cross(d, [0.0, 0.0, 1.0]) * m
    down /= np.linalg.norm(down)
    return (body.P - (sh + np.outer(np.clip(t, 0.0, 1.25), d))) @ down, t, down


def _fingered(names, body, w):
    """Each finger's three bones given what Tripo's own three hold (the kit's digits, which had them together, left with nothing); and
    the cloth that hangs under each forearm given to its sleeve's bone, eased in from the arm."""
    out = w.copy()
    for s in 'LR':
        for d in biped.DIGITS:
            out[:, names.index(d + s)] = 0.0
        for f, theirs in _TRIPO.items():
            for k in '123':
                out[:, names.index(f'{f}{k}{s}')] = (body.SW * (body.SI == body.names.index(f'{s}_{theirs}{k}'))).sum(1)
        low, t, _ = _under(body, s)
        arm = [names.index(n + s) for n in ('arm', 'fore')]
        give = out[:, arm] * (_smooth(*SLEEVE_HANG, low) * _smooth(0.45, 0.6, t))[:, None]
        out[:, arm] -= give
        out[:, names.index('sleeve' + s)] += give.sum(1)
    return out / out.sum(1, keepdims=True)


def _shares(body):
    """The lower lip and the chin under the mouth (the mouth's line at 1.58 m), and the beard's root below them, go to the jaw, eased
    at their edges."""
    p = body.P
    s = _smooth
    jaw = s(0.1, 0.125, p[:, 2]) * s(1.584, 1.572, p[:, 1]) * s(1.49, 1.53, p[:, 1]) * s(0.055, 0.03, np.abs(p[:, 0]))
    return [('head', 'jaw', jaw), ('neck', 'jaw', jaw)]


SLEEVE = 0.07, 0.3  # how far a sleeve may hang below its forearm as made, and the share kept of what hung lower

_BODY = []


def made():
    """The body as Tripo made it, grown to his cap's crown and centred (read once), its bell sleeves taken up."""
    if not _BODY:
        b = tripo.Body(ID, GROWN)
        for a in (b.P, b.head, b.tail):
            a[:, 0] -= DX
        _gathered(b)
        _BODY.append(b)
    return _BODY[0]


def _gathered(b):
    """Tripo's bell sleeves hang up to 0.29 m under the forearms; with his arms hanging at his sides they stood through his hips and
    thighs. So each is taken up: what of the arm's cloth lies further below the arm's line than SLEEVE[0] keeps SLEEVE[1] of the rest
    (0.14 m under the wrist at most: a long full sleeve, "voluminous", still widening to its hem), drawn up along the line's own
    normal so the cuff stays about the wrist."""
    p = b.P
    for s, m in (('L', 1.0), ('R', -1.0)):
        sh, el, wr = (np.array([m * J[k][0], J[k][1], J[k][2]]) for k in ('shoulder', 'elbow', 'wrist'))
        arm = b.owned(*(f'{s}_{n}' for n in ('Upperarm', 'UpperarmTwist01', 'UpperarmTwist02', 'Forearm', 'ForearmTwist01', 'ForearmTwist02',
                                             'ElbowShareBone')))
        q = p[arm]
        d = wr - sh  # (the arm's line as made, from the shoulder past the wrist: the bell hangs square under it)
        t = np.clip((q - sh) @ d / (d @ d), 0.0, 1.25)
        foot = sh + np.outer(t, d)
        down = np.cross(d, [0.0, 0.0, 1.0]) * m
        down /= np.linalg.norm(down)  # under the arm, square to it, in the body's plane
        low = (q - foot) @ down
        over = np.maximum(low - SLEEVE[0], 0.0) * _smooth(0.15, 0.4, t)
        p[arm] = q - np.outer(over * (1.0 - SLEEVE[1]), down)


class Sorcerer(tripo.Fitted):
    """His skeleton, its skin the body's own (tripo.Fitted), the jaw's share given by hand, the tunic's skirts on their columns and the
    beard on its chain."""

    @property
    def body(self):
        return made()

    def shares(self, body):
        return _shares(body)

    def dense(self):
        if getattr(self, '_w', None) is None:
            super().dense()
            self._w = _fingered(self.names, self.body, _skirts(self.names, self.body, self._w))
        return self._w


def _own(sk):
    """The skirts, each kin to both thighs (the tunic hangs about them: where the legs stride inside it, it is pushed, not pierced);
    the beard's chain, hung from the chest it lies on and kin to all it lies against."""
    biped.long_skirts(sk, TAILS)  # (each two bones, folding at the knee: docs/CREATURE_MODELS.md, Motion)
    for i, name in enumerate(BEARDS):
        sk.bone(name, 'chest' if i == 0 else BEARDS[i - 1], BEARD[i], BEARD[i + 1], kin=('chest', 'spine', 'hips', 'neck', 'head', 'jaw', 'clavL', 'clavR'))
    for s in 'LR':
        for f, pts in FINGERS.items():  # each finger a chain of three from the hand
            for k in range(3):
                sk.bone(f'{f}{k + 1}{s}', 'hand' + s if k == 0 else f'{f}{k}{s}', biped.side(pts[k], s), biped.side(pts[k + 1], s))
        el, wr = (np.array(biped.side(J[k], s)) for k in ('elbow', 'wrist'))
        top = el + (wr - el) * 0.55 + [0.0, -0.04, 0.0]
        sk.bone('sleeve' + s, 'fore' + s, top, top + [0.0, -0.13, 0.0], kin=('arm' + s, 'hand' + s))


def skeleton():
    sk = biped.skeleton(J, extra=_own)
    sk.__class__ = Sorcerer
    return sk


def body():
    """The mesh build.py collapses: the download's, its texture seams welded (tripo.py)."""
    return made().welded()


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as his parts' capsules); but the legs, whose body
    went to the tunic's skirts, are a lean man's legs within it (what keeps the cloth out, modelDrape.ts), and the feet plain shoes."""
    sk = skeleton()
    c = tripo.clay(sk, made(), skip=drape.BONES + ('thighL', 'thighR', 'shinL', 'shinR', 'footL', 'footR', 'toeL', 'toeR'))
    for s, x in (('L', 1.0), ('R', -1.0)):
        hip, knee, ankle, ball, toe = (np.array([x * J[k][0], J[k][1], J[k][2]]) for k in ('thigh', 'knee', 'ankle', 'ball', 'toe'))
        c.cone('thigh' + s, hip, knee, 0.075, 0.055)
        c.cone('shin' + s, knee, ankle, 0.05, 0.04)
        c.cone('foot' + s, ankle, ball, 0.045, 0.04)
        c.cone('toe' + s, ball, toe, 0.035, 0.03)
    return c


def spare(sk, points, owner):
    """What the collapse keeps more of (mesh_ops.decimate): the face under the cap, and the long fingers."""
    names = np.array(sk.names)[owner]
    face = np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.09) & (points[:, 1] > 1.54) & (points[:, 1] < 1.75) & (np.abs(points[:, 0]) < 0.08)
    return 0.2 * (face | np.isin(names, fingers('L') + fingers('R')))


def mx(p):
    return (-p[0], p[1], p[2])


_EYE = (0.04, 1.664, 0.133)  # the sockets, measured on the body's page (Tripo's eye bones stand 4 cm above them)
_PALM = np.array(J['wrist']) + (np.array(J['knuckle']) - np.array(J['wrist'])) * 0.5 + np.array(J['palm']) * 0.02
ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', _EYE),
    'eyeR': ('head', mx(_EYE)),
    'muzzle': ('head', (0.0, 1.61, 0.184)),  # the face's foremost point, the nose
    'mouth': ('jaw', (0.0, 1.576, 0.15)),
    'brow': ('head', (0.0, 1.7, 0.166)),
    'palmL': ('handL', tuple(_PALM)),
    'palmR': ('handR', mx(_PALM)),
    'phial': ('handR', mx(_PALM + np.array(J['palm']) * 0.03)),  # what the right hand holds: where a phial leaves it
    'heelL': ('footL', (J['ankle'][0], 0.0, J['heel'])),
    'heelR': ('footR', mx((J['ankle'][0], 0.0, J['heel']))),
    'ballL': ('footL', (J['ball'][0], 0.0, J['ball'][2])),
    'ballR': ('footR', mx((J['ball'][0], 0.0, J['ball'][2]))),
    'footL': ('footL', (J['ankle'][0] + 0.004, 0.0, 0.03)),
    'footR': ('footR', mx((J['ankle'][0] + 0.004, 0.0, 0.03))),
}

KIND = 'horror'  # (check.py's budget: a horror's, 8,000 to 20,000 triangles; his page is 1024 px)
STRIKES = {'charles_splash': ('phial',), 'charles_poison': ('palmL', 'palmR')}  # what delivers each blow (check.py)
LOOSES = {'charles_vial': 'phial', 'charles_vials': 'phial'}  # where his phials leave his hand, on the frame the simulation looses them
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger', 'evade': 'run'}  # (a step aside plays the gaits, modelPlayer.ts)

PARTS = {
    'hips': ['hips'],
    'tunic': list(drape.BONES),
    'chest': ['spine', 'chest', 'clavL', 'clavR'],
    'head': ['neck', 'head'],
    'jaw': ['jaw'],
    'beard': list(BEARDS),
    'armL': ['armL'], 'armR': ['armR'],
    'foreL': ['foreL'], 'foreR': ['foreR'],
    'handL': ['handL', 'thL', 'f1L', 'f2L', *fingers('L')], 'handR': ['handR', 'thR', 'f1R', 'f2R', *fingers('R')],
    'sleeveL': ['sleeveL'], 'sleeveR': ['sleeveR'],
    'thighL': ['thighL'], 'thighR': ['thighR'],
    'shinL': ['shinL'], 'shinR': ['shinR'],
    'footL': ['footL', 'toeL'], 'footR': ['footR', 'toeR'],
}
CLOTH = ('tunic', 'beard', 'sleeveL', 'sleeveR')  # what a limb may press up to CLOTH_DEPTH (selfhit.py): the tunic's skirts, pushed by the striding legs, and the beard a hand passes

SEVER = {}  # (a horror whose death burns him, data/bossDeaths: no blade parts him)

CHAINS = [  # what never rests: the beard, swung down the breast (the tunic is hung as cloth: DRAPE)
    {'bones': list(BEARDS), 'stiff': 60.0, 'damp': 7.0, 'weight': 0.6, 'sway': [0.5, 0.21]},
    {'bones': ['sleeveL'], 'stiff': 46.0, 'damp': 6.0, 'weight': 0.8, 'sway': [0.6, 0.17]},  # the bell sleeves, swung under the forearms
    {'bones': ['sleeveR'], 'stiff': 46.0, 'damp': 6.0, 'weight': 0.8, 'sway': [0.6, 0.19]},
]
DRAPE = drape.record(ROWS, ROBE_Z, stiff=40.0, weight=1.0, sway=(1.0, 0.2))  # the long skirts of the tunic, heavy


def _on(bones, w, names):
    return (np.isin(bones, names) * np.asarray(w, float)).sum(1)


def _withered(p, n, bones, w):
    """The `withered` morph, his change of phase's: the elixir failing in him, the flesh goes. The cheeks and the temples sink to the
    skull and the eyes' caves deepen; the hands and the wrists draw to bone; and the frame within the tunic falls away, the cloth
    hanging emptier from the shoulders' bones to the hips ("lean to the proportions of a skeleton ... almost lost within the voluminous
    folds"). The hair, the beard and the cap keep their size; the skirts and the shoes are as they were."""
    out = np.zeros_like(p)
    x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]
    s = _smooth
    face = _on(bones, w, ['head', 'jaw']) * s(0.085, 0.105, z) * s(1.745, 1.725, y) * s(1.545, 1.56, y)
    cheek = face * s(0.014, 0.04, x) * s(0.085, 0.06, x) * s(1.555, 1.6, y) * s(1.675, 1.63, y)
    temple = face * s(0.045, 0.06, x) * s(1.675, 1.695, y)
    out -= n * (0.013 * cheek + 0.006 * temple)[:, None]
    for sx in (1.0, -1.0):  # the caves of the eyes, deeper
        d = np.linalg.norm((p - [sx * _EYE[0], _EYE[1], _EYE[2]]) * [1.0, 1.3, 0.6], axis=1)
        out[:, 2] -= 0.01 * face * s(0.024, 0.008, d)
    hand = _on(bones, w, ['handL', 'handR', *fingers('L'), *fingers('R')])
    out -= n * (0.0035 * hand)[:, None]
    trunk = _on(bones, w, ['spine', 'chest', 'clavL', 'clavR', 'hips', 'armL', 'armR']) * (1.0 - bearded(p))
    hang = s(0.98, 1.12, y) * s(1.5, 1.4, y) * s(-0.12, -0.06, z)  # (not the hood behind his shoulders, nor the hair on it)
    out[:, 0] -= np.sign(p[:, 0]) * 0.03 * trunk * hang * s(0.05, 0.14, x)
    out[:, 2] -= np.sign(z - ROBE_Z) * 0.012 * trunk * hang * s(0.16, 0.1, x)
    return out


def _bristle(p, n, bones, w):
    """The `bristle` morph: the black hair and the beard standing out from him as he hisses. The beard spreads wide and forward from
    its middle, more toward its end; the hair lifts out from the skull and the neck, each lock its own way (by its bearing round him)."""
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    s = _smooth
    out = np.zeros_like(p)
    beard = bearded(p)
    lock = 0.75 + 0.25 * np.sin(38.0 * x + 2.0) * np.sin(9.0 * y)
    out[:, 0] += x * 0.5 * beard * lock * s(1.48, 1.05, y)
    out[:, 2] += 0.035 * beard * lock * s(1.48, 1.2, y)
    out[:, 1] += 0.03 * beard * s(1.3, 0.9, y)  # (and its end drawn up as it spreads)
    head = _on(bones, w, ['head', 'neck', 'chest', 'clavL', 'clavR'])
    hair = head * s(1.75, 1.71, y) * s(1.22, 1.32, y) * np.maximum(s(0.04, -0.02, z), s(0.075, 0.095, np.abs(x))) * s(0.18, 0.15, np.abs(x)) * s(-0.15, -0.11, z)
    hair *= (1.0 - beard)
    a = np.arctan2(x, z - 0.0)
    r = np.maximum(np.hypot(x, z), 1e-6)
    lift = 0.03 * hair * (0.7 + 0.3 * np.sin(7.0 * a + 1.3)) * s(1.72, 1.6, y)
    out[:, 0] += x / r * lift
    out[:, 2] += z / r * lift
    return out


MORPHS = {'withered': _withered, 'bristle': _bristle}
STAGES = {'phase': (0, 1), 'death': (1, 1), 'charles_curse': (1, 1), 'charles_vials': (1, 1)}  # the act that changes him, begun as his first phase carries him and ended as his second, and what only his second phase plays (data/entities/named.ts: the volley of vials and the curse come at half; he dies in it): src/data/modelStages.ts
STAGE = [0]  # the phase whose carried pose `base` makes: 1 while his second phase's clips are made (charles_le_sorcier_clips.staged)
WITHERED = {'morph_withered': 1.0, 'morph_bristle': 0.3}  # his second phase: withered, the hair still half risen
FOLLOW = [  # follow-through (motion.py): the neck a little behind the chest's turn, the head behind the neck
    (('chest', 'neck', 'head'), 3, 0.5),
]

CARRY = {'hips': (0.0, -0.02, 0.01), 'hips_rot': (4.0, 0.0, 0.0), 'spine': (6.0, 0.0, 0.0), 'chest': (12.0, 0.0, 0.0), 'neck': (6.0, 0.0, 0.0),
         'head': (-16.0, 0.0, 0.0), 'jaw': (0.0, 0.0, 0.0), 'clavL': (0.0, 0.0, 3.0), 'clavR': (0.0, 0.0, 3.0)}  # how he is carried: "strangely
# bent", the back bowed and the head thrust forward and lifted to look out from under the high brow

_RIGS = {}


def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J, PUSHES)
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


HANG = {'L': (0.11, -0.5, 0.08), 'R': (-0.11, -0.5, 0.08)}  # each wrist from its shoulder: the long arms hang a little before him


def base(sk, mod=None, hang=True, stage=None):
    """The carried pose: bent, the feet a little apart, the long hands hanging before his thighs, the fingers crooked like claws; in
    his second phase withered (`WITHERED`), carried as before."""
    from keykit import Channels
    k = STAGE[0] if stage is None else stage
    b = rig(sk).rest()
    for name, v in WITHERED.items():
        b[name] = np.array([v if k else 0.0])
    b['elbowL'], b['elbowR'] = (0.8, 0.0, -0.6), (-0.8, 0.0, -0.6)
    b['wristL'], b['wristR'] = (8.0, 0.0, 0.0), (8.0, 0.0, 0.0)
    b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (38.0,), (40.0,), (16.0,), (16.0,)
    for s in 'LR':  # each finger's own closing over the hand's (index, middle, ring, little; degrees) and the fingers fanned apart
        b['fingers' + s], b['spread' + s] = np.zeros(4), np.zeros(1)
    b['footL'], b['footR'] = np.array([0.13, J['ankle'][1], -0.04]), np.array([-0.13, J['ankle'][1], -0.05])
    b['kneeL'], b['kneeR'] = (0.15, 0.0, 1.0), (-0.15, 0.0, 1.0)
    b['footL_rot'], b['footR_rot'] = (0.0, -6.0, 0.0), (0.0, 7.0, 0.0)
    carried = Channels(b)
    for name, v in CARRY.items():
        carried.add(name, v)
    for s in 'LR':
        b['hand' + s] = rig(sk).shoulder(sk, carried, s) + HANG[s]
        if hang:
            b['hang' + s] = np.array(HANG[s])
    return b


CLOSE = {'ix': 0.92, 'md': 1.0, 'rg': 1.04, 'pk': 1.08}  # how much of the hand's closing each finger takes: the little finger leads
JOINT = (0.5, 0.55, 0.3)  # and each of its joints, from the knuckle out
FAN = {'ix': -1.0, 'md': -0.3, 'rg': 0.4, 'pk': 1.0}  # how the fingers part as the hand is spread
_HINGES = {}


def _hinges(sk):
    """Each finger bone's hinge (across the finger and the way the palm faces, as the kit's digits close) and each knuckle's fan (about
    the palm's own way, signed so that a spread hand's fingers part from its middle)."""
    if id(sk) not in _HINGES:
        out = {}
        for s in 'LR':
            palm = np.array(biped.side(J['palm'], s))
            palm /= np.linalg.norm(palm)
            mid = np.mean([biped.side(FINGERS[f][0], s) for f in CLOSE], 0)
            for f, pts in FINGERS.items():
                for k in range(3):
                    along = np.array(biped.side(pts[k + 1], s)) - biped.side(pts[k], s)
                    axis = np.cross(along / np.linalg.norm(along), palm)
                    out[f'{f}{k + 1}{s}'] = axis / np.linalg.norm(axis)
                along = np.array(biped.side(pts[3], s)) - biped.side(pts[0], s)
                out[f'{f}{s}'] = palm * (1.0 if np.cross(palm, along) @ (np.array(biped.side(pts[0], s)) - mid) > 0 else -1.0)
        _HINGES[id(sk)] = out
    return _HINGES[id(sk)]


def _fingers(sk, ch, rot):
    """Every finger closed joint by joint: the hand's `curl` shared out (CLOSE, JOINT) with each finger's own `fingers<side>` over it,
    the knuckles fanned by `spread<side>`, the thumb's three joints by `thumb<side>`."""
    from rig import qmul, quat
    h = _hinges(sk)
    for s in 'LR':
        curl, thumb = float(ch.v('curl' + s, (0.0,))[0]), float(ch.v('thumb' + s, (0.0,))[0])
        own, fan = np.asarray(ch.v('fingers' + s, np.zeros(4)), float), float(np.asarray(ch.v('spread' + s, (0.0,)), float)[0])
        for i, f in enumerate(CLOSE):
            close = curl * CLOSE[f] + own[i]
            for k in range(3):
                q = quat(h[f'{f}{k + 1}{s}'], close * JOINT[k])
                rot[f'{f}{k + 1}{s}'] = qmul(quat(h[f + s], fan * FAN[f]), q) if k == 0 else q
        for k, share in enumerate((0.6, 0.5, 0.4)):
            rot[f'tb{k + 1}{s}'] = quat(h[f'tb{k + 1}{s}'], thumb * share)


def solve(sk, ch):
    """The body by its rig, then the fingers joint by joint."""
    rot, pos, said = rig(sk).solve(sk, ch, CARRY)
    _fingers(sk, ch, rot)
    return rot, pos, said


def poses(sk):
    import sys
    return biped.extremes(sys.modules[__name__], sk)


def clips(sk):
    import sys
    import charles_le_sorcier_clips
    return charles_le_sorcier_clips.clips(sk, sys.modules[__name__])
