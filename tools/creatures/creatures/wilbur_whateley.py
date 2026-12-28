"""
Wilbur Whateley ("The Dunwich Horror", 1929): his skeleton and what the game reads of his body. The sheet is
docs/creature_models/wilbur_whateley.md, its table docs/CREATURE_REVIEWS.md §27 (decided 2026-12-08, Phase 11). The tale's: "this dark and
goatish gargoyle"; "The bent, goatish giant"; "stooping at each doorway"; "Whateley's gorilla-like lope"; "his firm and precociously shaped
nose united with the expression of his large, dark, almost Latin eyes"; "thick lips, large-pored, yellowish skin, coarse crinkly hair, and
oddly elongated ears"; "complete and tightly buttoned attire"; and, at his death, "almost nine feet tall". Nothing of the tale's
sneering at country people goes into him.

His body was generated with Tripo AI from the sheet's prompt (the sheet has it and the task ids) and rigged by Tripo on its biped rig (the
author's rule for bipeds): tripo_body.py brings the rigged download to build/wilbur_whateley/body.npz, and tripo.py reads it. `J` is
Tripo's joints read into the biped kit's frame (tripo.Body.frame), but his neck and head where Tripo's rig has them, a little to his
left (his head as made leans so); the skin Tripo's weights; the jaw, which Tripo's rig has not, is added by hand. He is made bent and
crouched, as he is carried: the stoop is the body's own. His coat is opened in wilbur_whateley_coat (the cut, the panels on hinge bones
`coatL` and `coatR`, the skirts hung as cloth on the drape's columns, the `burst` morph and the under-skin the open coat shows); the
score of feelers and the trunk are wilbur_whateley_feelers, dressed in a Tripo tentacle (wilbur_whateley_tentacles); his saurian legs
and the eyes on his hips are wilbur_whateley_beast (rework 1, 2026-12-19); the legs and the tentacles join the body before its collapse
(wilbur_whateley_pieces), and all of it is put away in his first phase by the `stowed` morph (the trousers drawn in under the fur in his
second by `bare`); the book he carries is wilbur_whateley_book. Clips for his second phase are named `<clip>@1` (src/data/modelStages.ts).
His left is +x, he faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import biped
import drape
import tripo

import wilbur_whateley_beast as beast
import wilbur_whateley_book as book
import wilbur_whateley_coat as coat
import wilbur_whateley_feelers as feelers
import wilbur_whateley_pieces as pieces

ID = 'wilbur_whateley'
PLAN = 'jointed'
HEIGHT, RADIUS = 3.04, 0.64  # data/bodies.ts: giant, scale 3.2
GROWN = 2.75  # his crown as made, in his stoop: "almost nine feet tall" (the sheet: about 2.75 m in his bend)
TRIS = (20000, 9000, 4000)  # a horror's budget (docs/CREATURE_MODELS.md, Triangles): its most, for the score of feelers, the legs and the trunk (rework 1)
PAGE = 1024  # a horror's page
OWN_MATTER = True  # his page's own colour measured into the meta (build.py), as the other Tripo bodies'
SKINS = ['base']  # (no eldritch variant in his row)
SEAMS = {'chest': (0, 0, -1), 'hips': (0, 0, -1), 'armL': (-0.9, -0.42, 0), 'armR': (0.9, -0.42, 0), 'foreL': (-0.9, -0.42, 0), 'foreR': (0.9, -0.42, 0),
         'thighL': (-1, 0, 0), 'thighR': (1, 0, 0), 'shinL': (-1, 0, 0), 'shinR': (1, 0, 0),
         'head': (0, 0.3, -1),  # (the head opened at the back: the jaw's hole and the neck's make it a tube)
         'feelers': (0, 0, -1), 'trunk': (0, 0, 1)}  # (each tentacle down the side toward him: rework 1)
DENSITY = {'head': 1.5, 'jaw': 1.5, 'handL': 1.2, 'handR': 1.2, 'f1L': 1.15, 'f1R': 1.15, 'f2L': 1.15, 'f2R': 1.15, 'thL': 1.1, 'thR': 1.1}
VIEW = (4.0, (0.0, 1.4, 0.0))

J = {  # the kit's joints (the left side's and the middle's), read from Tripo's rig on the body (tripo.Body.frame), metres
    'hips': (0.0, 1.518, -0.46), 'spine': (0.0, 1.638, -0.424), 'chest': (0.0, 1.832, -0.36),
    'neck': (0.07, 2.326, 0.274), 'head': (0.081, 2.412, 0.435), 'crown': (0.081, 2.75, 0.465),  # (as Tripo's rig has them: his head a little to his left)
    'clav': (0.107, 2.293, 0.081), 'shoulder': (0.457, 2.234, 0.043), 'elbow': (0.902, 2.009, -0.242), 'wrist': (1.115, 1.532, 0.097),
    'knuckle': (1.234, 1.275, 0.204), 'f1': ((1.204, 1.286, 0.272), (1.113, 0.962, 0.246)), 'f2': ((1.265, 1.264, 0.136), (1.194, 0.966, 0.081)),
    'th': ((1.065, 1.449, 0.186), (0.938, 1.186, 0.313)), 'palm': (-0.822, -0.475, -0.313),
    'thigh': (0.274, 1.413, -0.269), 'knee': (0.478, 0.886, 0.124), 'ankle': (0.51, 0.279, -0.252), 'heel': -0.433,
    'ball': (0.714, 0.107, 0.054), 'toe': (0.714, 0.064, 0.315),
    # by hand (Tripo's rig has no jaw): the hinge under his long ears, the chin under his thick lips (chinless: it hardly stands out)
    'jaw': (0.081, 2.37, 0.48), 'chin': (0.081, 2.17, 0.62),
}

# the coat's skirts, measured on the body: each row a height and its half breadths across and along, from his waist to the hem at
# mid-thigh in his crouch (its front laid over his forward thighs); hung on the drape's eight columns folding halfway
ROWS = [(1.55, 0.50, 0.40), (1.40, 0.55, 0.41), (1.25, 0.59, 0.46), (1.06, 0.68, 0.72)]  # (the hem row deep enough before him that the front skirts hang outside his forward thighs)
ROBE_Z = -0.30  # the middle of the skirts, from before to behind
TOP, HEM = 1.55, 1.06  # where the skirts leave his waist, and the hem
TAILS = drape.tails(ROWS, ROBE_Z, TOP, HEM)
_LEGS = ('hips', 'thighL', 'thighR', 'shinL', 'shinR')
_REST_SWING = float(np.degrees(np.arctan2(J['knee'][2] - J['thigh'][2], J['thigh'][1] - J['knee'][1])))  # his thighs forward at rest, in his crouch
# how the thighs push each column (biped.Rig): drape.py's, but before him only past the forward swing his crouch has at rest (the coat
# was made lying over his thighs as they rest)
PUSHES = {k: (way, follow, slack + (_REST_SWING if way == 'front' else 0.0)) for k, (way, follow, slack) in drape.pushes().items()}
HINGE_OPEN = 78.0  # degrees each panel is flung wide about its hinge in his second phase


def _smooth(lo, hi, v):
    t = np.clip((np.asarray(v, float) - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _jaw_share(body):
    """The lower lip, the small chin and the beard under it (below the line of the mouth, y 2.262, down to the beard's end) go to the jaw."""
    p = body.P
    s = _smooth
    share = s(0.5, 0.54, p[:, 2]) * s(2.268, 2.256, p[:, 1]) * s(2.04, 2.09, p[:, 1]) * s(0.16, 0.12, np.abs(p[:, 0] - J['jaw'][0]))
    return [('head', 'jaw', share), ('neck', 'jaw', share)]


_BODY = []


def made():
    """The body as Tripo made it, grown to his crown, his face made goatish (`_goatish`) (read once)."""
    if not _BODY:
        body = tripo.Body(ID, GROWN)
        _goatish(body)
        _BODY.append(body)
    return _BODY[0]


EARS = (0.2, (2.30, 2.34, 2.56, 2.60), (0.36, 0.40, 0.53, 0.57))  # (2026-12-13) how far out from his face's middle an ear begins, and its
# height and depth (rising whole from the first to the second, falling from the third to the fourth): the ear itself, not the hair above it
CHIN = (2.25, 2.15, 0.5, 0.62, 0.08)  # the chin drawn in: from the mouth's line down, its front, and how far back at most


def _box(v, edges):
    a, b, c, d = edges
    return np.clip((v - a) / (b - a), 0.0, 1.0) * np.clip((d - v) / (d - c), 0.0, 1.0)


def _goatish(body):
    """His face made goatish, as the tale has it again and again ("the goatish, chinless face", "his goatish features"; "oddly
    elongated ears"): Tripo made a gaunt man's head. Each ear drawn out to its side, drooping a little and laid back as a goat's (the
    further out, the further), and the chin drawn back under the thick lips (2026-12-13: at the game's distance he read as an ape)."""
    p = body.P
    dom = np.array(body.names)[body.SI[np.arange(len(p)), np.argmax(body.SW, 1)]]
    dx = p[:, 0] - J['head'][0]
    out = (dom == 'Head') * np.clip(np.abs(dx) - EARS[0], 0.0, None) * _box(p[:, 1], EARS[1]) * _box(p[:, 2], EARS[2])
    p[:, 0] += np.sign(dx) * 1.3 * out
    p[:, 1] -= 0.45 * out
    p[:, 2] -= 0.4 * out
    lo, hi = CHIN[0], CHIN[1]
    chin = (dom == 'Head') * np.clip((lo - p[:, 1]) / (lo - hi), 0.0, 1.0) * np.clip((p[:, 2] - CHIN[2]) / (CHIN[3] - CHIN[2]), 0.0, 1.0)
    p[:, 2] -= CHIN[4] * chin


def _coat_points(body):
    dom = np.array(body.names)[body.SI[np.arange(len(body.P)), np.argmax(body.SW, 1)]]
    return np.isin(dom, coat.COAT_BONES)


class Wilbur(tripo.Fitted):
    """His skeleton, its skin the body's own (tripo.Fitted): the jaw's share by hand, the coat's skirts on the drape's columns and its
    upper front on the panels' hinge bones; and each point near the coat's cut given to its own side of it (its side's panel, its side's
    columns), though the body's points it takes its weights from lie either side. A point of a leg or a tentacle takes its own piece's
    weights (wilbur_whateley_pieces), told by the mesh's faces where build.py gives them (`MESHED`)."""

    MESHED = True

    @property
    def body(self):
        return made()

    def shares(self, body):
        return _jaw_share(body)

    def dense(self):
        if getattr(self, '_w', None) is None:
            super().dense()
            w = coat.skirts(self.names, self.body, self._w, ROWS, ROBE_Z, TOP, HEM, TAILS, _LEGS, TAILS[0][1][1] + (TAILS[0][2][1] - TAILS[0][1][1]) * biped.FOLD)
            self._w = coat.panels(self.names, self.body.P, w, _coat_points(self.body))
        return self._w

    def body_weights(self, points):
        """The body's weights at each point (N, bones), as the body Tripo made has them about it."""
        w = self.dense()[self._near.query(points, k=3)[1]].mean(1)
        left = points[:, 0] >= 0.0
        for a, b in (('coatL', 'coatR'), *((f'tailFL{k}', f'tailFR{k}') for k in ('', '2'))):
            ia, ib = self.names.index(a), self.names.index(b)
            s = w[:, ia] + w[:, ib]
            if a == 'coatL':
                w[:, ia], w[:, ib] = s * left, s * ~left
            else:  # (a skirt's front flap is on its own side's columns: near the cut, never the other's)
                front = np.abs(coat.angle(points)) < 40.0
                w[:, ia] = np.where(front, s * left, w[:, ia])
                w[:, ib] = np.where(front, s * ~left, w[:, ib])
        return w

    @staticmethod
    def top(w, limit=4):
        """Each point's `limit` bones, their shares (the least dropped) and its bone of most."""
        order = np.argsort(-w, 1)[:, :limit]
        top = np.take_along_axis(w, order, 1)
        top[top < 0.02] = 0.0
        top /= top.sum(1, keepdims=True)
        return order.astype(np.uint8), top, w.argmax(1)

    def weights(self, points, clay=None, sigma=None, limit=4, faces=None):
        points = np.asarray(points, float).reshape(-1, 3)
        group = pieces.groups(self, points, faces)
        w = self.body_weights(points)
        on = group >= 0
        if on.any():
            w[on] = pieces.weights(self, points[on], group[on])
        return self.top(w, limit)


def _own(sk):
    """The skirts (biped.long_skirts), each column kin to both thighs; the coat's panels on their hinges, kin to the arm they are flung
    back against; the book, kin to the arm it is tucked under and the hand that holds it; and the feelers and the trunk."""
    biped.long_skirts(sk, TAILS)
    for s, x in (('L', 1.0), ('R', -1.0)):
        a, b = (np.array(h) * [x, 1.0, 1.0] for h in coat.HINGE)
        sk.bone('coat' + s, 'chest', a, b, kin=('clav' + s, 'arm' + s, 'spine', 'hips'))
    sk.bone('book', 'chest', book.head(), book.tail(), kin=('clavL', 'armL', 'foreL', 'handL', 'f1L', 'f2L', 'thL'))
    feelers.add(sk)


def skeleton():
    sk = biped.skeleton(J, extra=_own)
    sk.__class__ = Wilbur
    return sk


_SK = []


def _sk():
    """One skeleton for what this module makes of itself (the pieces, the morphs)."""
    if not _SK:
        _SK.append(skeleton())
    return _SK[0]


VOXEL = 0.006  # (metres) the voxel his body is made again on before the collapse (`_closed`)


def _closed(P, T):
    """The body made again on a fine grid of voxels (Blender's remesh), only its one great piece kept: Tripo made his crinkly hair, his
    beard and his ears with loops fused through them (the mesh's genus 22, 16 of them in the head), and a chart with a handle never lies
    flat (the unwrap cut his head into two thousand slivers); at 6 mm the shape is kept far finer than his 14,000 triangles keep it."""
    from mesh_close import largest_closed
    return largest_closed(P, T, VOXEL)


def body():
    """The mesh build.py collapses: the download's, made again on voxels so it has no handles (`_closed`), and the coat parted front
    and back (wilbur_whateley_coat.cut); then his saurian legs and every feeler and the trunk (wilbur_whateley_pieces), so each level
    of detail collapses them with him."""
    P, T = coat.cut(made(), *_closed(*made().welded()))
    p, t = pieces.mesh(_sk(), len(P))
    return np.concatenate([P, p]), np.concatenate([np.asarray(T, int), t])


def clay():
    """No clay: a capsule about what each bone holds of the body (build.py reads them as his parts' capsules), each forearm's ending
    8 cm short of the wrist so a blade at the wrist takes the hand. The legs, whose body Tripo bound the coat's skirts to, are his
    trousered legs within it (what keeps the cloth out, modelDrape.ts); the coat's panels are cloth, struck as his chest is; the book
    a capsule of its own; and about each feeler's and the trunk's bones, its girth there."""
    c = tripo.clay(skeleton(), made(), skip=drape.BONES + ('thighL', 'thighR', 'shinL', 'shinR', 'coatL', 'coatR', 'book') + tuple(feelers.ALL))
    for s, x in (('L', 1.0), ('R', -1.0)):
        hip, knee, ankle = (np.array([x * J[k][0], J[k][1], J[k][2]]) for k in ('thigh', 'knee', 'ankle'))
        c.cone('thigh' + s, hip, knee, 0.17, 0.18)  # (rework 1: the fur his second phase bares, its inner tenth: under the skirts it lies
        c.cone('shin' + s, knee, ankle, 0.16, 0.11)  # within them, wilbur_whateley_beast.fit, so the coat hangs as it did)
    for p in c.prims:
        if p.bone in ('foreL', 'foreR'):
            d = p.b - p.a
            p.b = p.b - d * (0.08 / np.linalg.norm(d))
    c.cone('book', book.head() + [0.0, 0.08, 0.0], book.tail() - [0.0, 0.08, 0.0], 0.14, 0.14)
    for bone, a, b, r in feelers.capsules():
        c.cone(bone, np.asarray(a, float), np.asarray(b, float), r, r)
    return c


EXTRA_TRIS = coat.UNDER_TRIS + beast.EYE_TRIS + book.TRIS  # of every level's: the under-skin, the hip eyes, the book


def extras(sk, body_p, body_t):
    return [coat.underskin(), beast.hip_eye('L'), beast.hip_eye('R'), book.piece()]


def spare(sk, points, owner):
    """What the collapse keeps more of: his face (the large dark eyes, the thick lips), and his long fingers; and a little of each
    feeler's red sucking mouth and the trunk's throat (each chain's last bone)."""
    names = np.array(sk.names)[owner]
    face = np.isin(names, ['head', 'jaw']) & (points[:, 2] > 0.3) & (points[:, 1] > 2.15) & (np.abs(points[:, 0] - J['head'][0]) < EARS[0])  # (not the
    # drawn-out ears, 2026-12-13: kept dense, their rims were slivers the page drew at 2.4 times its median density)
    mouths = np.isin(names, [feelers.bones(n)[-1] for n in feelers.EVERY])
    return 0.22 * (face | np.isin(names, ['f1L', 'f1R', 'f2L', 'f2R', 'thL', 'thR'])) + 0.15 * mouths


def mx(p):
    return (-p[0], p[1], p[2])


def _on(a, b, t):
    return np.asarray(a, float) + (np.asarray(b, float) - np.asarray(a, float)) * t


def _face(dx, y, z):
    """A point of his face `dx` to his left of its middle (his head as made sits 8 cm to his left)."""
    return (J['head'][0] + dx, y, z)


_PALM = tuple(_on(J['wrist'], J['knuckle'], 0.5) + np.array(J['palm']) * 0.04)
_CLAW = tuple(J['f1'][1])
_HEEL, _BALL = (J['ankle'][0], 0.0, J['heel']), (J['ball'][0], 0.0, J['ball'][2])


def _end(name):
    j = feelers.joints(name)
    return tuple(j[-1] + (j[-1] - j[-2]) / np.linalg.norm(j[-1] - j[-2]) * 0.01)


def _hip_eye(s):
    """A hip's rudimentary eye ("deep set in a kind of pinkish, ciliated orbit": wilbur_whateley_beast.hip_eye), its ball's front."""
    c, out = beast.eye_place(s)
    return tuple(c + out * (0.006 + beast.BALL))


ANCHORS = {  # a named point on a bone, in the rest pose
    'eyeL': ('head', _face(0.105, 2.44, 0.655)), 'eyeR': ('head', _face(-0.072, 2.445, 0.67)),  # "large, dark, almost Latin eyes"
    'muzzle': ('head', _face(0.0, 2.33, 0.73)),  # his firm nose's tip
    'mouth': ('jaw', _face(0.0, 2.255, 0.64)),
    'crown': ('head', J['crown']),
    'chest': ('chest', (0.0, 1.9, 0.27)),
    'palmL': ('handL', _PALM), 'palmR': ('handR', mx(_PALM)),
    'clawL': ('f1L', _CLAW), 'clawR': ('f1R', mx(_CLAW)),
    'heelL': ('footL', _HEEL), 'heelR': ('footR', mx(_HEEL)),
    'ballL': ('footL', _BALL), 'ballR': ('footR', mx(_BALL)),
    'footL': ('footL', (J['ankle'][0], 0.0, 0.0)), 'footR': ('footR', mx((J['ankle'][0], 0.0, 0.0))),
    'book': ('book', tuple(book.TUCKED)),
    'hipEyeL': ('hips', _hip_eye('L')), 'hipEyeR': ('hips', _hip_eye('R')),
    **{f'tip{k}': (feelers.bones(f'feeler{k}')[-1], _end(f'feeler{k}')) for k in range(feelers.FEELERS)},  # each feeler's red sucking mouth
    'throat': (feelers.bones('trunk')[-1], _end('trunk')),  # the trunk's end: "an undeveloped mouth or throat"
}

KIND = 'horror'
_TIPS = tuple(f'tip{k}' for k in range(feelers.FEELERS))
STRIKES = {  # what delivers each blow (check.py holds it inside the game's hit sphere on every active frame)
    'wilbur_hands': ('palmL', 'palmR', 'clawL', 'clawR'),
    'wilbur_feelers': _TIPS,
    'wilbur_feelers_2': _TIPS,
    'wilbur_draw_burst': _TIPS + ('throat',),
}
LOOSES = {'wilbur_words': 'book'}  # the two words fly from the open book in his hand
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}  # (his step aside is his own: `evade`, a bound clear of the carry)

