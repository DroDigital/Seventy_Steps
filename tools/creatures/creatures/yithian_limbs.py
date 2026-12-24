"""
How the Yithian is posed (docs/creature_models/yithian.md, the remodel of 2026-12-24): its members "were sometimes contracted almost to nothing, and
sometimes extended to any distance up to about ten feet", so none has an elbow or a length. Each is a curve from where it leaves the cone's
top to where a clip puts its end, its joints laid evenly along it however long that is, turned with it and not about it but for what the end
asks, and made thinner as it is drawn out (`girths`). The cone is such a curve too, from the floor to its top.

Channels (metres and degrees, x its left, z ahead, told as it stands, root and all):
    root, root_rot              the whole of it moved and turned
    apex, lean, turn            the cone's top moved from rest; how it tips there (pitch, roll) past what the move gives; and how it is wrung round
    claw<S>, aim<S>, jaw<S>     where a nipper bites (between its tips), the way it points, and the way its great jaw lies from the other
    open<S>                     how wide it gapes (degrees past how it was made; under nought it shuts)
    head, head_rot              the middle of the globe; its turn (pitch, yaw, roll)
    horn, horn_rot, flare       the knob the trumpets stand on; its turn; how far they spread
    slack<limb>, tie<limb>      how much loose length a limb carries; how much its end goes with the cone's top (`L`, `R`, `head`, `horn`)
    skirt<k>, tip<k>            a length of the foot's fringe moved (metres), and its edge tipped up
    laid                        what is thin and would hang into the ground is laid on it instead (a share, nought to one)
    <any other bone>            its own turn
"""

from __future__ import annotations

import numpy as np

import yithian_rig as rig
from rig import IDENT, between, euler, qinv, qmul, qnorm, qrot, quat, slerp

UP = np.array([0.0, 1.0, 0.0])
FINE = 56
LIMBS = {'armL': 'L', 'armR': 'R', 'neck': 'head', 'horn': 'horn'}
THIN = {'cone': (0.34, 0.80, 1.30), 'limb': (0.42, 0.70, 1.40)}  # how fast each thins as it is drawn out, and the least and the most of it
LAID = 0.035  # metres off the ground: where the ends of what is fallen lie (`laid`)
BITE = np.array([0.50, 0.575, 0.0])  # in the claw as generated: between the two tips


def of_matrix(m):
    """The quaternion of a turn given as a matrix (its columns where x, y and z go)."""
    q0 = between(UP, m[:, 1])
    x = qrot(q0, np.array([1.0, 0.0, 0.0]))
    a = np.degrees(np.arctan2(float(np.cross(x, m[:, 0]) @ m[:, 1]), float(x @ m[:, 0])))
    return qnorm(qmul(quat(m[:, 1], a), q0))


def one(ch, name, default=0.0):
    return float(np.asarray(ch.get(name, default), float).ravel()[0])


