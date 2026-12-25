"""
How the priests' channels become their bones' turns (docs/creature_models/nasht_kaman_thah.md, Phase 21c). Each man is solved by himself, his channels
and his bones under his own letter (`n_`, `k_`), in his own frame: his feet's middle at nought, he looks along +z.

  at (x, z)                  where he stands from where he was laid       yaw (deg,)  which way he is turned; the pair's base turns each a little to the other
  hips, hips_rot, spine, chest, neck, head, crown, jaw, clav<side>               the trunk's turns, degrees (the hips' place first, metres)
  hand<side> (x, y, z)       where the wrist is, in his frame             elbow<side> which way the elbow points
  ride<side> (0..1)          how far that place, and the elbow's way, go with his breast as it bends and turns from how he stands: a hand kept in a sleeve
  wrist<side> (deg x3)       the hand's turn on its forearm: twisted about it (half of that the forearm's own), bent toward the thumb, closed toward the palm
  curl<side>, thumb<side>    the fingers closed; spread<side> the two pairs of them apart
  drop<side> (0..1)          how far the sleeve's mouth hangs from a raised forearm (1 as cloth does, 0 gathered about a hand put in it)
  foot<side> (x, y, z), foot<side>_rot, toe<side>, knee<side>             the ankle's place ON THE GROUND THEY STAND ON (the pair's frame, not his: a foot
                             stays where it is set while he turns), its turn, the toes bent up, the knee's way in his own frame
  beard<k>, <a robe's column>  added to how each hangs
  lay<column>, lay<column>2    a turn more of a column's two bones, told as one turn (its axis times degrees): the cloth of a man on his knees, on the ground
"""

from __future__ import annotations

import numpy as np

import biped
import drape
from pickman_rig import twist_of, unit
from priests_plan import COLUMNS, MEN, STANDS, beards
from rig import IDENT, between, cross, euler, qinv, qmul, qrot, quat, two_bone

SLEEVE = 26.0  # degrees the mouth of a sleeve falls toward the ground from a forearm held level


class Hand:
    """One hand as it lies at rest: `h` from the wrist to the knuckles, `n` out of the palm, `w` across it out past the thumb."""

    def __init__(self, sk, m, s):
        at = lambda name: sk.head[sk.index(f'{m}_{name}{s}')]  # noqa: E731
        self.wrist = at('hand')
        self.h = unit(sk.tail[f'{m}_hand{s}'] - self.wrist)
        across = at('fa1') - at('fb1')
        self.w = unit(across - (across @ self.h) * self.h)
        self.n = cross(self.w, self.h) * (1.0 if s == 'R' else -1.0)
        self.f = unit(self.wrist - at('fore'))
        self.straight = between(self.h, self.f)  # the hand laid along its forearm
        self.close = cross(self.h, self.n)  # what the fingers close about
        self.m = 1.0 if s == 'L' else -1.0

    def turn(self, twist, thumb, palm):
        """The hand's turn on its forearm, for the wrist's three angles."""
        q = qmul(quat(cross(self.f, qrot(self.straight, self.w)), thumb), qmul(quat(cross(self.f, qrot(self.straight, self.n)), palm), self.straight))
        return qmul(quat(self.f, -self.m * twist), q)


def one(ch, name, fallback=0.0):
    return float(np.ravel(ch.v(name, (fallback,)))[0])


def turned(v):
    """The turn a vector tells: about its own line, by its length in degrees."""
    by = float(np.linalg.norm(v))
    return quat(v / by, by) if by > 1e-6 else IDENT


def told(q):
    """The vector that tells a turn (`turned`), the short way round."""
    w, axis = float(q[3]), np.asarray(q[:3], float)
    if w < 0.0:
        w, axis = -w, -axis
    long = float(np.linalg.norm(axis))
    return axis / long * np.degrees(2.0 * np.arctan2(long, w)) if long > 1e-9 else np.zeros(3)


