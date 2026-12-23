"""
How Cthulhu is posed (cthulhu.py's solver): one frame's channels to each bone's turn and offset, and the channels of the pose he is carried
in, one a phase of his fight. His trunk, arms and legs are solved as any limbed body's (jointed.py), his hands and feet put where a clip has
them; his heaps of flesh are carried by their bones and pushed off them; his feelers are hung from the face (cthulhu_feel.py), his wings laid
on his back (cthulhu_fold.py), the weed kept plumb; his eyes held on what they look at within their slits; and the flaps of his mantle, which
are nothing until it bursts, thrown open. His left is +x, he faces +z; metres and degrees.
"""

from __future__ import annotations

from functools import lru_cache

import numpy as np

import cthulhu_apart as apart
import cthulhu_body as made_by
import cthulhu_burst as burst
import cthulhu_eyes as eyes
import cthulhu_feel as feel
import cthulhu_flesh as flesh
import cthulhu_fold as fold
import cthulhu_source as source
import cthulhu_weed as weed
import jointed
from keykit import Channels
from rig import IDENT, Skeleton, between, cross, euler, qinv, qmul, qnorm, qrot, quat

TRUNK = ['hips', 'spine1', 'spine2', 'chest', 'neck', 'head']
ARMS = {s: tuple(b + s for b in ('clav', 'arm', 'fore', 'hand')) for s in 'LR'}
LEGS = {s: tuple(b + s for b in ('thigh', 'shin', 'foot')) for s in 'LR'}
HEAPS = list(made_by.UPON)
PLUMB = {'cape': 0.22, 'back': 0.40, 'arm': 0.92, 'fore': 0.95, 'brow': 0.75}  # how far each curtain hangs plumb, whatever it is rooted in


def core() -> Skeleton:
    """His trunk and limbs alone: what jointed.py solves."""
    sk = Skeleton()
    at = source.grown
    sk.bone('root', None, (0, 0, 0))
    for k, b in enumerate(TRUNK):
        end = source.SPINE[TRUNK[k + 1]] if b != 'head' else source.SNOUT
        sk.bone(b, 'root' if k == 0 else TRUNK[k - 1], tuple(at(source.SPINE[b])), tuple(at(end)))
    for s in 'LR':
        side = lambda q: tuple(source.sided(q, s))  # noqa: B023, E731
        J, D = source.ARM, source.DIGITS
        ends = [J['arm'], J['fore'], J['hand'], tuple(np.mean([d[0] for d in D], 0))]
        for b, up, end in zip(ARMS[s], ('chest', *ARMS[s][:3]), ends):
            sk.bone(b, up, side(J[b[:-1]]), side(end))
        L = source.LEG
        for b, up, end in zip(LEGS[s], ('hips', *LEGS[s][:2]), (L['shin'], L['foot'], L['ball'])):
            sk.bone(b, up, side(L[b[:-1]]), side(end))
    return sk


@lru_cache(maxsize=1)
def _limbed():
    sk = core()
    return sk, jointed.Limbed(sk, TRUNK, ARMS, LEGS)


# --- his hands ---

KNUCKLES = np.mean([d[0] for d in source.DIGITS[1:]], 0)  # the middle of his four fingers' roots: where a clip says a hand is
WAY = np.mean([d[1] for d in source.DIGITS[1:]], 0) - np.array(source.ARM['hand'])  # the way his fingers go from the wrist as made
PALM = np.array([-1.0, 0.0, -0.25])  # and the way his palm faces


def _square(way, palm):
    """Three axes at right angles from the way a hand's fingers go and the way its palm faces, as columns."""
    f = np.asarray(way, float) / np.linalg.norm(way)
    n = np.asarray(palm, float) - f * float(np.dot(palm, f))
    n = n / max(float(np.linalg.norm(n)), 1e-6)
    return np.column_stack([f, n, np.cross(f, n)])


