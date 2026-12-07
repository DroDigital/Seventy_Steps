"""
The Horror at Martin's Beach ("The Horror at Martin's Beach", Sonia H. Greene and H. P. Lovecraft): its skeleton and what the game reads
of its body. The sheet is docs/creature_models/martins_beach_horror.md, its table docs/CREATURE_REVIEWS.md §14 (decided 2026-12-07,
Phase 9). The adult is never seen, "the unseen leviathan"; its body is its young's grown: "unmistakably a gilled fish in its major
affiliations; but with certain curious modifications, such as rudimentary forelegs and six-toed feet in place of pectorial fins";
"Its extraordinary mouth, its thick and scaly hide, and its single, deep-set eye". The body is Tripo AI's, changed by hand and weighted
here (martins_beach_horror_body.py); the skeleton is ours. Only its fore-part is seen, reared on its forelegs out of the flood, its
length going down under the floor behind it (its carriage, `base`), as Father Dagon comes up out of the floor and goes down into it.
It holds the rope's end in its mouth (the rope: a prop on its own bones, posed hanging from the mouth to the ground on every frame
unless a clip draws it taut, `solve`). Its left is +x, it faces +z; metres.
"""

from __future__ import annotations

import numpy as np

import tripo
from rig import Skeleton, between, euler, qinv, qmul, qrot

import martins_beach_horror_body as made_by

ID = 'martins_beach_horror'
PLAN = 'jointed'
HEIGHT, RADIUS = 5.140625, 1.75  # data/bodies.ts: serpent, scale 7 (its fore-part 3.5 m through, reared 5 m out of the water)
TRIS = (20000, 9000, 4000)  # a horror's most (docs/CREATURE_MODELS.md, Triangles), as Father Dagon's
EXTRA_TRIS = 240  # of the first level's: the rope's end, made by hand (extras)
PAGE = 1024
OWN_MATTER = True
SKINS = ['base']  # (no eldritch variant in its row)
VIEW = (9.0, (0.0, 2.4, 0.6))  # check.py's and build.py's pictures
RUN = (2.4, 3.4)  # m/s over which its heave becomes its surge: at its own speed (2) it heaves
SEAMS = {'trunk': (0, -1, 0), 'fore': (0, -1, 0), 'forelegL': (-1, 0, 0), 'forelegR': (1, 0, 0)}  # (each part's charts opened along that side: the trunk's and the fore-body's underneath)
DENSITY = {'head': 1.6, 'jaw': 1.5, 'spine1': 1.2, 'spine4': 0.75, 'spine5': 0.6, 'spine6': 0.55}

J = {  # its joints at rest (the left side's and the middle's), read on the body as made, moved back (martins_beach_horror_body.DZ)
    'pivot': (0.0, 2.7, 0.0),  # the shoulders: where the fore-body rears and the trunk goes down behind
    'head': (0.0, 2.75, 0.95), 'snout': (0.0, 2.2, 3.25),
    'jaw': (0.0, 2.0, 1.6), 'chin': (0.0, 0.9, 3.1),
    'gill': (1.02, 2.35, 1.6), 'gill_end': (1.12, 2.35, 0.8),  # the gill flap, from its fore edge back
    'shoulder': (1.2, 2.1, 0.2), 'elbow': (2.2, 1.7, -0.05), 'ankle': (2.55, 1.0, -0.3), 'toe': (2.8, 0.08, -0.15),
    'spine': [(0.0, 2.85, -1.0), (0.0, 3.1, -2.0), (0.0, 3.25, -3.0), (0.0, 3.4, -4.0), (0.0, 3.46, -5.2)],  # spine2's tail to spine6's
    'mouth': (0.0, 1.6, 2.95),  # between the jaws, behind the front teeth: where the rope's end is held
}
ROPE_AT = [(0.0, 1.45, 3.45), (0.0, 0.75, 3.75), (0.0, 0.08, 4.1), (0.0, 0.08, 4.75), (0.0, 0.08, 5.4), (0.0, 0.08, 6.05), (0.0, 0.08, 6.7)]


def mx(p):
    return (-p[0], p[1], p[2])


class Fish(tripo.Fitted):
    """Its skeleton, its skin the body's own as weighted here (martins_beach_horror_body.weights)."""

    def dense(self):
        if getattr(self, '_w', None) is None:
            from scipy.spatial import cKDTree
            self._w = made_by.weights(self.names, J)
            self._near = cKDTree(made_by.made().P)
        return self._w

    @property
    def body(self):
        return made_by.made()


