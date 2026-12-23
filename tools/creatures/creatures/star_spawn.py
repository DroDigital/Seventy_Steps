"""
The star-spawn (`public/creatures/models/star_spawn.s7m`; At the Mountains of Madness: "a land race of beings shaped like octopi and
probably corresponding to the fabulous pre-human spawn of Cthulhu"): its skeleton, the solver of its pose and what the game reads of its
body. Sheet: docs/creature_models/star_spawn.md (its Reference synthesis: an octopus on land, its weight on two great arms, the head low
and the mantle a hump, a curtain of feelers, a trailing coil, two large eyes that hold still).

Its body and its arm were generated with Tripo AI (the sheet has the tasks) and brought unrigged; star_spawn_flesh.py joins them into one
skin and star_spawn_body.py weights it. The skeleton is the module's own: the knot of flesh the arms grow from (`body`), the head carried
low before it, the mantle behind in three bones, the two openings of the siphon, eyes that turn and lids that shut, a beak, ten feelers of
three bones, and eight arms (star_spawn_arms.py): ten bones to each great arm in front, eight to a side arm, seven to each of the four
behind. It has no skeleton of its own to bend at: an arm is posed as one curve of its own length. Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import star_spawn_arms as arms
import star_spawn_body as made_by
import star_spawn_flesh as flesh
import star_spawn_morphs
import star_spawn_uv
import tripo
from rig import Skeleton, between, euler, qinv, qmul, qrot, quat

ID = 'star_spawn'
PLAN = 'soft'
KIND = 'standard'
HEIGHT, RADIUS = 4.18, 1.144  # data/bodies.ts (the sheet's H / R)
OVER = 0.0
TRIS = (6200, 2800, 1400)  # a standard body's 5,000 raised for its eight arms and ten feelers (docs/DECISIONS.md, Phase 17a)
EXTRA_TRIS = made_by.PIECES
PAGE = 256
OWN_MATTER = True  # its page's own colour measured into the meta: the grey-green of its hide
SKINS = ['base']
VIEW = (6.6, (0.0, 1.7, 0.4))
DENSITY = {'eyeL': 2.6, 'eyeR': 2.6, 'lidL': 1.3, 'lidR': 1.3, 'head': 1.35}
WAYS = {'unwrap': 'own'}  # each arm one strip, the body in a few large pieces (star_spawn_uv.py)
RINGS = {arms.FRONT: (9, 3.0), arms.SIDE: (6, 2.6), arms.HIND: (6, 2.6), arms.TAIL: (6, 2.6)}  # points to a ring of an arm, and rings to a bone

LINKS = [f'feel{i}_{k}' for i in range(made_by.FEELERS) for k in range(made_by.LINKS)]
ARM_BONES = [b for a in arms.NAMES for b in arms.bones(a)]
TRUNK = ['body', 'head', 'mantle0', 'mantle1', 'mantle2']


class _Shaped:
    """The skin as tripo.clay reads one: its points."""

    @property
    def P(self):
        return flesh.shaped()[0]


SHAPED = _Shaped()


class Soft(tripo.Fitted):
    """Its skeleton, weighted by place (star_spawn_body.weights)."""

    def dense(self):
        if getattr(self, '_w', None) is None:
            self._w = made_by.weights(self.names, SHAPED.P)
        return self._w

    def weights(self, points, clay=None, sigma=None, limit=4):
        w = made_by.weights(self.names, np.asarray(points, float).reshape(-1, 3))
        order = np.argsort(-w, 1)[:, :limit]
        top = np.take_along_axis(w, order, 1)
        top[top < 0.02] = 0.0
        top /= np.maximum(top.sum(1, keepdims=True), 1e-9)
        return order.astype(np.uint8), top, w.argmax(1)

    def __reduce__(self):  # (the self-hit workers read a plain skeleton: hitpool.py)
        return (Skeleton, (), {k: v for k, v in self.__dict__.items() if k != '_w'})


def skeleton() -> Skeleton:
    sk = Skeleton()
    m = made_by.MANTLE
    sk.bone('root', None, (0, 0, 0))
    sk.bone('body', 'root', made_by.KNOT, (0.0, 1.85, 0.10))
    sk.bone('head', 'body', *made_by.HEAD)
    for k in range(3):
        sk.bone(f'mantle{k}', 'body' if k == 0 else f'mantle{k - 1}', m[k], m[k + 1], kin=('head',))
    for s in 'LR':
        c = flesh.eye(s)
        sk.bone('eye' + s, 'head', tuple(c), tuple(c + flesh.BALL * made_by.looks(s)))
        sk.bone('lid' + s, 'head', tuple(c), tuple(c + flesh.BALL * made_by.looks(s)), kin=('eye' + s,))
        q = np.array(made_by.SIPHON[s])
        sk.bone('siphon' + s, 'body', tuple(q), tuple(q + [0.12 if s == 'L' else -0.12, 0.0, 0.03]), kin=('head', 'mantle0', 'mantle1'))
    for w in 'UL':
        sk.bone('beak' + w, 'body', made_by.BEAK[w][0], made_by.BEAK[w][2], kin=('head',))
    for a in arms.NAMES:
        j = arms.rest(a)
        for i, b in enumerate(arms.bones(a)):
            sk.bone(b, 'body' if i == 0 else arms.bones(a)[i - 1], tuple(j[i]), tuple(j[i + 1]), kin=('head', 'mantle0', 'mantle1') if i < 3 else ())
    for i in range(made_by.FEELERS):
        j = made_by.feeler_line(i)
        for k in range(made_by.LINKS):
            sk.bone(f'feel{i}_{k}', 'body' if k == 0 else f'feel{i}_{k - 1}', tuple(j[k]), tuple(j[k + 1]))
    sk.__class__ = Soft
    return sk


def body():
    """The mesh build.py collapses: the one skin."""
    return flesh.shaped()


def extras(sk, p, t):
    """What is made by hand: the eyes, their lids, the beak and the feelers, the same in every level of detail."""
    return made_by.pieces()


def unwrap(points, tris):
    return star_spawn_uv.unwrap(points, tris)


def clay():
    """A capsule about what each bone holds: the body's fitted to its skin, an arm's and a feeler's of their girth there."""
    sk = skeleton()
    c = tripo.clay(sk, SHAPED, skip=tuple(ARM_BONES + LINKS + ['root', 'eyeL', 'eyeR', 'lidL', 'lidR', 'beakU', 'beakL', 'siphonL', 'siphonR']))
    for a in arms.NAMES:
        j, n = arms.rest(a), arms.kind(a)['n']
        for i, b in enumerate(arms.bones(a)):
            c.cone(b, j[i], j[i + 1], float(arms.girth(a, i / n)), float(arms.girth(a, (i + 1) / n)))
    for i in range(made_by.FEELERS):
        j, r = made_by.feeler_line(i), made_by.feeler(i)[2]
        for k in range(made_by.LINKS):
            c.cone(f'feel{i}_{k}', j[k], j[k + 1], r * (1 - 0.27 * k), r * (1 - 0.27 * (k + 1)))
    for s in 'LR':
        c.cone('eye' + s, flesh.eye(s), flesh.eye(s) + 0.01 * made_by.looks(s), flesh.BALL, flesh.BALL)
    return c