@lru_cache(maxsize=2)
def _hand_made(s):
    """As made: the hand's axes, and its knuckles from its wrist."""
    m = np.array([1.0, 1.0, 1.0] if s == 'L' else [-1.0, 1.0, 1.0])
    return _square(WAY * m, PALM * m), source.sided(KNUCKLES, s) - source.sided(source.ARM['hand'], s)


def hand_turn(s, way, palm):
    """The hand's own turn from how it was made, its fingers going `way` and its palm facing `palm` (the model's own axes)."""
    m = _square(way, palm) @ _hand_made(s)[0].T
    w = np.sqrt(max(0.0, 1.0 + m[0, 0] + m[1, 1] + m[2, 2])) / 2
    if w > 0.1:
        return qnorm(np.array([m[2, 1] - m[1, 2], m[0, 2] - m[2, 0], m[1, 0] - m[0, 1], 4 * w * w]) / (4 * w))
    k = int(np.argmax(np.diag(m)))
    a, b = (k + 1) % 3, (k + 2) % 3
    x = np.sqrt(max(1e-12, 1.0 + m[k, k] - m[a, a] - m[b, b])) / 2
    q = np.zeros(4)
    q[k], q[a], q[b], q[3] = x, (m[a, k] + m[k, a]) / (4 * x), (m[b, k] + m[k, b]) / (4 * x), (m[b, a] - m[a, b]) / (4 * x)
    return qnorm(q)


# --- as he is carried ---

ELBOW, KNEE = (0.45, -0.15, -0.90), (0.32, 0.20, 1.0)
CARRIED = {'hips': (0.0, 0.0, 0.0), 'hips_rot': (0.0, 0.0, 0.0), 'spine1': (0.0, 0.0, 0.0), 'spine2': (0.0, 0.0, 0.0), 'chest': (0.0, 0.0, 0.0),
           'neck': (0.0, 0.0, 0.0), 'head': (0.0, 0.0, 0.0)}
LIDS = 0.12
LEAST = 0.002  # what a flap of his mantle is of its size while the mantle is whole


SUNK = 14.6  # metres he is down through the court from a third of his life on: to the breast
WINGS = (fold.FOLDED, fold.HALF, fold.SUNKEN)  # how his wings are carried in each phase of his fight


def base(stage=0):
    """The pose he is carried in: hunched on his two feet, the long hands hung before his knees, his wings folded behind his shoulders; from
    two thirds of his life on they are half open; and from a third he is sunk in the court to the breast, his claws on it either side."""
    ch = {k: np.array(v, float) for k, v in CARRIED.items()}
    ch.update({k: np.array(v, float) for k, v in _limbed()[1].rest().items()})
    for s, m in (('L', 1.0), ('R', -1.0)):
        ch[f'hand{s}'] = source.sided(KNUCKLES, s)
        ch[f'way{s}'], ch[f'palm{s}'] = WAY / np.linalg.norm(WAY) * [m, 1, 1], PALM / np.linalg.norm(PALM) * [m, 1, 1]
        ch[f'elbow{s}'], ch[f'knee{s}'] = np.array(ELBOW) * [m, 1, 1], np.array(KNEE) * [m, 1, 1]
        ch.update({f'clav{s}': (0.0, 0.0, 0.0), f'foot{s}_rot': (0.0, 0.0, 0.0), f'curl{s}': (0.0,), f'spread{s}': (0.0,), f'thumb{s}': (0.0,), f'toes{s}': (0.0,)})
    for b in HEAPS:
        ch.update({b + '_off': (0.0, 0.0, 0.0), b + '_rot': (0.0, 0.0, 0.0)})
    ch.update(gaze=(0.0, 0.0), lids=(LIDS,), burst=(0.0,), weed_drag=(0.0, 0.0, 0.0))
    for name in eyes.NAMES:
        ch['lid' + name] = (0.0,)
    for i in range(burst.COUNT):
        ch[f'petal{i}'] = (0.0, 0.0)
        ch[f'scale_petal{i}a'] = ch[f'scale_petal{i}b'] = (LEAST,)
    ch.update(feel.base())
    ch.update(fold.base(WINGS[stage]))
    if stage == 2:
        import cthulhu_keys as keys
        ch['hips'] = (0.0, -SUNK, 0.0)
        for s in 'LR':
            ch['foot' + s] = ch['foot' + s] - [0.0, SUNK, 0.0]
            ch.update(keys.claws(s, 10.2, 11.0, pitch=16.0, yaw=14.0))
        ch.update(keys.elbows((0.75, 0.55, -0.35)))
        ch.update(neck=(-6.0, 0.0, 0.0), head=(-6.0, 0.0, 0.0))
    return ch


