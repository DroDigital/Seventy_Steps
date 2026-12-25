"""
How the Crawling Chaos is posed (docs/creature_models/nyarlathotep.md, Phase 20e): a robe that sways on a trunk of cloth, and ten arms, each led by where its
wrist is to be. An arm has more length behind its tear than it shows: what it cannot reach it comes farther out for, and what is too near it draws
back in from, so that no elbow is ever folded flat. The channels, all in the model's space (metres; degrees):

    hips, hips_rot, spine, chest, hood                    the trunk; `hood` carries the hollow
    sweep (x, z), bell, twirl, cape<S> (x, z)             the hem swung, let out, left behind in a turn; the cape swung off plumb
    a<k> (x, y, z), ride<k> (0..1), fix<k> (0..1)         an arm's wrist, and how much of the trunk's going it goes with (0: it bears on the floor); and
                                                          how far it is held to the cloth it comes out of, turned with it (a hand on the hollow's rim)
    e<k>, p<k>, n<k> (x, y, z)                            which way its elbow, its fingers and its palm go
    c<k>, d<k> (6,), s<k>, z<k>                           its fingers closed; each digit's own closing over that; fanned; how much of the arm there is (0..1)
    creep (36,), creepc (12,), creepz (12,)               the hands at its hem: each one's place off where it rests, its fingers' bend, its size
    grow (0..1), stand (x, y, z)                          the whole of it drawn small about the floor under it; and where it stands
    face_z                                                how much there is of the face it holds
"""

from __future__ import annotations

import numpy as np

import drape
import nyarlathotep_eldritch_pieces as at
import nyarlathotep_eldritch_rig as rig_
from nyarlathotep_pose import facing, parted
from rig import between, euler, qinv, qmul, qrot, quat, two_bone

TRUNK = ('hips', 'spine', 'chest', 'hood')
BEND = 74.0  # degrees a wrist bends at the most
SHARED = 0.62  # how much of a hand's turn about its forearm the forearm takes with it
OUTS, INS = 0.66, 0.62  # metres an arm comes farther out of its tear, and draws back into it, at the most
NEAR, FAR = 0.62, 0.965  # the reaches (of its whole length) between which it does neither
CLOSE = {'th': 0.72, 'in': 0.94, 'mi': 1.0, 'ri': 1.03, 'pi': 1.07, 'xx': 1.12}
FAN = {'th': -1.3, 'in': -1.0, 'mi': -0.35, 'ri': 0.35, 'pi': 1.0, 'xx': 1.7}
JOINT = (0.52, 0.80)  # how much of a finger's closing each of its joints takes
EASIER = {0: -45.0, 1: -70.0, 2: 60.0, 3: 65.0, 4: 55.0, 5: 55.0, 8: 65.0, 9: 55.0}  # degrees from there to the middle of what a hand does
ORDER = ('th', 'in', 'mi', 'ri', 'pi', 'xx')
IDENT = np.array([0.0, 0.0, 0.0, 1.0])


def soft(v, k=0.05):
    """What is over nought, with no corner where it begins."""
    return 0.5 * (v + np.sqrt(v * v + k * k)) - 0.5 * k


class Arm:
    """One of the ten at rest: its lengths, the way it lies, the hinges of its digits."""

    def __init__(self, sk, k):
        self.k = k
        self.root, self.elbow, self.wrist, _ = rig_.arm_joints(k)
        _, self.d, self.n, self.s = at.frame(k)
        self.long = (float(np.linalg.norm(self.elbow - self.root)), float(np.linalg.norm(self.wrist - self.elbow)))
        self.carrier = sk.index(at.ARMS[k].bone)
        self.names = (f'up_{k}', f'fore_{k}', f'hand_{k}')
        self.up = sk.index(self.names[0])
        self.easy, self.turn = 0.0, 0.0
        self.ins = min(INS, at.ARMS[k].stub)
        self.digits = []
        for f in at.digits(k):
            line = at.line(k, f)
            along = [line[1] - line[0], line[3] - line[1]]
            hinge = []
            for v in along:
                axis = np.cross(v / np.linalg.norm(v), self.n)
                hinge.append(axis / np.linalg.norm(axis))
            away = 1.0 if np.cross(self.n, line[3] - line[0]) @ self.s > 0 else -1.0
            self.digits.append((ORDER.index(f), f, hinge, self.n * away))