PARTS = {
    'hips': ['hips'],
    'chest': ['spine', 'chest', 'clavL', 'clavR', 'coatL', 'coatR'],
    'head': ['neck', 'head'],
    'jaw': ['jaw'],
    'armL': ['armL'], 'armR': ['armR'],
    'foreL': ['foreL'], 'foreR': ['foreR'],
    'handL': ['handL', 'thL', 'f1L', 'f2L', 'book'], 'handR': ['handR', 'thR', 'f1R', 'f2R'],
    'thighL': ['thighL'], 'thighR': ['thighR'],
    'shinL': ['shinL'], 'shinR': ['shinR'],
    'footL': ['footL', 'toeL'], 'footR': ['footR', 'toeR'],
    'robe': list(drape.BONES),
    'feelers': [b for n in feelers.FEELS + feelers.LESS for b in feelers.bones(n)],
    'trunk': feelers.bones(feelers.TRUNK),
}
CLOTH = ('robe',)  # what a limb may press up to CLOTH_DEPTH (selfhit.py): the coat's skirts, pushed by the striding legs
SOFT_PARTS = ('feelers',)  # whose chains may press each other up to SOFT_DEPTH (selfhit.py): the feelers, laid and coiled together
CHAIN_APART = True  # (rework 1) the score of feelers and the trunk pushed out of each other and his body where a pose drives them deeper than at
# rest (chainapart.py): twenty bundled at his belly, before his furred knees
LOOSE_PARTS = ('feelers', 'trunk')  # the score of feelers and the trunk: where they pass into him or each other it is not seen (the author,
# 2026-12-19): said by the build, never a fault (build.py)
SELF_PUSH = True  # the hands and the feelers pushed out of his body after the solver, smoothed over each clip (selfpush.py)
TURN_STEPS = ('thighL', 'shinL', 'footL', 'toeL', 'thighR', 'shinR', 'footR', 'toeR')  # (2026-12-13) as a blow turns him on the spot, his legs shuffle round as
# his turn loop's (render/models/modelPlayer.ts): the game turns him in each blow's wind-up with his feet planted
SEVER = {'armL': 'kill', 'armR': 'kill', 'foreL': 'kill', 'foreR': 'kill', 'handR': 'kill'}
# (the machete's cut, data/bossDeathsWaking.ts: a blade's killing cut may take an arm; his left hand holds the book, which stays with him)
EYE_IN = 0.08  # how far into the hip a hip eye is drawn in his first phase


