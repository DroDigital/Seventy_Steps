"""
What goes on four feet and is made in code (docs/FAUNA_REALMS.md, "How a body is made in code"): the rabbits, the fox, the deer and their like share one
skeleton, one way of standing and one way of going, each with its own measures. A `Frame` is given the joints of one of them as it stands; a moment of its
life is a `Stance` (small.py), and `posed` makes the joints' turns of that: the back and the neck turned as told, the head held where it looks in the world
whatever goes on under it, and the feet where they are put, the legs bent to reach them and the heel let up as far as they must. So nothing slides and
nothing is stretched, and a clip is written in what an animal does.

Parts of a stance: `at` (metres its hips are carried); `hips`, `spine`, `chest`, `neck`, `neck2` (pitch, yaw, roll in degrees, each on the one before; above
zero the pitch takes what is ahead down); `look` (yaw, pitch, tilt of the head in the world) and `nod` (pitch, yaw, roll laid on that); `jaw`; `ears`, `earL`,
`earR`, `tip` + those (the ears' ends); `tail1`.., or `way1`..: where each piece of the tail points in the world, whatever its body does (degrees aside to
its left from straight behind, above the level, roll); for each foot (`footL`, `footR` behind, `pawL`, `pawR` before): its name (metres it is carried from where it
stands), `roll` + name (toes down above zero, turned out), `heel` + name (degrees its heel is up off where it is at rest), `borne` + name
(0..1: how far it is no foot on the ground but a hand the body carries: what is said of it is then said in the breast's own axes).
"""

from __future__ import annotations

from dataclasses import dataclass, field

import numpy as np

import small
from small import IDENT, TAU, Stance, between, euler, qinv, qmul, qrot, ramp, two_bone

LEGS = {'foot': ('thigh', 'shin', 'hock', 'hips'), 'paw': ('arm', 'fore', 'wrist', 'chest')}  # each foot's limb, from the body down, and what it hangs on


