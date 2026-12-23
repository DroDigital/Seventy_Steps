"""
Rhan-Tegoth's pose from his clips' channels (rhan_tegoth_clips.py and the rest): a globe carried on six limbs that bend like ropes.

Channels (metres, or degrees; a limb in its name, `s`: fL fR the front pair, mL mR the central, hL hR the hind):
    root, root_rot              the globe moved, and turned (pitch, yaw, roll) about its middle
    low, breast                 its haunches' and its breast's own give
    look, level, head           the way the head faces (0: ahead), how far it is held there against the globe's turning, and its own turn
    thrust                      the head pushed out of the breast (+) or drawn into it
    prob, prob_wave             the proboscis curled (up, to his left; the whole of it), and a wave down it (degrees up, degrees aside, turns)
    prob_long, prob_at, prob_on stretched by so many metres; pointed at a place, by this share
    eye<i>, sink<i>             an eye turned (down, to his left), and drawn back into its folds (metres)
    gill, gill<i><s>            every fold of the gills spread, and each one's own
    claw<s>, ride<s>            where the points of its claw are; how far they are carried by the globe instead of the ground
    aim<s>, palm<s>, bow<s>     the way the claw points, the way its palm faces, the way the limb bows
    curl<s>, ripple<s>, sway<s> its outer half bent more; a wave along it in the plane it bends in, and across it (radians, turns)
    jaw<s>                      the claw open (degrees each jaw)
    lock<k>, lock_wave, locks   a lock swung (down, aside), a wave down every one of them (degrees, turns), all of them lifted
    comb, combT M B H           the fur combed over him (pitch, yaw, roll), and over the breast, the middle, the haunches, the head alone
    hold, twist, sag            1: the hide is between the central pair's claws; how far it is twisted from hand to hand; how far it hangs
    fell, fell_rot, fold        where it is when it is not held, how it is turned, how far its ends are folded up
    morph_..., scale_<bone>     the skin's shapes (rhan_tegoth_morphs.py) and swells (scales.py)

A claw goes on from its limb: it never bends at the wrist past `BEND`, and what it is turned about the limb is shared down the whole of that.
The points of a claw on the ground stay where they are set while the globe moves over them.
"""

from __future__ import annotations

from math import atan2, degrees, radians, sin, tau

import numpy as np

from rig import IDENT, between, euler, qinv, qmul, qnorm, qrot, quat, slerp

import rhan_tegoth_arc as arc
import rhan_tegoth_pieces as pieces
import rhan_tegoth_rig as rig_
from rhan_tegoth_arc import square, unit
from rhan_tegoth_rig import EYES, FURS, GILLS, HIDE_BONES, LIMBS, LOCKS, LOCK_BONES, PROB

BEND = 68.0  # the most a claw bends at its wrist
TWIST = 150.0  # the most a limb is twisted from its root to its claw
NOD = 52.0  # the most the head turns in the breast
SHORT = 0.012  # a claw further than this from where it was set on the ground is said
PROB_SHARE = (0.10, 0.17, 0.22, 0.25, 0.26)  # how a curl is shared down the proboscis
GRIP = np.array([0.0, 0.055, 0.115])  # the place between the points of a claw's jaws that holds the hide
UP = {'f': 'breast', 'm': 'root', 'h': 'low'}
UPWARD = np.array([0.0, 1.0, 0.0])
AWAY = np.array([0.0, 1.10, 0.10])  # where rhan_tegoth_morphs.py's `away` draws it to
CLEAR = 0.05  # how far off the floor what he holds is kept


def laid(d0, n0, d1, n1):
    """The turn that carries the way d0 onto d1, and n0 (square to it) onto n1 (square to d1)."""
    q = between(d0, d1)
    m = qrot(q, n0)
    return qmul(quat(d1, degrees(atan2(float(np.cross(m, n1) @ d1), float(m @ n1)))), q)


def of_matrix(m):
    """The quaternion of a turn given by its columns."""
    q0 = between(np.array([0.0, 1.0, 0.0]), m[:, 1])
    x = qrot(q0, np.array([1.0, 0.0, 0.0]))
    return qnorm(qmul(quat(m[:, 1], degrees(atan2(float(np.cross(x, m[:, 0]) @ m[:, 1]), float(x @ m[:, 0])))), q0))


def held(v, low, high):
    return float(min(max(float(v), low), high))


