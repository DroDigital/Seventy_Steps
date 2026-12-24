"""
How the Black Pharaoh is posed (docs/creature_models/nyarlathotep.md, Phase 20e): the kit's biped, his hands turned to what they do, his sleeves hung
plumb from wherever his arms are, his robe swung, spread and drawn open. The channels beside biped.py's:

    hang<S> (x, y, z)      the wrist from its shoulder                elbow<S> (x, y, z)   which way the elbow points
    point<S> (x, y, z)     which way the fingers go                   palm<S> (x, y, z)    which way the palm faces (both in the model's space)
    curl<S>, fingers<S>, spread<S>, thumb<S>                          creatures/hypnos_fingers.py's
    flap<S> (x, z)         the sleeve swung off plumb, degrees        rod (pitch, yaw, roll)  what he holds, turned in his fist
    sweep (x, z)           the hem swung to his left and ahead, degrees;   bell (deg,) let out all round;   twirl (deg,) left behind in a turn
    open (0..1, 0..1)      the curtain: its leaves at the knee, and at the hem
    mask (x, y, z), mask_rot                                         the face off its place on the head, and turned
    off (0..1), face, face_rot                                       the face (its middle) held at a place of its own, in the model's space
    grasp<S> (0..1), tip                                             a hand laid to the side of the crown, wherever that is, its fingers up or tipped on
    stand (x, z)                                                     where he stands, off his post
    let (0..1), hung, hung_rot                                       and what he holds, let go of, left standing on the air
    size (across, tall)                                              the whole of him drawn to a size, about his middle: a picture seen edge on
"""

from __future__ import annotations

import numpy as np

import biped
import drape
import hypnos_fingers as fingers
import nyarlathotep_hands as hands
import nyarlathotep_pieces as at
import nyarlathotep_rig as rig_
from rig import between, euler, qinv, qmul, qnorm, qrot, quat, slerp

J = rig_.J
MIRROR = np.array([-1.0, 1.0, 1.0])
LONG = {'L': at.OUT, 'R': at.OUT * MIRROR}  # a hand at rest: the way its fingers go, and the way its palm faces
FACES = {'L': at.PALM, 'R': at.PALM * MIRROR}
GRASP = np.array([0.150, 0.165, 0.030])  # where a palm lies on the crown's side, from the middle of the face
_long = lambda *n: sum(float(np.linalg.norm(np.subtract(J[b], J[a]))) for a, b in zip(n, n[1:]))  # noqa: E731
LEG, ARM = _long('thigh', 'knee', 'ankle') - 0.002, _long('shoulder', 'elbow', 'wrist') - 0.002  # (straight, all but)
BEND = 68.0  # degrees a wrist bends at the most
EASY = {'L': -50.0, 'R': 50.0}  # and the middle of what a forearm turns through, from how it lies at rest
SHARED = 0.62  # how much of a hand's turn about its forearm the forearm takes with it
DOWN = np.array([0.0, -1.0, 0.0])
MIDDLE = np.array([0.0, 1.30, 0.0])  # what he is drawn small about
FACE = at.head_place(np.array([[0.0, 0.56, 0.10]]))[0]  # the middle of the face


LIMBS = {*rig_.SLEEVES} | {b + s for s in 'LR' for b in ('arm', 'fore', 'hand', 'th', 'f1', 'f2', *(n for f in hands.FINGERS.values() for n in f))} | {'instrument', 'works'}


def _of(m):
    """The rotation a matrix is."""
    w = np.sqrt(max(0.0, 1.0 + m[0, 0] + m[1, 1] + m[2, 2])) / 2
    x, y, z = (np.copysign(np.sqrt(max(0.0, 1.0 + a)) / 2, b) for a, b in (
        (m[0, 0] - m[1, 1] - m[2, 2], m[2, 1] - m[1, 2]), (m[1, 1] - m[0, 0] - m[2, 2], m[0, 2] - m[2, 0]), (m[2, 2] - m[0, 0] - m[1, 1], m[1, 0] - m[0, 1])))
    return qnorm(np.array([x, y, z, w]))


def _axes(a, b):
    a = a / np.linalg.norm(a)
    b = b - a * (a @ b)
    b /= np.linalg.norm(b)
    return np.stack([a, b, np.cross(a, b)], 1)


def facing(long, faces, point, palm):
    """How a hand that rests with its fingers along `long` and its palm toward `faces` is turned so that they go and face as asked."""
    return _of(_axes(np.asarray(point, float), np.asarray(palm, float)) @ _axes(long, faces).T)


