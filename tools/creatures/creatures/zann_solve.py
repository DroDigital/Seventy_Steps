"""
The pose of the window and of Erich Zann from his clips' channels (docs/creature_models/zann_window_thing.md, Phase 19b).

Channels (metres, or degrees; a side `s` is L or R):
    frame, frame_rot                    the whole window moved and turned: it leans, and rights itself
    dark                                the state of the dark: a light behind it, how far it has drawn in, a flash (shaders/beyond.ts)
    case<s>, shut                       how far a casement stands open into the room, and the shutter away from the window (0: shut)
    <curtain bone>, cur<s><e>0_at       a curtain's links (pitch, yaw, roll) and where its two edges hang
    <any of the window's bones>_q       its turn, as a quaternion: what the layers of zann_kit.py give
    page<k>, page<k>_at                 a sheet of music, turned and moved from where it was made
    str<k>_at, str<k>v_at               a string, and how far its middle is off its line
    fume<j><k>                          the links of what comes in over the sill
    seat, seat_rot                      his chair, from the sill where it was made
    hips_rot, spine, chest, neck, head  the lengths of his trunk
    knees                               how far apart (degrees)
    viol, viol_rot                      the viol, turned about its foot
    bow (along, up the strings, off them), bow_rot        where on the bow the strings are (from its middle, + toward its tip: the hand drawn away from them)
    hand<s>, point<s>, palm<s>, elbow<s>  the wrist, the way the fingers point, the way the palm faces, the way the elbow points: of the left on the
                                        viol's neck (`tieL`: how much it goes with the viol) and of the right on the bow (`tieR`)
    tip                                 the way the bow points, off the strings (the right hand goes as it asks)
    swung, free<s>, rest<s>             how far the bow is in his hand and off the strings; a wrist's place from his chair, and the way its fingers point and
                                        its palm faces, where it holds to nothing
    <finger>                            its root's bend and its middle joint's, toward the palm
"""

from __future__ import annotations

import numpy as np

import zann_rig as rig
from keykit import Channels
from rig import IDENT, between, euler, qinv, qmul, qnorm, qrot, quat, slerp, two_bone
from zann_kit import rest

UP = np.array([0.0, 1.0, 0.0])
CONTACT = np.array([0.0, 0.385, 0.062]) * rig.VIOL  # on the strings, over the bridge, from the viol's foot
FROG = -0.300  # metres from the bow's middle to where he holds it


def unit(v):
    v = np.asarray(v, float)
    return v / (np.linalg.norm(v) or 1.0)


def of_matrix(m):
    q0 = between(UP, m[:, 1])
    x = qrot(q0, np.array([1.0, 0.0, 0.0]))
    a = np.degrees(np.arctan2(float(np.cross(x, m[:, 0]) @ m[:, 1]), float(x @ m[:, 0])))
    return qnorm(qmul(quat(m[:, 1], a), q0))


def framed(point, palm, s):
    """A hand's own frame: across it (toward the thumb), along its fingers, out of its palm: the columns."""
    f = unit(point)
    p = np.asarray(palm, float)
    p = unit(p - f * (p @ f))
    return np.stack([np.cross(f, p) * (1.0 if s == 'R' else -1.0), f, p], 1)


def round_axis(q, axis):
    a = 2.0 * np.degrees(np.arctan2(float(np.asarray(q[:3]) @ axis), float(q[3])))
    return (a + 180.0) % 360.0 - 180.0


SKULL = np.array([-0.005, 0.055, 0.025]), np.array([0.092, 0.135, 0.122])  # his head as an egg, from its joint: its middle and its half breadths, a finger's own with them
CLEAR = 0.045  # metres off it where he begins to hold it away
NEAR = [n + e for n in rig.FINGERS if n[-1] == 'L' for e in ('', '2')] + ['handL']  # what is at the viol's neck
SCROLL = (0.72, 0.80, 0.88, 0.96, 1.04, 1.12)  # and the neck itself, up from the viol's foot
SLIDE = 38.0  # degrees his left hand may go round the viol's neck, toward its own forearm
PALM = {'L': (0.0, -0.57, 0.80), 'R': (0.0, -0.72, -0.69)}  # the way each palm faced as he was made


