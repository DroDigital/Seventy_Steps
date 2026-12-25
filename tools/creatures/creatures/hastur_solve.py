"""
Hastur's pose from his clips' channels (hastur_life.py and the rest): a chest that hangs in the air by itself, and cloth let fall from it.

Channels (metres, or degrees; an arm's side in its name, `s`: L or R):
    root, root_rot              all of him moved and turned, hem and all
    chest, chest_rot            the shoulders moved from where they rest, and turned (pitch, yaw, roll)
    hood, hood_rot, hood_flat   the hood moved, turned, and how much of its height is gone out of it (0: none)
    peak brow nape cheekL R     its own give
    feet (12 x 3)               where each column's hem stands, off where it rests; hem: how much wider it stands; hem_turn: turned round; hem_at: moved
    belly, bellies (12)         the mantle blown out between the shoulders and the hem
    open                        the front parted, 0 to 1
    heap, coil                  the mantle folded down on itself, and the long tatters wound round it
    ruffle, sway                a wave down the long tatters off the cloth, and from side to side (metres, turns); flap: the same of the short
    drag, trail                 how far straight behind him they trail, and all of them swept round
    curl (14)                   each long tatter turned about its own length (degrees at its end)
    stream, stream_wave, stream_up  the tatters lifted out on every side for good (0 to 1), the wave in them (degrees, turns), higher or lower
    fly (14), tips (14 x 3), bows (14 x 3), whip (14 x 2)   a long tatter thrown: how far it is, to where, which way bent, a ripple in it (radians, turns)
    flare                       the short tatters lifted from under the collar (degrees)
    wrist<s>, ride<s>           where the wrist is, and how far it is carried by the shoulders (1: wholly) rather than held in the air
    elbow<s>, aim<s>, palm<s>   the way the elbow goes, the way the fingers point, the way the palm faces (by `ride` too)
    grip<s>, fan<s>, fing<s>    the fingers shut (under 0: bent back), spread, and each one's own (5)
    lip<s>, draw<s>             the sleeve's hanging mouth swung (ahead, aside); the hand drawn back up into it (metres)
    face, face_rot, dark, dark_rot   the face and the dark in the hood, moved and turned
    signR, signL                the clasp in his right hand's palm, or hanging from his left (0 to 1); sign_rot, sign_at
    in0L ... in1R, light        the curtains of the way down swung, and the light at its end moved
    morph_..., scale_<bone>     the skin's shapes (hastur_morphs.py) and swells (scales.py)
"""

from __future__ import annotations

import numpy as np

from rig import IDENT, euler, qinv, qmul, qnorm, qrot, quat, slerp

import hastur_cloth as cloth
import hastur_rig as rig_
from hastur_cloth import UP, radial, smooth, unit

N_C, N_S, N_T = len(rig_.COLUMN), len(rig_.LONG), len(rig_.SHORT)
KINDS = ('c', 's', 't')
BEND = 74.0  # the most a hand bends at its wrist
HEAP = np.radians([-20.0, -186.0, 3.0, 2.0])  # how a column lies folded: out, back, out, and on out
THICK = np.array([0.50, 0.38, 0.38, 0.32, 0.30, 0.30, 0.30, 0.34, 0.33, 0.32, 0.30, 0.50])  # how thick each column's hem is, lying on the ground
PARTED = np.array([[0.0, 0.0], [15.0, 58.0], [45.0, 72.0], [75.0, 88.0], [105.0, 108.0], [180.0, 180.0]])  # where the front's cloth goes when it is opened, round him
STREAM = np.radians([-74.0, -50.0, -16.0, 4.0, 12.0, 9.0, 0.0, -8.0])  # how a streaming tatter goes, bone by bone, over the level
DOWN = np.array([0.0, -1.0, 0.0])


def arr(ch, name, shape, default=0.0):
    v = ch.get(name)
    if v is None:
        return np.full(shape, default, float)
    return np.asarray(v, float).reshape(shape)


def one(ch, name, default=0.0):
    return float(np.asarray(ch.get(name, default), float).ravel()[0])


