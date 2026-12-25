"""
The kit for upright plantigrade bipeds (docs/CREATURE_MODELS.md §8: "a rig and a base pose may be shared within a body family"): the
dead, men, cultists, the degenerate. A creature of this family gives its joints as a frame (the left side, +x; ahead +z; metres) and
gets its skeleton, its solver and what every such body needs at rest and in a fall. Its clips stay its own (biped_gait.py has the
footwork a gait is keyed with; biped_clay.py the anatomy its clay is built from).

What this adds to jointed.py's channels:
  wrist<side> (pitch, yaw, roll)   the hand's own bend from its forearm (the hand follows the forearm, as a man's does)
  curl<side> (deg,)                the fingers closed          thumb<side> (deg,) the thumb across the palm
  toe<side> (deg,)                 the toes bent up at the ball (a foot rolling off them)
  cloth: bones the thighs push (a smock's tails, a robe's panels) follow the leg that presses on them, before their chains swing them
"""

from __future__ import annotations

import numpy as np

import jointed
from rig import Skeleton, euler, qinv, qmul, qrot, quat

SIDES = {'L': np.array([1.0, 1.0, 1.0]), 'R': np.array([-1.0, 1.0, 1.0])}
DIGITS = ('th', 'f1', 'f2')  # the thumb, the first two fingers, the last two (a hand of four fingers in two bones: it reads, and it grips)


def side(p, s):
    return tuple(np.asarray(p, float) * SIDES[s])


def neck_links(n):
    """The names of a neck of `n` links, from the chest up: `neck`, then `neck2`, `neck3`..."""
    return ['neck'] + [f'neck{k}' for k in range(2, n + 1)]


def skeleton(J, cloth=(), extra=None, necks=1) -> Skeleton:
    """The family's skeleton from a frame of joints J (left side and middle): root, the trunk, the jaw, each side's clavicle, arm, forearm,
    hand and three digits, thigh, shin, foot and toes. `cloth`: (name, parent, head, tail) bones the thighs push. `extra(sk)` adds a
    creature's own (a rag, a horn). `necks`: the neck's links, spaced evenly from its joint to the skull's (a long snake's neck)."""
    sk = Skeleton()
    sk.bone('root', None, (0, 0, 0))
    sk.bone('hips', 'root', J['hips'], J['spine'])
    sk.bone('spine', 'hips', J['spine'], J['chest'])
    sk.bone('chest', 'spine', J['chest'], J['neck'])
    links = neck_links(necks)
    a, b = np.asarray(J['neck'], float), np.asarray(J['head'], float)
    for k, name in enumerate(links):
        sk.bone(name, 'chest' if k == 0 else links[k - 1], a + (b - a) * k / necks, a + (b - a) * (k + 1) / necks)
    sk.bone('head', links[-1], J['head'], J['crown'])
    sk.bone('jaw', 'head', J['jaw'], J['chin'])
    for s in 'LR':
        f = lambda p, s=s: side(p, s)  # noqa: E731
        sk.bone('clav' + s, 'chest', f(J['clav']), f(J['shoulder']), kin=('neck',))
        sk.bone('arm' + s, 'clav' + s, f(J['shoulder']), f(J['elbow']), kin=('chest',))
        sk.bone('fore' + s, 'arm' + s, f(J['elbow']), f(J['wrist']))
        sk.bone('hand' + s, 'fore' + s, f(J['wrist']), f(J['knuckle']))
        for d in DIGITS:
            a, b = J[d]
            sk.bone(d + s, 'hand' + s, f(a), f(b))
        sk.bone('thigh' + s, 'hips', f(J['thigh']), f(J['knee']), kin=('spine',))
        sk.bone('shin' + s, 'thigh' + s, f(J['knee']), f(J['ankle']))
        sk.bone('foot' + s, 'shin' + s, f(J['ankle']), f(J['ball']))
        sk.bone('toe' + s, 'foot' + s, f(J['ball']), f(J['toe']))
    for name, parent, head, tail in cloth:
        sk.bone(name, parent, head, tail)
    if extra:
        extra(sk)
    return sk


FOLD = 0.5  # where a long skirt folds: this share of the way from the hips to its hem
FALL = 0.6  # how much of the thighs' push a long skirt gives back below its fold, hanging again toward plumb (0.4 at first: unread at the
# game's frame; 0.8, until the robes were closed and a planted toe came through the hem: 2026-12-06)
ROOM = 30.0  # degrees a shin swings inside a long skirt before its foot carries the hem: past it the hem swings with the shin (2026-12-06)


