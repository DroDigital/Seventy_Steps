"""
How Shub-Niggurath moves, whatever she does (docs/creature_models/shub_niggurath.md: "she moves as weather does: the top leans first, the middle
rolls after it, and the legs are found under her when she has already arrived"). A clip is an `Act`. What it keys is of the whole of her: `lean`,
`go`, `twist`, `puff`; each mass, lobe, horn, root and bank takes that in its own time, the crown first and the low mass last. The hoofs are set
down one by one, and the mass gives a little as each goes and comes. Besides, she boils: nothing of her is still, and no two parts keep one time.
"""

from __future__ import annotations

from math import exp, pi, sin, tau

import numpy as np

import shub_niggurath_pose as pose
import shub_niggurath_rig as rig_
from keykit import Clip, _sample
from motion import wander
from rig import euler, qrot

LEGS, LOBES, MOUTHS, YOUNG = rig_.LEGS, len(rig_.LOBES), len(rig_.MOUTHS), len(rig_.YOUNG)
OUT = np.array([rig_.way(a) for a in rig_.LEG_AT])
LOBE_OUT = np.array([(np.array(c) - [0.0, 0.56, 0.0]) / np.linalg.norm(np.array(c) - [0.0, 0.56, 0.0]) for c, _ in rig_.LOBES])
LOBE_UP = np.array([c[1] for c, _ in rig_.LOBES])
MOUTH_OUT = np.array([rig_.way(m[0]) for m in rig_.MOUTHS])
ROOT_OUT = np.array([rig_.way(a) for a in rig_.ROOT_AT])
ROOT_ROUND = np.array([np.cross([0.0, 1.0, 0.0], w) for w in ROOT_OUT])
HOME = pose.HOME + np.array([(0.15, 0, 0.1), (-0.2, 0, 0.25), (0.2, 0, -0.3), (0.1, 0, 0.2), (0.0, 0, -0.2), (-0.25, 0, 0.1), (0.1, 0, 0.35), (0.2, 0, -0.1)]) * [1.0, 0.0, 1.0]
YAW = np.array([4.0, -9.0, 6.0, 11.0, -6.0, 8.0, -4.0, 10.0])  # no two of them stand alike
SINKS = (-1.0, -2.15)  # how far the mass hangs below where it was made, in each half of the fight
WOMB, HANGS, LOWEST = 4.4, 3.8, 0.35  # where her underside is hung, how far it hangs below that, and how near the leaves it comes
SPREAD = (0.0, 0.55)  # and how far its lobes have gone out
SLACK = np.array([  # the ropes as they lie about her: four places each (bearing, out, up)
    [(33, 9.3, 5.6), (36, 10.6, 1.2), (48, 11.6, 0.55), (68, 10.9, 0.9)], [(-17, 9.3, 5.4), (-14, 10.4, 1.1), (-4, 11.5, 0.5), (13, 11.3, 0.8)],
    [(78, 9.4, 5.8), (84, 10.7, 1.2), (98, 11.5, 0.55), (118, 10.7, 0.8)], [(-68, 9.4, 5.6), (-72, 10.6, 1.2), (-84, 11.6, 0.5), (-104, 10.9, 0.9)]], float)
WALKS = np.array([0.0, 0.52, 0.27, 0.77, 0.10, 0.63, 0.37, 0.88])  # when in the round each hoof is lifted: never two neighbours together