def _stowed(p, n, bone_names, w, faces=None):
    """His first phase: the feelers and the trunk put away under the buttoned coat (wilbur_whateley_feelers.stowed)."""
    return feelers.stowed(p, n, bone_names, w)


def _legs(p, n, bone_names, w, faces=None):
    """His first phase: the saurian legs drawn in within the trousers and the boots (wilbur_whateley_beast.stowed); let go apart from
    the feelers, so his phase's change swells them out on a beat of their own (rework 1)."""
    name = pieces.names(_sk(), pieces.groups(_sk(), p, faces))
    legs = np.where(name == 'legL', 'L', np.where(name == 'legR', 'R', ''))
    return beast.stowed(J, p, bone_names, w, legs, np.full(len(p), ''), {})


def _eyes(p, n, bone_names, w, faces=None):
    """His first phase: the hip eyes drawn back EYE_IN into the hips, opened last as he changes."""
    group = pieces.groups(_sk(), p, faces)
    eyes = np.where(group == pieces.EYES, np.where(p[:, 0] >= 0.0, 'L', 'R'), '')
    into = {s: beast.eye_place(s)[0] - beast.eye_place(s)[1] * EYE_IN for s in 'LR'}
    return beast.stowed(J, p, bone_names, w, np.full(len(p), ''), eyes, into)