def held(v, low, high):
    return float(min(max(float(v), low), high))


def matrix(q):
    from rig import qmat
    return qmat(q)


class Poser:
    def __init__(self, sk):
        self.sk = sk
        self.at = {n: i for i, n in enumerate(sk.names)}
        self.rest = [np.asarray(h, float) for h in sk.head]
        self.g = {k: rig_.rest(k) for k in KINDS}
        self.lengths = {k: np.asarray(b, float) for k, _, b in rig_.STRANDS}
        self.theta = np.concatenate([self.g[k]['theta'] for k in KINDS])
        self.tops = np.concatenate([self.g[k]['top'] for k in KINDS])
        self.feet = np.concatenate([self.g[k]['foot'] for k in KINDS])
        self.shape = np.concatenate([self.g[k]['shape'] for k in KINDS])
        self.slice = {'c': slice(0, N_C), 's': slice(N_C, N_C + N_S), 't': slice(N_C + N_S, N_C + N_S + N_T)}
        self.frame, self.straight = {}, {}
        for k in KINDS:
            joints, outs = rig_.rest_joints(k)
            ways = np.diff(joints, axis=1) / self.lengths[k][None, :, None]
            self.frame[k] = cloth.frames(ways, outs)
        self.height = np.linalg.norm(self.tops - self.feet, axis=1)
        self.arms = {s: self._arm_of(s) for s in 'LR'}

    # -- what is at rest ------------------------------------------------------------------------------------------------------------

    def _arm_of(self, s):
        root, elbow, wrist, way, palm = rig_.arm(s)
        pole = self._pole(s, way)
        joints = {f: (rig_.hand_place(rig_.KNUCKLE[f][0], s), rig_.hand_place(rig_.KNUCKLE[f][1], s)) for f in range(rig_.FINGERS)}
        frame = self._along(way, pole)
        return {'root': root, 'wrist': wrist, 'way': way, 'palm': palm, 'frame': frame, 'hand': self._along(way, palm), 'fold': np.cross(way, palm), 'joints': joints}

    @staticmethod
    def _pole(s, way):
        v = np.array([0.55 * rig_.sign(s), -0.35, -0.80])
        return unit(v - way * (v @ way))

    @staticmethod
    def _along(d, n):
        d = unit(d)
        n = unit(np.asarray(n, float) - d * (np.asarray(n, float) @ d))
        return np.stack([np.cross(d, n), d, n], 1)

    # -- placing a bone -------------------------------------------------------------------------------------------------------------

    def _own(self, name, own, by=None):
        """A bone turned by its own turn, and moved in what carries it."""
        i = self.at[name]
        q, p = self.world[self.sk.parent[i]]
        off = self.rest[i] - self.rest[self.sk.parent[i]] + (0.0 if by is None else by)
        self.rot[name] = own
        if by is not None:
            self.pos[name] = np.asarray(by, float)
        self.world[i] = (qnorm(qmul(q, own)), p + qrot(q, off))

    def _there(self, name, q, p=None):
        """A bone turned to `q` in his own space, and set at `p` if it is not where what carries it has it."""
        i = self.at[name]
        up = self.sk.parent[i]
        uq, upat = self.world[up]
        self.rot[name] = qnorm(qmul(qinv(uq), q))
        rest = self.rest[i] - self.rest[up]
        if p is None:
            p = upat + qrot(uq, rest)
        else:
            self.pos[name] = qrot(qinv(uq), p - upat) - rest
        self.world[i] = (q, p)

    def carried(self, bone, p):
        q, at = self.world[self.at[bone]]
        return at + qrot(q, np.asarray(p, float) - self.rest[self.at[bone]])

    # -- the hood and what is in it -------------------------------------------------------------------------------------------------

    def _head(self, ch):
        self.rot['root'], self.pos['root'] = euler(*ch.v('root_rot')), ch.v('root')
        self.world[self.at['root']] = (IDENT, np.zeros(3))  # (all the rest is worked out in his own space, and the root carries that)
        self._own('chest', euler(*ch.v('chest_rot')), ch.v('chest'))
        flat = held(one(ch, 'hood_flat'), 0.0, 1.0)
        self._own('hood', euler(*ch.v('hood_rot')), ch.v('hood') - UP * 0.10 * flat)
        for n in rig_.HOODS:
            sink = -UP * (self.rest[self.at[n]] - self.rest[self.at['hood']])[1] * 0.72 * flat
            self._own(n, euler(*ch.v(n)), sink)
        for n in ('dark', 'face'):
            sink = -UP * (0.80 * (self.rest[self.at[n]] - self.rest[self.at['hood']])[1] + 0.34) * flat
            self._own(n, euler(*ch.v(n + '_rot')), ch.v(n) + sink)

    # -- the cloth ------------------------------------------------------------------------------------------------------------------

    def _round(self, field, theta):
        """A thing given at the twelve columns, at any angle round him."""
        k = np.degrees(theta) / 30.0 - 0.5
        i = np.floor(k).astype(int)
        t = smooth(0.0, 1.0, k - i)
        t = t[:, None] if field.ndim > 1 else t
        return field[i % N_C] * (1.0 - t) + field[(i + 1) % N_C] * t

    def _cloth(self, ch):
        chest_q = self.world[self.at['chest']][0]
        turn = matrix(chest_q)
        tops = self.world[self.at['chest']][1] + (self.tops - self.rest[self.at['chest']]) @ turn.T
        opened = held(one(ch, 'open'), 0.0, 1.0)
        a = np.degrees((self.theta + np.pi) % (2 * np.pi) - np.pi)
        parted = np.sign(a) * np.interp(np.abs(a), *PARTED.T)
        shift = opened * (parted - a)
        hem_turn = one(ch, 'hem_turn')
        low = np.radians(a + shift + hem_turn)
        out1 = radial(low)
        mid = np.array([0.0, 0.0, 0.10])
        r = np.linalg.norm((self.feet - mid) * [1.0, 0.0, 1.0], axis=1)
        flat = (self.feet - mid) * [1.0, 0.0, 1.0]
        rest_a = np.arctan2(flat[:, 0], flat[:, 2])
        feet = mid + radial(rest_a + np.radians(shift + hem_turn)) * (r * (1.0 + one(ch, 'hem')) + 0.10 * np.abs(shift) / 45.0)[:, None] + self.feet * [0.0, 1.0, 0.0]
        own = arr(ch, 'feet', (N_C, 3))
        feet = feet + self._round(own, self.theta) + ch.v('hem_at')
        yaw = radial(self.theta) @ turn.T
        out0 = unit(yaw * [1.0, 0.0, 1.0] + 1e-9)
        slack = np.maximum(self.height - np.linalg.norm(tops - feet, axis=1), 0.0)
        feet = feet + out1 * (0.30 * slack)[:, None]
        piled = self._round(THICK, self.theta) * smooth(0.0, 0.45, slack)
        feet[:, 1] += piled  # (what lies there lies on its own thickness)
        belly = 0.16 * slack + one(ch, 'belly') + self._round(arr(ch, 'bellies', N_C), self.theta)
        drag, trail = one(ch, 'drag'), np.radians(one(ch, 'trail'))
        along = np.repeat(out1[:, None], cloth.LIE, 1)
        long = self.slice['s']
        coil = held(one(ch, 'coil'), 0.0, 1.0)
        ways = rig_.headings(np.radians(a + shift)[long], drag, trail + np.radians(hem_turn))
        if coil > 0.0:
            s = cloth.GROUND[None]
            wound = np.radians(a[long])[:, None] + 0.35 + s / 1.9
            goes = np.unwrap(np.arctan2(ways[..., 0], ways[..., 2]), axis=1)
            goes = goes + 2 * np.pi * np.round((np.radians(a[long])[:, None] - goes[:, :1]) / (2 * np.pi))
            ways = radial(goes + (wound - goes) * coil)
        along[long] = ways
        points, outs = cloth.drape(tops, feet, self.shape, out0, out1, along, belly)
        points[N_C:, cloth.HANG:, 1] -= piled[N_C:, None] * smooth(0.0, 1.3, cloth.GROUND)[None]
        points = self._waved(ch, points, outs, 1.0 - 0.8 * max(one(ch, 'heap'), 0.0))
        for kind in KINDS:
            self._strands(ch, kind, points[self.slice[kind]], outs[self.slice[kind]], chest_q)

    def _waved(self, ch, points, outs, share):
        """The waves that run down the tatters: off the cloth, and from side to side."""
        s = np.concatenate([np.zeros((len(points), 1)), np.cumsum(np.linalg.norm(np.diff(points, axis=1), axis=2), 1)], 1)
        points = np.array(points)
        for kind, names in (('s', ('ruffle', 'sway')), ('t', ('flap', 'flap_sway'))):
            on = self.slice[kind]
            k = np.arange(on.stop - on.start)[:, None]
            hang = smooth(0.3, 2.4, s[on]) if kind == 's' else smooth(0.1, 1.6, s[on])
            deep, turns = ch.v(names[0], (0.0, 0.0))[:2]
            off = share * deep * hang * (0.5 + 0.5 * np.sin(2 * np.pi * (turns - s[on] / 2.7 + 0.37 * k)))
            n = outs[on] * smooth(5.4, 4.4, s[on])[..., None] + UP * (smooth(4.4, 5.4, s[on]) * 0.55)[..., None]
            points[on] += n * off[..., None]
            deep, turns = ch.v(names[1], (0.0, 0.0))[:2]
            side = np.cross(UP, outs[on])
            points[on] += side * (share * deep * hang * (0.4 + 0.6 * smooth(4.0, 7.0, s[on])) * np.sin(2 * np.pi * (turns - s[on] / 3.6 + 0.23 * k)))[..., None]
        points[:, :, 1] = np.maximum(points[:, :, 1], cloth.FLOOR)
        return points

    def _strands(self, ch, kind, points, outs, chest_q):
        lengths = self.lengths[kind]
        n = len(lengths)
        heap = held(one(ch, 'heap'), 0.0, 1.0) if kind == 'c' else 0.0
        stream = held(one(ch, 'stream'), 0.0, 1.0) if kind == 's' else 0.0
        fly = arr(ch, 'fly', N_S) if kind == 's' else np.zeros(len(points))
        curl = arr(ch, 'curl', N_S) if kind == 's' else np.zeros(len(points))
        flare = one(ch, 'flare') if kind == 't' else 0.0
        frames = np.zeros((len(points), n, 3, 3))
        for k in range(len(points)):
            joints, at = cloth.march(points[k], lengths)
            ways = np.diff(joints, axis=0) / lengths[:, None]
            mid = 0.5 * (at[:-1] + at[1:])
            r = np.stack([np.interp(mid, np.arange(len(points[k])), outs[k][:, c]) for c in range(3)], -1)
            r = unit(r * [1.0, 0.0, 1.0] + 1e-9)
            changed = False
            if heap > 0.0:
                ways, changed = self._folded(k, ways, r, heap), True
            if flare:
                lift = np.radians(flare) * np.array([0.6, 1.0, 1.25])[:n]
                ways, changed = self._lifted(ways, r, lift), True
            if stream > 0.0:
                ways, r = self._streamed(ch, k, ways, r, stream)
                changed = True
            if fly[k] > 0.0:
                ways, r = self._thrown(ch, k, joints[0], ways, r, fly[k])
                changed = True
            if changed:
                _, ways = cloth.lengthwise(joints[0], ways, lengths)
            twist = curl[k] * (np.arange(n) + 0.5) / n if curl[k] else None
            frames[k] = cloth.frames(ways, r, twist)
        turns = cloth.quats(np.einsum('knab,kncb->knac', frames, self.frame[kind]))
        before = np.concatenate([np.broadcast_to(chest_q, (len(points), 1, 4)), turns[:, :-1]], 1)
        own = cloth.times(cloth.back(before), turns)
        names = rig_.NAMES[kind]
        for k in range(len(points)):
            for j in range(n):
                self.rot[names[k][j]] = own[k, j]

    @staticmethod
    def _folded(k, ways, r, heap):
        """A column folded down on itself: each bone's slope over the level goes to where it lies in the heap, always by way of hanging."""
        out = np.einsum('ij,ij->i', ways, r)
        slope = np.arctan2(ways[:, 1], out)
        side = ways - r * out[:, None] - UP * ways[:, 1:2]
        slope = np.where(slope > np.pi / 2, slope - 2 * np.pi, slope)
        share = smooth(0.0, 1.0, np.clip(heap * 1.5 - 0.5 * np.array([1.0, 0.66, 0.33, 0.0]), 0.0, 1.0))
        odd = np.radians(9.0) * np.sin(2.4 * k + np.arange(4) * 1.7)
        slope = slope + (HEAP + odd - slope) * share
        turn = 0.30 * np.sin(1.9 * k + 1.1 * np.arange(4)) * share
        across = np.cross(UP, r)
        level = r * np.cos(turn)[:, None] + across * np.sin(turn)[:, None]
        return unit(level * np.cos(slope)[:, None] + UP * np.sin(slope)[:, None] + side * (1.0 - share)[:, None])

    @staticmethod
    def _lifted(ways, r, lift):
        """Each bone lifted off the cloth, toward the way out, by so much."""
        axis = np.cross(ways, r)
        axis = unit(axis + 1e-9)
        c, s = np.cos(lift)[:, None], np.sin(lift)[:, None]
        return unit(ways * c + np.cross(axis, ways) * s)

    def _streamed(self, ch, k, ways, r, share):
        """A long tatter lifted out from him for good, as in a wind from inside."""
        deep, turns = ch.v('stream_wave', (16.0, 0.0))[:2]
        a = np.degrees((rig_.LONG[k] + np.pi) % (2 * np.pi) - np.pi)
        a = np.sign(a) * (52.0 + (abs(a) - 27.0) * (180.0 - 52.0 - 6.0) / 153.0)  # (none of them before his face)
        ahead = smooth(112.0, 58.0, abs(a))  # (those the nearest before him go low: raised, they stood up between him and whoever looked)
        a = a + (np.sign(a) * 172.0 - a) * 0.55 * held(one(ch, 'drag'), 0.0, 1.0) + one(ch, 'trail')
        j = np.arange(8)
        up = STREAM + np.radians(one(ch, 'stream_up') + 13.0 * np.sin(2.3 * k + 0.7)) * smooth(0.5, 4.0, j)
        up = up - np.radians(17.0 * ahead) * smooth(0.5, 4.0, j)
        up = up + np.radians(deep * (1.0 - 0.45 * ahead)) * smooth(0.5, 4.0, j) * np.sin(2 * np.pi * (turns - 0.135 * j + 0.29 * k))
        yaw = np.radians(a + 0.9 * deep * smooth(1.0, 6.0, j) * np.sin(2 * np.pi * (turns - 0.11 * j + 0.41 * k)))
        level = radial(yaw)
        want = level * np.cos(up)[:, None] + UP * np.sin(up)[:, None]
        w = smooth(0.0, 1.0, np.clip(share * 1.6 - 0.6 * j / 7.0, 0.0, 1.0))[:, None]  # (from his shoulders out)
        return unit(ways * (1.0 - w) + want * w + 1e-9), unit(r * (1.0 - w) + level * w + 1e-9)

    def _thrown(self, ch, k, root, ways, r, share):
        """A long tatter thrown out to a place, its root going first and its end last."""
        tip = arr(ch, 'tips', (N_S, 3))[k]
        bow = unit(arr(ch, 'bows', (N_S, 3), 0.0)[k] + UP * 1e-6)
        ripple = arr(ch, 'whip', (N_S, 2))[k]
        want = bent(root, tip, bow, self.lengths['s'], ripple)
        j = np.arange(8)
        w = smooth(0.0, 1.0, share * 1.55 - 0.55 * j / 7.0)
        level = unit((tip - root) * [1.0, 0.0, 1.0] + 1e-9)
        return cloth.swung(ways, want, w), unit(r * (1.0 - w[:, None]) + level * w[:, None] + 1e-9)

    # -- the arms -------------------------------------------------------------------------------------------------------------------

    def _arm(self, s, ch):
        g = self.arms[s]
        cq, cp = self.world[self.at['chest']]
        root = self.carried('chest', g['root'])
        ride = held(one(ch, 'ride' + s, 1.0), 0.0, 1.0)
        turn = slerp(IDENT, cq, ride)
        wrist = ch.v('wrist' + s, g['wrist'])
        wrist = wrist + (self.carried('chest', wrist) - wrist) * ride
        aim, palm = qrot(turn, unit(ch.v('aim' + s, g['way']))), qrot(turn, unit(ch.v('palm' + s, g['palm'])))
        pole = qrot(turn, unit(ch.v('elbow' + s, self._pole(s, g['way']))))
        to = wrist - root
        most = 0.996 * (rig_.ARM + rig_.FORE)
        d = held(float(np.linalg.norm(to)), 0.35, most)
        way = unit(to)
        bend = unit(pole - way * (pole @ way))
        x = (rig_.ARM ** 2 - rig_.FORE ** 2 + d * d) / (2 * d)
        elbow = root + way * x + bend * np.sqrt(max(rig_.ARM ** 2 - x * x, 0.0))
        upper, fore = unit(elbow - root), unit(root + way * d - elbow)
        rest = g['frame'].T
        side = bend + 0.30 * unit(bend - way * 0.2)
        aq, fq = cloth.quats(self._along(upper, side) @ rest), cloth.quats(self._along(fore, side) @ rest)
        self._there('arm' + s, aq)
        self._there('fore' + s, fq)
        self._lip(s, ch, fore, fq)
        off = np.degrees(np.arccos(np.clip(float(fore @ aim), -1.0, 1.0)))
        if off > BEND:
            axis = np.cross(aim, fore)
            if np.linalg.norm(axis) < 1e-6:
                axis = pole
            aim = unit(qrot(quat(axis, off - BEND), aim))
        hq = cloth.quats(self._along(aim, palm) @ g['hand'].T)
        drawn = one(ch, 'draw' + s)
        if drawn > 0.0:  # (in the sleeve it lies the way the sleeve does)
            hq = slerp(hq, cloth.quats(self._along(fore, palm) @ g['hand'].T), float(smooth(0.1, 0.9, drawn)))
        self._there('palm' + s, hq, self.carried('fore' + s, g['wrist']) - fore * drawn if drawn else None)
        self._fingers(s, ch, g)

    def _lip(self, s, ch, fore, fq):
        """The sleeve's hanging mouth: its lower side falls from the wrist, whichever way the arm is held."""
        ahead, aside = ch.v('lip' + s, (0.0, 0.0))[:2]
        before = fore
        q = fq
        for n, share in (('cuff0', 0.62), ('cuff1', 0.80)):
            swing = unit(DOWN + np.array([np.sin(np.radians(aside)), 0.0, np.sin(np.radians(ahead))]))
            want = unit(before * (1.0 - share) + swing * share + 1e-9)
            off = float(np.degrees(np.arccos(np.clip(before @ want, -1.0, 1.0))))
            if off > 62.0:
                want = unit(qrot(quat(np.cross(before, want), 62.0), before))
            from rig import between
            q = qmul(between(before, want), q)
            self._there(n + s, q)
            before = want

    def _fingers(self, s, ch, g):
        grip, fan = one(ch, 'grip' + s), one(ch, 'fan' + s)
        own = arr(ch, 'fing' + s, 5)
        for f in range(rig_.FINGERS):
            shut = grip + own[f]
            out = fan * (1.6, 0.55, 0.05, -0.5, -1.1)[f]
            thumb = 0.55 if f == 0 else 1.0
            fold, palm = g['fold'], g['palm']
            spread = quat(palm, -out * (1.0 if s == 'R' else -1.0))
            self._own(f'f{f}a{s}', qmul(spread, quat(fold, held(0.52 * shut * thumb, -38.0, 88.0))))
            self._own(f'f{f}b{s}', quat(fold, held(0.72 * shut * thumb, -30.0, 100.0)))

    # -- the clasp, and what is within ----------------------------------------------------------------------------------------------

    def _things(self, ch):
        q, p = self.world[self.at['chest']]
        at, turn = self.carried('chest', rig_.SIGN), qmul(q, euler(*ch.v('sign_rot')))
        for s, how in (('R', one(ch, 'signR')), ('L', one(ch, 'signL'))):
            how = held(how, 0.0, 1.0)
            if how <= 0.0:
                continue
            hq = self.world[self.at['palm' + s]][0]
            g = self.arms[s]
            place = rig_.hand_place(np.array([0.0, 0.34, 0.10 if s == 'R' else 0.16]), s)
            there = self.carried('palm' + s, place)
            face = qrot(hq, g['palm'])
            up = qrot(hq, g['way'])
            m = np.stack([np.cross(up, face), up, face], 1)
            if s == 'L':  # (it hangs from between his fingers)
                there = self.carried('palm' + s, rig_.hand_place(np.array([0.02, 0.62, 0.06]), s)) + DOWN * 0.30
                away = unit((there - p) * [1.0, 0.0, 1.0] + [1e-6, 0.0, 0.3])  # (and faces away from him, however the hand is turned)
                m = np.stack([np.cross(UP, away), UP, away], 1)
            to = cloth.quats(m)
            t = smooth(0.0, 1.0, how)
            at, turn = at + (there - at) * t, slerp(turn, qmul(to, euler(*ch.v('sign_rot'))), float(t))
        self._there('sign', turn, np.maximum(at + ch.v('sign_at'), [-np.inf, 0.05, -np.inf]))  # (let fall, it lies on the ground)
        mid = 0.5 * (self.carried('palmL', rig_.hand_place(rig_.KNUCKLE[2][0], 'L')) + self.carried('palmR', rig_.hand_place(rig_.KNUCKLE[2][0], 'R')))
        self._there('grasp', IDENT, mid)
        for n in rig_.INNER:
            self._own(n, euler(*ch.v(n)))
        self._own('light', IDENT, ch.v('light'))

    def solve(self, ch):
        """(each bone's turn, each moved bone's place, what could not be done)."""
        self.rot, self.pos, self.world, self.said = {}, {}, {}, []
        self._head(ch)
        self._cloth(ch)
        for s in 'LR':
            self._arm(s, ch)
        self._things(ch)
        return self.rot, self.pos, self.said


def bent(root, tip, bow, lengths, ripple=(0.0, 0.0)):
    """The ways of a strand's bones from `root` to `tip`, bent toward `bow` as its own length has it, with a ripple running down it."""
    n = len(lengths)
    whole = float(np.sum(lengths))
    to = np.asarray(tip, float) - root
    d = held(float(np.linalg.norm(to)), 0.2 * whole, 0.985 * whole)
    axis = unit(to)
    side = unit(np.asarray(bow, float) - axis * (bow @ axis) + 1e-9)
    j = np.arange(n)
    wave = ripple[0] * np.sin(2 * np.pi * (ripple[1] - 0.16 * j)) * np.minimum(1.0, 0.25 + 0.16 * j)
    u = (j + 0.5) / n - 0.5
    lo, hi = 0.0, 5.6
    for _ in range(26):
        total = 0.5 * (lo + hi)
        a = -total * u + wave
        x, y = float(np.sum(np.cos(a) * lengths)), float(np.sum(np.sin(a) * lengths))
        if np.hypot(x, y) > d:
            lo = total
        else:
            hi = total
    a = a - np.arctan2(y, x)
    return axis[None] * np.cos(a)[:, None] + side[None] * np.sin(a)[:, None]
