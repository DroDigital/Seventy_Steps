"""
How Azathoth moves, whatever he does (docs/creature_models/azathoth.md: "he does not move; he boils"). A clip is a `Seethe`: every channel of his
pose laid out over all its frames at once, the boiling first, and on it what the clip does. The boiling begins in the middle of him, heaves up and
goes out to the edge, four seconds on the way, and another comes after it; no two lobes keep one time, his mouths chew each at its own pace, his
ropes feel about, and the whirl turns. Nothing of him is ever still, and nothing of it is aimed.
"""

from __future__ import annotations

import numpy as np

import azathoth_rig as rig_
from keykit import Clip

TAU = 2 * np.pi
LOOP = 480  # frames of the standing body: eight seconds
SHUT = -27.0  # a mouth closed
MOUTHS, ROPES, DOMES = len(rig_.MOUTHS), rig_.ROPES, len(rig_.DOMES)

_g = rig_.lobes()
LOBE_AT = rig_.base_place(_g)  # the lobes, then the edge
KNOB_AT = rig_.crown_place(rig_.knobs())
DOME_AT = np.array([d[0] for d in rig_.DOMES], float)
MOUTH_AT = np.array([rig_.mouth_place(k, np.array([0.0, 0.5, 0.3])) for k in range(MOUTHS)])
MOUTH_OUT = np.array([rig_.way(m[0]) for m in rig_.MOUTHS])
ALL_AT = np.concatenate([LOBE_AT, KNOB_AT, DOME_AT])  # everything of him that swells
NAMES = rig_.LOBE + rig_.RIM + rig_.KNOB + [f'dome_{k}' for k in range(DOMES)]
L, R = slice(0, len(rig_.LOBE)), slice(len(rig_.LOBE), len(LOBE_AT))
K, D = slice(len(LOBE_AT), len(LOBE_AT) + len(rig_.KNOB)), slice(len(LOBE_AT) + len(rig_.KNOB), len(ALL_AT))
FAR = np.hypot(ALL_AT[:, 0], ALL_AT[:, 2]) / 16.0  # how far out from the middle each is
FAR[K] *= 0.55  # (what is heaped on him is moved from beneath, and first)
UP = np.array([0.0, 1.0, 0.0])
OUT = ALL_AT * [1.0, 0.0, 1.0]
OUT /= np.maximum(np.linalg.norm(OUT, axis=1, keepdims=True), 1e-6)
PUSH = 0.35 * OUT + 0.94 * UP  # which way each goes as it swells
_n = ALL_AT[K] - rig_.crown_place(np.array([0.0, 0.1, 0.0]))
PUSH[K] = _n / np.linalg.norm(_n, axis=1, keepdims=True)
PUSH[D] = np.array([np.array(d[2]) / np.linalg.norm(d[2]) for d in rig_.DOMES])
PUSH[R] = 0.55 * OUT[R] + 0.5 * UP
GROWS = np.concatenate([np.full(17, 1.0), np.full(12, 0.75), np.full(9, 0.85), np.full(4, 0.9)])
_rng = np.random.default_rng(1919)
_PH = _rng.uniform(0, TAU, (len(NAMES), 4))
_MP = _rng.uniform(0, TAU, (MOUTHS, 6))
_RP = _rng.uniform(0, TAU, (ROPES, 4, 3))
CHEWS = np.array([7, 5, 8, 6, 9, 5, 7, 6])  # how many times each mouth chews in a loop