@dataclass
class Frame:
    """An animal's measures: `joints` {name: (x, y, z)} as it stands (the left limbs; the right are their mirror), and which way its middle joints go."""
    joints: dict
    tail: list = field(default_factory=list)  # the tail's joints, root first
    poles: dict = field(default_factory=lambda: {'foot': (0.25, 0.1, 1.0), 'paw': (0.15, 0.1, -1.0)})  # which way a knee goes, and an elbow: out, up, ahead
    more: list = field(default_factory=list)  # bones of its own [(name, what it hangs on, where)]: each turned as its name says in a stance, and carried (metres, in its parent's axes) as its name + '@' does
    either: bool = False  # whether a heel may be let down as well as up for a foot to reach where it is put (a long fore leg put out before it)
    lets: float = 8.0  # ...and how many degrees: a foot that is thrown far ahead comes down before its heel
    sk: object = None

    def __post_init__(self):
        J = self.joints
        out = [('stand', None, (0.0, 0.0, 0.0)), ('hips', 'stand', J['hips']), ('spine', 'hips', J['spine']), ('chest', 'spine', J['chest']), ('neck', 'chest', J['neck'])]
        above = 'neck'
        if 'neck2' in J:
            out.append(('neck2', 'neck', J['neck2']))
            above = 'neck2'
        out.append(('head', above, J['head']))
        if 'jaw' in J:
            out.append(('jaw', 'head', J['jaw']))
        if 'earL' in J:
            out.append(('earL', 'head', J['earL']))
        if 'earTipL' in J:
            out.append(('earTipL', 'earL', J['earTipL']))
        for i, at in enumerate(self.tail):
            out.append((f'tail{i + 1}', f'tail{i}' if i else 'hips', at))
        for foot, (a, b, c, on) in LEGS.items():
            out += [(a + 'L', on, J[a + 'L']), (b + 'L', a + 'L', J[b + 'L']), (c + 'L', b + 'L', J[c + 'L']), (foot + 'L', 'stand', J[foot + 'L'])]
        self.sk = small.skeleton(out + self.more)
        self.back = ['hips', 'spine', 'chest', 'neck'] + (['neck2'] if 'neck2' in J else [])

    def at(self, bone):
        return self.sk.head[self.sk.index(bone)]

    def has(self, bone):
        return bone in self.sk.names

    def posed(self, s: Stance) -> dict:
        out, off, q, at = {}, {}, {}, {}
        off['hips'] = np.array(s['at'], float)
        q['hips'] = out['hips'] = euler(*s['hips'])
        at['hips'] = self.at('hips') + off['hips']
        for above, bone in zip(self.back, self.back[1:]):
            out[bone] = euler(*s[bone])
            q[bone] = qmul(q[above], out[bone])
            at[bone] = at[above] + qrot(q[above], self.at(bone) - self.at(above))
        yaw, pitch, tilt = s['look']
        last = self.back[-1]
        looks = qmul(euler(pitch, yaw, tilt), euler(*s['nod']))
        out['head'] = qmul(qinv(q[last]), looks)
        q['head'] = looks
        if self.has('jaw'):
            out['jaw'] = euler(*s['jaw'])
        for side, m in (('L', 1.0), ('R', -1.0)):
            for bone, said in (('ear', s['ears'] + s['ear' + side]), ('earTip', s['tips'] + s['tip' + side])):
                if self.has(bone + side):
                    out[bone + side] = euler(said[0], m * said[1], m * said[2])
            for foot in LEGS:
                self._leg(s, foot, side, m, q, at, out, off)
        if 'way1' in s:
            self._tail(s, q['hips'], out)
        else:
            for i in range(len(self.tail)):
                out[f'tail{i + 1}'] = euler(*s[f'tail{i + 1}'])
        for name, _, _ in self.more:
            for side, m in ((('L', 1.0), ('R', -1.0)) if name.endswith('L') else (('', 1.0),)):
                own = name[:-1] + side if side else name
                both = name[:-1] if side else None
                turn, way = s[own] + (s[both] if both else 0.0), s[own + '@'] + (s[both + '@'] if both else 0.0)
                out[own] = euler(turn[0], m * turn[1], m * turn[2])
                off[own] = way * (m, 1.0, 1.0)
        out['at'] = off
        return out

    def _tail(self, s, by, out):
        """Its tail laid as it is told to point in the world: each piece turned the shortest way from how it was made."""
        for i in range(len(self.tail)):
            here = np.asarray(self.tail[i], float)
            lies = np.asarray(self.tail[i + 1], float) - here if i + 1 < len(self.tail) else here - np.asarray(self.tail[i - 1], float)
            aside, up, roll = np.radians(s[f'way{i + 1}'])
            to = np.array([np.sin(aside) * np.cos(up), np.sin(up), -np.cos(aside) * np.cos(up)])
            own = qmul(between(lies, to), euler(0.0, 0.0, np.degrees(roll)))
            out[f'tail{i + 1}'] = qmul(qinv(by), own)
            by = own

    def _leg(self, s, foot, side, m, q, at, out, off):
        a, b, c, on = (n + side if n not in self.back else n for n in LEGS[foot])
        f = foot + side
        by = q[on]
        slid = np.asarray(s[a], float) * (1.0, 1.0, 1.0)  # (a shoulder that slides on the ribs: metres, in the chest's own axes)
        root = at[on] + qrot(by, self.at(a) - self.at(on) + slid)
        if np.any(slid):
            off[a] = slid
        pitch, turn, _ = s['roll' + f]
        to = self.at(f) + s[f]
        cannon = self.at(f) - self.at(c)  # from its heel down to its toes
        la, lb = np.linalg.norm(self.at(b) - self.at(a)), np.linalg.norm(self.at(c) - self.at(b))
        heel = float(s['heel' + f][0])
        facing = euler(0.0, m * turn, 0.0)
        borne = float(s['borne' + f][0]) if 'borne' + f in s else 0.0
        if borne > 0.0:
            to = to + borne * (at[on] + qrot(by, self.at(f) + s[f] - self.at(on)) - to)
            own = qmul(by, facing)
            facing = facing + borne * (own * np.sign(float(facing @ own) or 1.0) - facing)
            facing = facing / np.linalg.norm(facing)
        reach = 0.985 * (la + lb)
        ways = [k for n in range(0, 100, 4) for k in ((n, -n) if self.either and heel - n > -self.lets else (n,))]
        nearest, best = 1e9, ways[0]
        for more in ways:  # the heel comes up as far as the leg must to reach
            far = np.linalg.norm(to - qrot(qmul(facing, euler(heel + more, 0.0, 0.0)), cannon) - root)
            if far < nearest:
                nearest, best = far, more
            if far <= reach:
                best = more
                break
        held = qmul(facing, euler(heel + best, 0.0, 0.0))  # (where no way reaches, the one that comes nearest)
        ankle = to - qrot(held, cannon)
        out_, up, ahead = self.poles[foot]
        pole = qrot(by, np.array([m * out_, up, ahead]))
        mid, tip = two_bone(root, la, lb, ankle, pole)
        upper = between(self.at(b) - self.at(a), mid - root)
        lower = between(self.at(c) - self.at(b), tip - mid)
        out[a], out[b] = qmul(qinv(by), upper), qmul(qinv(upper), lower)
        out[c] = qmul(qinv(lower), held)
        out[f] = qmul(facing, euler(pitch, 0.0, 0.0))
        off[f] = tip + qrot(held, cannon) - self.at(f)