def long_skirts(sk, tails, fold=FOLD):
    """A skirt to the ground is two bones (docs/CREATURE_MODELS.md, Motion): `name` from the hips to its fold, kin to both thighs (the
    legs stride inside it and push it, not pierce it), and `name`2 from the fold to the hem, kin to both shins as the upper is to the
    thighs. `tails`: (name, head, tail) from the hips to the hem. Its rows of cloth are cut at the fold by `skirt_rows`."""
    for name, head, tail in tails:
        head, tail = np.asarray(head, float), np.asarray(tail, float)
        mid = head + (tail - head) * fold
        sk.bone(name, 'hips', head, mid, kin=('thighL', 'thighR'))
        sk.bone(name + '2', name, mid, tail, kin=('shinL', 'shinR'))


def skirt_rows(rows, tails, name, fold=FOLD, each=2):
    """A long skirt's rows of cloth (each a height and its half breadths, from the hips to the hem) cut again: `each` spans from the hips
    to the fold and as many from the fold to the hem, the breadths between taken along the rows given; and the bone each rides, the
    first the hips', the fold's and those above it `name`'s, those below it `name`2's (each row rigid on its bone: the fold row turns
    with the upper, and the lower turns about the joint on it)."""
    head, tail = next((np.asarray(h, float), np.asarray(t, float)) for n, h, t in tails if n == name)
    top, low = rows[0][0], rows[-1][0]
    at = head[1] + (tail[1] - head[1]) * fold
    ys = [top + (at - top) * k / each for k in range(each)] + [at + (low - at) * k / each for k in range(each + 1)]
    y0 = [r[0] for r in rows][::-1]
    cut = [(y, float(np.interp(y, y0, [r[1] for r in rows][::-1])), float(np.interp(y, y0, [r[2] for r in rows][::-1]))) for y in ys]
    bones = ['hips'] + [name] * each + [name + '2'] * each
    return cut, bones


class Rig:
    """A biped's solver: jointed.py's limbs, then the hands carried by their forearms, the digits closed about their own hinges, and the
    cloth the thighs push. `pushes`: {cloth bone: (how it hangs: 'front' or 'back', how far it follows, the slack in degrees)}."""

    def __init__(self, sk, J, pushes=None, free=()):
        self.sk, self.J = sk, J
        self.pushes = dict(pushes or {})
        self.folds = {n for n in self.pushes if n + '2' in sk.names}  # the long skirts (long_skirts): their lower bone falls back
        trunk = ['hips', 'spine', 'chest', *(n for n in sk.names if n == 'neck' or (n.startswith('neck') and n[4:].isdigit())), 'head']
        self.limbs = jointed.Limbed(sk, trunk=trunk, arms={s: ('clav' + s, 'arm' + s, 'fore' + s, 'hand' + s) for s in 'LR'},
                                    legs={s: ('thigh' + s, 'shin' + s, 'foot' + s) for s in 'LR'}, free=['jaw', *free])
        # each digit closes toward the palm: about the axis across the finger and the way the palm faces, at rest
        self.hinge = {}
        for s in 'LR':
            palm = side(J['palm'], s)
            for d in DIGITS:
                i = sk.index(d + s)
                along = sk.tail[d + s] - sk.head[i]
                along /= np.linalg.norm(along)
                axis = np.cross(along, palm)
                self.hinge[d + s] = axis / np.linalg.norm(axis)

    def rest(self):
        """The rest pose's channels: what a clip that keys nothing holds."""
        return self.limbs.rest()

    def shoulder(self, sk, ch, s):
        """Where a shoulder's joint is for these channels: the trunk placed as jointed.py places it, then the clavicle."""
        q, p = euler(*ch.v('root_rot')), sk.head[0].copy()
        for name in ('hips', 'spine', 'chest', 'clav' + s, 'arm' + s):
            i = sk.index(name)
            p = p + qrot(q, sk.offset(i) + (ch.v('hips') if name == 'hips' else 0.0))
            if name != 'arm' + s:
                q = qmul(q, euler(*ch.v('hips_rot' if name == 'hips' else name)))
        return p

    def solve(self, sk, ch, carry=None):
        for name, v in (carry or {}).items():
            ch.add(name, v)
        for s in 'LR':  # an arm that hangs: its wrist placed from where its shoulder is now, so it rides the trunk's sway and stoop
            if 'hang' + s in ch:
                ch['hand' + s] = self.shoulder(sk, ch, s) + ch.v('hang' + s)
        rot, pos, said = self.limbs.solve(sk, ch)
        for s in 'LR':
            rot['hand' + s] = euler(*ch.v('wrist' + s))  # the hand carried by its forearm, bent at the wrist
            curl, thumb = float(ch.v('curl' + s, (0.0,))[0]), float(ch.v('thumb' + s, (0.0,))[0])
            for d, amount in (('f1', curl), ('f2', curl * 1.12), ('th', thumb)):
                own = ch.v(d + s)
                rot[d + s] = qmul(quat(self.hinge[d + s], amount + own[0]), euler(0.0, own[1], own[2]))
            rot['toe' + s] = euler(-float(ch.v('toe' + s, (0.0,))[0]), 0.0, 0.0)  # (a bone along +z pitched + goes down: up is -)
        if self.pushes:
            self._cloth(sk, rot, pos, ch)
        return rot, pos, said

    def _cloth(self, sk, rot, pos, ch):
        """Each cloth bone hangs as it is keyed, pushed out by whichever thigh presses on it: a tail before the body is carried forward by
        a thigh lifted forward, one behind by a thigh swung back; below a long skirt's fold, by the shin too, where it swings past ROOM."""
        wq, _ = sk.world(rot, pos)
        hips = wq[sk.index('hips')]
        swing, shins = [], []
        for s in 'LR':
            for limb, end, into in (('thigh', 'shin', swing), ('shin', 'foot', shins)):
                i = sk.index(limb + s)
                d = qrot(qinv(hips), qrot(wq[i], sk.head[sk.index(end + s)] - sk.head[i]))  # the limb, in the hips' own frame
                into.append(np.degrees(np.arctan2(d[2], -d[1])))  # + forward
        for name, (way, follow, slack) in self.pushes.items():
            push = max(swing) if way == 'front' else -min(swing)
            push = max(0.0, push - slack) * follow
            own, turn = ch.v(name), -push if way == 'front' else push
            rot[name] = euler(own[0] + turn, own[1], own[2])
            if name in self.folds:  # below the fold the cloth hangs again toward plumb (the knee pushes the upper, not the hem), unless a
                low = ch.v(name + '2')  # shin swung past the room inside carries it: a leg stretched out behind takes the robe with it
                shin = max(shins) if way == 'front' else -min(shins)
                hem = max((1.0 - FALL) * push, max(0.0, shin - ROOM) * follow)  # (how far from plumb the hem swings, the way it hangs)
                rot[name + '2'] = euler(low[0] + (-hem if way == 'front' else hem) - turn, low[1], low[2])