def smooth(a, b, x):
    t = np.clip((np.asarray(x, float) - a) / np.maximum(b - a, 1e-6), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def held(f, a, b, c, d):
    return smooth(a, b, f) * (1.0 - smooth(c, d, f))


def ring(t, period=30.0, dies=16.0):
    """Struck at nought: out and back, less each time."""
    t = np.asarray(t, float)
    return np.where(t > 0, np.exp(-np.maximum(t, 0) / dies) * np.sin(TAU * np.maximum(t, 0) / period), 0.0)


def _lies():
    """The ropes as they lie: seven out over him and along the floor, five standing up behind the whirl and bent over at the end."""
    out = np.zeros((ROPES, 4, 3))
    for k in range(ROPES):
        line = rig_.rope_line(k)
        if k < len(rig_.LOW):
            b, s = rig_.LOW[k], 1.0 if k % 2 else -1.0
            front = np.cos(np.radians(b)) > 0.75
            r = (13.6, 15.2, 14.6) if front else (15.2, 17.6, 17.0)
            for j, (turn, far, up) in enumerate(((5, 0, 0), (13, r[0], 0.7), (27, r[1], 0.5), (41 if not front else 46, r[2], 1.7))):
                out[k, j] = rig_.way(b + s * turn) * (far or np.hypot(line[1, 0], line[1, 2]) + 1.0) + [0.0, up or 5.0, 0.0]
        else:
            d = (line[-1] - line[0]) / np.linalg.norm(line[-1] - line[0])
            side = np.cross(d, UP)
            side = side / np.linalg.norm(side) * (1.0 if k % 2 else -1.0)
            for j, (along, up, off) in enumerate(((3.4, 1.0, 1.1), (6.6, 2.6, 2.4), (9.2, 3.2, 0.9), (10.6, 1.2, -1.9))):
                out[k, j] = line[0] + d * along + UP * up + side * off
    return out


LIES = _lies()
BOIL = (1.0, 1.15, 1.35, 1.6)  # how hard he boils in each part of the fight
TURNS = 0.5  # degrees a frame the whirl goes round of itself (shaders/whirl.ts `WHIRL_TURNS`)
AJAR = (-15.0, -13.0, -4.0, 0.0)  # and how far his mouths stand open


def stand(t, stage=0):
    """The boiling at times `t` (frames of its loop, which closes every LOOP): every channel, (F, ...)."""
    t = np.asarray(t, float)
    F, w, k = len(t), (TAU * t / LOOP)[:, None], BOIL[stage]
    u = (t[:, None] - 240.0 * FAR[None]) / 240.0  # (240 frames from the middle to the edge, and one after another)
    crest = (0.5 + 0.5 * np.cos(TAU * u + 0.35 * np.sin(_PH[None, :, 0]))) ** 3
    own = np.sin(3 * w + _PH[:, 1]) * 0.5 + np.sin(4 * w + _PH[:, 2]) * 0.35 + np.sin(7 * w + _PH[:, 3]) * 0.22
    s = GROWS * (0.17 * k * (crest - 0.31) + 0.050 * k * own)
    lift = GROWS * (1.05 * k * (crest - 0.31) + 0.16 * k * own)
    out = {'S': s, 'push': PUSH[None] * lift[:, :, None], 'core': np.zeros((F, 3)), 'crown': np.zeros((F, 3)), 'core_rot': np.zeros((F, 3)), 'crown_rot': np.zeros((F, 3))}
    w = w[:, 0]
    mid = 0.5 + 0.5 * np.cos(TAU * t / 240.0)
    out['core'][:] = np.stack([0.16 * np.sin(w + 1.0), 0.22 * (mid - 0.5) * k, 0.14 * np.sin(2 * w)], 1)
    out['core_rot'][:] = np.stack([0.7 * np.sin(w), 0.8 * np.sin(w + 2.0), 0.8 * np.sin(2 * w + 1.0)], 1)
    late = 0.5 + 0.5 * np.cos(TAU * (t - 40.0) / 240.0)
    out['crown'][:] = np.stack([0.22 * np.sin(w + 0.4), 0.45 * (late - 0.5) * k, 0.18 * np.sin(2 * w - 0.6)], 1)
    out['crown_rot'][:] = k * np.stack([2.2 * np.sin(w - 0.7) + 1.4 * np.sin(2 * w), 2.4 * np.sin(w + 1.1) + 1.0 * np.sin(3 * w), 2.6 * np.sin(w + 2.4) + 1.2 * np.sin(2 * w + 0.5)], 1)
    chew = np.sin(CHEWS * w[:, None] + _MP[:, 0])
    much = 0.55 + 0.45 * np.sin(2 * w[:, None] + _MP[:, 1])  # (one leaves off, another begins)
    out['gape'] = AJAR[stage] + (7.0 + 2.0 * stage) * chew * much + 4.0 * np.sin(w[:, None] + _MP[:, 2])
    out['skew'] = 6.0 * np.cos(CHEWS * w[:, None] + _MP[:, 0]) * much
    out['swallow'] = 0.12 * np.sin(2 * CHEWS * w[:, None] + _MP[:, 3]) * much
    out['mouthturn'] = np.stack([2.5 * np.sin(2 * w[:, None] + _MP[:, 3]), 3.0 * np.sin(w[:, None] + _MP[:, 4]), 3.0 * np.sin(2 * w[:, None] + _MP[:, 5])], 2)
    r = np.zeros((F, ROPES, 4, 3))
    j = np.arange(4)[None, None, :, None]
    ww = w[:, None, None, None]
    way = np.sin(ww - 0.8 * j + _RP[None, :, :1, :]) + 0.55 * np.sin(2 * ww - 1.3 * j + _RP[None, :, 1:2, :])
    size = np.where(np.arange(ROPES)[:, None, None] < len(rig_.LOW), np.array([0.30, 0.22, 0.30]), np.array([0.62, 0.34, 0.62]))[None]
    r[:] = LIES[None] + way * size * (0.35 + j) * k ** 0.5
    out['rope'] = r
    out['spin'] = np.zeros(F)  # (it goes round of itself, `TURNS` a frame, in the game's own time: shaders/whirl.ts; here is only what is more or less than that)
    out['light'] = 0.20 + 0.05 * np.sin(2 * w + 0.5) + 0.03 * np.sin(5 * w)
    out['open'] = np.ones(F)
    return out


class Seethe:
    """One clip of him. The channels are arrays over its frames, `f`; what a method lays on them is let in and out over the frames it is told."""

    def __init__(self, name, frames, loop=False, stage=0, to=None, home=True):
        self.name, self.n, self.loop, self.home = name, frames, loop, home
        self.f = f = np.arange(frames + 1, dtype=float)
        if loop:
            c = stand(f * LOOP / frames, stage)
        else:
            c = stand(f, stage)
            if stage or to:  # (every clip that is played once begins, and ends, as he lies at first, whichever part of the fight it is of: seams.py)
                c0, w = stand(f, 0), smooth(0, 12, f)
                c = {k: c0[k] + (v - c0[k]) * w.reshape(-1, *[1] * (v.ndim - 1)) for k, v in c.items()}
            if home:  # out of the pose the standing body begins in, and into it again
                b, b0 = stand(f - frames, stage if to is None else to), stand(f - frames, 0)
                w = smooth(frames - 12, frames, f)
                b = {k: v + (b0[k] - v) * w.reshape(-1, *[1] * (v.ndim - 1)) for k, v in b.items()}
                w = smooth(0.12 * frames, 0.88 * frames, f)
                c = {k: v + (b[k] - v) * w.reshape(-1, *[1] * (v.ndim - 1)) for k, v in c.items()}
        self.c, self.marks = c, {}
        self.bed = np.ones((frames + 1, ROPES))

    def after(self, before, by):
        """Begun where another left off, and its own by frame `by`."""
        w = smooth(0, by, self.f)
        self.c['spin'] += round((before.c['spin'][-1] - self.c['spin'][0]) / 360.0) * 360.0
        for k, v in self.c.items():
            self.c[k] = before.c[k][-1] + (v - before.c[k][-1]) * w.reshape(-1, *[1] * (v.ndim - 1))
        self.bed = before.bed[-1] + (self.bed - before.bed[-1]) * w[:, None]
        return self

    def env(self, a, b=None, c=None, d=None, late=0.0):
        """In over a..b, out over c..d (never out, without them), each of many `late` by its own."""
        f = self.f[:, None] - np.atleast_1d(late)[None]
        e = smooth(a, b, f)
        if c is None:
            return e
        late = np.atleast_1d(np.asarray(late, float))
        end = np.minimum(d + late, self.n) if self.home and not self.loop and d <= self.n else d + late  # (however late, all of it is home by the clip's end)
        return e * (1.0 - smooth(np.minimum(c + late, end - 1.0)[None], end[None], self.f[:, None]))

    # --- what swells ---

    def swell(self, amount, who, *env, late=0.0, push=6.0):
        """Lobes grown by a share of themselves, and heaved out as much."""
        e = self.env(*env, late=late) * amount
        self.c['S'][:, who] += e * GROWS[who]
        self.c['push'][:, who] += (e * GROWS[who])[:, :, None] * PUSH[who][None] * push
        return self

    def surge(self, start, amount, frm=(0.0, 0.0, 0.0), speed=0.5, long=26.0, out=0.0, push=6.0, who=slice(None)):
        """A swell that goes through him from a place, so many metres a frame."""
        far = np.linalg.norm((ALL_AT[who] - np.array(frm)) * [1.0, 0.4, 1.0], axis=1)
        t = (self.f[:, None] - start - far / speed) / long
        e = np.where((t > 0) & (t < 1), np.sin(np.pi * np.clip(t, 0, 1)) ** 2, 0.0) * amount * self.let()[:, None]
        self.c['S'][:, who] += e * GROWS[who]
        self.c['push'][:, who] += (e * GROWS[who])[:, :, None] * (PUSH[who][None] * push + OUT[who][None] * out)
        return self

    def jolt(self, start, amount, period=26.0, dies=13.0, frm=(0.0, 0.0, 0.0), speed=0.9):
        """Struck, or shaken by a sound: he quakes, from a place outward."""
        far = np.linalg.norm((ALL_AT - np.array(frm)) * [1.0, 0.4, 1.0], axis=1)
        e = ring(self.f[:, None] - start - far / speed, period, dies) * amount * self.let()[:, None]
        self.c['S'] += 0.10 * e
        self.c['push'] += e[:, :, None] * PUSH[None] * 0.9
        q = ring(self.f - start - 3, period * 1.15, dies * 1.2) * amount * self.let()
        self.c['crown_rot'][:, 0] += 3.4 * q
        self.c['crown'][:, 1] += -0.30 * q
        self.c['core'][:, 1] += -0.16 * q
        r = ring(self.f[:, None] - start - 4 - 2.5 * np.arange(4)[None], period * 1.3, dies * 1.5) * amount * self.let()[:, None]
        self.c['rope'][:, :, :, 1] += 0.55 * r[:, None, :] * (0.4 + np.arange(4))
        m = ring(self.f[:, None] - start - np.linalg.norm(MOUTH_AT - np.array(frm), axis=1) / speed, period * 0.7, dies) * amount * self.let()[:, None]
        self.c['gape'] += 6.0 * m
        return self

    def let(self):
        """How far what he does may still show: a clip that comes home ends at rest."""
        return smooth(0, 5, self.f) * (1.0 - smooth(self.n - 16, self.n, self.f)) if self.home and not self.loop else np.ones(self.n + 1)

    # --- the rest of him ---

    def lean(self, rot, *env, move=(0.0, 0.0, 0.0), core=0.3):
        """The heaped part turned (pitch, yaw, roll) and moved, and the whole under it a share of that, sooner."""
        e, f = self.env(*env), self.env(*env, late=5.0)
        self.c['core_rot'] += core * e * np.array(rot, float)[None]
        self.c['crown_rot'] += f * np.array(rot, float)[None]
        self.c['crown'] += f * np.array(move, float)[None]
        self.c['core'] += 0.35 * core / 0.3 * e * np.array(move, float)[None]
        return self

    def gape(self, to, who, *env, late=0.0, skew=0.0):
        """Mouths opened (or shut) to so many degrees."""
        who = np.atleast_1d(np.asarray(range(MOUTHS) if who is None else who))
        e = self.env(*env, late=np.broadcast_to(late, who.shape))
        self.c['gape'][:, who] += (to - self.c['gape'][:, who]) * e
        self.c['skew'][:, who] += (skew - self.c['skew'][:, who]) * e
        return self

    def mutter(self, who, a, b, wide=9.0, period=11.0):
        """Mouths that mutter, each at its own pace, never together."""
        for m in np.atleast_1d(who):
            e = held(self.f, a, a + 8, b - 10, b) * self.let()
            t = self.f / (period * (0.85 + 0.35 * ((m * 0.618) % 1.0))) + m * 0.37
            word = np.sin(TAU * t) * (0.55 + 0.45 * np.sin(TAU * t * 0.31 + m))
            self.c['gape'][:, m] += e * (wide * word + 0.4 * wide)
            self.c['skew'][:, m] += e * 0.5 * wide * np.sin(TAU * t * 0.5 + 1.0)
            self.c['swallow'][:, m] += 0.10 * e * np.sin(TAU * t * 2 + 0.5)
        return self

    def gulp(self, who, *env, amount=0.3, late=0.0):
        who = np.atleast_1d(np.asarray(who))
        self.c['swallow'][:, who] += amount * self.env(*env, late=np.broadcast_to(late, who.shape))
        return self

    def rope(self, k, places, *env, late=3.0, bed=1.0):
        """A rope led to four places in the world, its root first and its end last. `bed`: how much of what is under it still holds it up."""
        to = np.asarray(places, float).reshape(4, 3)
        e = self.env(*env, late=late * np.arange(4))
        self.c['rope'][:, k] += (to[None] - self.c['rope'][:, k]) * e[:, :, None]
        self.bed[:, k] += (bed - self.bed[:, k]) * self.env(*env)[:, 0]
        return self

    def light(self, to, *env):
        """The light in the whirl: 0 none, 1 as when it looks, 2 all of it."""
        e = self.env(*env)[:, 0]
        self.c['light'] += (to - self.c['light']) * e
        return self

    def open(self, to, *env):
        self.c['open'] += (to - self.c['open']) * self.env(*env)[:, 0]
        return self

    def spun(self, turns, a, b, c, d):
        """The whirl goes round faster: so many whole turns more by the end of it (a clip begins and ends with it where it is of itself)."""
        rate = held(self.f, a, b, c, d)
        self.c['spin'] += 360.0 * turns * np.cumsum(rate) / rate.sum()
        return self

    def stalls(self, a, b, c, d, by):
        """It stands still, in over a..b and out over c..d, and has made up for it by frame `by`."""
        lost = TURNS * np.cumsum(held(self.f, a, b, c, d))
        self.c['spin'] += lost[-1] * smooth(c, by, self.f) - lost
        return self

    def mark(self, **frames):
        for name, f in frames.items():
            self.marks.setdefault(name, []).extend(int(v) for v in (f if isinstance(f, (list, tuple)) else [f]))
        return self

    def clip(self):
        c = self.c
        clip = Clip(self.name, self.n, self.loop, 1.0 if self.name in ('walk', 'run', 'turn') else 0.0)  # (he goes nowhere: a metre, or a radian, to a round if ever he is moved)
        S = np.maximum(1.0 + c['S'], 0.06)

        def lay(f, ch):
            i = int(round(f)) % self.n if self.loop else int(round(f))
            for n in ('core', 'crown', 'core_rot', 'crown_rot', 'gape', 'skew', 'mouthturn', 'rope'):
                ch[n] = c[n][i]
            ch['lobe'], ch['rim'], ch['knob'], ch['dome'] = (c['push'][i, w] for w in (L, R, K, D))
            for b, s in zip(NAMES, S[i]):
                ch['scale_' + b] = np.array([s, 1.0 + 1.15 * (s - 1.0), s])
            for m in range(MOUTHS):
                v = 1.0 + c['swallow'][i, m]
                ch[f'scale_throat_{m}'] = np.array([v, v, 1.0])
            ch['spin'], ch['bed'] = np.array([c['spin'][i]]), self.bed[i]
            ch['scale_whirl'] = np.array([max(c['light'][i], 0.0), max(c['open'][i], 0.02), 1.0])
        clip.layer(lay)
        clip.mark(**{k: sorted(set(v)) for k, v in self.marks.items()})
        return clip
