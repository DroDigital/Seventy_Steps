"""
The solver of those who come with Nodens (docs/creature_models/tritons.md, nodens.md; Phase 21a): one frame's channels turned into each
bone's rotation, for a man's trunk, arms and hands on a body that floats, and for whatever swims from it in chains (a tail, a fluke's two
lobes, wet locks, a dolphin). tritons.py and nodens.py each make one of their own skeleton. Angles in degrees (pitch about x: nose down; yaw
about y: to its left; roll about z), metres; a side is L or R.

  swim              how the whole body lies in the water: (heading, to its left +; pitch, nose down +; rolled about its own length, to its left +):
                    so a tail can be brought round on its heading, or a body turned right over, and every pose between is one it swims through
  root_rot, hips, hips_rot, spine, chest, neck, head, jaw     the trunk, as everywhere (jointed.py), on top of that
  clav<side>        the shoulder
  hang<side>        where the wrist is from the shoulder's joint, in the chest's own axes: an arm rides the trunk that carries it;
                    pin<side> (x, y, z, share) holds the wrist at a place of the model instead
  elbow<side>       which way the elbow points, in the chest's own axes: the arm's whole turn about its length goes with it, as a hinge's
  roll<side>        the forearm turned about its own length (0 as made, the palm down on an arm held out to the side)
  wrist<side>       the hand's bend from the forearm: (toward the palm +, toward the thumb +, turned on about its length)
  curl<side>, thumb<side>     the four fingers closed; the thumb closed; grip<side> each finger closed more (first to little); spread<side>
  <chain>           a chain's own bends, root to tip, three to a bone; lag_<chain>, three to a bone: how far behind its place each bone is
                    (a turn in the model's axes, degrees: swim_trail.py lays it)
  <free bone>       any other bone by its name; <free bone>_at its offset from where it rests; laid_<free bone> instead (x, y, z, turn): where
                    its joint is and how it is turned (an axis times degrees) in the model, whatever bears it (a thing let go of)
"""

from __future__ import annotations

import numpy as np

from jointed import aim
from rig import IDENT, euler, qinv, qmul, qrot, quat, two_bone

SIGN = {'L': 1.0, 'R': -1.0}
TRUNK = ('spine', 'chest', 'neck', 'head')
LIMIT = {'flex': (-62.0, 68.0), 'dev': (-26.0, 26.0), 'twist': (-30.0, 30.0), 'roll': (-62.0, 62.0)}  # a wrist's; a forearm's
FINGERS = ('f1', 'f2', 'f3', 'f4')
CLOSE = {'f1': 0.92, 'f2': 1.0, 'f3': 1.06, 'f4': 1.12}  # the little finger's side closes first
FAN = {'f1': 1.0, 'f2': 0.3, 'f3': -0.4, 'f4': -1.1}


def turned(v):
    """A turn given as an axis times its degrees."""
    v = np.asarray(v, float)
    far = float(np.linalg.norm(v))
    return quat(v / far, far) if far > 1e-9 else IDENT


def swum(v):
    """How a body lies in the water: its heading, its pitch, and its roll about its own length."""
    return qmul(qmul(euler(0.0, v[0], 0.0), euler(v[1], 0.0, 0.0)), euler(0.0, v[2], 0.0))