def _bare(p, n, bone_names, w, faces=None):
    """His second phase: the trousers and the boots drawn in under the fur (wilbur_whateley_beast.bare), not the coat's skirts."""
    group = pieces.groups(_sk(), p, faces)
    cloth = (np.isin(bone_names, drape.BONES) * np.asarray(w)).sum(1) > 0.05
    return beast.bare(J, p, bone_names, w, group == pieces.BODY, cloth)


def _burst(p, n, bone_names, w, faces=None):
    return coat.burst(p, n, bone_names, w)


MORPHS = {'stowed': _stowed, 'legs': _legs, 'eyes': _eyes, 'burst': _burst, 'bare': _bare}  # what lies under the buttoned coat put away (the
# feelers, the legs, the hip eyes: each let go on its own beat as he changes); the coat burst open; the trousers drawn in under the fur
MORPH_FACES = True  # (each morph told the level's faces: wilbur_whateley_pieces.groups)
HIDES = {'stowed': (('feelers', 'trunk'), 'hips')}  # what `stowed` puts away is struck nowhere while it is (hurt_bake.mjs, selfhit.py)
STAGES = {name: (1, 1) for name in ('death', 'wilbur_feelers', 'wilbur_feelers_2', 'wilbur_bleat', 'wilbur_draw', 'wilbur_draw_burst')}
STAGES['phase'] = (0, 1)  # (the clips only his second phase plays, and the act that changes him: src/data/modelStages.ts)