class Man:
    """One priest's solver."""

    def __init__(self, sk, m):
        self.sk, self.m = sk, m
        self.stand = np.asarray(STANDS[m], float)
        self.hands = {s: Hand(sk, m, s) for s in 'LR'}
        self.breast = None
        self.way, self.long, self.fore = {}, {}, {}  # (`fore`: each forearm's turn before its twist, as last solved, in his own frame)
        for i, name in enumerate(sk.names):
            if name.startswith(m + '_'):
                kids = sk.children(i)
                tip = sk.tail.get(name, sk.head[kids[0]] if kids else sk.head[i] + [0, 0, 0.1])
                self.way[name[2:]], self.long[name[2:]] = unit(tip - sk.head[i]), float(np.linalg.norm(tip - sk.head[i]))

    def solve(self, ch, rot, pos, said):
        sk, m = self.sk, self.m
        get = lambda name, fallback=(0.0, 0.0, 0.0): np.asarray(ch.v(f'{m}_{name}', fallback), float)  # noqa: E731
        num = lambda name, fallback=0.0: one(ch, f'{m}_{name}', fallback)  # noqa: E731
        wq, wp = {}, {}
        moved = {'root': np.array([*np.ravel(get('at', (0.0, 0.0))), 0.0])[[0, 2, 1]], 'hips': get('hips')}

        def put(name, local):
            """A bone's own turn: everything is solved as if he stood where he was laid and looked straight ahead (his root's turn is laid over it)."""
            i = sk.index(f'{m}_{name}')
            rot[f'{m}_{name}'] = local
            if name == 'root':
                wq[name], wp[name] = IDENT, sk.head[i].copy()
                pos[f'{m}_root'] = moved['root']
                return
            above = sk.names[sk.parent[i]][2:]
            if name in moved:
                pos[f'{m}_{name}'] = moved[name]
            wq[name] = qmul(wq[above], local)
            wp[name] = wp[above] + qrot(wq[above], sk.offset(i) + moved.get(name, 0.0))

        def above_of(name):
            return sk.names[sk.parent[sk.index(f'{m}_{name}')]][2:]

        def world(name, q):
            put(name, qmul(qinv(wq[above_of(name)]), q))

        def aimed(above, name, way):
            return qmul(between(qrot(above, self.way[name]), way), above)

        own = lambda p: np.asarray(p, float) + self.stand  # (his own frame's place, where he was laid)  # noqa: E731
        put('root', quat((0.0, 1.0, 0.0), num('yaw')))
        put('hips', euler(*get('hips_rot')))
        for name in ('spine', 'chest', 'neck', 'head', 'crown', 'jaw', 'clavL', 'clavR'):
            put(name, euler(*get(name)))
        for s in 'LR':
            self._arm(s, ch, get, num, put, world, aimed, own, wq, wp, said)
        facing = quat((0.0, 1.0, 0.0), -num('yaw'))
        for s in 'LR':
            i = sk.index(f'{m}_thigh{s}')
            hip = wp['hips'] + qrot(wq['hips'], sk.offset(i))
            stage = np.asarray(ch.v(f'{m}_foot{s}'), float)  # (where it is on the ground, told as his own frame has it)
            target = qrot(facing, stage - self.stand - moved['root']) + self.stand
            far = float(np.linalg.norm(target - hip))
            most = self.long['thigh' + s] + self.long['shin' + s]
            if far > most + 0.004:
                said.append(f'{m}_foot{s} is {far - most:.3f} m out of reach')
            knee, ankle = two_bone(hip, self.long['thigh' + s], self.long['shin' + s], target, get('knee' + s, (0.1 if s == 'L' else -0.1, 0.0, 1.0)))
            world('thigh' + s, aimed(wq['hips'], 'thigh' + s, knee - hip))
            world('shin' + s, aimed(wq['thigh' + s], 'shin' + s, ankle - knee))
            world('foot' + s, qmul(facing, euler(*get(f'foot{s}_rot'))))
            put('toe' + s, euler(-num('toe' + s), 0.0, 0.0))
        self._robe(get, put, wq, wp)
        for b in beards(m):
            put(b[2:], euler(*get(b[2:])))
        self.wq, self.wp = wq, wp  # (as last solved, before his own yaw)
        return wp

    def _stood(self):
        """His breast as he stands: its turn and its place."""
        if self.breast is None:
            from priests_pose import stood
            keys, sk, m = stood(), self.sk, self.m
            q, p = IDENT, sk.head[sk.index(f'{m}_root')]
            for name, extra in (('hips', keys[f'{m}_hips']), ('spine', 0.0), ('chest', 0.0)):
                p = p + qrot(q, sk.offset(sk.index(f'{m}_{name}')) + extra)
                q = qmul(q, euler(*keys[f'{m}_hips_rot' if name == 'hips' else f'{m}_{name}']))
            self.breast = (q, p)
        return self.breast

    def _arm(self, s, ch, get, num, put, world, aimed, own, wq, wp, said):
        sk, m, hand = self.sk, self.m, self.hands[s]
        i = sk.index(f'{m}_arm{s}')
        at = wp['clav' + s] + qrot(wq['clav' + s], sk.offset(i))
        a, b = self.long['arm' + s], self.long['fore' + s]
        target, pole, ride = own(get('hand' + s)), get('elbow' + s), num('ride' + s)
        if ride > 0.0:
            q0, p0 = self._stood()
            gone = qmul(wq['chest'], qinv(q0))
            target = target + ride * (wp['chest'] + qrot(gone, target - p0) - target)
            pole = pole + ride * (qrot(gone, pole) - pole)
        away = target - at
        far = float(np.linalg.norm(away))
        if far > a + b + 0.004:
            said.append(f'{m}_hand{s} is {far - a - b:.3f} m out of reach')
        if far > 0.997 * (a + b):
            target = at + away * (0.997 * (a + b) / far)
        elbow, wrist = two_bone(at, a, b, target, pole)
        above = wq['clav' + s]
        hangs, front = qrot(above, self.way['arm' + s]), qrot(above, unit([0.7 * hand.m, -0.1, 0.7]))
        way = unit(elbow - at)  # (taken round by the front of his shoulder, so it never rolls right over)
        upper = qmul(between(front, way), qmul(between(hangs, front), above))
        fore = aimed(upper, 'fore' + s, wrist - elbow)
        self.fore[s] = fore
        held = qmul(fore, hand.turn(*get('wrist' + s)))
        own_twist = twist_of(qmul(qmul(qinv(fore), held), qinv(hand.straight)), hand.f)
        world('arm' + s, upper)
        world('fore' + s, qmul(fore, quat(hand.f, 0.5 * own_twist)))
        world('hand' + s, held)
        curl, thumb, spread = num('curl' + s), num('thumb' + s), num('spread' + s)
        put('fa1' + s, qmul(quat(hand.n, 0.5 * spread * hand.m), quat(hand.close, 0.92 * curl)))
        put('fa2' + s, quat(hand.close, 1.05 * curl))
        put('fb1' + s, qmul(quat(hand.n, -0.5 * spread * hand.m), quat(hand.close, 1.05 * curl)))
        put('fb2' + s, quat(hand.close, 1.15 * curl))
        put('th' + s, quat(unit(-hand.close), 0.8 * thumb))
        # the sleeve's mouth: falling from a forearm held level or raised, all the way round it alike
        along = unit(wrist - elbow)
        level = float(np.linalg.norm(cross(along, np.array([0.0, -1.0, 0.0]))))
        axis = cross(along, np.array([0.0, -1.0, 0.0])) / max(level, 1e-6)
        fall = SLEEVE * num('drop' + s, 1.0) * min(1.0, level * 1.15) * (1.0 if along[1] < 0.55 else 0.6)
        world('sleeve' + s, qmul(quat(axis, fall), wq['fore' + s]))
        own_swing = get('sleeve' + s)  # (and whatever it swings of its own)
        if np.abs(own_swing).max() > 1e-9:
            put('sleeve' + s, qmul(qmul(qinv(wq['fore' + s]), wq['sleeve' + s]), euler(*own_swing)))

    def _robe(self, get, put, wq, wp):
        """His skirts' columns, hung from the hips toward plumb, pushed out by whichever thigh presses on them, and below the fold by a shin that swings
        past its room (biped.Rig._cloth's rule, a man's own)."""
        hips = wq['hips']
        swing, shins = [], []
        for s in 'LR':
            for limb, into in (('thigh', swing), ('shin', shins)):
                d = qrot(qinv(hips), qrot(wq[limb + s], self.way[limb + s]))
                into.append(np.degrees(np.arctan2(d[2], -d[1])))  # + forward
        for column in COLUMNS:
            way, follow, slack = drape.PUSH[column]
            push = max(0.0, (max(swing) if way == 'front' else -min(swing)) - slack) * follow
            sign = -1.0 if way == 'front' else 1.0
            own, low = get('tail' + column), get(f'tail{column}2')
            put('tail' + column, qmul(euler(own[0] + sign * push, own[1], own[2]), turned(get('lay' + column))))
            shin = max(shins) if way == 'front' else -min(shins)
            hem = max((1.0 - biped.FALL) * push, max(0.0, shin - biped.ROOM) * follow)
            put(f'tail{column}2', qmul(euler(low[0] + sign * hem - sign * push, low[1], low[2]), turned(get(f'lay{column}2'))))