def one(ch, name, default=0.0):
    return float(np.asarray(ch.get(name, default), float).ravel()[0])


class Poser:
    def __init__(self, sk):
        self.sk = sk
        self.at = {n: i for i, n in enumerate(sk.names)}
        self.rest = [np.asarray(h, float) for h in sk.head]
        self.limb = {s: self._limb_of(s) for s in LIMBS}
        self.lock = [self._lock_of(k) for k in range(LOCKS)]
        self.line = rig_.prob_line()
        self.face = unit(self.line[-1] - self.line[0])
        self.eye = [unit(self.rest[self.at[n]] - rig_.FACE) for n in EYES]
        self.gill = {n: self._gill_of(n) for n in GILLS}

    # -- what is at rest ------------------------------------------------------------------------------------------------------------

    def _limb_of(self, s):
        shoulder, claw, bow, aim, palm = rig_.limb(s)
        p, n = rig_.chain(s)
        way = [unit(b - a) for a, b in zip(p[:-1], p[1:])]
        frame = rig_.frame(aim, palm)
        return {'up': UP[s[0]], 'shoulder': shoulder, 'claw': claw, 'bow': unit(bow), 'aim': aim, 'palm': palm, 'way': way, 'normal': [square(n, d) for d in way],
                'frame': of_matrix(frame), 'turn': self._turned(way[-1], square(n, way[-1]), aim, palm)}

    @staticmethod
    def _turned(d, n, aim, palm):
        """How far a claw's palm is round its limb's end from the way square to the plane that bends in (degrees)."""
        q = between(d, aim)
        m = qrot(q, n)
        return degrees(atan2(float(np.cross(m, palm) @ aim), float(m @ palm)))

    def _lock_of(self, k):
        out, fall = rig_.lock_root(k)
        p = rig_.lock(k)
        way = unit(p[-1] - p[0])
        side = unit(np.cross(out, fall))
        return {'down': side, 'aside': unit(np.cross(way, side)), 'lift': side}

    def _gill_of(self, n):
        i, s = int(n[4]), n[5]
        a, b = pieces.gill_line(i, s)
        up = square(UPWARD, unit(b - a))
        return {'axis': up * -rig_.sign(s)}

    # -- the globe and the head -----------------------------------------------------------------------------------------------------

    def _put(self, name, own, by=None):
        i = self.at[name]
        up = self.sk.parent[i]
        q, p = self.world[up]
        off = self.rest[i] - self.rest[up] + (0.0 if by is None else by)
        self.rot[name] = own
        if by is not None:
            self.pos[name] = np.asarray(by, float)
        self.world[i] = (qnorm(qmul(q, own)), p + qrot(q, off))

    def carried(self, bone, p):
        q, at = self.world[self.at[bone]]
        return at + qrot(q, np.asarray(p, float) - self.rest[self.at[bone]])

    def _trunk(self, ch):
        q = euler(*ch.v('root_rot'))
        self.rot['root'], self.pos['root'] = q, ch.v('root')
        self.world[self.at['root']] = (q, self.rest[self.at['root']] + ch.v('root'))
        for n in ('low', 'breast'):
            self._put(n, euler(*ch.v(n)))
        up = self.world[self.at['breast']][0]
        share = held(one(ch, 'level', 0.6), 0.0, 1.0)
        want = qmul(slerp(up, IDENT, share), euler(*ch.v('look')))
        own = qmul(qinv(up), want)
        angle = 2.0 * degrees(np.arccos(min(1.0, abs(float(own[3])))))
        own = own if angle <= NOD else slerp(IDENT, own, (NOD + 0.25 * min(angle - NOD, 40.0)) / angle)
        self._put('head', qmul(own, euler(*ch.v('head'))), one(ch, 'thrust') * unit(rig_.FACE - rig_.HEAD))

    def _proboscis(self, ch):
        up, side = ch.v('prob', (0.0, 0.0))[:2]
        rise, aside, turns = ch.v('prob_wave')
        over = np.array([1.0, 0.0, 0.0])
        cross = np.cross(self.face, over)
        long = one(ch, 'prob_long') / PROB
        own = []
        for i, share in enumerate(PROB_SHARE):
            a = tau * (turns - 0.17 * i)
            deep = 0.35 + 0.16 * i
            own.append(qmul(quat(cross, side * share + aside * deep * sin(a + 1.3)), quat(over, -up * share + rise * deep * sin(a))))
        on = held(one(ch, 'prob_on'), 0.0, 1.0)
        if on > 0.0:
            q, at = self.world[self.at['head']]
            root = at + qrot(q, self.line[0] - self.rest[self.at['head']])
            tip, turn = np.zeros(3), IDENT
            for i, o in enumerate(own):
                turn = qmul(turn, o)
                tip = tip + qrot(turn, self.line[i + 1] - self.line[i] + self.face * long)
            want = qrot(qinv(q), ch.v('prob_at') - root)
            own[0] = qmul(slerp(IDENT, between(unit(tip), unit(want)), on), own[0])
        for i, o in enumerate(own):
            self._put(f'prob{i}', o, self.face * long if i else None)

    def _features(self, ch):
        for i, n in enumerate(EYES):
            down, left = ch.v(n, (0.0, 0.0))[:2]
            self._put(n, euler(down, left, 0.0), -one(ch, f'sink{i}') * self.eye[i])
        spread = one(ch, 'gill')
        for n, g in self.gill.items():
            self._put(n, quat(g['axis'], held((spread + one(ch, n)) * (1.0 - 0.12 * int(n[4])), -16.0, 38.0)))
        lift = one(ch, 'locks')
        deep, turns = ch.v('lock_wave', (0.0, 0.0))[:2]
        for k, g in enumerate(self.lock):
            down, aside = ch.v(f'lock{k}', (0.0, 0.0))[:2]
            for i in range(LOCK_BONES):
                a = tau * (turns - 0.19 * i + 0.137 * k * 2.0)
                own = (0.55 + 0.30 * i)
                share = (0.40, 0.27, 0.19, 0.14)[i]
                self._put(f'lock{k}{"abcd"[i]}', qmul(quat(g['aside'], aside * share + 0.8 * deep * own * sin(a + 1.7)), quat(g['down'], (down - lift) * share + deep * own * sin(a))))
        whole = euler(*ch.v('comb'))
        for n in FURS:
            self._put(n, qmul(whole, euler(*ch.v('comb' + n[-1]))))

    # -- the limbs ------------------------------------------------------------------------------------------------------------------

    def _limb(self, s, ch):
        g = self.limb[s]
        uq, up = self.world[self.at[g['up']]]
        root = up + qrot(uq, g['shoulder'] - self.rest[self.at[g['up']]])
        ride = held(one(ch, 'ride' + s), 0.0, 1.0)
        want, aim, palm = ch.v('claw' + s, g['claw']), unit(ch.v('aim' + s, g['aim'])), ch.v('palm' + s, g['palm'])
        bow = unit(ch.v('bow' + s, g['bow']))
        if ride > 0.0:
            body, turn = self.world[self.at['root']], slerp(IDENT, self.world[self.at['root']][0], ride)
            want = want + (body[1] + qrot(body[0], want - rig_.MIDDLE) - want) * ride
            aim, palm = qrot(turn, aim), qrot(turn, palm)
        bow = qrot(slerp(IDENT, uq, 0.4 + 0.6 * ride), bow)
        ripple, sway = ch.v('ripple' + s, (0.0, 0.0))[:2], ch.v('sway' + s, (0.0, 0.0))[:2]
        curl = rig_.CURL + one(ch, 'curl' + s)
        for _ in range(4):
            palm = square(palm, aim)
            wrist = rig_.paw_place(rig_.WRIST_AT, aim, palm, want)
            p, n = arc.curve(root, wrist, bow, rig_.BONE, ripple, sway, curl)
            last = unit(p[-1] - p[-2])
            off = degrees(np.arccos(np.clip(float(last @ aim), -1.0, 1.0)))
            if off <= BEND + 0.5:
                break
            aim = unit(qrot(quat(np.cross(aim, last), off - BEND), aim))
        short = float(np.linalg.norm(p[-1] - wrist))
        if short > SHORT and ride < 0.3:
            self.said.append(f'claw{s} is {short:.4f} m out of reach')
        way = [unit(b - a) for a, b in zip(p[:-1], p[1:])]
        twist = self._turned(way[-1], square(n, way[-1]), aim, palm) - g['turn']
        twist = held((twist + 180.0) % 360.0 - 180.0, -TWIST, TWIST)
        before = uq
        for i in range(arc.BONES):
            q = laid(g['way'][i], g['normal'][i], way[i], square(n, way[i]))
            q = qmul(quat(way[i], twist * (i + 0.5) / arc.BONES), q)
            self.rot[f'{s}{i}'] = qmul(qinv(before), q)
            self.world[self.at[f'{s}{i}']] = (q, p[i])
            before = q
        paw = qmul(of_matrix(rig_.frame(aim, palm)), qinv(g['frame']))
        self.rot['paw' + s] = qmul(qinv(before), paw)
        self.world[self.at['paw' + s]] = (paw, p[-1])
        open_ = held(one(ch, 'jaw' + s), -14.0, 46.0)
        ahead = rig_.frame(g['aim'], g['palm'])[:, 2]
        for j, o in (('A', 1.0), ('B', -1.0)):
            self._put('jaw' + j + s, quat(ahead, o * open_))

    # -- the hide -------------------------------------------------------------------------------------------------------------------

    def _hide(self, ch):
        hold, gone = held(one(ch, 'hold', 1.0), 0.0, 1.0), held(one(ch, 'morph_away'), 0.0, 1.0)
        rq, rp = self.world[self.at['root']]
        ends = []
        for s in ('mL', 'mR'):
            q, at = self.world[self.at['paw' + s]]
            g = self.limb[s]
            grip = rig_.paw_place(GRIP, g['aim'], g['palm'], g['claw'])
            ends.append(at + qrot(q, grip - self.rest[self.at['paw' + s]]))
        along = unit(ends[1] - ends[0])
        far = float(np.linalg.norm(ends[1] - ends[0]))
        upper = square(ch.v('hide_up', (0.0, 0.62, 0.79)), along)
        twist, sag = one(ch, 'twist'), one(ch, 'sag', 0.05)
        room = min(ends[0][1], ends[1][1]) - max(sag, 0.0) - CLEAR  # (it hangs from the claws by its upper edge: near the floor it is held out flat)
        if upper[1] * rig_.HIDE[1] > room:
            rise = max(room / rig_.HIDE[1], 0.0)
            upper = square(np.array([0.0, rise, np.sqrt(1.0 - rise * rise)]), along)
        out = ends[0] - along * 0.05, far + 0.10
        lean = radians(38.0)
        rest_up = np.array([0.0, np.cos(lean), np.sin(lean)])
        fq, fold = euler(*ch.v('fell_rot')), one(ch, 'fold')
        for k in range(HIDE_BONES):
            t = (k + 0.5) / HIDE_BONES
            at = out[0] + along * out[1] * t - UPWARD * sag * 4.0 * t * (1.0 - t)
            tilt = -4.0 * sag * (1.0 - 2.0 * t) / max(out[1], 0.1)
            d = unit(along + UPWARD * tilt)
            q = laid(np.array([-1.0, 0.0, 0.0]), rest_up, d, square(upper, d))
            q = qmul(quat(d, twist * (t - 0.5)), q)
            if hold < 1.0:
                x = (0.5 - t) * rig_.HIDE[0]
                bend = radians(fold) * (0.5 - t) * 2.0
                flat = np.array([x * np.cos(0.6 * bend), abs(x) * np.sin(abs(bend)) * 0.9, 0.0])
                loose_at = ch.v('fell', (0.0, 0.06, 1.4)) + qrot(fq, flat)
                loose_q = qmul(fq, qmul(quat((0.0, 0.0, 1.0), degrees(bend)), quat((1.0, 0.0, 0.0), 52.0)))
                at, q = loose_at + (at - loose_at) * hold, slerp(loose_q, q, hold)
                at = at - qrot(q, AWAY - self.rest[self.at[f'hide{k}']]) * gone  # (put away it shrinks where it lies, a strip at a time, each to its own middle)
            i = self.at[f'hide{k}']
            own = qmul(qinv(rq), q)
            self.rot[f'hide{k}'] = own
            self.pos[f'hide{k}'] = qrot(qinv(rq), at - rp) - (self.rest[i] - self.rest[self.at['root']])
            self.world[i] = (q, at)

    def solve(self, ch):
        """(each bone's turn, each moved bone's place, what its claws could not reach)."""
        self.rot, self.pos, self.world, self.said = {}, {}, {}, []
        self._trunk(ch)
        self._proboscis(ch)
        self._features(ch)
        for s in LIMBS:
            self._limb(s, ch)
        self._hide(ch)
        return self.rot, self.pos, self.said