class Poser:
    def __init__(self, sk):
        self.sk = sk
        self.i = {n: k for k, n in enumerate(sk.names)}
        self.arms = [Arm(sk, k) for k in range(at.COUNT)]
        self.trunk = [self.i[n] for n in ('root', *TRUNK)]
        import nyarlathotep_eldritch_kit as kit
        self.solve(kit.Chaos('rest', 1, base=kit.rest()).at(0))
        for a in self.arms:  # (each hand is turned by the shorter way from how it is carried)
            a.easy = a.turn + EASIER.get(a.k, 0.0)

    def solve(self, ch):
        rot, pos, said = {}, {}, []
        rot['hips'] = euler(*ch.v('hips_rot'))
        pos['hips'] = ch.v('hips').copy()
        for n in TRUNK[1:]:
            rot[n] = euler(*ch.v(n))
        wq, wp = {0: IDENT}, {0: np.zeros(3)}
        for i in self.trunk[1:]:
            p, n = self.sk.parent[i], self.sk.names[i]
            wp[i] = wp[p] + qrot(wq[p], self.sk.offset(i) + pos.get(n, 0.0))
            wq[i] = qmul(wq[p], rot[n])
        for a in self.arms:
            self._arm(a, ch, wq[a.carrier], wp[a.carrier], rot, pos, said)
        if ch.v('dragged', (0.0,))[0] > 0.5:  # (let go of the floor, and gone down through it after the rest: their hands are where they are pulled, not where they are sent)
            said.clear()
        self._robe(ch, rot, pos, wq[self.i['hips']], wp[self.i['hips']])
        for s in 'LR':
            x, z = ch.v('cape' + s, (0.0, 0.0))
            back = qinv(wq[self.i['chest']])  # (it hangs plumb, whichever way the trunk leans)
            rot['cape' + s] = qmul(_part(back, 0.62), euler(-z, 0.0, x))
            rot[f'cape{s}2'] = euler(-z * 0.7, 0.0, x * 0.7)
        self._creeps(ch, rot, pos)
        grow = float(ch.v('grow', (1.0,))[0])
        if grow != 1.0:
            for i, n in enumerate(self.sk.names):
                if i:
                    pos[n] = np.asarray(pos.get(n, np.zeros(3)), float) * grow + self.sk.offset(i) * (grow - 1)
        if 'mask' in self.i:  # (the face is as large as it was, and lies on the palm, not in it, however small the hand is)
            pos['mask'] = np.asarray(pos.get('mask', np.zeros(3)), float) + self.arms[at.BEARER].n * at.OFF_PALM * (1.0 - grow)
        rot['root'], pos['root'] = euler(*ch.v('root_rot')), ch.v('stand').copy()
        return rot, pos, said

    def _arm(self, a, ch, cq, cp, rot, pos, said):
        k = a.k
        offset = self.sk.offset(a.up)
        root = cp + qrot(cq, offset)
        size = max(float(ch.v(f'z{k}', (1.0,))[0]), 1e-3)
        at_, fix = ch.v(f'a{k}'), float(ch.v(f'fix{k}', (0.0,))[0])
        goal = at_ + float(ch.v(f'ride{k}', (1.0,))[0]) * (root - a.root)
        if fix > 0.0:
            goal = goal + fix * (cp + qrot(cq, at_ - self.sk.head[a.carrier]) - goal)
        turned = _part(cq, fix)
        l1, l2 = a.long[0] * size, a.long[1] * size
        to = goal - root
        far = float(np.linalg.norm(to))
        way = to / (far or 1.0)
        out = min(soft(far - FAR * (l1 + l2)), OUTS * size) - min(soft(NEAR * (l1 + l2) - far), a.ins * size)
        root = root + way * out
        if size > 0.97 and np.linalg.norm(goal - root) > (l1 + l2) * 1.002:  # (one that is still coming out reaches nothing)
            said.append(f'arm {k} is {np.linalg.norm(goal - root) - (l1 + l2):.3f} m out of reach')
        elbow, wrist = two_bone(root, l1, l2, goal, qrot(turned, ch.v(f'e{k}')))
        up = between(a.d, (elbow - root) / l1)
        fore = between(a.d, (wrist - elbow) / l2)
        fore = qmul(between(qrot(up, a.d), qrot(fore, a.d)), up)  # (bent on from the upper arm, not turned about itself)
        want = qmul(turned, facing(a.d, a.n, ch.v(f'p{k}'), ch.v(f'n{k}')))
        turn, bend = parted(qmul(qinv(fore), want), a.d, a.easy)
        a.turn = turn
        deg = 2 * np.degrees(np.arccos(min(1.0, abs(bend[3]))))
        if deg > BEND + 1.0:
            said.append(f'hand {k} (its wrist, each cm a degree past {BEND:.0f}) is {(deg - BEND) / 100:.3f} m out of reach')
            bend = quat(bend[:3] * np.sign(bend[3]) / (np.linalg.norm(bend[:3]) or 1.0), BEND)
        up_, fore_, hand_ = a.names
        ups = quat(a.d, turn * 0.25)  # (the turn is begun in the upper arm)
        rot[up_] = qmul(qmul(qinv(cq), up), ups)
        rot[fore_] = qmul(qinv(qmul(up, ups)), qmul(fore, quat(a.d, turn * SHARED)))
        rot[hand_] = qmul(quat(a.d, -turn * SHARED), qmul(bend, quat(a.d, turn)))
        pos[up_] = qrot(qinv(cq), root - cp) - offset
        if size != 1.0:
            i, j = self.i[fore_], self.i[hand_]
            pos[fore_], pos[hand_] = self.sk.offset(i) * (size - 1), self.sk.offset(j) * (size - 1)
        curl, fan = float(ch.v(f'c{k}', (0.0,))[0]), float(ch.v(f's{k}', (0.0,))[0])
        own = np.asarray(ch.v(f'd{k}', np.zeros(6)), float)
        for i, f, hinge, about in a.digits:
            close = curl * CLOSE[f] + own[i]
            n1, n2 = rig_.digit(k, f, 1), rig_.digit(k, f, 2)
            rot[n1] = qmul(quat(about, fan * FAN[f]), quat(hinge[0], max(-24.0, close * JOINT[0])))
            rot[n2] = quat(hinge[1], max(-26.0, close * JOINT[1]))
            if size != 1.0:
                for n in (n1, n2):
                    pos[n] = self.sk.offset(self.i[n]) * (size - 1)

    def _robe(self, ch, rot, pos, hq, hp):
        """The skirt hangs plumb from wherever its top is, and its hem lies on the floor: let down, it is gathered; drawn up, let out."""
        x, z = ch.v('sweep', (0.0, 0.0))
        bell, twirl = float(ch.v('bell', (0.0,))[0]), float(ch.v('twirl', (0.0,))[0])
        level = qinv(euler(*ch.v('hips_rot')))
        for k, n in enumerate(drape.NAMES):
            t = np.radians(45.0 * k)
            out = np.array([np.sin(t), 0.0, np.cos(t)])
            side = np.array([out[2], 0.0, -out[0]])
            d = np.array([x, 0.0, z]) + out * bell + side * twirl
            i = self.i[f'tail{n}']
            sinks = float((hp + qrot(hq, self.sk.offset(i)))[1] - self.sk.head[i][1])
            pos[f'tail{n}'], pos[f'tail{n}2'] = qrot(qinv(hq), np.array([0.0, -0.5 * sinks, 0.0])), np.array([0.0, -0.5 * sinks, 0.0])
            for name, share, plumb in ((f'tail{n}', 0.55, level), (f'tail{n}2', 0.75, IDENT)):
                v = np.array([-d[2], 0.0, d[0]]) * share
                deg = float(np.linalg.norm(v))
                rot[name] = qmul(plumb, quat(v / deg, deg)) if deg > 1e-6 else plumb.copy()

    def _creeps(self, ch, rot, pos):
        off, bend = np.reshape(ch.v('creep', np.zeros(3 * at.CREEPERS)), (-1, 3)), ch.v('creepc', np.zeros(at.CREEPERS))
        for j, (h, a, b) in enumerate(rig_.CREEPS):
            d = at.creeper(j)[1]
            axis = np.cross([0.0, 1.0, 0.0], d)
            pos[h] = off[j].copy()
            rot[h] = quat(axis, -float(np.clip(off[j][1] * 260.0, -10.0, 40.0)))  # (lifted, its fingers hang)
            rot[a], rot[b] = quat(axis, float(bend[j])), quat(axis, float(bend[(j + 5) % at.CREEPERS]))


def _part(q, share):
    """A share of a rotation."""
    q = q if q[3] >= 0 else -q
    deg = 2 * np.degrees(np.arccos(min(1.0, q[3])))
    n = np.linalg.norm(q[:3])
    return IDENT.copy() if n < 1e-6 else quat(q[:3] / n, deg * share)