# ---- going along ----

def cyc(p, keys):
    """A value that goes round with the stride: `keys` [(where in it 0..1, value)], smooth through every one of them, and closed."""
    at = np.array([k[0] for k in keys], float)
    v = np.array([k[1] for k in keys], float)
    n = len(at)
    p = p % 1.0
    i = int(np.searchsorted(at, p, side='right')) - 1
    wrap = lambda k: (at[k % n] + (k // n), v[k % n])  # noqa: E731
    (t0, v0), (t1, v1), (t2, v2), (t3, v3) = (wrap(i + k) for k in (-1, 0, 1, 2))
    if p < at[0]:
        p = p + 0.0
    h = t2 - t1
    u = (p - t1) / h
    m1 = (v2 - v0) / (t2 - t0) * h
    m2 = (v3 - v1) / (t3 - t1) * h
    return (2 * u ** 3 - 3 * u * u + 1) * v1 + (u ** 3 - 2 * u * u + u) * m1 + (3 * u * u - 2 * u ** 3) * v2 + (u ** 3 - u * u) * m2


@dataclass
class Step:
    """How one pair of feet goes: the share of the stride each is down (`duty`), metres it is off the ground at the height of its swing, degrees the heel is up
    as it leaves, how far the limb folds as it comes forward, how the toes hang then, and metres the middle of its tread is ahead of where it stands."""
    duty: float
    lift: float
    heel: float = 30.0
    fold: float = 25.0
    hang: float = 30.0
    mid: float = 0.0


def step(s: Stance, foot: str, p: float, how: Step, pace: float, own=1.0):
    """One foot at `p` of its stride (0: set down), `pace` metres to a stride: on the ground it goes back as fast as the ground does, and off it is brought forward."""
    p = p % 1.0
    half = 0.5 * pace * how.duty
    if p < how.duty:
        t = p / how.duty
        z, y = half * (1 - 2 * t), 0.0
        heel, roll = how.heel * float(ramp(0.5, 1.0, t)), 0.0
    else:
        t = (p - how.duty) / (1 - how.duty)
        w = t - 0.16 * np.sin(TAU * t)  # (it leaves with the ground, and comes down with it)
        z = half * (2 * w - 1)
        y = how.lift * own * float(np.sin(np.pi * t ** 0.85))
        heel = how.heel * float(ramp(0.45, 0.0, t)) + how.fold * small.swing(t * 1.25)
        roll = how.hang * small.swing(t * 1.3) - 0.35 * how.hang * small.swing((t - 0.55) / 0.45)
    s.add(foot, (0.0, y, how.mid + z)).add('heel' + foot, (heel, 0, 0)).add('roll' + foot, (roll, 0, 0))


@dataclass
class Leap:
    """
    A bound from both hind feet to both fore feet: the hind push from 0 to `push`, all four are off the ground until `land`, the fore are down until `off`, and
    the hind come through under them to be set down at 1. `high`: metres it rises; `tuck`: how far the feet are drawn up in the air; `late`: how far one of a pair
    comes after the other; `reach`: metres the fore feet are put out before it, `back`: the hind are left behind.
    """
    push: float
    land: float
    off: float
    high: float
    reach: float
    back: float
    tuck: float = 0.05
    late: float = 0.03


def leap(s: Stance, p: float, how: Leap, pace: float, own=1.0):
    """The feet and the height of a leap at `p` of it, `pace` metres long."""
    p = p % 1.0
    air = how.land - how.push
    t = np.clip((p - how.push) / air, 0.0, 1.0)
    rise = how.high * own * 4 * t * (1 - t) if how.push < p < how.land else 0.0
    s.add('at', (0.0, rise, 0.0))
    for side, m in (('L', 0.0), ('R', 1.0)):
        _down(s, 'foot' + side, (p - how.late * m) % 1.0, 0.0, how.push, pace, rise, how, hind=True)
        _down(s, 'paw' + side, (p - how.late * m * 1.6) % 1.0, how.land, how.off, pace, rise, how, hind=False)


def _down(s, foot, p, a, b, pace, rise, how, hind):
    """A foot that is on the ground from `a` to `b` of the leap, and carried by the body between."""
    ahead = how.back * 0.9 if hind else how.reach  # where it is set down, ahead of where it stands...
    left = ahead - (b - a) * pace  # ...and where the ground has carried it to as it leaves
    if a <= p < b:
        t = (p - a) / (b - a)
        s.add(foot, (0.0, 0.0, ahead + (left - ahead) * t))
        s.add('heel' + foot, (46.0 * float(ramp(0.35, 1.0, t)) if hind else 24.0 * float(ramp(0.5, 1.0, t)), 0, 0))
        return
    t = ((p - b) % 1.0) / (1.0 - (b - a))
    w = float(ramp(0.10, 0.94, t))
    hangs = float(ramp(0.5, 0.0, t))
    up = how.tuck * np.sin(np.pi * t) ** 0.8
    s.add(foot, (0.0, max(0.0, rise * (1 - 0.25 * hangs)) + up, left + (ahead - left) * w - 0.25 * how.back * hangs * np.sin(np.pi * min(1.0, 2 * t)) * (1 if hind else -0.4)))
    s.add('heel' + foot, ((46.0 if hind else 24.0) * hangs + 30.0 * small.swing(t * 1.2), 0, 0)).add('roll' + foot, (42.0 * hangs + 18.0 * small.swing(t * 1.3) - 12.0 * small.swing((t - 0.6) / 0.4), 0, 0))


# ---- small doings ----

def breath(s: Stance, f, n, times, deep=1.0):
    """Breathing, whole breaths to the loop: the ribs first and the loins after them."""
    a = TAU * times * f / n
    s.add('at', (0.0, 0.0012 * deep * np.sin(a), 0.0)).add('spine', (0.7 * deep * np.sin(a), 0, 0)).add('chest', (-0.8 * deep * np.sin(a - 0.8), 0, 0))


def flick(s: Stance, f, at, ear, far=1.0):
    """An ear turned to something and back, its end after it."""
    s.add('ear' + ear, (4.0, 32.0, -9.0), far * small.beat(f, at, 22)).add('ear' + ear, (0.0, 14.0, 4.0), far * small.rung(f, at + 7, 6, 6))
    s.add('tip' + ear, (-12.0, 10.0, 0.0), far * small.beat(f - 4, at, 24))


def shake(s: Stance, f, at, far=1.0):
    """A shake of the head, the ears flung after it."""
    a = small.rung(f, at, 9, 9) * far
    s.add('nod', (0.0, 4.0 * a, 13.0 * a)).add('earL', (10.0 * abs(a), 0.0, -26.0 * small.rung(f - 3, at, 9, 10) * far)).add('earR', (10.0 * abs(a), 0.0, 26.0 * small.rung(f - 3, at, 9, 10) * far))


def mirrored(s: Stance) -> Stance:
    """The same moment the other way about: left for right."""
    out = Stance()
    for part, v in s.items():
        side = part[-1:] in 'LR' and part[-2:-1] != '' and not part.startswith('way')
        name = part[:-1] + ('R' if part[-1] == 'L' else 'L') if side else part
        foot = part in ('footL', 'footR', 'pawL', 'pawR', 'at')
        ear = part.startswith(('ear', 'tip')) or part.startswith(('roll', 'heel'))
        turn = (-v[0], v[1], v[2]) if foot else (-v[0], v[1], -v[2]) if part == 'look' or part.startswith('way') else tuple(v) if ear else (v[0], -v[1], -v[2])
        out[name] = np.array(turn, float)
    return out


def still(f, n, poses, turn):
    """`poses` [(frame, three numbers)] held one after another over a loop (small.looks), each come to in `turn` frames."""
    return small.looks(f, n, poses, turn)


__all__ = ['Frame', 'Step', 'Leap', 'Stance', 'step', 'leap', 'cyc', 'breath', 'flick', 'shake', 'still', 'mirrored', 'IDENT', 'TAU', 'ramp']
