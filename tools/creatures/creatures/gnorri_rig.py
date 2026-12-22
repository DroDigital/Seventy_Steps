"""
The gnorri's solver (docs/creature_models/gnorri.md, Phase 16b): one frame's channels turned into each bone's rotation. A stooped brute on
a beast's legs, with long arms that hang from a trunk always rolling, a sail that folds, a fan on each forearm and a beard of wet locks.
Angles in degrees (pitch about x: nose down; yaw about y: to its left; roll about z), metres; a side is L or R.

  hips, hips_rot, spine, chest, neck, head, jaw     the trunk, as everywhere (jointed.py)
  clav<side>        the shoulder blade
  hang<side>        where the wrist is from the shoulder's joint, as the chest faces (x to its left, y up, z ahead): an arm rides the
                    trunk that carries it; pin<side> (x, y, z, share) holds the wrist at a place of the world instead
  elbow<side>       which way the elbow points, as the chest faces: the arm's whole turn about its length goes with it, as a hinge's
  roll<side>        the forearm turned about its own length (+ the palm turned down on an arm held out ahead)
  wrist<side>       the hand's bend from the forearm: (toward the palm +, toward the thumb +, turned on about its length)
  curl<side>, thumb<side>, pair<side>     the fingers closed; the thumb closed; (first pair, second pair) closed more or less
  foot<side>, foot<side>_rot, toe<side>   the pastern's place, the foot's turn in the world, its toes bent up
  meta<side>        the shank above the foot leant back past what the leg's own line gives it; knee<side> which way the knee points;
                    shank<side> (degrees, share) the shank's lean told outright, in place of the leg's own (a body on its knees)
  sail              four shares: how far each part of the sail is folded down (0 as made, standing; 1 laid back); crest1..4 its own turns
  fin<side>         how far the fan is open (0 laid along the forearm, 1 as made); ray<side> each ray's own turn on; flap<side> the fan
                    turned about the forearm's length; wave<side> each ray bent out of the fan
  lock<M,L,R>       a strand's three links' ways in the world (nine numbers: gnorri_dress.py swings them); without it they hang plumb
  stone_at, stone_rot, stone_on     where the block it throws is in the world and how it is turned, while it is out (on: 1); else it
                    rides the chest, put away there by its morph
"""

from __future__ import annotations

import numpy as np

from jointed import aim
from rig import IDENT, euler, qinv, qmul, qrot, quat, two_bone

SIGN = {'L': 1.0, 'R': -1.0}
TRUNK = ('spine', 'chest', 'neck', 'head')
FOLD = 0.055  # how far the sail's edge sinks as it folds, metres
SWEEP = 15.0  # and how far it is laid back, degrees
CLOSE = (6.0, 34.0, 66.0)  # how far each ray turns toward the elbow as the fan closes
LIMIT = {'flex': (-60.0, 70.0), 'dev': (-28.0, 28.0), 'twist': (-32.0, 32.0), 'roll': (-52.0, 52.0)}  # a wrist's; a forearm's
DOWN = np.array([0.0, -1.0, 0.0])


def turn(yaw):
    return quat((0.0, 1.0, 0.0), np.degrees(yaw))


def yaw_of(q):
    """Which way a bone turned by `q` faces across the ground, radians to its left."""
    d = qrot(q, np.array([0.0, 0.0, 1.0]))
    return float(np.arctan2(d[0], d[2]))