LIMITS = ((-88.0, 88.0), (-26.0, 24.0), (-68.0, 72.0))  # how far a wrist goes: twisted (with the forearm), toward the thumb, toward the palm


def faced(hand, fore, palm, fingers, firm=0.004):
    """The wrist's three angles that turn `hand`'s palm to face `palm` and its fingers to point along `fingers` (his own frame's ways), as near as a
    wrist can from a forearm turned by `fore`."""
    from scipy.optimize import least_squares
    want_n, want_h = unit(np.asarray(palm, float)), unit(np.asarray(fingers, float))

    def off(a):
        q = qmul(fore, hand.turn(*(a * 60.0)))
        return np.concatenate([1.5 * (qrot(q, hand.n) - want_n), qrot(q, hand.h) - want_h, firm * a * 60.0 / 10.0])
    lo, hi = np.array(LIMITS).T / 60.0
    best = min((least_squares(off, np.array([t / 60.0, 0.0, 0.1]), bounds=(lo, hi)) for t in (-60.0, 0.0, 60.0)), key=lambda r: r.cost)
    q = qmul(fore, hand.turn(*(best.x * 60.0)))
    return best.x * 60.0, float(np.degrees(np.arccos(np.clip(qrot(q, hand.n) @ want_n, -1, 1))))


class Pair:
    """Both men."""

    def __init__(self, sk):
        self.sk = sk
        self.men = {m: Man(sk, m) for m in MEN}

    def solve(self, ch):
        rot, pos, said = {}, {}, []
        for man in self.men.values():
            man.solve(ch, rot, pos, said)
        return {k: v for k, v in rot.items() if np.abs(v - IDENT).max() > 1e-9}, {k: v for k, v in pos.items() if np.abs(v).max() > 1e-9}, said