class Poser:
    def __init__(self, sk):
        self.sk = sk
        self.at = {n: i for i, n in enumerate(sk.names)}
        self.head = {n: np.asarray(h, float) for n, h in zip(sk.names, sk.head)}
        self.made = {s: framed(self.head['f2L' if s == 'L' else 'fiR'] - self.head['hand' + s], PALM[s], s) for s in 'LR'}
        self.curl = {}
        for n, (a, b, c) in rig.FINGERS.items():
            s = n[-1]
            along = unit(np.asarray(c) - np.asarray(a))
            palm = np.asarray(PALM[s], float) if n[:2] != 'th' else (self.made[s] @ [-0.75, 0.0, 0.66])  # (a thumb closes across the palm)
            self.curl[n] = unit(np.cross(along, palm))
        own = {'frame', 'deep', 'caseL', 'caseR', 'shut', 'root', *rig.MEN, 'viol', 'bow'}
        self.free = [n for n in sk.names if n not in own]
        self.grip = self.held = None
        self.solve(Channels({k: np.asarray(v, float) for k, v in rest(1).items()}))

    # -- him: everything told in his chair's own rest place -----------------------------------------------------------------------------------

    def _put(self, name, own, by=None):
        up = self.sk.names[self.sk.parent[self.at[name]]]
        q, p = self.world[up]
        off = self.head[name] - self.head[up]
        if by is not None:
            off = off + by
            self.pos[name] = np.asarray(by, float)
        self.rot[name] = own
        self.world[name] = (qnorm(qmul(q, own)), p + qrot(q, off))

    def _lay(self, name, q):
        up = self.sk.names[self.sk.parent[self.at[name]]]
        self._put(name, qnorm(qmul(qinv(self.world[up][0]), q)))

    def _leg(self, s, ch):
        thigh, shin, foot = 'thigh' + s, 'shin' + s, 'foot' + s
        H = self.head
        sign = rig.SIDES[s]
        apart = np.radians(float(np.ravel(ch.v('knees', (0.0,)))[0]))
        self._put(thigh, IDENT)
        hip = self.world[thigh][1]
        flat = H[shin] - H[thigh]
        knee = hip + np.array([flat[0] * np.cos(apart) + sign * flat[2] * np.sin(apart), flat[1], flat[2] * np.cos(apart) - sign * flat[0] * np.sin(apart)])
        ankle = H[foot] + np.array([sign * 0.62 * flat[2] * np.sin(apart), 0.0, -0.03 * np.sin(apart)]) + ch.v('foot' + s)
        l1 = np.linalg.norm(H[foot] - H[shin])
        knee, ankle = two_bone(hip, np.linalg.norm(flat), l1, ankle, knee - hip + [0.0, 0.25, 0.0])
        self._lay(thigh, qmul(between(flat, knee - hip), IDENT))
        self._lay(shin, qmul(quat(unit(ankle - knee), 0.0), between(H[foot] - H[shin], ankle - knee)))
        self._lay(foot, euler(0.0, sign * 0.8 * np.degrees(apart), 0.0))

    def _hold(self, s, ch, carrier):
        """A wrist's place and the hand's turn, as what it holds carries them (`tie`), or as his chair does."""
        tie = float(np.ravel(ch.v('tie' + s, (1.0,)))[0])
        want, frame = ch.v('hand' + s), framed(ch.v('point' + s), ch.v('palm' + s), s)
        q = of_matrix(frame @ self.made[s].T)
        cq, cp = self.world[carrier]
        there = cp + qrot(cq, want)
        here = ch.v('free' + s, self.head['hand' + s] - rig.SEAT) + rig.SEAT
        hq = slerp(ch_quat(ch, s, self.made), qmul(cq, q), tie) if tie < 1.0 else qmul(cq, q)
        return here + (there - here) * tie, qnorm(hq)

    def _roll(self, made, bent, axis):
        """How far an upper arm turns about itself, so that its elbow bends the way an elbow does (degrees): less, the straighter the arm."""
        sure = min(1.0, float(np.linalg.norm(bent)) / 0.034)
        made, bent = unit(made), unit(bent)
        return sure * float(np.degrees(np.arctan2(np.cross(made, bent) @ axis, made @ bent)))

    def _near(self, ch, bq, centre):
        """How far the bow is brought to him (in the viol's own frame) where he is thrown farther from it than his arm goes: drawn along itself as far
        as that helps, and then lifted off the strings; so that it is always in his hand, and his elbow never quite straight."""
        H = self.head
        self._put('clavR', euler(*ch.v('clavR')))
        self._put('armR', IDENT)
        long = 0.965 * (np.linalg.norm(H['foreR'] - H['armR']) + np.linalg.norm(H['handR'] - H['foreR']))
        vq, vp = self.world['viol']
        hand = centre + qrot(bq, ch.v('handR'))
        to = qrot(qinv(vq), self.world['armR'][1] - vp) - hand
        if np.linalg.norm(to) <= long:
            return np.zeros(3)
        way = qrot(bq, np.array([1.0, 0.0, 0.0]))
        best = float(to @ way)
        short = float(np.linalg.norm(to - way * best))
        if short < long:
            return way * (best - np.sign(best) * np.sqrt(long ** 2 - short ** 2))
        left = to - way * best
        return way * best + left * (1.0 - long / short)

    def _round(self, at, hq, elbow):
        """The left hand let round the viol's neck toward where its forearm comes from, as a hand slides on it, so that the wrist is never folded."""
        vq, vp = self.world['viol']
        neck = qrot(vq, UP)
        flat = lambda v: unit(v - neck * (v @ neck))
        f, g = flat(qrot(hq, self.made['L'][:, 1])), flat(at - elbow)
        off = float(np.degrees(np.arctan2(np.cross(f, g) @ neck, f @ g)))
        turned = quat(neck, SLIDE * float(np.tanh(0.7 * off / SLIDE)))
        return vp + neck * ((at - vp) @ neck) + qrot(turned, at - vp - neck * ((at - vp) @ neck)), qnorm(qmul(turned, hq))

    def _aimed(self, tip, fore):
        """The right hand's turn with the bow in it pointing `tip`: held as when he plays, and turned about the bow till its fingers go on from the forearm."""
        bq, hq = self.held
        d = unit(tip)
        e = unit(fore - d * (fore @ d))
        v = qrot(qinv(bq), qrot(hq, self.made['R'][:, 1]))
        y, z = np.array([v[1], v[2]]) / np.hypot(v[1], v[2])
        n = np.cross(d, e)
        up = y * e - z * n
        return qnorm(qmul(of_matrix(np.stack([d, up, np.cross(d, up)], 1)), qmul(qinv(bq), hq)))

    def _turned(self, tip, lay, along):
        """The same, rolled about the bow as far as a forearm that is laid `lay` can turn its hand: the wrist gives a little, the forearm does the rest."""
        at_best, rolls = self._aimed(tip, along), np.arange(-120.0, 121.0, 5.0)
        ways = [qnorm(qmul(quat(unit(tip), float(a)), at_best)) for a in rolls]
        bend = np.array([np.degrees(np.arccos(np.clip(along @ qrot(q, self.made['R'][:, 1]), -1, 1))) for q in ways])
        twist = np.array([self._twist('R', q, lay, along) for q in ways])
        cost = (bend / 40.0) ** 2 + ((twist - 115.0) / 55.0) ** 2
        much = np.exp(-3.0 * (cost - cost.min()))
        return qnorm(qmul(quat(unit(tip), float((rolls * much).sum() / much.sum())), at_best))

    def _twist(self, s, hq, lay, along):
        """How far a hand is turned about its forearm from how it was made, counted the way that arm turns (the right one's from a quarter turn back to three on)."""
        t = round_axis(qnorm(qmul(hq, qinv(lay))), along)
        return t + 360.0 if s == 'R' and t < -90.0 else t

    def _laid(self, s, cq, root, elbow, end):
        """An upper arm's turn and its forearm's, with the hand not yet told of."""
        d0, d1 = self.head['fore' + s] - self.head['arm' + s], self.head['hand' + s] - self.head['fore' + s]
        lay = qmul(between(qrot(cq, d0), elbow - root), cq)
        upper = qmul(quat(unit(elbow - root), self._roll(qrot(lay, np.cross(d0, d1)), np.cross(elbow - root, end - elbow), unit(elbow - root))), lay)
        return upper, qmul(between(qrot(upper, d1), end - elbow), upper)

    def _arm(self, s, ch, carrier):
        clav, arm, fore, hand = (b + s for b in ('clav', 'arm', 'fore', 'hand'))
        H, sign = self.head, rig.SIDES[s]
        self._put(clav, euler(*ch.v(clav)))
        at, hq = self._hold(s, ch, carrier)
        self._put(arm, IDENT)
        root = self.world[arm][1]
        d0, d1 = H[fore] - H[arm], H[hand] - H[fore]
        l0, l1 = np.linalg.norm(d0), np.linalg.norm(d1)
        far = float(np.linalg.norm(at - root)) - l0 - l1
        if far > 0.010:
            self.said.append(f'hand{s} is {far:.3f} m out of reach')
        cq = self.world['chest'][0]
        pole = qrot(cq, ch.v('elbow' + s, (0.8 * sign, -0.5, -0.3)))
        elbow, end = two_bone(root, l0, l1, at, pole)
        tie = float(np.ravel(ch.v('tie' + s, (1.0,)))[0])
        if s == 'L' and tie >= 1.0:
            for _ in range(2):
                at, hq = self._round(*self._hold(s, ch, carrier), elbow)
                elbow, end = two_bone(root, l0, l1, at, pole)
        if s == 'R' and tie < 1.0 and 'tip' in ch and self.held:
            free = self._turned(ch.v('tip'), self._laid(s, cq, root, elbow, end)[1], unit(end - elbow))
            hq = slerp(free, hq, tie)
        upper, lay = self._laid(s, cq, root, elbow, end)
        self._lay(arm, upper)
        twist = float(np.clip(self._twist(s, hq, lay, unit(end - elbow)), -150.0, 200.0))
        self.wrist[s] = (float(np.degrees(np.arccos(np.clip(unit(end - elbow) @ qrot(hq, self.made[s][:, 1]), -1, 1)))), twist)
        self._lay(fore, qmul(quat(unit(end - elbow), 0.55 * twist), lay))
        self._lay(hand, hq)
        for n in rig.FINGERS:
            if n[-1] == s:
                a, b = (list(np.ravel(ch.v(n, (0.0, 0.0)))) + [0.0])[:2]
                self._put(n, quat(self.curl[n], a))
                self._put(n + '2', quat(self.curl[n], b))

    def _him(self, ch):
        self.world = {'frame': (IDENT, self.head['frame'])}
        self._put('seat', IDENT)
        self._put('hips', euler(*ch.v('hips_rot')), ch.v('hips'))
        for n in ('spine', 'chest', 'neck', 'head'):
            self._put(n, euler(*ch.v(n)))
        for s in 'LR':
            self._leg(s, ch)
        self._put('viol', euler(*ch.v('viol_rot')), ch.v('viol'))
        vq, vp = self.world['viol']
        along, up, off = ch.v('bow')
        bq = euler(*ch.v('bow_rot'))
        centre = CONTACT + [0.0, up, off + 0.014] - qrot(bq, np.array([along, 0.0, 0.0]))
        self._put('bow', bq, centre + self._near(ch, bq, centre) - (self.head['bow'] - self.head['viol']))
        self._arm('L', ch, 'viol')
        self._arm('R', ch, 'bow')
        self._ear(ch)
        self._swing(float(np.ravel(ch.v('swung', (0.0,)))[0]))
        self.pos['seat'], self.rot['seat'] = ch.v('seat'), euler(*ch.v('seat_rot'))
        size = float(np.ravel(ch.v('size_man', (1.0,)))[0])
        if size != 1.0:  # (drawn smaller as a whole, not each limb about its own joint)
            for n in (*rig.MEN[1:], 'viol', 'bow'):
                off = self.head[n] - self.head[self.sk.names[self.sk.parent[self.at[n]]]]
                self.pos[n] = size * (off + self.pos.get(n, 0.0)) - off

    def _ear(self, ch):
        """His head kept off the hand at the viol's neck, and off its scroll, however he throws it about: turned at the neck away from all of them that
        are near, the more the nearer, so that nothing in it is sudden."""
        cq, vq, vp = self.world['chest'][0], *self.world['viol']
        far = np.array([self.world[n][1] for n in NEAR] + [vp + qrot(vq, np.array([0.0, up, 0.0])) for up in SCROLL])
        sway = np.zeros(3)
        for _ in range(12):
            size = float(np.linalg.norm(sway))
            self._put('neck', qnorm(qmul(quat(unit(sway), float(np.degrees(size))), euler(*ch.v('neck')))) if size else euler(*ch.v('neck')))
            self._put('head', euler(*ch.v('head')))
            hq, hp = self.world['head']
            mid = hp + qrot(hq, SKULL[0])
            off = mid - far
            gap = (np.linalg.norm(np.array([qrot(qinv(hq), o) for o in off]) / SKULL[1], axis=1) - 1.0) * float(SKULL[1].mean())
            near = np.maximum(0.0, CLEAR - gap)
            if near.max() < 1e-4:
                break
            push = (off / np.linalg.norm(off, axis=1)[:, None] * near[:, None] ** 2).sum(0) / near.sum()
            arm = mid - self.world['neck'][1]
            sway = sway + 0.5 * qrot(qinv(cq), np.cross(arm, push)) / float(arm @ arm)

    def _swing(self, much):
        """The bow off the strings and in his hand, as he holds it when he plays: `much` of the way there."""
        hq, hp = self.world['handR']
        bq, bp = self.world['bow']
        if self.grip is None:  # (what is solved first is how he plays at rest: `__init__`)
            self.grip = (qmul(qinv(hq), bq), qrot(qinv(hq), bp - hp))
            self.held = (bq, hq)
        if much <= 0.0:
            return
        q, p = qnorm(qmul(hq, self.grip[0])), hp + qrot(hq, self.grip[1])
        vq, vp = self.world['viol']
        q, p = slerp(bq, q, much), bp + (p - bp) * much
        self._put('bow', qnorm(qmul(qinv(vq), q)), qrot(qinv(vq), p - vp) - (self.head['bow'] - self.head['viol']))

    # -- the window -----------------------------------------------------------------------------------------------------------------------------

    def solve(self, ch):
        self.rot, self.pos, self.said, self.wrist = {}, {}, [], {}
        if 'seat' in ch:
            self._him(ch)
        r, p = self.rot, self.pos
        p['frame'], r['frame'] = ch.v('frame'), euler(*ch.v('frame_rot'))
        p['deep'] = ch.v('dark')
        for s, sign in rig.SIDES.items():
            r['case' + s] = euler(0.0, sign * float(np.ravel(ch.v('case' + s, (0.0,)))[0]), 0.0)
        r['shut'] = euler(0.0, float(np.ravel(ch.v('shut', (0.0,)))[0]), 0.0)
        for n in self.free:
            if n + '_q' in ch:
                r[n] = qnorm(np.asarray(ch[n + '_q'], float))
            elif n in ch:
                r[n] = euler(*ch.v(n))
            if n + '_at' in ch:
                p[n] = ch.v(n + '_at')
        rot = {n: q for n, q in r.items() if np.abs(q - IDENT).max() > 1e-9}
        pos = {n: np.asarray(v, float) for n, v in p.items() if np.abs(v).max() > 1e-9}
        return rot, pos, self.said


def ch_quat(ch, s, made):
    """The turn of a hand let go of what it held (`rest<s>`: the way its fingers point and its palm faces, as his chair has them)."""
    v = np.ravel(ch.v('rest' + s, (*made[s][:, 1], *made[s][:, 2])))
    return of_matrix(framed(v[:3], v[3:6], s) @ made[s].T)