class Rig:
    def __init__(self, sk, palm, fans, crests):
        """`palm`: the way the left palm faces at rest; `fans`: the left fan's normal; `crests`: each sail bone's way out of the back."""
        self.sk = sk
        self.at = {n: sk.head[i] for i, n in enumerate(sk.names)}
        self.off = {n: sk.offset(i) for i, n in enumerate(sk.names)}
        self.up = {n: sk.names[sk.parent[i]] for i, n in enumerate(sk.names) if sk.parent[i] >= 0}
        self.way = {}
        for i, n in enumerate(sk.names):
            kids = sk.children(i)
            tip = sk.tail.get(n, sk.head[kids[0]] if kids else sk.head[i] + [0.0, 0.0, 0.1])
            d = np.asarray(tip, float) - sk.head[i]
            self.way[n] = d / (np.linalg.norm(d) or 1.0)
        self.crests = crests
        self.palm, self.flex, self.fan, self.hinge, self.hook = {}, {}, {}, {}, {}
        for s, m in SIGN.items():
            bent = np.cross(self.way['arm' + s], self.way['fore' + s])
            self.hook[s] = bent / np.linalg.norm(bent)  # the elbow's hinge
            n = np.asarray(palm, float) * [m, 1.0, 1.0]
            along = self.at['f1a' + s] + self.at['f2a' + s] - 2 * self.at['hand' + s]
            along = along / np.linalg.norm(along)
            n = n - (n @ along) * along
            self.palm[s] = n / np.linalg.norm(n)
            self.flex[s] = np.cross(along, self.palm[s])
            self.fan[s] = np.asarray(fans, float) * [1.0, m, m]  # (a normal mirrored in x, as a turn's axis is)
            self.way['hand' + s] = along
            for d in ('f1a', 'f1b', 'f2a', 'f2b', 'th'):
                a = np.cross(self.way[d + s], self.palm[s])
                self.hinge[d + s] = a / np.linalg.norm(a)
        span = lambda a, b: float(np.linalg.norm(self.at[b] - self.at[a]))  # noqa: E731
        self.len = {s: {'arm': span('arm' + s, 'fore' + s), 'fore': span('fore' + s, 'hand' + s), 'thigh': span('thigh' + s, 'shin' + s),
                        'shin': span('shin' + s, 'meta' + s)} for s in SIGN}
        self.shank = {s: self.at['meta' + s] - self.at['foot' + s] for s in SIGN}  # from the pastern up to the hock
        self.stand = {s: float(np.linalg.norm(self.at['thigh' + s] - self.at['foot' + s])) for s in SIGN}
        self.lean = {s: self._line(self.at['thigh' + s], self.at['foot' + s]) for s in SIGN}
        self.shank_lean = {s: self._line(self.at['meta' + s], self.at['foot' + s]) for s in SIGN}

    @staticmethod
    def _line(hip, foot):
        """How far the line from a foot up to its hip leans back, degrees."""
        d = hip - foot
        return float(np.degrees(np.arctan2(-d[2], max(d[1], 1e-3))))

    def rest(self):
        """The channels of the body as made."""
        out = {}
        for s in SIGN:
            out['hang' + s] = self.at['hand' + s] - self.at['arm' + s]
            out['foot' + s] = self.at['foot' + s].copy()
        return out

    def trunk(self, ch):
        """The trunk and the shoulder blades placed: each bone's turn and place in the world."""
        wq, wp, rot, pos = {}, {}, {}, {}

        def place(n, q):
            p = self.up.get(n)
            rot[n] = q
            if p is None:
                wq[n], wp[n] = q, self.off[n] + pos.get(n, 0.0)
            else:
                wq[n], wp[n] = qmul(wq[p], q), wp[p] + qrot(wq[p], self.off[n] + pos.get(n, 0.0))

        place('root', euler(*ch.v('root_rot')))
        pos['hips'] = ch.v('hips')
        place('hips', euler(*ch.v('hips_rot')))
        for n in TRUNK:
            place(n, euler(*ch.v(n)))
        place('jaw', euler(*ch.v('jaw')))
        for s in SIGN:
            place('scap' + s, euler(*ch.v('clav' + s)))
        return wq, wp, rot, pos, place

    def arm_of(self, ch, s):
        """The trunk and the `s` arm placed: the bones' turns and places in the world (what a hand is brought and faced by)."""
        wq, wp, _, _, place = self.trunk(ch)

        def world(n, q):
            place(n, qmul(qinv(wq[self.up[n]]), q))

        self._arm(s, SIGN[s], ch, turn(yaw_of(wq['chest'])), wq, wp, place, world, [])
        return wq, wp

    def shoulder(self, ch, s):
        """Where a shoulder's joint is, and how the chest faces (radians to its left)."""
        wq, wp, *_ = self.trunk(ch)
        return wp['scap' + s] + qrot(wq['scap' + s], self.off['arm' + s]), yaw_of(wq['chest'])

    def solve(self, ch):
        wq, wp, rot, pos, place = self.trunk(ch)
        said = []

        def world(n, q):
            place(n, qmul(qinv(wq[self.up[n]]), q))

        facing = turn(yaw_of(wq['chest']))
        for s, m in SIGN.items():
            self._arm(s, m, ch, facing, wq, wp, place, world, said)
            self._leg(s, m, ch, wq, wp, place, world, said)
            self._fin(s, ch, place)
        fold = np.broadcast_to(ch.v('sail', (0.0,) * 4), (4,))
        for k, out in enumerate(self.crests):
            n = f'crest{k + 1}'
            pos[n] = -np.asarray(out, float) * FOLD * float(fold[k])
            place(n, qmul(euler(-SWEEP * float(fold[k]), 0.0, 0.0), euler(*ch.v(n))))
        for s in 'MLR':
            ways = np.asarray(ch.v('lock' + s, np.tile(DOWN, 3)), float).reshape(3, 3)
            q = turn(yaw_of(wq['head']))
            for k in range(3):
                n = f'beard{s}{k + 1}'
                d = ways[k] / (np.linalg.norm(ways[k]) or 1.0)
                q = aim(q, self.way[n], d)
                world(n, q)
        if 'stone' in self.at and float(ch.v('stone_on', (0.0,))[0]) > 0.5:
            pos['stone'] = qrot(qinv(wq['chest']), ch.v('stone_at') - wp['chest']) - self.off['stone']
            world('stone', euler(*ch.v('stone_rot')))
        for n in self.sk.names:
            if n not in wq:
                place(n, euler(*ch.v(n)))
        return {k: v for k, v in rot.items() if np.abs(v - IDENT).max() > 1e-9}, {k: v for k, v in pos.items() if np.abs(v).max() > 1e-9}, said

    def _arm(self, s, m, ch, facing, wq, wp, place, world, said):
        size = self.len[s]
        scap = 'scap' + s
        root = wp[scap] + qrot(wq[scap], self.off['arm' + s])
        target = root + qrot(facing, ch.v('hang' + s))
        pin = ch.v('pin' + s, (0.0,) * 4)
        target = target + (pin[:3] - target) * float(pin[3])
        far, most = float(np.linalg.norm(target - root)), size['arm'] + size['fore']
        if far > most + 0.004:
            said.append(f'hand{s} is {far - most:.3f} m out of reach')
        elbow, wrist = two_bone(root, size['arm'], size['fore'], target, qrot(facing, ch.v('elbow' + s)))
        along = (elbow - root) / np.linalg.norm(elbow - root)
        q = aim(wq[scap], self.way['arm' + s], along)
        side = qrot(facing, ch.v('elbow' + s))
        now, want = qrot(q, self.hook[s]), np.cross(side, target - root)
        want = want / (np.linalg.norm(want) or 1.0)
        want = want - (want @ along) * along
        world('arm' + s, qmul(quat(along, np.degrees(np.arctan2(np.cross(now, want) @ along, now @ want))), q))  # (its hinge square to its bend)
        q = aim(wq['arm' + s], self.way['fore' + s], wrist - elbow)
        roll = float(np.clip(ch.v('roll' + s, (0.0,))[0], *LIMIT['roll']))
        world('fore' + s, qmul(q, quat(self.way['fore' + s], roll * m)))
        flex, dev, twist = ch.v('wrist' + s)
        flex, dev, twist = (float(np.clip(v, *LIMIT[k])) for v, k in ((flex, 'flex'), (dev, 'dev'), (twist, 'twist')))
        place('hand' + s, qmul(quat(self.way['fore' + s], twist * m), qmul(quat(self.flex[s], flex), quat(self.palm[s], dev * m))))
        curl, thumb = float(ch.v('curl' + s, (0.0,))[0]), float(ch.v('thumb' + s, (0.0,))[0])
        one, two = ch.v('pair' + s, (0.0, 0.0))
        fan = float(ch.v('spread' + s, (0.0,))[0])
        for d, amount, side in (('f1', curl + one, 1.0), ('f2', curl + two, -1.0)):
            first = quat(self.hinge[f'{d}a{s}'], 0.9 * amount)
            place(f'{d}a{s}', qmul(quat(self.palm[s], fan * side * m), first))
            place(f'{d}b{s}', quat(self.hinge[f'{d}b{s}'], 0.7 * amount))
        place('th' + s, quat(self.hinge['th' + s], thumb))

    def _leg(self, s, m, ch, wq, wp, place, world, said):
        size = self.len[s]
        hip = wp['hips'] + qrot(wq['hips'], self.off['thigh' + s])
        foot = ch.v('foot' + s, self.at['foot' + s])
        p, y, r = ch.v(f'foot{s}_rot')
        d = hip - foot
        about = np.radians(y)
        ahead = d[0] * np.sin(about) + d[2] * np.cos(about)
        line = float(np.degrees(np.arctan2(-ahead, max(d[1], 1e-3)))) - self.lean[s]
        short = (self.stand[s] - float(np.linalg.norm(d))) / 0.1  # (a leg let down leans its shank back, one drawn out stands it up)
        lean = 0.75 * line + 7.0 * short - 0.35 * p + float(ch.v('meta' + s, (0.0,))[0])
        told, share = ch.v('shank' + s, (0.0, 0.0))
        lean += (told - lean) * share
        most = size['thigh'] + size['shin']

        def hock_at(v):
            return foot + qrot(qmul(turn(about), euler(-v, 0.0, 0.0)), self.shank[s])

        hock = hock_at(lean)
        if share < 0.5 and np.linalg.norm(hock - hip) > most * 0.998:  # a leg drawn past its length stands its shank up along it first
            straight = line + self.lean[s] - self.shank_lean[s]
            lo, hi = 0.0, 1.0
            for _ in range(18):
                mid = (lo + hi) / 2
                if np.linalg.norm(hock_at(lean + mid * (straight - lean)) - hip) > most * 0.998:
                    lo = mid
                else:
                    hi = mid
            hock = hock_at(lean + hi * (straight - lean))
        far = float(np.linalg.norm(hock - hip))
        if far > most + 0.004:
            said.append(f'foot{s} is {far - most:.3f} m out of reach')
        turned = turn(0.5 * (about + yaw_of(wq['hips'])))
        knee, hock = two_bone(hip, size['thigh'], size['shin'], hock, qrot(turned, ch.v('knee' + s, (0.16 * m, 0.1, 1.0))))
        world('thigh' + s, aim(wq['hips'], self.way['thigh' + s], knee - hip))
        world('shin' + s, aim(wq['thigh' + s], self.way['shin' + s], hock - knee))
        world('meta' + s, aim(qmul(turn(0.5 * about), wq['shin' + s]) if about else wq['shin' + s], self.way['meta' + s], foot - hock))
        world('foot' + s, euler(p, y, r))
        place('toe' + s, euler(-float(ch.v('toe' + s, (0.0,))[0]), 0.0, 0.0))

    def _fin(self, s, ch, place):
        shut = 1.0 - float(ch.v('fin' + s, (1.0,))[0])
        own, wave = ch.v('ray' + s), ch.v('wave' + s)
        flap = quat(self.way['fore' + s], float(ch.v('flap' + s, (0.0,))[0]) * SIGN[s])
        for k in range(3):
            n = f'fin{k + 1}{s}'
            across = np.cross(self.fan[s], self.way[n])
            q = qmul(quat(self.fan[s], SHUT * (shut * CLOSE[k] - own[k])), quat(across, float(wave[k])))
            place(n, qmul(flap, q))


SHUT = 1.0  # (the sign that turns a ray toward the elbow about the fan's normal: gnorri_parts.fan)