def shoulder(mod, sk, keys, s):
    """Where the `s` shoulder is as `keys` (a clip's key over the creature's base, its carry laid on) pose the trunk."""
    from keykit import Channels
    ch = Channels({**mod.base(sk, hang=False), **{k: np.asarray(v, float) for k, v in keys.items()}})
    for name, v in mod.CARRY.items():
        ch.add(name, v)
    return mod.rig(sk).shoulder(sk, ch, s)


def reach(mod, sk, keys, s, target, most=0.52, palm=0.05):
    """The wrist for the `s` hand reaching toward `target` (a blow's: where the game wounds) from its shoulder, as `keys` pose the trunk
    (`shoulder`): the palm on the target if it is in reach, else `most` metres out."""
    at = shoulder(mod, sk, keys, s)
    to = np.asarray(target, float) - at
    d = float(np.linalg.norm(to)) or 1e-6
    return at + to / d * min(d - palm, most)


def swung(mod, s, forward, out=0.0):
    """A hanging wrist swung `forward` degrees about its shoulder (+ ahead) and `out` degrees from its side, as the offset from where
    it hangs (the module's HANG, for `hang<side>`): an arm swung on its own length, which never asks it to reach past it. Swung out by
    enough (the corpse's walk takes 12 or more), the hand passes outside the thigh as the leg comes through, not into it (selfhit.py)."""
    from math import cos, radians, sin
    h = np.array(mod.HANG[s], float)
    a, b = radians(forward), radians(out) * (1.0 if s == 'L' else -1.0)
    y, z = h[1] * cos(a) + h[2] * sin(a), -h[1] * sin(a) + h[2] * cos(a)
    x, y = h[0] * cos(b) - y * sin(b), h[0] * sin(b) + y * cos(b)
    return np.array([x, y, z]) - h


def world_points(sk, rot, pos, points):
    """Each (bone, rest point) as the pose has it."""
    wq, wp = sk.world(rot, pos)
    out = []
    for bone, at in points:
        b = sk.index(bone)
        out.append(wp[b] + qrot(wq[b], np.asarray(at, float) - sk.head[b]))
    return np.array(out)