def few(target):
    """Its triangles, laid by its own hand (hose_mesh.py): even rings on the arms, the body collapsed, more kept of the lids and the brow about them."""
    import hose_mesh
    return hose_mesh.few(flesh.limbs(), flesh.shaped(), flesh.off_body, lambda a: RINGS[a[:-1]], target,
                         lambda p: 0.3 * (np.min([np.linalg.norm(p - flesh.eye(s), axis=1) for s in 'LR'], 0) < 0.34))


ANCHORS = {  # a named point on a bone, in the rest pose
    **{k: v for k, v in arms.anchors().items()},
    'brow': ('head', tuple(flesh.grown((0.0125, 0.80, 0.245)))),
    'crown': ('head', tuple(flesh.grown((0.0125, 0.995, 0.02)))),
    'beak': ('beakU', made_by.BEAK['U'][2]),
    'mantle': ('mantle1', tuple(flesh.grown((0.0125, 0.985, -0.14)))),  # the top of the bag: what the fall comes down on
    'bag': ('mantle2', tuple(flesh.grown((0.0125, 0.72, -0.385)))),
    'eyeL': ('eyeL', tuple(flesh.eye('L'))), 'eyeR': ('eyeR', tuple(flesh.eye('R'))),
}
_REACH = lambda *names: tuple(f'{a}_{p}' for a in names for p in ('mid', 'far', 'tip'))  # noqa: E731
STRIKES = {  # what each blow strikes with, inside the game's hit sphere on every frame it is open (check.py)
    'spawn_lash': _REACH('armR'),
    'spawn_fall': ('brow', 'crown', 'mantle'),
    'spawn_seize': _REACH('armR', 'armL'),
    'spawn_coil': _REACH('hindL', 'sideL', 'armL', 'armR', 'sideR', 'hindR'),
    'spawn_coil_2': _REACH('hindR', 'sideR', 'armR', 'armL', 'sideL', 'hindL', 'tailL'),
}
LOOSES = {}
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger'}
PARTS = {
    'body': ['root', 'body', 'siphonL', 'siphonR'],
    'head': ['head', 'lidL', 'lidR'],
    'eyes': ['eyeL', 'eyeR'],
    'mantle': ['mantle0', 'mantle1', 'mantle2'],
    'beak': ['beakU', 'beakL'],
    **{a: arms.bones(a) for a in arms.NAMES},
    'feelers': LINKS,
}
SOFT_PARTS = tuple(arms.NAMES) + ('mantle', 'head', 'body')
LOOSE_PARTS = ('feelers',)  # (thin feelers whose passing into each other cannot be seen in play: the author, 2026-12-20)
MORPHS, SHADES = star_spawn_morphs.MORPHS, star_spawn_morphs.SHADES
SCALES = ['mantle0', 'mantle1', 'mantle2', 'siphonL', 'siphonR']
SEVER = {'armR': 'kill', 'armL': 'kill', 'sideL': 'kill'}
CHAINS = [  # what is never still, the game's own springs: the bag slung behind the head, and the outer links of the feelers
    {'bones': ['mantle1', 'mantle2'], 'stiff': 75.0, 'damp': 6.5, 'weight': 0.0, 'sway': [0.0, 0.0]},
    *[{'bones': [f'feel{i}_{k}' for k in range(1, made_by.LINKS)], 'stiff': 20.0 + 2.5 * (i % 4), 'damp': 3.2, 'weight': 0.3, 'sway': [1.3, 0.5 + 0.06 * i]}
      for i in range(made_by.FEELERS)],
]
FOLLOW = []  # (the bag's lag is keyed, blow by blow: star_spawn_blows.py)
FOLLOW_SKIP = ()