class Rig:
    def __init__(self, sk, palm, chains, jaw=False):
        """`palm`: the way the left palm faces at rest; `chains`: {name: its bones, root to tip}."""
        self.sk, self.chains, self.jaw = sk, chains, jaw
        self.at = {n: sk.head[i] for i, n in enumerate(sk.names)}
        self.off = {n: sk.offset(i) for i, n in enumerate(sk.names)}
        self.up = {n: sk.names[sk.parent[i]] for i, n in enumerate(sk.names) if sk.parent[i] >= 0}
        self.way = {}
        for i, n in enumerate(sk.names):
            kids = sk.children(i)
            tip = sk.tail.get(n, sk.head[kids[0]] if kids else sk.head[i] + [0.0, 0.0, 0.1])
            d = np.asarray(tip, float) - sk.head[i]
            self.way[n] = d / (np.linalg.norm(d) or 1.0)
        self.palm, self.flex, self.hinge, self.hook = {}, {}, {}, {}
        for s, m in SIGN.items():
            along = np.mean([self.at[f + 'a' + s] for f in FINGERS], 0) - self.at['hand' + s]
            along = along / np.linalg.norm(along)
            n = np.asarray(palm, float) * [m, 1.0, 1.0]
            n = n - (n @ along) * along
            self.palm[s] = n / np.linalg.norm(n)
            self.flex[s] = np.cross(along, self.palm[s])
            self.way['hand' + s] = along
            bent = np.cross(self.way['arm' + s], [0.0, 0.0, 1.0])  # (an elbow made nearly straight: it folds the forearm forward)
            self.hook[s] = bent / np.linalg.norm(bent)
            for d in [f + p for f in FINGERS for p in 'ab']:
                a = np.cross(self.way[d + s], self.palm[s])
                self.hinge[d + s] = a / np.linalg.norm(a)
            across = np.mean([self.at[f + 'a' + s] for f in FINGERS[2:]], 0) - self.at['tha' + s]
            for d in ('tha', 'thb'):  # (a thumb closes across the palm)
                a = np.cross(self.way[d + s], across + 0.6 * self.palm[s] * np.linalg.norm(across))
                self.hinge[d + s] = a / np.linalg.norm(a)
        span = lambda a, b: float(np.linalg.norm(self.at[b] - self.at[a]))  # noqa: E731
        self.len = {s: {'arm': span('arm' + s, 'fore' + s), 'fore': span('fore' + s, 'hand' + s)} for s in SIGN}
        placed = {'root', 'hips', *TRUNK, 'jaw', *[b for c in chains.values() for b in c]}
        placed |= {b + s for b in ('clav', 'arm', 'fore', 'hand', 'tha', 'thb', *[f + p for f in FINGERS for p in 'ab']) for s in SIGN}
        self.free = [n for n in sk.names if n not in placed]

    def rest(self):
        """The channels of the body as made."""
        return {'hang' + s: self.at['hand' + s] - self.at['arm' + s] for s in SIGN}

    def trunk(self, ch):
        """The trunk and the shoulders placed: each bone's turn and place in the model."""
        wq, wp, rot, pos = {}, {}, {}, {}

        def place(n, q):
            p = self.up.get(n)
            rot[n] = q
            if p is None:
                wq[n], wp[n] = q, self.off[n] + pos.get(n, 0.0)
            else:
                wq[n], wp[n] = qmul(wq[p], q), wp[p] + qrot(wq[p], self.off[n] + pos.get(n, 0.0))

        place('root', euler(*ch.v('root_rot')))
        for n in self.free:  # (what carries the trunk: a shell)
            if self.up.get('hips') == n or n == getattr(self, 'carrier', None):
                pos[n] = ch.v(n + '_at')
                place(n, euler(*ch.v(n)))
        pos['hips'] = ch.v('hips')
        place('hips', qmul(swum(ch.v('swim')), euler(*ch.v('hips_rot'))))
        for n in TRUNK:
            place(n, euler(*ch.v(n)))
        if self.jaw:
            place('jaw', euler(*ch.v('jaw')))
        for s in SIGN:
            place('clav' + s, euler(*ch.v('clav' + s)))
        return wq, wp, rot, pos, place

    def solve(self, ch):
        wq, wp, rot, pos, place = self.trunk(ch)
        said = []

        def world(n, q):
            place(n, qmul(qinv(wq[self.up[n]]), q))

        for s in SIGN:
            self.arm(s, ch, wq, wp, place, world, said)
        waiting = [n for n in self.free if n not in wq]
        chains = list(self.chains.items())
        while waiting or chains:  # (each when what bears it is placed)
            before = len(waiting) + len(chains)
            for n in [n for n in waiting if self.up[n] in wq]:
                self._freed(n, ch, wq, wp, pos, place)
                waiting.remove(n)
            for name, bones in [c for c in chains if self.up[c[1][0]] in wq]:
                self._chain(name, bones, ch, wq, world)
                chains.remove((name, bones))
            assert len(waiting) + len(chains) < before, f'nothing bears {waiting} {chains}'
        return {k: v for k, v in rot.items() if np.abs(v - IDENT).max() > 1e-9}, {k: v for k, v in pos.items() if np.abs(v).max() > 1e-9}, said

    def _freed(self, n, ch, wq, wp, pos, place):
        q = euler(*ch.v(n))
        pos[n] = ch.v(n + '_at')
        if 'laid_' + n in ch:
            laid, up = ch.v('laid_' + n), self.up[n]
            pos[n] = qrot(qinv(wq[up]), laid[:3] - wp[up]) - self.off[n]
            q = qmul(qinv(wq[up]), turned(laid[3:]))
        place(n, q)

    def _chain(self, name, bones, ch, wq, world):
        own = np.asarray(ch.v(name, np.zeros(3 * len(bones)))).reshape(-1, 3)
        lag = np.asarray(ch.v('lag_' + name, np.zeros(3 * len(bones)))).reshape(-1, 3)
        q = wq[self.up[bones[0]]]
        for k, b in enumerate(bones):
            q = qmul(q, euler(*own[k]))
            world(b, qmul(turned(lag[k]), q))

    def arm(self, s, ch, wq, wp, place, world, said):
        """The `s` arm and its hand, on a trunk already placed."""
        m, size, clav = SIGN[s], self.len[s], 'clav' + s
        facing = wq['chest']
        root = wp[clav] + qrot(wq[clav], self.off['arm' + s])
        target = root + qrot(facing, ch.v('hang' + s))
        pin = ch.v('pin' + s, (0.0,) * 4)
        target = target + (pin[:3] - target) * float(pin[3])
        far, most = float(np.linalg.norm(target - root)), size['arm'] + size['fore']
        if far > most + 0.004:
            said.append(f'hand{s} is {far - most:.3f} m out of reach')
        side = qrot(facing, ch.v('elbow' + s))
        elbow, wrist = two_bone(root, size['arm'], size['fore'], target, side)
        along = (elbow - root) / np.linalg.norm(elbow - root)
        q = aim(wq[clav], self.way['arm' + s], along)
        now, want = qrot(q, self.hook[s]), np.cross(side, target - root)
        want = want / (np.linalg.norm(want) or 1.0)
        want = want - (want @ along) * along
        world('arm' + s, qmul(quat(along, np.degrees(np.arctan2(np.cross(now, want) @ along, now @ want))), q))  # (its hinge square to its bend)
        q = aim(wq['arm' + s], self.way['fore' + s], wrist - elbow)
        roll = float(np.clip(ch.v('roll' + s, (0.0,))[0], *LIMIT['roll']))
        world('fore' + s, qmul(q, quat(self.way['fore' + s], roll * m)))
        flex, dev, twist = (float(np.clip(v, *LIMIT[k])) for v, k in zip(ch.v('wrist' + s), ('flex', 'dev', 'twist')))
        place('hand' + s, qmul(quat(self.way['fore' + s], twist * m), qmul(quat(self.flex[s], flex), quat(self.palm[s], dev * m))))
        curl, thumb = float(ch.v('curl' + s, (0.0,))[0]), float(ch.v('thumb' + s, (0.0,))[0])
        grip, fan = ch.v('grip' + s, (0.0,) * 4), float(ch.v('spread' + s, (0.0,))[0])
        for f, more in zip(FINGERS, grip):
            shut = curl * CLOSE[f] + float(more)
            place(f'{f}a{s}', qmul(quat(self.palm[s], fan * FAN[f] * m), quat(self.hinge[f'{f}a{s}'], 0.85 * shut)))
            place(f'{f}b{s}', quat(self.hinge[f'{f}b{s}'], 1.05 * shut))
        place('tha' + s, quat(self.hinge['tha' + s], 0.55 * thumb))
        place('thb' + s, quat(self.hinge['thb' + s], 0.75 * thumb))