CHAINS = [  # the feelers hang limp and stir, the trunk heavier and slower; the game's, so no change of clip breaks it (and little: what the
    # coat hides in his first phase lies on these bones, drawn deep into him)
    *[{'bones': feelers.bones(n), 'stiff': 55.0 + 2.0 * k, 'damp': 8.0, 'weight': 0.0, 'sway': [2.6, 0.018 + 0.002 * (k % 3)]} for k, n in enumerate(feelers.FEELS)],
    {'bones': feelers.bones(feelers.TRUNK), 'stiff': 70.0, 'damp': 10.0, 'weight': 0.0, 'sway': [1.8, 0.015]},
    *[{'bones': feelers.bones(n), 'stiff': 45.0 + 2.0 * (k % 4), 'damp': 7.0, 'weight': 0.0, 'sway': [2.9 + 0.1 * (k % 3), 0.02]} for k, n in enumerate(feelers.LESS)],
]  # (the lesser, slighter, a little looser: rework 1)
DRAPE = drape.record(ROWS, ROBE_Z, stiff=55.0, weight=1.0, sway=(0.9, 0.2), stretch=0.4)  # the long shabby coat's skirts, hung as cloth in the game
FOLLOW = [(('chest', 'neck', 'head'), 3, 0.35)]

CARRY = {'hips': (0.0, 0.11, 0.0), 'chest': (-6.0, 0.0, 0.0), 'neck': (-2.0, 0.0, 0.0), 'head': (-5.0, 0.0, 0.0)}  # bent as made, the head lifted to look ahead
# (2026-12-13: "the bent, goatish giant": his legs straighter and his back lifted out of the crouch he was made in, which read as an ape's)
HANG = {'L': (0.30, -1.0, 0.22), 'R': (-0.27, -1.0, 0.22)}  # each wrist from its shoulder: the long arms hanging down his sides, the hands by his thighs (turned out: `base`), clear of his wide legs (the left 3 cm wider in his first phase, 2026-12-13: the book it holds hung against his shin)
HANG_WIDE = {'L': (0.3, -0.98, 0.2), 'R': (-0.3, -0.98, 0.2)}  # (in his second phase: wider, outside the flung coat)
_RIGS = {}
STAGE = [0]  # the phase whose carried pose `base` makes: 1 while his second phase's clips are made (wilbur_whateley_clips.staged)