DROP = 0.62  # metres the body is let down on its arms from how it was made


def base(sk=None):
    """The pose it is carried in: let down on its arms and leant a little forward, the mantle a hump behind the brow."""
    ch = {'body': (0.0, -DROP, 0.0), 'body_rot': (9.0, 0.0, 0.0), 'head_rot': (0.0, 0.0, 0.0), 'gaze': (0.0, 0.0, 0.0), 'lids': (12.0, 12.0), 'gape': (0.0,),
          'gazeL': (0.0, 0.0), 'gazeR': (0.0, 0.0), 'feel': (0.0, 0.0)}
    for k in range(3):
        ch[f'mantle{k}_rot'] = (0.0, 0.0, 0.0)
    for i in range(made_by.FEELERS):  # (no two hang alike)
        ch[f'feel{i}'] = (6.0 + 9.0 * np.cos(2.4 * i), 9.0 * np.sin(1.7 * i + 0.6))
    ch.update(arms.base())
    return ch


HANG = (0.45, 0.80, 0.92)  # how far each link of a feeler hangs plumb, whatever the body does
SOCKET = 34.0  # degrees an eye turns in its lids at most


def solve(sk, ch):
    """One frame's channels to each bone's turn and offset. The arms are hung from where the body has come to (star_spawn_arms.solve); the
    eyes hold their way and stay level while everything about them moves; the feelers hang."""
    from keykit import Channels
    ch = Channels(ch)
    one = lambda n, v=0.0: float(np.asarray(ch.get(n, v), float).ravel()[0])  # noqa: E731
    e = lambda n: euler(*ch.v(n))  # noqa: E731
    rot, pos = {}, {}
    body_q = e('body_rot')
    pos['body'] = ch.v('body')
    rot['body'] = body_q
    head_q = e('head_rot')
    rot['head'] = head_q
    for k in range(3):
        rot[f'mantle{k}'] = e(f'mantle{k}_rot')
    turned = qmul(body_q, head_q)
    gaze = ch.v('gaze')
    lids = np.asarray(ch.get('lids', (0.0, 0.0)), float)
    for i, s in enumerate('LR'):
        out, up = made_by.LOOK[s]
        mine = gaze[:2] + ch.v('gaze' + s, (0.0, 0.0))[:2]
        yaw, pitch = np.radians(out + mine[1]), np.radians(up + mine[0])
        want = np.array([np.sin(yaw) * np.cos(pitch), np.sin(pitch), np.cos(yaw) * np.cos(pitch)])
        rest = made_by.looks(s)
        here = qrot(turned, rest)
        c = float(np.clip(here @ want, -1.0, 1.0))
        if np.degrees(np.arccos(c)) > SOCKET:  # (as far as its lids let it)
            t = SOCKET / np.degrees(np.arccos(c))
            want = here * (np.sin((1 - t) * np.arccos(c)) / np.sin(np.arccos(c))) + want * (np.sin(t * np.arccos(c)) / np.sin(np.arccos(c)))
        level = lambda f: _axes(f)  # noqa: E731
        from rig import qnorm
        world = _turn(level(rest), level(want / np.linalg.norm(want)))
        rot['eye' + s] = qnorm(qmul(qinv(turned), world))
        hinge = np.cross([0.0, 1.0, 0.0], rest)
        rot['lid' + s] = quat(hinge / np.linalg.norm(hinge), float(lids[i]))
        pos['eye' + s] = pos['lid' + s] = one('morph_sag') * star_spawn_morphs.eye_falls(s)  # (they go down with the head as the bag empties)
    gape = one('gape')
    rot['beakU'], rot['beakL'] = euler(-0.45 * gape, 0.0, 0.0), euler(0.55 * gape, 0.0, 0.0)
    knot = np.array(made_by.KNOT)
    body_p = knot + pos['body']
    turns, said = arms.solve(sk, ch, body_q, body_p)
    rot.update(turns)
    _feelers(rot, ch, body_q, body_p)
    return rot, pos, said


