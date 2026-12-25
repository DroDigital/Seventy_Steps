"""
How the Other Gods go, whatever they do (docs/creature_models/other_gods.md: "it dances slowly, awkwardly and absurdly ... the weight goes over
one foot, the trunk follows a beat late, the arms last of all, and the head goes round once more when all the rest has stopped"). A clip is an
`Act`: which foot is lifted when and where it is put down, and whatever is keyed besides. All the rest comes of the feet: the weight goes over
the one that stands before the other is let go; the hips dip as a foot lands; the trunk's joints take the sway one after another, each later,
and one of them the wrong way; the hide and the arms are let go and swing (other_gods_rope.py). A chain of blows is one act, cut into its clips
afterwards, so that nothing starts again where they join.
"""

from __future__ import annotations

from math import exp, pi, sin, tau

import numpy as np

import other_gods_pose as pose
from keykit import Channels, Clip
from motion import wander
from rig import euler, qrot

SIDES = ('L', 'R')
HOME = {'L': (0.04, -0.08, 5.0), 'R': (-0.05, 0.14, -8.0)}  # where its feet stand as it is carried: across, ahead, turned out
OVER = 0.46  # how far its hips go toward over the foot that stands
ROLL = -9.0  # degrees its hips roll over that foot, a whole sway to its left
FULL = 0.40  # metres: a sway its joints' turns are written for
SWAY = (  # each joint of the trunk: how many frames after the hips it takes the sway, and how far it rolls (degrees, a whole sway to its left), turns
    ('t1', 3, 1.5, -1.0), ('t2', 7, 3.0, -2.0), ('t3', 13, -4.5, -3.0), ('t4', 19, 9.0, 2.0), ('t5', 25, -8.0, -6.0), ('snout', 31, -7.0, -5.0), ('tip', 37, -8.0, -4.0))
LATE = {b: lag for b, lag, *_ in SWAY}
NODS = {'t2': 1.2, 't3': 1.8, 't4': 2.2, 't5': 3.0, 'snout': 4.0, 'tip': 5.0}  # degrees each is thrown by a foot coming down
PEEL, SLAP = 9, 5  # frames: its heel comes up before the foot goes; its toes come down after it