def rig(sk) -> biped.Rig:
    if id(sk) not in _RIGS:
        _RIGS[id(sk)] = biped.Rig(sk, J, PUSHES)
    return _RIGS[id(sk)]


def limbs(sk):
    return rig(sk).limbs


def feel_zero():
    out = {'feel': np.zeros(3), 'tail': np.zeros(3)}
    for n in feelers.NAMES:
        out['rope_' + n] = np.zeros(3)
        out['reach_' + n] = np.zeros(7)
        out['wave_' + n] = np.zeros(3)
    return out


def base(sk, mod=None, hang=True, stage=None):
    """The carried pose: bent and crouched as he was made, the long arms hanging before him, the gnarled fingers half closed; in his
    first phase the coat buttoned and the book in his left hand, in his second the coat flung wide, the book tucked under his arm, the
    feelers and the trunk hanging out."""
    from keykit import Channels
    k = STAGE[0] if stage is None else stage
    b = rig(sk).rest()
    b['elbowL'], b['elbowR'] = (0.7, -0.1, -0.7), (-0.7, -0.1, -0.7)
    b['wristL'], b['wristR'] = (6.0, 4.0, 40.0), (6.0, -4.0, -40.0)  # (the hands turned out, so the half-closed fingers hang outside his knees)
    b['curlL'], b['curlR'], b['thumbL'], b['thumbR'] = (26.0,), (26.0,), (10.0,), (10.0,)
    b['footL'], b['footR'] = np.array([0.49, J['ankle'][1], -0.24]), np.array([-0.49, J['ankle'][1], -0.24])
    b['kneeL'], b['kneeR'] = (0.3, 0.0, 1.0), (-0.3, 0.0, 1.0)
    b['footL_rot'], b['footR_rot'] = (0.0, 0.0, 0.0), (0.0, 0.0, 0.0)
    b.update(feel_zero())
    b['morph_stowed'] = np.array([1.0 if k == 0 else 0.0])
    b['morph_legs'] = np.array([1.0 if k == 0 else 0.0])
    b['morph_eyes'] = np.array([1.0 if k == 0 else 0.0])
    b['morph_burst'] = np.array([0.0 if k == 0 else 1.0])
    b['morph_bare'] = np.array([0.0 if k == 0 else 1.0])
    b['coat'] = np.array([0.0 if k == 0 else 1.0])
    b['book'] = np.array([1.0 if k == 0 else 0.0])
    carried = Channels(b)
    for name, v in CARRY.items():
        carried.add(name, v)
    hangs = HANG if k == 0 else HANG_WIDE
    for s in 'LR':
        b['hand' + s] = rig(sk).shoulder(sk, carried, s) + hangs[s]
        if hang:
            b['hang' + s] = np.array(hangs[s])
    return b


def _coat(sk, ch, rot):
    """Each panel turned about its hinge (the line of its bone) as far as `coat` says (0 buttoned, 1 flung wide)."""
    from rig import quat
    w = float(np.asarray(ch.v('coat', (0.0,))).ravel()[0])
    for s, sign in (('L', 1.0), ('R', -1.0)):
        i = sk.index('coat' + s)
        axis = sk.tail['coat' + s] - sk.head[i]
        rot['coat' + s] = quat(axis / np.linalg.norm(axis), sign * HINGE_OPEN * w)


def solve(sk, ch):
    ch = book.gripped(ch)
    rot, pos, said = rig(sk).solve(sk, ch, CARRY)
    _coat(sk, ch, rot)
    book.place(sk, ch, rot, pos)
    feelers.pose(sk, ch, rot, pos)
    return rot, pos, said


def poses(sk):
    import sys
    return biped.extremes(sys.modules[__name__], sk)


def clips(sk):
    import sys
    import wilbur_whateley_clips
    return wilbur_whateley_clips.clips(sk, sys.modules[__name__])