def _axes(f):
    """The frame of an eye that looks along `f` and is kept level: across, up, ahead."""
    r = np.cross([0.0, 1.0, 0.0], f)
    r = r / max(float(np.linalg.norm(r)), 1e-6)
    return np.stack([r, np.cross(f, r), f], 1)


def _turn(a, b):
    """The turn that brings the frame `a` onto the frame `b` (columns)."""
    m = b @ a.T
    w = np.sqrt(max(0.0, 1.0 + m[0, 0] + m[1, 1] + m[2, 2])) / 2.0
    if w > 1e-3:
        return np.array([(m[2, 1] - m[1, 2]) / (4 * w), (m[0, 2] - m[2, 0]) / (4 * w), (m[1, 0] - m[0, 1]) / (4 * w), w])
    return between(a[:, 2], b[:, 2])


def _feelers(rot, ch, body_q, body_p):
    """The feelers: each link between the way the body holds it and plumb, stirred by `feel` (ahead, aside, degrees a link) and by its own
    `feel<i>`, and lying along the ground where it meets it."""
    both = ch.v('feel', (0.0, 0.0))
    ahead = qrot(body_q, np.array([0.0, 0.0, 1.0]))
    over = min(1.0, max(0.0, (float(np.degrees(np.arcsin(np.clip(-ahead[1], -1.0, 1.0)))) - 28.0) / 40.0))  # (0 upright, 1 tipped on its face)
    for i in range(made_by.FEELERS):
        line, r = made_by.feeler_line(i), made_by.feeler(i)[2]
        step = float(np.linalg.norm(line[1] - line[0]))
        d0 = (line[1] - line[0]) / step
        stir = both + ch.v(f'feel{i}', (0.0, 0.0))
        up, bend, ways = body_q, np.zeros(2), []
        plumb = arms.unit([(1.0 if line[0][0] > 0 else -1.0) * (0.20 + 0.25 * abs(line[0][0])), -1.0, 0.08])  # (hung a little apart, so that no two lie on each other)
        for k in range(made_by.LINKS):
            held = qrot(up, d0)
            d = held + (plumb - held) * HANG[k]
            d /= max(float(np.linalg.norm(d)), 1e-6)
            bend = bend + stir
            a = np.radians(bend)
            d = qrot(euler(-np.degrees(a[0]), 0.0, np.degrees(a[1])), d)
            ways.append(d)
            up = qmul(between(held, d), up)
        root = body_p + qrot(body_q, line[0] - np.array(made_by.KNOT))
        lean = np.array([(1.0 if line[0][0] > 0 else -1.0) * (0.55 + abs(line[0][0])), 0.0, 0.25 - 1.1 * over])  # (outward, or back under a body tipped over it)
        up = body_q
        for k, d in enumerate(arms.hung(ways, root, step, 0.02 + r * (0.9 - 0.27 * np.arange(1, made_by.LINKS + 1)), lean)):
            q = qmul(between(qrot(up, d0), d), up)
            rot[f'feel{i}_{k}'] = qmul(qinv(up), q)
            up = q


def clips(sk):
    import star_spawn_clips
    return star_spawn_clips.clips(sk, base(sk))
