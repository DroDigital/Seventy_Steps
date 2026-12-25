"""
What trails the gnorri in every clip (docs/creature_models/gnorri.md, Phase 16b), swung by the clip's own motion before it is baked: the
beard's three wet locks hang from the jaw as jointed pendulums with weight, drag and the breast, the arms and the ground to lie against; the
four bones of the sail and the three rays of each fan are springs that lag what carries them. So a head whipped forward throws its beard, an
arm that cuts bends its fan back, and a heavy step runs up the sail, each late and each dying away in its own time (the author's rule: nothing
moves stiffly).

    c.layer(Dress(mod, sk, c))                        # a loop: run round until it repeats itself
    c.layer(Dress(mod, sk, c, carry=((28, 48), 3.3))) # a blow the simulation carries ahead: the air it goes through
    c.layer(Dress(mod, sk, c, ends='on'))             # a link that runs on into the next (`before`: the one it comes from)

It is the last layer of a clip: it reads the clip without itself, and is made once, the first time a frame is asked for. In the game the
springs of gnorri.CHAINS answer the walk and the wounds on top of it. Metres, seconds; the simulation is in the world, the locks' ways are
given as the clip's own body stands.
"""

from __future__ import annotations

import numpy as np

import motion
from gnorri_rig import SHUT
from rig import qinv, qmul, qrot, quat

STEPS = 3  # a frame's
DT = 1.0 / 60.0 / STEPS
GRAVITY = np.array([0.0, -9.8, 0.0])
AIR = 2.0  # what the air takes of a wet lock's pace, a second
SHED = 5.0  # and what a lock loses against the one above it
BEND = np.cos(np.radians([82.0, 46.0, 52.0]))  # how far a lock swings from plumb at the jaw, and each of its links from the one above
TURN = np.radians(25.0) / STEPS  # the most a heavy lock swings round in a step (a wet one does not crack like a whip)
STRANDS = ('M', 'L', 'R')
ROUND = (  # what the locks lie against: (bone, a place at rest on the body as it stands, how far round it with the lock's own half thickness)
    ('chest', (0.0, 1.06, 0.13), 0.245), ('chest', (0.0, 0.93, 0.10), 0.19), ('neck', (0.0, 1.07, 0.29), 0.19), ('shinL', (0.17, 0.44, 0.03), 0.125),
    ('shinR', (-0.17, 0.44, 0.03), 0.125), ('foreL', (0.72, 0.70, -0.02), 0.115), ('foreR', (-0.72, 0.70, -0.02), 0.115),
    ('handL', (0.76, 0.46, 0.07), 0.13), ('handR', (-0.76, 0.46, 0.07), 0.13))
FLOOR = 0.03
SAIL = {'hz': (3.5, 3.1, 2.8, 2.5), 'ring': 0.20, 'air': 0.7, 'most': 15.0, 'at': 0.15}  # its springs, brow to back; how far up a bone its tip is
FAN = {'hz': (4.4, 5.0, 4.1), 'ring': 0.20, 'air': 1.1, 'most': 17.0}
_HUNG = {}


def _ease(t):
    t = np.clip(t, 0.0, 1.0)
    return t * t * (3 - 2 * t)


def _unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def _slow(a, b):
    """From way `a` to way `b`, no farther than TURN."""
    c = np.clip(np.sum(a * b, -1, keepdims=True), -1.0, 1.0)
    side = _unit(b - c * a)
    turned = np.minimum(np.arccos(c), TURN)
    return a * np.cos(turned) + side * np.sin(turned)