# --- the solver ---

class _World:
    """Where each bone has come to, asked as it is needed."""

    def __init__(self, sk, rot, pos):
        self.sk, self.rot, self.pos, self.kept = sk, rot, pos, {}

    def of(self, name):
        if name not in self.kept:
            sk, i = self.sk, self.sk.index(name)
            up = sk.parent[i]
            q0, p0 = (IDENT, np.zeros(3)) if up < 0 else self.of(sk.names[up])
            self.kept[name] = (qmul(q0, self.rot.get(name, IDENT)), p0 + qrot(q0, sk.offset(i) + self.pos.get(name, 0.0)))
        return self.kept[name]


def _one(ch, name, default=0.0):
    return float(np.asarray(ch.get(name, default), float).ravel()[0])


def core_and_all():
    """His whole skeleton (cthulhu.py's), once."""
    return _all()


@lru_cache(maxsize=1)
def _all():
    import cthulhu
    return cthulhu.skeleton()


def unforced(sk, ch):
    """Where his trunk and limbs would be if nothing gave way (cthulhu_apart.py), and the channels: what `solve` begins from."""
    ch = Channels(ch)
    rot, pos, _ = trunk_only(ch)
    for b in HEAPS:
        rot[b], pos[b] = euler(*ch.v(b + '_rot')), ch.v(b + '_off')
    return _World(sk, rot, pos), ch


def solve(sk, ch):
    """One frame's channels to each bone's turn (in its parent's frame) and offset, with what could not be reached."""
    ch = Channels(ch)
    rot, pos, said = trunk_only(ch)
    _digits(rot, ch)
    for b in HEAPS:
        rot[b], pos[b] = euler(*ch.v(b + '_rot')), ch.v(b + '_off')
    lift = apart.lay(sk, rot, pos, _World(sk, rot, pos), ch)
    at = _World(sk, rot, pos)
    hq, hp = at.of('head')
    _eyes(rot, ch)
    feel.solve(rot, ch, hq, hp, sk.head[sk.index('head')])
    fold.solve(rot, ch, said, lift)
    _weed(rot, ch, at)
    _burst(rot, ch)
    return rot, pos, said


def trunk_only(ch):
    """His trunk and limbs alone, one frame's: what everything he carries comes after (cthulhu_life.py asks it of a clip's every frame)."""
    ch = Channels(ch)
    body, limbed = _limbed()
    turned = {}
    for s in 'LR':  # (a clip says where his knuckles are: the wrist is brought to where that asks)
        turned[s] = hand_turn(s, ch.v('way' + s), ch.v('palm' + s))
        ch['hand' + s] = ch.v('hand' + s) - qrot(turned[s], _hand_made(s)[1])
    rot, pos, said = limbed.solve(body, ch)
    arms = _World(body, rot, pos)
    for s in 'LR':
        rot['hand' + s] = qmul(qinv(arms.of('fore' + s)[0]), turned[s])
    return rot, pos, said