def skeleton():
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    sk.bone('spine1', 'root', J['pivot'], J['head'])
    sk.bone('head', 'spine1', J['head'], J['snout'])
    sk.bone('jaw', 'head', J['jaw'], J['chin'])
    prev, at = 'root', J['pivot']
    for i, to in enumerate(J['spine']):
        sk.bone(f'spine{i + 2}', prev, at, to)
        prev, at = f'spine{i + 2}', to
    for s, f in (('L', lambda p: p), ('R', mx)):
        sk.bone('gill' + s, 'spine1', f(J['gill']), f(J['gill_end']))
        sk.bone('foreleg' + s, 'spine1', f(J['shoulder']), f(J['elbow']))
        sk.bone('shin' + s, 'foreleg' + s, f(J['elbow']), f(J['ankle']))
        sk.bone('foot' + s, 'shin' + s, f(J['ankle']), f(J['toe']))
    prev = 'head'
    for i in range(made_by.ROPE):
        sk.bone(f'rope{i + 1}', prev, J['mouth'] if i == 0 else ROPE_AT[i - 1], ROPE_AT[i])
        prev = f'rope{i + 1}'
    sk.tail['rope6'] = np.array(ROPE_AT[-1], float)
    sk.__class__ = Fish
    return sk


def body():
    return made_by.mesh()


def clay():
    """No clay: a capsule about what each bone holds of the body, and the rope's own."""
    sk = skeleton()
    c = tripo.clay(sk, made_by.made(), skip=tuple(f'rope{i}' for i in range(1, 7)))
    for i in range(1, 7):
        n = f'rope{i}'
        c.cone(n, sk.head[sk.index(n)], sk.tail[n], made_by.ROPE_R, made_by.ROPE_R)
    return c


def extras(sk, body_p, body_t):
    return [made_by.rope_mesh(sk)]


def spare(sk, points, owner):
    """What the collapse keeps more of: the head (the mouth's teeth, the socket and its eye) and the feet's toes."""
    names = np.array(sk.names)[owner]
    return 0.2 * np.isin(names, ['head', 'jaw', 'footL', 'footR']) - 0.1 * np.isin(names, ['spine5', 'spine6'])


ANCHORS = {  # a named point on a bone, in the rest pose
    'eye': ('head', tuple(made_by.EYE + made_by.BROW_N * 0.1)),  # the single eye's front, deep in its socket
    'brow': ('head', (0.0, 3.25, 2.1)),
    'crown': ('spine1', (0.0, 4.6, 0.3)),  # the top of the fore-body
    'muzzle': ('head', J['snout']),
    'mouth': ('head', J['mouth']),
    'chin': ('jaw', J['chin']),
    'gillL': ('gillL', (1.12, 2.35, 1.2)), 'gillR': ('gillR', mx((1.12, 2.35, 1.2))),
    'footL': ('footL', (2.75, 0.05, -0.15)), 'footR': ('footR', mx((2.75, 0.05, -0.15))),
    'hump': ('spine2', (0.0, 4.5, -0.6)),
    'rope_mid': ('rope3', ROPE_AT[3]),
    'rope_end': ('rope6', ROPE_AT[-1]),
}

KIND = 'horror'
STRIKES = {  # what delivers each blow (check.py)
    'martin_rope': ('rope_end', 'rope_mid'),  # the rope snapped taut from its mouth
    'martin_sweep': ('muzzle', 'chin', 'mouth', 'eye'),  # its head and fore-body swung round
    'martin_spray': ('mouth', 'muzzle', 'chin'),  # the squall driven before its mouth
    'martin_undertow_burst': ('mouth', 'chin', 'footL', 'footR', 'hump'),  # it heaves back up out of the flood
}
LOOSES = {}  # its squall, its wave and its pull are the simulation's
BORROWS = {'guardBreak': 'stagger', 'parried': 'stagger', 'evade': 'run'}

PARTS = {
    'head': ['head'], 'jaw': ['jaw'], 'fore': ['spine1'],
    'trunk': ['root', 'spine2', 'spine3', 'spine4', 'spine5', 'spine6'],
    'gillL': ['gillL'], 'gillR': ['gillR'],
    'forelegL': ['forelegL', 'shinL'], 'forelegR': ['forelegR', 'shinR'],
    'footL': ['footL'], 'footR': ['footR'],
    'rope': [f'rope{i}' for i in range(1, 7)],
}
SEVER = {}
CHAINS = []
FOLLOW = [(('spine1', 'head'), 4, 0.45)]  # follow-through (motion.py): so long a head comes behind the fore-body's turn

CARRY = {}  # (its carriage is `base`'s: reared, the trunk down under the floor)
PIVOT = np.array([0.0, 0.3, -0.25])  # what it rears about: under the shoulders, by its feet


def about(deg_x, deg_y=0.0, at=PIVOT):
    """The root turned `deg_x` (forward + is nose down) and `deg_y` (to its left) about `at`: its rotation and the offset that keeps
    `at` where it was."""
    q = euler(deg_x, deg_y, 0.0)
    return (deg_x, deg_y, 0.0), tuple(np.asarray(at, float) - qrot(q, np.asarray(at, float)))