def smooth(a, b, x):
    t = min(1.0, max(0.0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def bump(x, a=0.0, b=1.0):
    t = (x - a) / (b - a)
    return sin(pi * t) if 0.0 < t < 1.0 else 0.0


def ring(t, period=26.0, dies=13.0):
    """Struck at nought: out and back, less each time."""
    return exp(-t / dies) * sin(tau * t / period) if t > 0.0 else 0.0


def dip(t, deep=7.0):
    return (t / deep) * exp(1.0 - t / deep) if t > 0.0 else 0.0


def held(x, a, b, c, d):
    return smooth(a, b, x) * (1.0 - smooth(c, d, x))


def base():
    """How it is carried when it is doing nothing else: every blow begins here and comes back."""
    out = {'hips_rot': (2.0, 0.0, 0.0), 't1': (1.0, 0.0, 0.0), 't2': (-1.5, 3.0, 2.0), 't3': (1.0, 0.0, -3.0), 't4': (-2.0, -4.0, 6.0), 't5': (2.0, 3.0, -5.0), 'snout': (2.0, 4.0, -3.0), 'tip': (3.0, 3.0, -2.0),
           'feelwave': (8.0, 0.0), 'feel': (0.0, 0.0, 0.0)}
    for s in SIDES:
        x, z, yaw = HOME[s]
        out['foot' + s], out['foot' + s + '_rot'], out['toes' + s] = (x, 0.0, z), (0.0, yaw, 0.0), (0.0,)
    return {k: np.asarray(v, float) for k, v in out.items()}


class Act:
    """One thing it does, of so many frames. `travel(f)` how far the game has carried it by then (metres), `turns` how far it is turned by the end
    (degrees)."""

    def __init__(self, name, frames, loop=False, stride=0.0, travel=None, turns=0.0, breaths=None, over=OVER, sway=1.0, life=1.0, home=True):
        self.name, self.frames, self.loop, self.stride = name, frames, loop, stride
        self.travel = travel or (lambda f: stride * f / frames if loop and not turns else 0.0)
        self.turns, self.over, self.sway, self.life, self.home = turns, over, sway, life, home  # (`home`: it ends as it is carried)
        self.breaths = breaths or max(1, round(frames / 170))
        self.c = Clip(name, frames, loop, base=base())
        self.steps = {s: [] for s in SIDES}
        self.marks, self.parts, self.rolls = [], [(name, 0, frames)], []

    def key(self, frame, ease='cr', **values):
        self.c.key(frame, ease, **values)
        return self

    def keys(self, name, *keys, ease='smooth'):
        """A channel led through (frame, value[, ease])."""
        for f, v, *own in keys:
            self.c.key(f, own[0] if own else ease, **{name: np.atleast_1d(np.asarray(v, float))})
        return self

    def layer(self, fn):
        self.c.layer(fn)
        return self

    def step(self, s, off, on, to=None, high=0.30, held=0.0, out=0.10, stamp=0.0, peel=PEEL, point=18.0, twirl=0.0):
        """Foot `s` goes up at `off` and is down at `on`, where it stands then (None: at home); `held` how much of the time it hangs there,
        `out` how far round it is swung, `stamp` (0..1) how flat and how hard it is put down, `twirl` how it is wagged in the air."""
        self.steps[s].append(dict(off=off, on=on, to=HOME[s] if to is None else to, high=high, held=held, out=out, stamp=stamp, peel=peel, point=point, twirl=twirl))
        return self

    def mark(self, **frames):
        for name, f in frames.items():
            self.marks += [(name, int(v)) for v in (f if isinstance(f, (list, tuple)) else [f])]
        return self

    def cut(self, *parts):
        self.parts = list(parts)
        return self

    # --- the feet ---

    def _laps(self, s):
        """The steps of foot `s` in their order, those of the laps before and after with them if it loops."""
        mine = sorted(self.steps[s], key=lambda e: e['off'])
        if not self.loop:
            return mine
        out = []
        for lap in range(-2, 3):
            for e in mine:
                x, z, yaw = e['to']
                if self.turns:
                    x, z, yaw = _round(s, (x, z, yaw), self.turns * lap)
                else:
                    z = z + self.stride * lap
                out.append({**e, 'off': e['off'] + lap * self.frames, 'on': e['on'] + lap * self.frames, 'to': (x, z, yaw)})
        return out

    def foot(self, s, f):
        """Where a sole stands, how it is turned and how its toes are, on the body's own ground at frame `f`."""
        laps = self._cache[s]  # (a one-shot begins and ends with both its feet flat)
        at, pitch, toes, up = np.array(HOME[s], float), 0.0, 0.0, 0.0
        for e in laps:
            if f >= e['on']:
                at = np.array(e['to'], float)
                flat = 1.0 - e['stamp']
                pitch, toes = -9.0 * flat * (1.0 - smooth(0.0, SLAP if self.loop else min(SLAP, max(self.frames - e['on'], 1)), f - e['on'])), 0.0
            elif f > e['off'] - (e['peel'] if self.loop else min(e['peel'], e['off'])):
                t = (f - e['off']) / (e['on'] - e['off'])
                raised = 32.0 * smooth(-(e['peel'] if self.loop else min(e['peel'], e['off'])), 2.0, f - e['off'])
                w = max(t, 0.0)
                rise, fall = 0.42 * (1.0 - 0.6 * e['held']), 0.42 * (1.0 - 0.62 * e['held'])
                down = min(1.0, max(0.0, (w - 1.0 + fall) / fall))
                up = e['high'] * smooth(0.0, rise, w) * (1.0 - down ** (1.6 + 0.8 * e['stamp']))
                go = smooth(0.03, 1.0 - 0.55 * fall, w)
                was = at.copy()
                at = was + (np.array(e['to'], float) - was) * go
                at[0] += pose.SIDES[s] * e['out'] * bump(w)
                flat = 1.0 - e['stamp']
                hang = smooth(0.0, 0.35, w) * (1.0 - smooth(1.0 - fall, 1.0, w))
                pitch = raised * (1.0 - smooth(0.0, 0.55, w)) - 9.0 * flat * smooth(0.55, 1.0, w) + 7.0 * hang * sin(2.2 * tau * w) * e['twirl']
                toes = -raised * (1.0 - smooth(-0.02, 0.22, w)) + e['point'] * hang - 6.0 * smooth(0.6, 0.95, w) * (1.0 - smooth(0.95, 1.0, w))
                at[2] += 16.0 * e['twirl'] * hang * sin(1.6 * tau * w)
                break
            else:
                break
        x, z, yaw = at
        if self.turns:
            x, z, yaw = _round(s, (x, z, yaw), -self.turns * f / self.frames)
        else:
            z = z - self.travel(f)
        return np.array([x, up + pose.clear(s, pitch, toes), z]), np.array([pitch, yaw, 0.0]), np.array([toes])

    def _bears(self, s, f):
        """How far a foot is trusted with the weight: let go before it lifts, taken up again after it is down."""
        w = 1.0
        for e in self._cache[s]:
            w = min(w, 1.0 - smooth(e['off'] - 20, e['off'] - 2, f) * (1.0 - smooth(e['on'] - 3, e['on'] + 15, f)))
        return w

    # --- and what comes of them ---

    def bake(self):
        """Every frame's channels, whole."""
        n = self.frames
        self._cache = {s: self._laps(s) for s in SIDES}
        feet = [{s: self.foot(s, f) for s in SIDES} for f in range(n + 1)]
        sway = self._sway(feet)
        lands = sorted(e['on'] for s in SIDES for e in self._cache[s])
        hard = {e['on']: e['stamp'] for s in SIDES for e in self._cache[s]}
        keyed = [self.c.at(f) for f in range(n + 1)]
        out = []
        for f in range(n + 1):
            ch = Channels({k: np.array(v, float) for k, v in keyed[f].items()})
            keep = self._ends(f, 26)
            env = 1.0 if self.loop else min(smooth(0, 16, f), self._ends(f, 16))
            self._late(ch, keyed, f, keep)
            for s in SIDES:
                free = float(np.ravel(ch.get('own' + s, 0.0))[0])  # (a clip may key a foot itself)
                if free < 1.0:
                    at, turn, toes = feet[f][s]
                    for name, v in (('foot' + s, at), ('foot' + s + '_rot', turn), ('toes' + s, toes)):
                        ch[name] = v + (ch.v(name, v) - v) * free
            x, z, lift, yaw = _read(sway, f, self.loop)
            drop = sum((0.045 + 0.075 * hard[on]) * dip(f - on) for on in lands if f - 60 < on < f) * self.sway
            ch.add('hips', (x, lift - drop * env, z))
            ch.add('hips_rot', (0.0, yaw, ROLL * self.sway * x / FULL))
            for b, lag, roll, turn in SWAY:
                late, _, _, spun = _read(sway, f - lag * keep, self.loop)
                nod = sum((0.7 + hard[on]) * ring(f - on - 0.45 * lag) for on in lands if f - 80 < on < f) * env
                ch.add(b, (NODS.get(b, 0.0) * nod * self.sway, (turn * late / FULL - 0.35 * (spun - yaw) * (b in ('t2', 't3', 't5'))) * self.sway, roll * late / FULL * self.sway))
            self._lives(ch, f, env)
            out.append(ch)
        if self.loop:
            out[n] = out[0]
        for a, b in self.rolls:
            import other_gods_ground
            other_gods_ground.stand(out, a, b)
        import other_gods_rope
        for ch, (arms, hide) in zip(out, other_gods_rope.hangs(out, self.loop, self.home)):
            for a, q in arms.items():
                ch['arm' + a] = q.ravel()
            for b, lean in hide.items():
                ch.add(b, lean)
        return out

    def _ends(self, f, over):
        """1 while a clip goes on, let down to nought over its last frames if it is to end as it is carried."""
        return 1.0 if self.loop or not self.home else 1.0 - smooth(self.frames - over, self.frames, f)

    def _sway(self, feet):
        """For each frame, where the hips are borne (across, ahead), how far they are lifted by a leg that swings, and how they are turned by the feet."""
        n = self.frames
        raw = np.zeros((n + 1, 4))
        for f in range(n + 1):
            w = {s: self._bears(s, f) + 0.02 for s in SIDES}
            all_ = sum(w.values())
            x = sum(w[s] * (feet[f][s][0][0] + 0.90 * pose.SIDES[s]) for s in SIDES) / all_
            z = sum(w[s] * feet[f][s][0][2] for s in SIDES) / all_
            ahead = feet[f]['R'][0][2] - feet[f]['L'][0][2]
            raw[f] = self.over * x, 0.35 * z, 0.10 * max(feet[f][s][0][1] for s in SIDES), 17.0 * ahead
        rest = np.array([self.over * 0.5 * (HOME['L'][0] + HOME['R'][0]), 0.35 * 0.5 * (HOME['L'][1] + HOME['R'][1]), 0.0, 17.0 * (HOME['R'][1] - HOME['L'][1])])
        raw = raw - rest
        k = np.exp(-0.5 * (np.arange(-14, 15) / 4.5) ** 2)
        k /= k.sum()
        pad = np.concatenate([raw[:-1][-14:], raw, raw[1:][:14]]) if self.loop else np.concatenate([np.zeros((14, 4)), raw, np.zeros((14, 4)) + (0.0 if self.home else raw[-1])])
        out = np.stack([np.convolve(pad[:, c], k, 'valid') for c in range(4)], 1)
        if not self.loop:
            f = np.arange(n + 1)
            env = np.array([min(smooth(0, 7, v), self._ends(v, 9)) for v in f])
            out *= env[:, None]
        return out

    def _late(self, ch, keyed, f, keep):
        """What is keyed on the trunk goes up it: each joint has it a little after the one below."""
        for b, lag in LATE.items():
            back = f - 0.45 * lag * keep * float(np.ravel(ch.get('late', 1.0))[0])
            if not self.loop:
                back = max(0.0, back)
            i = int(np.floor(back))
            t = back - i
            a, c = (keyed[i % self.frames], keyed[(i + 1) % self.frames]) if self.loop else (keyed[i], keyed[min(i + 1, self.frames)])
            ch[b] = a.v(b) + (c.v(b) - a.v(b)) * t

    def _lives(self, ch, f, env):
        """What never rests: it breathes, its crown stirs, and nothing of it is ever quite still."""
        n, k = self.frames, self.life * (1.0 - float(np.ravel(ch.get('still', 0.0))[0]))
        for i, b in enumerate(('hips', 't1', 't2', 't3')):
            s = 0.016 * k * sin(tau * self.breaths * f / n - 0.55 * i) * (0.6, 1.2, 1.3, 0.8)[i]
            ch['scale_' + b] = np.array([1.0 + s, 1.0 - 0.4 * s, 1.0 + 1.3 * s]) * ch.v('swell_' + b, (1.0, 1.0, 1.0))
        ch['scale_tip'] = np.full(3, 1.0 + 0.05 * k * sin(tau * self.breaths * f / n - 2.2)) * ch.v('swell_tip', (1.0, 1.0, 1.0))
        ch.add('belly', (2.0 * k * sin(tau * self.breaths * f / n - 0.6), 0.0, 0.0))
        deep = ch.v('feelwave')[0]
        ch['feelwave'] = np.array([deep * k / max(self.life, 1e-6), tau * max(1, round(n / 84)) * f / n])
        u = f / n
        slow = max(1, round(n / 110))
        for i, b in enumerate(('t1', 't2', 't3', 't4', 't5', 'snout', 'tip')):
            m = 0.5 + 0.28 * i
            ch.add(b, np.array([m * wander(u, slow + i % 2, 0.7 * i), 1.1 * m * wander(u, slow, 1.9 + i), 0.9 * m * wander(u, slow + 1, 3.1 + 1.3 * i)]) * k * env * 0.8)

    # --- the clips ---

    def clips(self):
        table = self.table
        out = []
        for name, start, frames in self.parts:
            c = Clip(name, frames, self.loop, self.stride)
            c.layer(lambda f, ch, start=start: ch.update(table[start + int(round(f))]))
            marks = {}
            for m, f in self.marks:
                if start <= f <= start + frames and (f < start + frames or m == 'hit1' or start + frames == self.frames):
                    marks.setdefault(m, []).append(f - start)
            for s in SIDES:
                falls = [e['on'] - start for e in self.steps[s] if start <= e['on'] < start + frames]
                if falls:
                    marks['sole' + s] = [f % frames for f in falls] if self.loop else falls
            c.mark(**marks)
            if not self.turns and not self.rolls:
                self._planted(c, start, frames)
            out.append(c)
        return out

    def _planted(self, c, start, frames):
        for s in SIDES:
            laps = self._laps(s)
            down = [(-10 ** 6 if not self.loop else None)] + [e['on'] + SLAP + 1 for e in laps]
            up = [e['off'] - e['peel'] - 1 for e in laps] + [10 ** 6]
            for a, b in zip(down, up):
                if a is None or b == 10 ** 6 and self.loop:
                    continue
                if self.loop:
                    if 0 <= a < self.frames and b - a > 3:
                        c.plant('sole' + s, a, b)
                else:
                    a, b = max(a, start), min(b, start + frames)
                    if b - a > 3:
                        c.plant('sole' + s, a - start, b - start)


def _read(table, f, loop):
    n = len(table) - 1
    if loop:
        f = f % n
    f = min(max(f, 0.0), n)
    i = min(int(f), n - 1)
    return table[i] + (table[i + 1] - table[i]) * (f - i)


def _round(s, plant, deg):
    """A plant carried round the body's own middle."""
    x, z, yaw = plant
    p = qrot(euler(0.0, deg, 0.0), np.array([x + 0.90 * pose.SIDES[s], 0.0, z + 0.10]))
    return p[0] - 0.90 * pose.SIDES[s], p[2] - 0.10, yaw + deg


def baked(acts):
    """Each act's frames worked out, across the cores: [clips]."""
    import multiprocessing
    import os

    import other_gods_rope
    other_gods_rope._met()  # (made once, before the cores part)
    global _ACTS
    _ACTS = acts
    order = sorted(range(len(acts)), key=lambda i: -acts[i].frames * (3 if acts[i].loop else 1))
    jobs = min(len(acts), os.cpu_count() or 1)
    if jobs > 1:
        with multiprocessing.get_context('fork').Pool(jobs) as pool:
            for i, table in pool.imap_unordered(_bake, order):
                acts[i].table = table
    else:
        for i in order:
            acts[i].table = acts[i].bake()
    return [c for a in acts for c in a.clips()]


_ACTS = []


def _bake(i):
    return i, _ACTS[i].bake()