def curve(p0, t0, p3, t3, slack):
    """A limb's line: its places at even lengths and the ways it goes there, and how long it is."""
    far = np.linalg.norm(p3 - p0)
    h = 0.38 * far + slack
    u = np.linspace(0.0, 1.0, FINE)[:, None]
    p1, p2 = p0 + t0 * h, p3 - t3 * h
    p = (1 - u) ** 3 * p0 + 3 * (1 - u) ** 2 * u * p1 + 3 * (1 - u) * u ** 2 * p2 + u ** 3 * p3
    s = np.concatenate([[0.0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
    d = 3 * (1 - u) ** 2 * (p1 - p0) + 6 * (1 - u) * u * (p2 - p1) + 3 * u ** 2 * (p3 - p2)
    return p, rig.unit(d), s


class Poser:
    def __init__(self, sk):
        self.sk = sk
        self.at = {n: i for i, n in enumerate(sk.names)}
        self.rest = [np.asarray(h, float) for h in sk.head]
        self.nodes = {n: [(b, line.at(u), line.frame(u), float(u)) for b, u in zip(line.bones, line.u)] for n, line in rig.LINES.items()}
        on = {b for line in rig.LINES.values() for b in line.bones}
        self.free = [n for n in sk.names if n not in on and n != 'root' and n not in rig.SKIRTS]
        self.ends = {'arm' + s: rig.CLAWS[s] for s in 'LR'}
        self.bite = {s: rig.claw_place(s, BITE) for s in 'LR'}
        self.globe = np.asarray(rig.GLOBE)
        self.top = self.nodes['cone'][-1][1]
        self.spread = {}
        for k in range(4):
            way = rig.unit(rig.trumpet_place(k, rig.TRUMPET_MOUTH) - rig.HUB)
            self.spread[k] = rig.unit(np.cross(rig.HUB_WAY, way))

    def _put(self, name, q, p):
        """A bone laid in the model's space."""
        i = self.at[name]
        up = self.sk.parent[i]
        uq, upos = self.world[up]
        self.rot[name] = qnorm(qmul(qinv(uq), q))
        self.pos[name] = qrot(qinv(uq), p - upos) - (self.rest[i] - self.rest[up])
        self.world[i] = (qnorm(q), np.asarray(p, float))

    def _own(self, name, q, by=None):
        """A bone turned about its own joint."""
        i = self.at[name]
        up = self.sk.parent[i]
        uq, upos = self.world[up]
        off = self.rest[i] - self.rest[up] + (0.0 if by is None else np.asarray(by, float))
        self.rot[name], self.pos[name] = qnorm(q), off - (self.rest[i] - self.rest[up])
        self.world[i] = (qnorm(qmul(uq, q)), upos + qrot(uq, off))

    def _lie(self, name, much):
        """A bone whose end would be under the ground turned up until it lies on it (`laid`: how far, nought to one)."""
        i = self.at[name]
        q, p = self.world[i]
        way = qrot(q, np.asarray(self.sk.tail[name], float) - self.rest[i])
        far = np.linalg.norm(way)
        flat = np.hypot(way[0], way[2])
        if p[1] + way[1] >= LAID or flat < 1e-6:
            return
        rise = np.arcsin(np.clip((LAID - p[1]) / far, -1.0, 0.9))
        to = np.array([way[0] / flat * np.cos(rise), np.sin(rise), way[2] / flat * np.cos(rise)])
        now = qnorm(qmul(slerp(IDENT, between(way / far, to), much), q))
        self.rot[name] = qnorm(qmul(qinv(self.world[self.sk.parent[i]][0]), now))
        self.world[i] = (now, p)

    def _strand(self, name, q0, p0, t0, p3, q3, slack):
        """Every joint of a limb laid on its curve from `p0` (which leaves `q0` turned, along `t0`) to `p3`, its end turned `q3`."""
        nodes = self.nodes[name]
        rest0, rest3 = nodes[0][2], nodes[-1][2]
        p, d, s = curve(p0, t0, p3, rig.unit(qrot(q3, rest3[1])), slack)
        self.length[name] = s[-1] / rig.LINES[name].length
        frames = rig.carried_along(p, qrot(between(qrot(q0, rest0[1]), t0), qrot(q0, rest0[0])))
        across = [np.array([np.interp(u * s[-1], s, frames[:, 0, k]) for k in range(3)]) for *_, u in nodes]
        laid = []
        for (b, _, f, u), a in zip(nodes, across):
            at = np.array([np.interp(u * s[-1], s, p[:, k]) for k in range(3)])
            t = rig.unit(np.array([np.interp(u * s[-1], s, d[:, k]) for k in range(3)]))
            a = rig.unit(a - t * (a @ t))
            now = np.stack([a, t, np.cross(a, t)])
            laid.append((b, of_matrix(now.T @ f), at, t, u))
        last = laid[-1]
        asked, have = qrot(q3, rest3[0]), qrot(last[1], rest3[0])
        wring = np.arctan2(float(np.cross(have, asked) @ last[3]), float(have @ asked))
        self.wrung[name] = np.degrees(wring)
        for b, q, at, t, u in laid[:-1]:
            w = u * u * (3 - 2 * u)
            self._put(b, qmul(quat(t, np.degrees(wring) * w), q), at)
        self._put(last[0], q3, p3)

    def _carried(self, ch, limb):
        """How the cone's top, as this limb feels it (`apex_<limb>`: a little late), carries the limb's end, by its `tie`: a turn, and where a place goes."""
        tie = one(ch, 'tie' + limb, 0.75)
        full, p = self._top(ch.v('apex_' + limb, ch.v('apex')), ch.v('lean_' + limb, ch.v('lean')), one(ch, 'turn_' + limb, one(ch, 'turn')))

        def carry(at):
            return at * (1.0 - tie) + (p + qrot(full, at - self.top)) * tie
        return slerp(IDENT, full, tie), carry

    def _top(self, apex, lean, turn):
        """The cone's top, moved and tipped as it goes: its turn and its place."""
        p = self.top + apex
        tip = between(UP, rig.unit(p + [0.0, 0.9, 0.0] + 0.55 * np.array([apex[0], 0.0, apex[2]])))
        return qnorm(qmul(qmul(tip, euler(lean[0], 0.0, lean[2])), quat(UP, turn))), p

    def solve(self, ch):
        self.world, self.rot, self.pos, self.length, self.wrung = {}, {}, {}, {}, {}
        self.world[0] = (IDENT, np.zeros(3))
        q, p = self._top(ch.v('apex'), ch.v('lean'), one(ch, 'turn'))
        self._strand('cone', IDENT, np.zeros(3), UP, p, q, 0.0)
        for name, limb in LIMBS.items():
            nodes = self.nodes[name]
            cq, carry = self._carried(ch, limb)
            root = p + qrot(q, nodes[0][1] - self.top)
            if name.startswith('arm'):
                way = rig.unit(ch.v('aim' + limb))
                jaw = ch.v('jaw' + limb, rig.sided(limb, (0.9, 0.55, 0.0)))
                y = rig.unit(jaw - way * (jaw @ way))
                turn = of_matrix(np.stack([way, y, np.cross(way, y)], 1) @ self.ends[name].T)
                hold, place = self.bite[limb], ch.v('claw' + limb, self.bite[limb])
            elif name == 'neck':
                turn, hold, place = euler(*ch.v('head_rot')), self.globe, ch.v('head', self.globe)
            else:
                turn, hold, place = euler(*ch.v('horn_rot')), nodes[-1][1], ch.v('horn', nodes[-1][1])
            turn = qnorm(qmul(cq, turn))
            end = carry(place) - qrot(turn, hold - nodes[-1][1])
            out = qrot(q, nodes[0][2][1])
            t0 = rig.unit(out + 0.45 * rig.unit(end - root))
            self._strand(name, q, root, t0, end, turn, one(ch, 'slack' + limb, 0.0))
        for k, n in enumerate(rig.SKIRTS):
            a = np.radians(45.0 * k)
            self._own(n, quat(np.array([np.cos(a), 0.0, -np.sin(a)]), -one(ch, f'tip{k}')), ch.v(n))
        for s in 'LR':
            wide, z = one(ch, 'open' + s), rig.CLAWS[s][:, 2]
            self._own('pincerA' + s, qmul(quat(z, 0.45 * wide), euler(*ch.v('pincerA' + s))))
            self._own('pincerB' + s, qmul(quat(z, -0.75 * wide), euler(*ch.v('pincerB' + s))))
        flare = one(ch, 'flare')
        for k in range(4):
            self._own(f'trumpet{k}', qmul(quat(self.spread[k], flare), euler(*ch.v(f'trumpet{k}'))))
            self._own(f'bell{k}', qmul(quat(self.spread[k], 0.6 * flare), euler(*ch.v(f'bell{k}'))))
        floor = one(ch, 'laid')
        for n in self.free:
            if self.at[n] not in self.world:
                self._own(n, euler(*ch.v(n)))
                if floor and n.startswith(('tend', 'flower', 'bloom', 'trumpet')):
                    self._lie(n, floor)
        rq, rp = euler(*ch.v('root_rot')), ch.v('root')
        self.rot['root'], self.pos['root'] = rq, rp
        rot = {n: q for n, q in self.rot.items() if np.abs(q - IDENT).max() > 1e-9}
        return rot, {n: np.asarray(p, float) for n, p in self.pos.items() if np.abs(p).max() > 1e-9}, []

    def girths(self, ch):
        """How thick each joint of the cone and the limbs is, by how far each is drawn out (its `scale_<bone>` channels, scales.py)."""
        self.solve(ch)
        out = {}
        for name, line in rig.LINES.items():
            much, least, most = THIN['cone' if name == 'cone' else 'limb']
            g = float(np.clip(max(self.length[name], 0.05) ** -much, least, most))
            for b in line.bones[1:-1] if name != 'cone' else line.bones[1:]:
                out['scale_' + b] = g * one(ch, 'thick_' + b, 1.0)
        return out