REAR = -24.0  # reared: the fore-part up on its forelegs
DOWN = (-14.0, -22.0, -22.0, -12.0, -6.0)  # each of the trunk's bones behind the shoulders bent on down into the floor


def base(sk, mod=None, hang=True):
    """The carried pose: reared on its forelegs, the trunk curving down under the floor behind them, the head level and the jaw hung."""
    r, at = about(REAR)
    b = {'root': r, 'root_at': at, 'spine1': (4.0, 0.0, 0.0), 'head': (14.0, 0.0, 0.0), 'jaw': (6.0, 0.0, 0.0)}
    for i, d in enumerate(DOWN):
        b[f'spine{i + 2}'] = (d, 0.0, 0.0)
    for s, k in (('L', 1.0), ('R', -1.0)):
        b['foreleg' + s] = (-REAR - 4.0, 0.0, 0.0)  # (the feet set flat again under the reared body)
        b['shin' + s] = (6.0, 0.0, 0.0)
        b['foot' + s] = (-6.0, 0.0, 0.0)
        b['gill' + s] = (0.0, 0.0, 0.0)
    b['rope'] = (0.0, 0.0, 0.0, 0.0)  # (taut share, then the point it is drawn to)
    return {k: np.asarray(v, float) for k, v in b.items()}


def solve(sk, ch):
    """Each bone's turn from its channel (degrees), the root's place from `root_at`, and the rope hung or drawn (_rope)."""
    rot, pos = {}, {}
    for name in sk.names:
        if name.startswith('rope'):
            continue
        if name in ch:
            rot[name] = euler(*ch.v(name))
    if 'root_at' in ch:
        pos['root'] = np.asarray(ch.v('root_at'), float)
    _rope(sk, rot, pos, np.asarray(ch.v('rope', (0.0, 0.0, 0.0, 0.0)), float))
    return rot, pos, []


def _rope(sk, rot, pos, taut):
    """The rope's bones: from the mouth hung forward and down to the ground and laid along it ahead, or, by `taut[0]`, drawn straight
    at the point taut[1:]."""
    wq, wp = sk.world(rot, pos)
    h = sk.index('head')
    mouth = wp[h] + qrot(wq[h], np.asarray(J['mouth'], float) - sk.head[h])
    ahead = qrot(wq[0], np.array([0.0, 0.0, 1.0]))
    ahead = ahead * [1.0, 0.0, 1.0] / max(np.linalg.norm(ahead * [1.0, 0.0, 1.0]), 1e-6)
    names = [f'rope{i}' for i in range(1, 7)]
    lengths = [np.linalg.norm((sk.tail[n] if i == 5 else sk.head[sk.index(names[i + 1])]) - sk.head[sk.index(n)]) for i, n in enumerate(names)]
    out = mouth + ahead * 0.55 + [0.0, -0.25, 0.0]
    ground = np.array([out[0], min(0.08, out[1] - 0.3), out[2]]) + ahead * 0.25  # (a mouth under the flood: the rope hangs on down)
    path = [mouth, out, ground, ground + ahead * 20.0]
    hang = _along(path, np.cumsum([0.0] + lengths))
    s = float(np.clip(taut[0], 0.0, 1.0))
    if s > 0.0:
        d = taut[1:] - mouth
        d = d / max(np.linalg.norm(d), 1e-6)
        line = mouth + d * np.cumsum([0.0] + lengths)[:, None]
        hang = hang + (line - hang) * s
    parent_q = wq[h]
    for i, n in enumerate(names):
        b = sk.index(n)
        rest = (sk.tail[n] if i == 5 else sk.head[sk.index(names[i + 1])]) - sk.head[b]
        want = hang[i + 1] - hang[i]
        world = between(rest / np.linalg.norm(rest), want / max(np.linalg.norm(want), 1e-9))
        rot[n] = qmul(qinv(parent_q), world)
        parent_q = world
    if 'rope1' in pos:
        del pos['rope1']


def _along(path, at):
    """Points `at` metres along the polyline `path`."""
    path = [np.asarray(p, float) for p in path]
    seg = [np.linalg.norm(b - a) for a, b in zip(path, path[1:])]
    out = []
    for s in at:
        k, left = 0, s
        while k < len(seg) - 1 and left > seg[k]:
            left -= seg[k]
            k += 1
        out.append(path[k] + (path[k + 1] - path[k]) * min(1.0, left / max(seg[k], 1e-9)))
    return np.array(out)


def clips(sk):
    import sys
    import martins_beach_horror_clips
    return martins_beach_horror_clips.clips(sk, sys.modules[__name__])