class Dress:
    def __init__(self, mod, sk, clip, carry=None, before=None, ends='home', home=16):
        self.mod, self.sk, self.clip = mod, sk, clip
        self.carry, self.before, self.ends, self.home = carry, before, ends, home
        self.busy, self.made, self.last = False, None, None

    def __call__(self, f, ch):
        if self.busy:
            return
        self.make()
        n = self.clip.frames
        f = f % n if self.clip.loop else min(max(f, 0.0), n)
        lo = int(f)
        t = f - lo
        for name, (rows, own) in self.made.items():
            v = rows[lo] if t < 1e-6 else rows[lo] * (1 - t) + rows[min(lo + 1, n)] * t
            if own:
                ch[name] = v
            else:
                ch.add(name, v)

    def make(self):
        if self.made is not None:
            return
        self.busy = True
        try:
            self.made = self._make()
        finally:
            self.busy = False

    # what carries them, frame by frame ------------------------------------------------------------------------------------------------

    def _gone(self, f):
        """How far the ground has gone by under the clip at frame f: (turned about the upright, radians; carried ahead, metres)."""
        c = self.clip
        if c.loop:
            return (c.stride * f / c.frames, 0.0) if c.name == 'turn' else (0.0, c.stride * f / c.frames)
        if self.carry is None:
            return 0.0, 0.0
        (a, b), far = self.carry
        return 0.0, far * min(1.0, max(0.0, (f - a) / (b - a)))

    def _read(self):
        """The clip's own frames in the world: the locks' roots, what they lie against, the sail's and the rays' ends and their frames."""
        sk, mod, c = self.sk, self.mod, self.clip
        n = c.frames
        got = {k: [] for k in ('root', 'ball', 'sail', 'sailq', 'ray', 'rayq', 'way', 'yaw', 'z')}
        idx = sk.index
        sails = [(idx(b), np.asarray(sk.tail[b])) for b in mod.CREST]
        rays = [(idx(b), np.asarray(sk.tail[b]), idx('fore' + b[-1])) for b in mod.FINS]
        balls = [(idx(b), np.asarray(p, float)) for b, p, _ in ROUND]
        roots = [idx(f'beard{s}1') for s in STRANDS]
        for f in range(n + 1):
            ch = motion.channels(mod, c, f % n if c.loop else f)
            rot, pos, _ = mod.solve(sk, ch)
            wq, wp = sk.world(rot, pos)
            yaw, z = self._gone(f)
            q = quat((0.0, 1.0, 0.0), np.degrees(yaw))
            put = lambda p, q=q, z=z: qrot(q, np.asarray(p)) + [0.0, 0.0, z]  # noqa: E731
            got['root'].append([put(wp[b]) for b in roots])
            got['ball'].append([put(wp[b] + qrot(wq[b], p - sk.head[b])) for b, p in balls])
            got['sail'].append([put(wp[b] + qrot(wq[b], p - sk.head[b])) for b, p in sails])
            got['sailq'].append([qmul(q, wq[b]) for b, _ in sails])
            got['ray'].append([put(wp[b] + qrot(wq[b], p - sk.head[b])) for b, p, _ in rays])
            got['rayq'].append([qmul(q, wq[o]) for _, _, o in rays])
            got['way'].append([qrot(qinv(wq[o]), qrot(wq[b], p - sk.head[b])) for b, p, o in rays])
            got['yaw'].append(yaw)
            got['z'].append(z)
        return {k: np.array(v, float) for k, v in got.items()}

    # the locks ------------------------------------------------------------------------------------------------------------------------

    def _long(self):
        sk = self.sk
        at = [[sk.head[sk.index(f'beard{s}{k}')] for k in (1, 2, 3)] + [np.asarray(sk.tail[f'beard{s}3'])] for s in STRANDS]
        return np.linalg.norm(np.diff(np.array(at), axis=1), axis=2)

    def _swing(self, X, V, root0, root1, ball0, ball1, long, thick, slow=0.0):
        """One frame of the locks: (3, 4, 3) places and paces."""
        for k in range(STEPS):
            t = (k + 1) / STEPS
            root = root0 + (root1 - root0) * t
            ball = ball0 + (ball1 - ball0) * t
            A = GRAVITY - (AIR + slow) * V
            A[:, 1:] += SHED * (V[:, :-1] - V[:, 1:])
            Y = X + V * DT + A * DT * DT
            Y[:, 0] = root
            for _ in range(5):
                for j in range(3):
                    d = Y[:, j + 1] - Y[:, j]
                    far = np.maximum(np.linalg.norm(d, axis=1), 1e-9)
                    fix = d * ((far - long[:, j]) / far)[:, None]
                    if j == 0:
                        Y[:, 1] -= fix
                    else:
                        Y[:, j] += 0.5 * fix
                        Y[:, j + 1] -= 0.5 * fix
                for b in range(len(ball)):
                    d = Y[:, 1:] - ball[b]
                    far = np.linalg.norm(d, axis=2)
                    inside = far < thick[b]
                    if inside.any():
                        Y[:, 1:][inside] += (d * ((thick[b] - far) / np.maximum(far, 1e-6))[..., None])[inside]
                Y[:, 1:, 1] = np.maximum(Y[:, 1:, 1], FLOOR)
            over = np.tile([0.0, -1.0, 0.0], (len(Y), 1))
            for j in range(3):  # (a wet lock does not fold: each link kept within a cone about the last one's way)
                way = _slow(_unit(X[:, j + 1] - X[:, j]), _unit(Y[:, j + 1] - Y[:, j]))
                c = np.sum(way * over, 1, keepdims=True)
                side = _unit(way - c * over)
                way = np.where(c < BEND[j], over * BEND[j] + side * np.sqrt(1 - BEND[j] ** 2), way)
                Y[:, j + 1] = Y[:, j] + way * long[:, j:j + 1]
                over = way
            V = (Y - X) / DT
            V[:, 1:, [0, 2]] *= np.where(Y[:, 1:, 1:2] < FLOOR + 0.004, 0.82, 1.0)  # (what lies on the ground drags)
            X = Y
        return X, V

    def _hung(self, root, ball, long, thick):
        """The locks come to rest under roots that stand still."""
        key = tuple(np.round(np.concatenate([root.ravel() - np.tile(root[0], len(root)), (ball - root[0]).ravel()]), 3))
        if key not in _HUNG:
            X = np.concatenate([root[:, None], root[:, None] + np.cumsum(long, 1)[..., None] * [0.0, -1.0, 0.0]], 1)
            V = np.zeros_like(X)
            for _ in range(150):
                X, V = self._swing(X, V, root, root, ball, ball, long, thick, slow=6.0)
            _HUNG[key] = X - root[0]
        return _HUNG[key] + root[0]

    def _locks(self, g):
        n = self.clip.frames
        long = self._long()
        thick = np.array([r for *_, r in ROUND])
        root, ball = g['root'], g['ball']
        out = np.zeros((n + 1, 3, 4, 3))
        if self.clip.loop:
            X = self._hung(root[0], ball[0], long, thick)
            V = np.zeros_like(X) + (root[1] - root[0])[:, None] * 60.0
            whole = int(max(3, np.ceil(300 / n)))
            for turn in range(whole):  # round and round, each time carried on by what the ground has gone by
                for f in range(n):
                    if turn == whole - 1:
                        out[f] = X
                    X, V = self._swing(X, V, root[f], root[f + 1], ball[f], ball[f + 1], long, thick)
                if turn == whole - 1:
                    out[n] = X
                back = quat((0.0, 1.0, 0.0), -np.degrees(g['yaw'][n]))
                X = qrot(back, (X - [0.0, 0.0, g['z'][n]]).reshape(-1, 3)).reshape(X.shape)
                V = qrot(back, V.reshape(-1, 3)).reshape(V.shape)
        else:
            if self.before is not None:
                self.before.make()
                X, V = (v.copy() for v in self.before.last)
            else:
                X, V = self._hung(root[0], ball[0], long, thick), np.zeros((3, 4, 3))
            out[0] = X
            for f in range(n):
                X, V = self._swing(X, V, root[f], root[f + 1], ball[f], ball[f + 1], long, thick)
                out[f + 1] = X
            self.last = (X - [0.0, 0.0, g['z'][n]], V)
        ways = np.zeros((n + 1, 3, 3, 3))
        for f in range(n + 1):
            back = quat((0.0, 1.0, 0.0), -np.degrees(g['yaw'][f]))
            ways[f] = qrot(back, _unit(np.diff(out[f], axis=1)).reshape(-1, 3)).reshape(3, 3, 3)
        if self.clip.loop:
            ways = _unit(ways - (ways[-1] - ways[0])[None] * (np.arange(n + 1) / n)[:, None, None, None])
        elif self.ends == 'home':
            rest = _unit(np.diff(self._hung(root[n], ball[n], long, thick), axis=1))
            w = _ease((np.arange(n + 1) - (n - self.home)) / self.home)[:, None, None, None]
            ways = _unit(ways * (1 - w) + rest[None] * w)
        return ways

    # the sail and the fans ------------------------------------------------------------------------------------------------------------

    def _lag(self, tips, spec):
        """How far each end lags its place on every frame, sprung to it: (F+1, K, 3)."""
        n = self.clip.frames
        w = 2 * np.pi * np.asarray(spec['hz'], float)[:, None]
        w = np.tile(w, (tips.shape[1] // len(w), 1))
        pace = np.diff(tips, axis=0) * 60.0
        x, v = tips[0].copy(), (pace[0].copy() if self.clip.loop else np.zeros_like(tips[0]))
        if self.before is not None:
            self.before.make()
            key = 'sail' if len(w) == 4 else 'fan'
            x, v = tips[0] + self.before.sprung[key][0], self.before.sprung[key][1].copy()
        out = np.zeros_like(tips)
        rounds = int(max(3, np.ceil(200 / n))) if self.clip.loop else 1
        for turn in range(rounds):
            for f in range(n):
                out[f] = x - tips[f]
                for k in range(STEPS):
                    at = tips[f] + (tips[f + 1] - tips[f]) * (k + 1) / STEPS
                    v = v + (-w * w * (x - at) - 2 * spec['ring'] * w * (v - pace[f]) - spec['air'] * v) * DT
                    x = x + v * DT
            out[n] = x - tips[n]
            if turn < rounds - 1:
                back = quat((0.0, 1.0, 0.0), -np.degrees(self._gone(n)[0]))
                x, v = tips[0] + qrot(back, out[n]), qrot(back, v)
        if self.clip.loop:
            out -= (out[n] - out[0])[None] * (np.arange(n + 1) / n)[:, None, None]
        self.sprung = {**getattr(self, 'sprung', {}), 'sail' if len(w) == 4 else 'fan': (out[n].copy(), v.copy())}
        return out

    def _make(self):
        mod, n = self.mod, self.clip.frames
        g = self._read()
        ways = self._locks(g)
        made = {'lock' + s: (ways[:, i].reshape(n + 1, 9), True) for i, s in enumerate(STRANDS)}
        keep = np.ones(n + 1)
        if not self.clip.loop and self.ends == 'home':
            keep = _ease((n - np.arange(n + 1)) / self.home)
        soft = lambda v, most: most * np.tanh(v / most)  # noqa: E731
        off = self._lag(g['sail'], SAIL)
        crests = mod.rig(self.sk).crests
        for k, name in enumerate(mod.CREST):
            own = np.stack([qrot(qinv(g['sailq'][f, k]), off[f, k]) for f in range(n + 1)])
            turned = np.degrees(np.cross(np.asarray(crests[k]), own) / SAIL['at'])
            made[name] = (soft(turned, SAIL['most']) * keep[:, None], False)
        off = self._lag(g['ray'], FAN)
        for i, s in enumerate('LR'):
            fan = mod.rig(self.sk).fan[s]
            bent = np.zeros((n + 1, 2, 3))
            for k in range(3):
                j = 3 * i + k
                for f in range(n + 1):
                    way = g['way'][f, j]
                    own = qrot(qinv(g['rayq'][f, j]), off[f, j])
                    turned = np.degrees(np.cross(way, own) / (way @ way))
                    bent[f, 0, k] = -SHUT * (turned @ fan)
                    bent[f, 1, k] = turned @ np.cross(fan, way / np.linalg.norm(way))
            bent = soft(bent, FAN['most']) * keep[:, None, None]
            made['ray' + s] = (bent[:, 0], False)
            made['wave' + s] = (bent[:, 1], False)
        return made