def lowest(mod, sk, ch, skip=()):
    """How far the pose's lowest point is above the ground (negative: under it): the built mesh's lightest level skinned as the pose has
    it, or before there is a mesh the clay's shapes carried by their bones. What a body lying down is raised by, to rest on the ground."""
    import os
    rot, pos, _ = mod.solve(sk, ch.__class__(ch))
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'build', mod.ID, 'mesh.npz')
    if os.path.exists(path):
        d = np.load(path)
        keep = ~np.isin(d['bi2'][:, 0], [sk.index(n) for n in skip])
        return float(sk.skin(d['pos2'][keep], d['bi2'][keep], d['bw2'][keep], sk.skin_matrices(rot, pos))[:, 1].min())
    wq, wp = sk.world(rot, pos)
    low = np.inf
    for p in mod.clay().prims:
        if p.cut or p.bone in skip:
            continue
        b = sk.index(p.bone)
        r = max(p.ra, p.rb) * max(p.squash) / min(p.squash) if p.kind == 'cone' else float(np.max(p.r))  # (generous: a body raised a hair rather than sunk)
        for e in ([p.a] if p.b is None else [p.a, p.b]):
            low = min(low, (wp[b] + qrot(wq[b], e - sk.head[b]))[1] - r)
    return float(low)


EXTREMES = ('carried', 'arms overhead', 'arms out before it', 'arms crossed', 'a deep squat', 'a knee raised high', 'a leg thrown back',
            'the trunk bent and twisted', 'the head turned, the jaw wide', 'kneeling, folded')


def extremes(mod, sk, more=()):
    """The rig posed at its extremes before any clip is keyed (docs/CREATURE_MODELS.md, "What the ghoul's faults taught": every rig
    posed so, no hard edge of weight at a bend): a clip of a frame a pose, EXTREMES in order and then the creature's own `more`;
    `check.py <id> --clip extremes --frames 0,1,..` draws them."""
    from keykit import Clip
    b = mod.base(sk, hang=False)
    zero = dict(hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0))
    keep = {k: b[k] for k in ('handL', 'handR', 'footL', 'footR', 'footL_rot', 'footR_rot', 'elbowL', 'elbowR', 'curlL', 'curlR')}
    rest = dict(zero, **keep, kneeL=(0.35, 0.1, 1.0), kneeR=(-0.35, 0.1, 1.0), toeL=(0.0,), toeR=(0.0,))
    sh = {s: np.array(mod.J['shoulder']) * SIDES[s] for s in 'LR'}
    fl, fr = np.asarray(b['footL']), np.asarray(b['footR'])
    poses = [rest,
             dict(rest, handL=sh['L'] + [0.08, 0.5, 0.06], handR=sh['R'] + [-0.08, 0.5, 0.06], elbowL=(0.8, 0.0, -0.4), elbowR=(-0.8, 0.0, -0.4)),
             dict(rest, handL=np.array([0.2, 1.38, 0.56]), handR=np.array([-0.2, 1.38, 0.56]), elbowL=(0.6, -0.6, 0.0), elbowR=(-0.6, -0.6, 0.0), curlL=(60,), curlR=(60,)),
             dict(rest, handL=np.array([-0.14, 1.18, 0.24]), handR=np.array([0.14, 1.12, 0.27]), elbowL=(0.5, -0.7, 0.3), elbowR=(-0.5, -0.7, 0.3)),
             dict(rest, hips=(0.0, -0.46, -0.14), hips_rot=(18, 0, 0), spine=(10, 0, 0), chest=(10, 0, 0), kneeL=(0.6, 0.0, 1.0), kneeR=(-0.6, 0.0, 1.0),
                  handL=np.array([0.3, 0.55, 0.3]), handR=np.array([-0.3, 0.55, 0.3])),
             dict(rest, footL=fl + [0.0, 0.42, 0.36], footL_rot=(-20, 0, 0), hips=(0.0, -0.02, 0.0)),
             dict(rest, footR=fr + [0.0, 0.22, -0.5], footR_rot=(60, 0, 0), hips_rot=(-8, 0, 0)),
             dict(rest, spine=(22, 18, 4), chest=(24, 22, 6), neck=(-10, 6, 0), head=(-14, 8, 0), handL=np.array([0.36, 0.7, 0.42]), handR=np.array([-0.1, 0.62, 0.34])),
             dict(rest, neck=(-10, -32, 6), head=(-16, -40, 14), jaw=(32, 0, 0)),
             dict(rest, hips=(0.0, -0.5, 0.3), hips_rot=(20, 0, 0), spine=(14, 0, 0), chest=(24, 0, 0), neck=(10, 0, 0), head=(10, 0, 0),
                  footL=fl + [0.0, 0.07, -0.05], footR=fr + [0.0, 0.07, -0.05], footL_rot=(76, b['footL_rot'][1], 0), footR_rot=(76, b['footR_rot'][1], 0),
                  toeL=(76,), toeR=(76,), kneeL=(0.25, -0.6, 1.0), kneeR=(-0.25, -0.6, 1.0), handL=np.array([0.3, 0.3, 0.42]), handR=np.array([-0.3, 0.3, 0.42]),
                  curlL=(50,), curlR=(50,))] + [dict(rest, **m) for m in more]
    c = Clip('extremes', len(poses), base=b)
    for f, keys in enumerate(poses):
        c.key(f, ease='hold', **keys)
    return c