@lru_cache(maxsize=1)
def _hinges():
    """What each digit closes about: {digit and side: (its hinge, what it fans about)}."""
    out = {}
    palm = np.array([-1.0, 0.0, -0.25])  # (the left hand's: it faces in)
    for i, (a, b, c) in enumerate(source.DIGITS):
        d = np.subtract(b, a) / np.linalg.norm(np.subtract(b, a))
        toward = palm if i else np.array([0.55, -0.55, -0.10])
        h = cross(d, toward)
        h /= np.linalg.norm(h)
        for s, m in (('L', np.array([1.0, 1.0, 1.0])), ('R', np.array([1.0, -1.0, -1.0]))):
            out[f'{i}{s}'] = (h * m, -palm / np.linalg.norm(palm) * m)
    return out


def _digits(rot, ch):
    """The claws closed (`curl`, `thumb`), fanned (`spread`), and the toes dug in (`toes`)."""
    hinges = _hinges()
    for s in 'LR':
        curl, spread, thumb = (_one(ch, k + s) for k in ('curl', 'spread', 'thumb'))
        toes = _one(ch, 'toes' + s) - _one(ch, 'toe' + s)  # (`toe`: bent up as a foot rolls off its ball, biped_gait.py)
        for i in range(len(source.DIGITS)):
            h, about = hinges[f'{i}{s}']
            c = curl * (1.0 + 0.10 * np.sin(2.3 * i)) if i else curl * 0.7 + thumb
            fan = (i - 2.5) * spread if i else -spread
            rot[f'dig{i}{s}'] = qmul(quat(about, fan), quat(h, c))
            rot[f'tip{i}{s}'] = quat(h, 0.75 * c)
        for i in range(len(source.TOES)):
            rot[f'toe{i}{s}'] = euler(toes * (1.0 + 0.12 * np.sin(1.9 * i)), 0.0, 0.0)


SLIT = (13.0, 5.0)  # degrees an eye turns within its slit, aside and up: they hardly move at all
SHUT = 42.0  # degrees a lid goes to shut


def _eyes(rot, ch):
    """The eyes turned toward what he looks at (`gaze`: up, to his left), as far as their slits let them; the lids let down (`lids`, and each its own)."""
    up, left = ch.v('gaze', (0.0, 0.0))[:2]
    for name in eyes.NAMES:
        _, _, way = source.eye(name[0], name[1])
        r, u, _ = flesh.frame(way, name[0])
        x = np.cross(u, way)
        a, b = SLIT[0] * np.tanh(left / 40.0), SLIT[1] * np.tanh(up / 25.0)
        rot['eye' + name] = qmul(quat(u, a), quat(x, -b))
        shut = float(np.clip(_one(ch, 'lids') + _one(ch, 'lid' + name), -0.4, 1.0))
        rot['lid' + name] = quat(x, SHUT * shut)


def _weed(rot, ch, at):
    """The curtains kept plumb as far as each is free (`PLUMB`), and carried behind his swing (`weed_drag`)."""
    drag = ch.v('weed_drag')
    down = np.array([0.0, -1.0, 0.0])
    for s in 'LR':
        for name, (_, _, host) in _roots(s).items():
            q, _ = at.of(host)
            held = qrot(q, down)
            much = PLUMB[name[5:-1]]
            want = down + drag * (1.0 if much > 0.5 else 0.45)
            d = held + (want - held) * much
            rot[name] = qmul(qinv(q), qmul(between(held, d / max(float(np.linalg.norm(d)), 1e-6)), q))


@lru_cache(maxsize=2)
def _roots(s):
    return weed.joints(s)


def _burst(rot, ch):
    """The six flaps of the mantle: each hinged open by `burst` (0 shut, 1 thrown right back) and its own (`petal<i>`: at its foot and its fold)."""
    much = _one(ch, 'burst')
    for i in range(burst.COUNT):
        mine = ch.v(f'petal{i}', (0.0, 0.0))
        h = burst.hinge(i)
        rot[f'petal{i}a'] = quat(h, much * (112.0 + 16.0 * np.sin(2.1 * i)) + mine[0])
        rot[f'petal{i}b'] = quat(h, much * (46.0 + 22.0 * np.sin(1.3 * i + 0.7)) + mine[1])