def parted(q, axis, middle=0.0):
    """A rotation as a turn about an axis and what is left: q = rest * turn. (the turn's degrees, within half a circle of `middle`, and what is left)"""
    along = q[:3] @ axis
    deg = 2 * np.degrees(np.arctan2(along, q[3]))
    deg = (deg - middle + 180.0) % 360.0 - 180.0 + middle
    return deg, qmul(q, quat(axis, -deg))


class Poser:
    def __init__(self, sk):
        self.sk = sk
        self.rig = biped.Rig(sk, J, drape.pushes(), free=('mask', 'nape', 'pshent', 'screen'))
        self.i = {n: k for k, n in enumerate(sk.names)}

    def solve(self, ch):
        sk = self.sk
        for s in 'LR':
            self._grasp(s, ch)
        about = ch.v('root_rot').copy()  # (he turns about whole: solved as he faces, his hands and feet where they are to him, and turned at the end)
        ch['root_rot'] = np.zeros(3)
        for s in 'LR':
            self._heel(s, ch)
        rot, pos, said = self.rig.solve(sk, ch)
        wq, _ = sk.world(rot, pos)
        for s in 'LR':
            if 'point' + s in ch:
                self._hand(s, ch, rot, wq[self.i['fore' + s]], said)
        fingers.solve(sk, ch, rot, J['palm'], hands)
        wq, _ = sk.world(rot, pos)
        for s in 'LR':
            self._sleeve(s, ch, rot, wq)
        self._robe(ch, rot, pos)
        rot['instrument'] = euler(*ch.v('rod'))
        pos['mask'], rot['mask'] = ch.v('mask'), euler(*ch.v('mask_rot'))
        if 'size' in ch:
            self._size(*np.ravel(ch['size']), pos, {b for share, b in (('let', 'works'), ('off', 'pshent')) if float(ch.v(share, (0.0,))[0]) > 0.5})
        self._apart(ch, 'instrument', 'let', 'hung', rig_.HOLD, rot, pos)
        self._apart(ch, 'mask', 'off', 'face', FACE, rot, pos)
        if 'stand' in ch:
            x, z = np.ravel(ch['stand'])
            pos['root'] = np.asarray(pos.get('root', np.zeros(3)), float) + [x, 0.0, z]
        rot['root'] = euler(*about)
        return rot, pos, said

    def _heel(self, s, ch):
        """A foot that a stride leaves further behind than his leg is long comes up off its heel (inside the linen, where nobody sees it)."""
        hip = np.array(J['hips']) + ch.v('hips') + qrot(euler(*ch.v('hips_rot')), np.array(J['thigh']) * (1 if s == 'L' else -1, 1, 1) - J['hips'])
        foot = ch.v('foot' + s).copy()
        far = np.hypot(foot[0] - hip[0], foot[2] - hip[2])
        foot[1] = max(foot[1], hip[1] - np.sqrt(max(0.0, LEG ** 2 - far ** 2)))
        ch['foot' + s] = foot

    def _grasp(self, s, ch):
        """A hand held flat to the crown's side, its fingers up, or tipped forward by `tip` degrees: as one takes off a hat."""
        k = min(1.0, float(ch.v('grasp' + s, (0.0,))[0]))
        if k <= 1e-6:
            return
        q, m = euler(*ch.v('face_rot')), np.array([1.0 if s == 'L' else -1.0, 1.0, 1.0])
        t = np.radians(float(ch.v('tip', (0.0,))[0]) + 8.0)
        along, faces = np.array([-0.10, np.cos(t), np.sin(t)]), np.array([-0.99, -0.10 * np.cos(t), -0.10 * np.sin(t)])
        wrist = ch.v('face') + qrot(q, (GRASP - 0.095 * along) * m)
        way = wrist - self.rig.shoulder(self.sk, ch, s)
        way *= min(1.0, ARM / np.linalg.norm(way))  # (at his arm's full length it slides on the side of it a little)
        ch['hang' + s] = ch.v('hang' + s) * (1 - k) + way * k
        for name, way in (('point', along), ('palm', faces)):
            ch[name + s] = ch.v(name + s) * (1 - k) + qrot(q, way * m) * k

    def _apart(self, ch, bone, share, name, point, rot, pos):
        """A bone brought `share` of the way from where its parent has it to a place and a turn of its own: `point`, of the rest pose, stands at `name`."""
        k = float(ch.v(share, (0.0,))[0])
        if k <= 1e-6:
            return
        sk, i = self.sk, self.i[bone]
        parent = sk.names[sk.parent[i]]
        wq, wp = sk.world(rot, pos)
        j = self.i[parent]
        q = euler(*ch.v(name + '_rot'))
        at_ = ch.v(name) - qrot(q, point - sk.head[i])  # where its joint is to be
        local = qrot(qinv(wq[j]), at_ - wp[j]) - sk.offset(i)
        pos[bone] = np.asarray(pos.get(bone, np.zeros(3)), float) * (1 - k) + local * k
        rot[bone] = slerp(rot.get(bone, np.array([0, 0, 0, 1.0])), qmul(qinv(wq[j]), q), k)

    def _size(self, wide, tall, pos, whole=()):
        """Every joint nearer his middle (kit.Robed draws the skin of each bone as small): his arms alike every way, since they lie every way. The joints
        `whole` are of a thing he has let go of, or taken off, which is as large as it was."""
        for i, n in enumerate(self.sk.names):
            if n in whole:
                continue
            s = np.array([wide] * 3 if n in LIMBS else [wide, tall, wide])
            if i == 0:
                pos[n] = np.asarray(pos.get(n, np.zeros(3)), float) + MIDDLE * (1 - s)
            else:
                pos[n] = np.asarray(pos.get(n, np.zeros(3)), float) * s + self.sk.offset(i) * (s - 1)

    def _hand(self, s, ch, rot, fore, said):
        want = facing(LONG[s], FACES[s], ch.v('point' + s), ch.v('palm' + s))
        turn, bend = parted(qmul(qinv(fore), want), LONG[s], EASY[s])
        far = 2 * np.degrees(np.arccos(min(1.0, abs(bend[3]))))
        if far > BEND + 1.0:
            said.append(f'hand{s} (its wrist, each cm a degree past {BEND:.0f}) is {(far - BEND) / 100:.3f} m out of reach')
            axis = bend[:3] * np.sign(bend[3]) / (np.linalg.norm(bend[:3]) or 1.0)
            bend = quat(axis, BEND)
        rot['fore' + s] = qmul(rot.get('fore' + s, np.array([0, 0, 0, 1.0])), quat(LONG[s], turn * SHARED))
        rot['hand' + s] = qmul(quat(LONG[s], -turn * SHARED), qmul(bend, quat(LONG[s], turn)))

    def _sleeve(self, s, ch, rot, wq):
        """Cloth hangs straight down from an arm however it is held: from two places on it, so that a level arm has it level and a hanging one along it."""
        arm = wq[self.i['arm' + s]]
        x, z = ch.v('flap' + s, (0.0, 0.0))
        for a, late in (('a', 0.8), ('b', 1.0)):
            q = qmul(between(qrot(arm, DOWN), DOWN), arm)
            q = qmul(euler(-z * late, 0.0, x * late), q)
            rot[f'slv{a}{s}'] = qmul(qinv(arm), q)
            rot[f'slv{a}{s}2'] = euler(-z * late * 0.8, 0.0, x * late * 0.8)

    def _robe(self, ch, rot, pos):
        x, z = ch.v('sweep', (0.0, 0.0))
        thin = float(np.ravel(ch['size'])[0]) if 'size' in ch else 1.0
        bell, twirl = float(ch.v('bell', (0.0,))[0]) * thin, float(ch.v('twirl', (0.0,))[0]) * thin
        x, z = x * thin, z * thin
        for k, n in enumerate(drape.NAMES):
            t = np.radians(45.0 * k)
            out = np.array([np.sin(t), 0.0, np.cos(t)])
            side = np.array([out[2], 0.0, -out[0]])
            d = np.array([x, 0.0, z]) + out * bell + side * twirl  # where its end goes, in degrees of swing
            for name, share in ((f'tail{n}', 0.55), (f'tail{n}2', 0.75)):
                v = np.array([-d[2], 0.0, d[0]]) * share
                deg = float(np.linalg.norm(v))
                if deg > 1e-6:
                    rot[name] = qmul(quat(v / deg, deg), rot.get(name, np.array([0, 0, 0, 1.0])))
        knee, hem = np.clip(ch.v('open', (0.0, 0.0)), 0.0, 1.0)
        for s, side in (('L', 1.0), ('R', -1.0)):  # each leaf is drawn aside, the more the lower, its two halves in one line
            rot['curt' + s] = euler(0.0, -24.0 * knee * side, 17.0 * knee * side)
            pos['curt' + s] = np.array([0.020 * knee * side, 0.0, 0.040 * knee])
            rot[f'curt{s}2'] = euler(0.0, -24.0 * hem * side, 5.0 * hem * side)
            pos[f'curt{s}2'] = np.array([0.190 * hem * side, 0.0, 0.040 * hem])