def smooth(a, b, x):
    t = min(1.0, max(0.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def held(x, a, b, c, d):
    return smooth(a, b, x) * (1.0 - smooth(c, d, x))


def bump(x, a, b):
    t = (x - a) / (b - a)
    return sin(pi * t) if 0.0 < t < 1.0 else 0.0


def ring(t, period=40.0, dies=20.0):
    """Struck at nought: out and back, less each time."""
    return exp(-t / dies) * sin(tau * t / period) if t > 0.0 else 0.0


def carried(stage=0):
    """How she is carried in each half of the fight: every blow begins here and comes back."""
    out = SPREAD[stage]
    return {'low': (0.0, SINKS[stage], 0.0), 'belly': (0.0, 0.55 + 0.8 * stage, 0.0), 'womb': (0.0, 0.35 + 0.55 * stage, 0.0),
            'low_rot': (0.0, 0.0, 0.0), 'mid_rot': (0.0, 0.0, 0.0), 'top_rot': (0.0, 0.0, 0.0), 'mid': (0.0, -0.45 * stage, 0.0), 'top': (0.0, -0.75 * stage, 0.0),
            'lobe': LOBE_OUT * [out, 0.4 * out, out], 'young': np.zeros((YOUNG, 3)), 'hoof': HOME + 1.0 * out * OUT, 'hoofturn': np.stack([0 * YAW, YAW, 0 * YAW], 1),
            'hip': 0.7 * out * OUT, 'rope': SLACK + [0.0, 0.6 * out, 0.0], 'gape': np.full(MOUTHS, 6.0), 'lift': np.full(MOUTHS, 3.0), 'mouthturn': np.zeros((MOUTHS, 3)), 'beard': np.zeros(MOUTHS),
            'horn': np.zeros((2, 3)), 'hang': np.zeros((rig_.ROOTS, 2)), 'bank': np.zeros((6, 4, 2))}


ZERO = {'lean': np.zeros(3), 'go': np.zeros(3), 'twist': np.zeros(1), 'puff': np.zeros(1), 'heave': np.zeros(1), 'turnover': np.zeros(1), 'boil': np.ones(1), 'bags': np.zeros(3), 'draw': np.zeros(1), 'billow': np.zeros(1)}


def _clears(ch):
    """Her underside is let down to the leaves and no lower."""
    low = WOMB + ch['low'][1] + ch['belly'][1] + ch['womb'][1] - HANGS * ch['scale_womb'][1] * ch['scale_belly'][1] * ch['scale_low'][1]
    over = LOWEST - low
    if over > -0.5:  # (it is slowed as it comes near, and does not stop dead)
        ch['womb'] = ch['womb'] + [0.0, 0.5 * (over + 0.5) ** 2 if over < 0.5 else over, 0.0]


class Act:
    """One thing she does, of so many frames, in a half of the fight (`stage`; `to` the half it ends in). `travel(f)`: metres the game has carried
    her by then."""

    def __init__(self, name, frames, loop=False, stride=0.0, stage=0, to=None, travel=None, home=True):
        self.name, self.frames, self.loop, self.stride, self.stage = name, frames, loop, stride, stage
        self.to = stage if to is None else to
        self.travel, self.home = travel or (lambda f: 0.0), home
        self.c = Clip(name, frames, loop)
        self.steps, self.walks, self.marks, self.parts, self.cries, self.layers = {k: [] for k in range(LEGS)}, None, [], [(name, 0, frames)], [], []
        self._sorted = {}

    # --- what is keyed ---

    def keys(self, name, *keys, ease='smooth'):
        """One of the whole's channels led through (frame, value[, ease]); a clip that ends begins and ends at rest."""
        rest = ZERO[name]
        ks = [(f, np.broadcast_to(np.atleast_1d(np.asarray(v, float)), rest.shape), *own) for f, v, *own in keys]
        if not self.loop:
            if ks[0][0] > 0:
                ks.insert(0, (0, rest))
            if self.home and ks[-1][0] < self.frames:
                ks.append((self.frames, rest))
        for f, v, *own in ks:
            self.c.key(f, own[0] if own else ease, **{name: v})
        return self

    def rope(self, k, *keys, ease='smooth'):
        """Rope `k` led through (frame, four places or None: as it lies[, ease])."""
        rest = carried(self.stage)['rope'][k]
        ends = carried(self.to)['rope'][k]
        ks = [(f, rest if v is None else np.asarray(v, float), *own) for f, v, *own in keys]
        if ks[0][0] > 0:
            ks.insert(0, (0, rest))
        if self.home and ks[-1][0] < self.frames:
            ks.append((self.frames, ends))
        for f, v, *own in ks:
            self.c.key(f, own[0] if own else ease, **{f'rope{k}': v})
        return self

    def cry(self, mouth, start, frames, wide=26.0, quaver=5.0):
        """A mouth bleats."""
        self.cries.append((mouth, start, frames, wide, quaver))
        return self

    def step(self, k, off, on, to=None, high=1.3, toe=34.0, held_=0.0, stamp=0.0):
        """Hoof `k` goes up at `off` and is down at `on`, `to` from where it stands (outward, round; None: home)."""
        self.steps[k].append((off, on, to, high, toe, held_, stamp))
        return self

    def walk(self, duty, high, lead):
        """All her hoofs in their round: `lead(t, home)` where one stands that is `t` of a stride ahead of its middle."""
        self.walks = (duty, high, lead)
        return self

    def layer(self, fn):
        self.layers.append(fn)
        return self

    def mark(self, **frames):
        for name, f in frames.items():
            self.marks += [(name, int(v)) for v in (f if isinstance(f, (list, tuple)) else [f])]
        return self

    # --- read ---

    def read(self, name, f, rest=None):
        if name not in self.c.keys:
            return ZERO[name] if rest is None else rest
        if name not in self._sorted:
            self._sorted[name] = sorted(self.c.keys[name], key=lambda k: k[0])
        return _sample(self._sorted[name], f, self.frames if self.loop else 0)

    def late(self, name, f, lag, rest=None):
        """A channel as it was `lag` frames ago; a clip that ends lets the lag go toward its end."""
        if not self.loop:
            lag *= 1.0 - smooth(self.frames - 26, self.frames - 2, f)
            f = min(max(f - lag, 0.0), self.frames)
            return self.read(name, f, rest)
        return self.read(name, f - lag, rest)

    def beat(self, f, period, seed):
        """An uneven beat of about so many frames, that closes in a loop."""
        n = self.frames
        return wander(f / n, max(1, round(n / period)), seed) if self.loop else wander(f / period, 1, seed)

    # --- the hoofs ---

    def hoofs(self, f):
        """Where each stands, how it is turned, how far it is lifted (0..1), how long since it came down."""
        a, b = carried(self.stage), carried(self.to)
        w = smooth(0.25, 0.9, f / self.frames) if self.to != self.stage else 0.0
        homes, homes_to = a['hoof'], b['hoof']
        at, turn, up, down = np.array(homes, float), np.array(a['hoofturn'], float), np.zeros(LEGS), np.full(LEGS, 999.0)
        for k in range(LEGS):
            if self.walks:
                duty, high, lead = self.walks
                u = (f / self.frames - WALKS[k]) % 1.0  # (nought: it is lifted)
                air = 1.0 - duty
                if u < air:
                    t = u / air
                    place, yaw = lead(-0.5 * duty + duty * smooth(0.02, 0.94, t), homes[k])
                    lift = sin(pi * min(1.0, t * 1.02)) ** 0.8
                    at[k] = place + [0.0, high * lift, 0.0]
                    turn[k] = (30.0 * sin(pi * t) ** 0.7 * (1.0 - 0.6 * t) - 8.0 * bump(t, 0.72, 1.0), YAW[k] + yaw, 0.0)
                    up[k] = lift
                else:
                    t = (u - air) / duty
                    place, yaw = lead(0.5 * duty - duty * t, homes[k])
                    at[k], turn[k], down[k] = place, (0.0, YAW[k] + yaw, 0.0), (u - air) * self.frames
                continue
            here = np.array(homes[k], float)
            for off, on, to, high, toe, held_, stamp in sorted(self.steps[k]):
                there = homes_to[k] if to is None else homes[k] + OUT[k] * to[0] + np.cross([0.0, 1.0, 0.0], OUT[k]) * to[1]
                if f >= on:
                    here, down[k] = there, f - on
                elif f > off:
                    t = (f - off) / (on - off)
                    rise, fall = 0.5 - 0.32 * held_, 1.0 - 0.45 * (1.0 - 0.6 * held_)
                    lift = smooth(0.0, rise, t) * (1.0 - ((t - fall) / (1.0 - fall)) ** (1.6 + stamp) if t > fall else 1.0)
                    here = here + (there - here) * smooth(0.05, 0.92, t) + [0.0, high * lift, 0.0]
                    turn[k] = (toe * lift * (1.0 - smooth(fall, 1.0, t)) - 9.0 * bump(t, fall, 1.0) * (1.0 - stamp), YAW[k], 5.0 * lift * sin(3.0 * t + k))
                    up[k] = lift
                    break
                else:
                    break
            at[k] = here - [0.0, 0.0, self.travel(f)]
        return at, turn, up, down, w

    # --- and what comes of it all ---

    def at(self, f):
        ch = self._at(f)
        if not self.loop:  # her ropes as they are led just before and just after (shub_niggurath_pose.py lays each between them: none snaps over)
            reach = min(1.0, f / 6.0, (self.frames - f) / 6.0)
            ch['rope_near'] = np.stack([self._at(f + d * reach)['rope'] if d and reach > 0.0 else ch['rope'] for d in rig_.NEAR])
        return ch

    def _at(self, f):
        f = f % self.frames if self.loop else f
        a, b = carried(self.stage), carried(self.to)
        hoof, turn, up, down, _ = self.hoofs(f)
        blend = self.sinks(f) if self.to != self.stage else 0.0
        ch = {k: np.asarray(v, float) + (np.asarray(b[k], float) - np.asarray(v, float)) * blend for k, v in a.items()}
        ch['hoof'], ch['hoofturn'] = hoof, turn
        env = 1.0 if self.loop else min(smooth(0, 14, f), 1.0 - smooth(self.frames - 14, self.frames, f)) if self.home else smooth(0, 14, f)
        self._mass(ch, f, up, down, env)
        self._boils(ch, f, env)
        self._mouths(ch, f, env)
        self._hangs(ch, f, env)
        for k in range(rig_.ROPES):
            for j in range(4):
                rest = ch['rope'][k]
                got = self.late(f'rope{k}', f, 2.5 * j, rest)
                ch['rope'][k][j] = got[j]
            for j in range(1, 4):
                ch['rope'][k][j] += np.array([2.6 * j * self.beat(f, 170 - 13 * k, 0.6 * j + 1.7 * k) / (1 + 0.0 * j), 0.10 * j * self.beat(f, 130, 2.0 + k - 0.7 * j), 0.13 * j * (0.6 + self.beat(f, 95 + 9 * k, 1.1 * k - 0.8 * j))]) * env
        for fn in self.layers:
            fn(f, ch)
        if self.home:
            _clears(ch)
        return ch

    def sinks(self, f):
        return smooth(0.13, 0.62, f / self.frames)

    def _mass(self, ch, f, up, down, env):
        lean = [self.late('lean', f, lag) for lag in (15, 7, 0)]
        twist = [float(self.late('twist', f, lag)[0]) for lag in (13, 5, 0)]
        go = [self.late('go', f, lag) for lag in (12, 6, 0)]
        for n, share, l, t, seed in zip(('low', 'mid', 'top'), (0.28, 0.42, 0.55), lean, twist, (0.3, 1.9, 3.3)):
            sway = np.array([self.beat(f, 260, seed), 0.8 * self.beat(f, 330, seed + 1.1), self.beat(f, 290, seed + 2.3)]) * (0.7, 1.1, 1.8)[('low', 'mid', 'top').index(n)] * env
            ch[n + '_rot'] = share * l + [0.0, {'low': 0.22, 'mid': 0.50, 'top': 0.28}[n] * t, 0.0] + sway
        ch['low'] = ch['low'] + go[0]
        ch['mid'] = ch['mid'] + 0.30 * (go[1] - go[0])
        ch['top'] = ch['top'] + 0.45 * (go[2] - go[1])
        breath = self.beat(f, 210, 0.4) * env
        ch['low'] = ch['low'] + [0.0, 0.10 * breath, 0.0]
        # (she gives toward a hoof that is lifted, and as each comes down)
        ch['low'] = ch['low'] - 0.10 * (up[:, None] * OUT).sum(0) * env - [0.0, 0.05 * up.sum(), 0.0]
        ch['low_rot'] = ch['low_rot'] + np.array([1.1 * (up * OUT[:, 2]).sum(), 0.0, -1.1 * (up * OUT[:, 0]).sum()]) * env
        ch['low'] = ch['low'] - [0.0, sum(0.10 * ring(d, 34.0, 12.0) for d in down if d < 60) * env, 0.0]
        self.jolt = sum(ring(d - 4, 30.0, 14.0) for d in down if d < 70) * env

    def _boils(self, ch, f, env):
        boil = float(self.read('boil', f)[0]) * env
        lobe = np.array(ch['lobe'])
        for i, n in enumerate(rig_.LOBE):
            up = (LOBE_UP[i] - 0.44) / 0.40  # (what swells below goes up through her: each lobe later than the one under it)
            puff = float(self.late('puff', f, 14.0 * up)[0])
            s = 0.055 * self.beat(f, 190 + 11 * (i % 5), 1.3 * i - 2.2 * up) * boil + puff + 0.018 * self.jolt
            ch['scale_' + n] = np.array([1.0 + s, 1.0 + 0.75 * s, 1.0 + s])
            lobe[i] += LOBE_OUT[i] * (0.24 * self.beat(f, 240 - 9 * (i % 4), 0.9 * i + 0.5) * boil + 2.4 * puff) + [0.0, 0.16 * self.beat(f, 150, 2.1 * i) * boil - 0.10 * self.jolt, 0.0]
        ch['lobe'] = lobe
        for n, k, seed in (('low', 0.012, 0.0), ('mid', 0.018, 1.0), ('top', 0.024, 2.0)):
            s = k * self.beat(f, 210, 0.4 - 0.7 * seed) * boil + 0.35 * float(self.late('puff', f, 6.0 * seed)[0])
            ch['scale_' + n] = np.array([1.0 + s, 1.0 - 0.3 * s, 1.0 + s])
        heave, turned, bags = float(self.late('heave', f, 5)[0]), float(self.read('turnover', f)[0]), self.late('bags', f, 6)
        young = np.array(ch['young'])
        for i, n in enumerate(rig_.KNOT):  # her young turn over under the skin
            t = tau * f / (150.0 + 17.0 * i) if not self.loop else tau * max(1, round(self.frames / (150.0 + 17.0 * i))) * f / self.frames
            roll = (0.75 + 0.9 * turned) * env
            s = 0.16 * self.beat(f, 120 + 9 * i, 1.9 * i) * roll + 0.32 * turned * (0.5 + 0.5 * sin(0.33 * f + 1.7 * i)) + 0.5 * heave
            ch['scale_' + n] = np.array([1.0 + s, 1.0 + 1.2 * s, 1.0 + s])
            young[i] += np.array([0.55 * sin(t + 1.7 * i), -0.30 * sin(2 * t + i) - 0.5 * heave, 0.55 * np.cos(t + 1.7 * i)]) * roll - np.array([0.55 * sin(1.7 * i), -0.30 * sin(i), 0.55 * np.cos(1.7 * i)]) * roll * 0.0 + [0.0, -0.7 * heave, 0.0]
        ch['young'] = young
        s = 0.03 * self.beat(f, 210, 2.9) * boil + 0.16 * heave
        ch['belly'] = ch['belly'] + 0.6 * bags + [0.0, -0.35 * heave - 0.12 * self.jolt, 0.0]
        ch['womb'] = ch['womb'] + bags + [0.0, -0.45 * heave - 0.10 * self.jolt, 0.0]
        ch['scale_belly'] = np.array([1.0 + s, 1.0 + 0.6 * s, 1.0 + s])
        s += 0.10 * heave + 0.02 * self.beat(f, 120, 4.0) * env
        ch['scale_womb'] = np.array([1.0 + s, 1.0 + 0.4 * s, 1.0 + s])
        go = self.late('go', f, 16) - self.late('go', f, 4)
        ch['belly_rot'] = np.array([-5.0 * go[2] + 1.6 * self.beat(f, 230, 1.0) * env, 0.0, 5.0 * go[0] + 1.6 * self.beat(f, 270, 2.0) * env])
        ch['womb_rot'] = 1.6 * ch['belly_rot'] + [2.0 * self.beat(f, 200, 3.0) * env, 0.0, 2.0 * self.beat(f, 250, 0.2) * env]

    def _mouths(self, ch, f, env):
        gape, lift, beard, turn = (np.array(ch[n]) for n in ('gape', 'lift', 'beard', 'mouthturn'))
        for k in range(MOUTHS):
            gape[k] += (3.5 * self.beat(f, 170 + 13 * k, 2.3 * k)) * env
            lift[k] += (2.5 * self.beat(f, 110 + 9 * k, 1.1 * k)) * env
            turn[k] += np.array([2.5 * self.beat(f, 210, 0.8 * k), 3.0 * self.beat(f, 250, 1.9 * k), 2.0 * self.beat(f, 190, 3.1 * k)]) * env
            beard[k] += 5.0 * self.beat(f, 140 + 8 * k, 0.7 * k) * env - 3.0 * self.jolt
        for k, start, n, wide, quaver in self.cries:
            g = f
            if self.loop and g < start - 14:
                g += self.frames
            open_ = smooth(start - 12, start + 7, g) * (1.0 - smooth(start + 0.72 * n, start + n + 10, g))
            if not self.loop:
                open_ *= smooth(0, 7, f) * (1.0 - smooth(self.frames - 12, self.frames - 1, f) if self.home else 1.0)
            shake = quaver * smooth(start, start + 10, g) * (1.0 - smooth(start + 0.7 * n, start + n, g)) * sin(tau * (g - start) / 7.5) * (1.0 if self.loop or not self.home else 1.0 - smooth(self.frames - 12, self.frames - 1, f))
            gape[k] += wide * open_ + shake
            lift[k] += 0.45 * wide * open_ - 0.5 * shake
            turn[k] += [-13.0 * open_, 0.0, 0.0]
            beard[k] += -0.5 * wide * open_ + 1.6 * quaver * sin(tau * (g - start) / 7.5 - 1.2) * (abs(shake) > 0) + 14.0 * bump(g, start + 0.72 * n, start + n + 22) * (1.0 if self.loop or not self.home else 1.0 - smooth(self.frames - 14, self.frames - 1, f))
        ch['gape'], ch['lift'], ch['beard'], ch['mouthturn'] = gape, lift, beard, turn

    def _hangs(self, ch, f, env):
        go = self.late('go', f, 0) - self.late('go', f, 9)
        lean, twist, draw, billow = self.late('lean', f, 0) - self.late('lean', f, 12), float((self.late('twist', f, 0) - self.late('twist', f, 10))[0]), float(self.late('draw', f, 4)[0]), float(self.late('billow', f, 5)[0])
        blown = -go * 9.0 + np.array([0.9 * lean[2], 0.0, -0.9 * lean[0]])
        hang = np.array(ch['hang'])
        for k in range(rig_.ROOTS):
            hang[k] += [float(blown @ ROOT_OUT[k]) + draw + (3.0 * self.beat(f, 160 + 7 * (k % 5), 1.4 * k)) * env,
                        float(blown @ ROOT_ROUND[k]) - 0.7 * twist + (3.0 * self.beat(f, 190 + 5 * (k % 4), 2.2 * k)) * env]
        ch['hang'] = np.clip(hang, -48.0, 48.0)
        horn = np.array(ch['horn'])
        slow = self.late('lean', f, 20) - self.late('lean', f, 0)
        for i in range(2):
            horn[i] += np.clip(0.34 * slow, -13.0, 13.0) + np.array([2.2 * self.beat(f, 230, 1.0 + i), 2.6 * self.beat(f, 310, 2.0 + 2 * i), 2.6 * self.beat(f, 270, 0.3 + 3 * i)]) * env
        ch['horn'] = horn
        bank = np.array(ch['bank'])
        for k in range(6):
            for j in range(4):
                bank[k, j] += [(0.45 * self.beat(f, 250 + 15 * k, 1.3 * k - 0.9 * j) + 0.4) * env + 1.1 * billow, (0.4 * self.beat(f, 210, 2.0 * k - 1.1 * j) + 0.3) * env + 0.9 * billow]
        ch['bank'] = bank

    # --- the clips ---

    def cut(self, *parts):
        self.parts = list(parts)
        return self

    def clips(self):
        out = []
        for name, start, frames in self.parts:
            c = Clip(name, frames, self.loop, self.stride)
            c.layer(lambda f, ch, start=start: ch.update(self.at(start + f)))
            marks = {}
            for m, f in self.marks:
                if start <= f <= start + frames and (f < start + frames or m == 'hit1' or start + frames == self.frames):
                    marks.setdefault(m, []).append(f - start)
            for k in range(LEGS):
                if self.walks:
                    marks[f'hoof{k + 1}'] = [round((WALKS[k] + 1.0 - self.walks[0]) * frames) % frames]
                else:
                    falls = [on - start for _, on, *_ in self.steps[k] if start <= on < start + frames]
                    if falls:
                        marks[f'hoof{k + 1}'] = falls
            c.mark(**marks)
            out.append(c)
        return out


def round_(home, deg):
    return qrot(euler(0.0, deg, 0.0), home)
