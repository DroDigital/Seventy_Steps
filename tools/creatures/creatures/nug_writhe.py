"""
Nug's feelers, eye stalks and hung tentacles through every clip (the author, 2026-12-18: every articulated part of a boss moves, and
moves for a reason; 2026-12-20: nothing stiff; docs/CREATURE_MODELS.md §8). Laid as a layer over each clip after its own keys and timed
by its marks. Each chain bends bone by bone, the bend growing toward its tip and travelling out along it a beat behind the bone before, no
two chains in step: curled the more toward the way it curls at rest (`bend`, nug_tentacles.py) or straightened, and swung across that
way. At rest the feelers wave slowly and the hung tentacles sway, the stalks' eyes look about now and then; walking, the feelers bob and
the hung tentacles swing back on each surge; over a blow's windup the feelers rise and spread, and lash forward as it goes; rolling they
are tucked tight and the hung ones trail; the drone lifts them high and shivering; the burst flings them out; a wound curls them in and
lets them spring back; the change of phase draws them all in; waking they rise from where they lay curled; dying they thrash and fall
slack. All of it invented to fit, and listed in the sheet.
"""

from __future__ import annotations

from math import pi, sin, tau

import numpy as np

from rig import qmat, qmul, quat

import nug_tentacles as tentacles
from nug_clips import GAME

LOOPS = ('idle', 'walk', 'run', 'turn')
DOWN = np.array([0.0, -1.0, 0.0])
AHEAD = np.array([0.0, 0.0, 1.0])


def smooth(lo, hi, v):
    t = min(1.0, max(0.0, (v - lo) / (hi - lo))) if hi != lo else float(v >= hi)
    return t * t * (3 - 2 * t)


def bump(v, lo, hi):
    return sin(pi * smooth(lo, hi, v)) if lo < v < hi else 0.0


def yxz(q):
    """A turn as the game's euler degrees (rig.euler's order)."""
    m = qmat(q)
    return (float(np.degrees(np.arcsin(np.clip(-m[1, 2], -1, 1)))), float(np.degrees(np.arctan2(m[0, 2], m[2, 2]))),
            float(np.degrees(np.arctan2(m[1, 0], m[1, 1]))))


class _Chain:
    """A chain's bones with, for each, the axes it curls about (toward its bend) and swings about (across it), and toward a way."""

    def __init__(self, sk, name, k):
        c = tentacles.BY_NAME[name]
        self.name, self.k, self.kind = name, k, ('stalk' if name.startswith('eye') else 'hang' if name.startswith(('bel', 'rump')) else 'feel')
        self.bones = tentacles.bones(name)
        self.n = len(self.bones)
        self.dirs = []
        for b in self.bones:
            i = sk.index(b)
            d = sk.tail[b] - sk.head[i]
            self.dirs.append(d / np.linalg.norm(d))
        bend = np.asarray(c['bend'], float)
        self.curl, self.swing = [], []
        for d in self.dirs:
            a = np.cross(d, bend)
            if np.linalg.norm(a) < 1e-4:
                a = np.cross(d, [1.0, 0.0, 0.0])
            a /= np.linalg.norm(a)
            self.curl.append(a)
            self.swing.append(np.cross(d, a))
        self.phase = 1.7 * k + (0.6 if name.endswith('R') else 0.0)

    def toward(self, i, way):
        """The axis bone i turns about to point more toward `way` (nought if it already does)."""
        a = np.cross(self.dirs[i], np.asarray(way, float))
        n = np.linalg.norm(a)
        return a / n if n > 1e-4 else np.zeros(3)

    def put(self, ch, curl, swing, toward=None):
        """Lay the chain's bones: `curl` and `swing` (degrees, one per bone, or a function of the bone's share out along the chain),
        and `toward` (way, degrees per bone) besides."""
        for i, b in enumerate(self.bones):
            s = (i + 1) / self.n
            c = curl(i, s) if callable(curl) else curl
            w = swing(i, s) if callable(swing) else swing
            q = qmul(quat(self.curl[i], c), quat(self.swing[i], w))
            if toward is not None:
                way, deg = toward
                ax = self.toward(i, way)
                if ax.any():
                    q = qmul(quat(ax, deg(i, s) if callable(deg) else deg), q)
            ch[b] = np.array(yxz(q))


def _chains(sk):
    out = []
    for group in (tentacles.FEELERS, tentacles.STALKS, tentacles.HANGERS):
        out += [_Chain(sk, n, k) for k, n in enumerate(group)]
    return out


def _peak(c):
    for k in ('hit0', 'loose', 'cast', 'cry'):
        if k in c.markers:
            return c.markers[k][0]
    return c.frames // 2


def _wave(ch, f, n, m, amp, lag=0.9):
    """A travelling wave out along chain `ch` at frame f, `m` waves a cycle of n frames (an integer: it loops), `amp` degrees at the tip."""
    w = tau * m * f / n
    return (lambda i, s: amp * (0.35 + 0.65 * s) * sin(w - lag * i + ch.phase),
            lambda i, s: 0.7 * amp * (0.35 + 0.65 * s) * sin(w - lag * i + ch.phase + 1.3))


def _plus(a, b, k=1.0):
    return lambda i, s: (a(i, s) if callable(a) else a) + k * (b(i, s) if callable(b) else b)


def layer(sk, c, chains):
    """The chains' motion over clip `c`: a function for `c.layer`."""
    n, name = c.frames, c.name
    peak = _peak(c)
    after = c.markers['hit1'][0] if 'hit1' in c.markers else peak + 10
    loop = name in LOOPS

    def env(f):  # (a one-shot leaves and comes back to the carried pose: its chains too)
        return 1.0 if loop else smooth(0, 10, f) * (1.0 - smooth(n - 14, n, f))

    def look(ch, f, at=None, amp=12.0):
        """A stalk's eye looking about: turned on its last bones toward a way that moves now and then."""
        if at is None:
            u = f / n
            yaw = 0.9 * sin(tau * u + ch.phase) + 0.4 * sin(tau * 3 * u + 2 * ch.phase)
            at = np.array([0.5 * yaw, -0.2, 1.0])
        return (at, lambda i, s: amp * s * s)

    def calm(f, ch, e=1.0, m=None):
        """The carried pose's own motion: a slow wave, a sway, a look."""
        mm = m or (2 if ch.kind == 'feel' else 1)
        cu, sw = _wave(ch, f, n if loop else 300, mm, {'feel': 9.0, 'stalk': 4.0, 'hang': 6.0}[ch.kind] * e)
        ch.put(chs, cu, sw, look(ch, f, amp=10.0 * e) if ch.kind == 'stalk' else None)

    def idle(f, chs_):
        for ch in chains:
            calm(f, ch)

    def gait(f, chs_):
        for ch in chains:
            cu, sw = _wave(ch, f, n, 2, {'feel': 8.0, 'stalk': 4.0, 'hang': 9.0}[ch.kind], lag=1.2)
            if ch.kind == 'hang':  # (swung back on each surge)
                back = lambda i, s, f=f: 8.0 * s * (0.5 + 0.5 * sin(tau * 2 * f / n + 0.3 * i))  # noqa: E731
                ch.put(chs, cu, sw, (-AHEAD, back))
            else:
                ch.put(chs, cu, sw, look(ch, f, AHEAD, 8.0) if ch.kind == 'stalk' else None)

    def blow(f, chs_):
        e = env(f)
        rise = smooth(max(0, peak - 26), peak - 4, f) * (1.0 - smooth(peak + 2, peak + 10, f))
        lash = bump(f, peak - 4, after + 14)
        settle = 1.0 - smooth(after + 10, n - 6, f)
        for ch in chains:
            cu, sw = _wave(ch, f, 300, 2, {'feel': 7.0, 'stalk': 3.0, 'hang': 6.0}[ch.kind] * e)
            quiver = 3.0 * rise * e * sin(tau * f / 5.0 + ch.phase)
            if ch.kind == 'feel':
                ch.put(chs, _plus(cu, lambda i, s: (-10.0 * rise + 14.0 * lash) * s * e + quiver), _plus(sw, lambda i, s: 6.0 * rise * s * e),
                       (AHEAD, lambda i, s: 12.0 * lash * s * e * settle))
            elif ch.kind == 'stalk':
                ch.put(chs, _plus(cu, 0.0), sw, look(ch, f, AHEAD, 20.0 * e))
            else:
                ch.put(chs, _plus(cu, lambda i, s: 6.0 * lash * s * e), sw, (-AHEAD, lambda i, s: 10.0 * lash * s * e))

    def tuck(f, chs_):  # the roll: tucked tight, the hung ones trailing
        e = env(f)
        t = smooth(peak - 30, peak - 8, f) * (1.0 - smooth(after + 4, after + 26, f))
        for ch in chains:
            cu, sw = _wave(ch, f, 300, 2, 5.0 * (1.0 - t) * e)
            if ch.kind == 'hang':
                ch.put(chs, cu, sw, (-AHEAD, lambda i, s: 22.0 * t * s * e))
            elif ch.kind == 'stalk':
                ch.put(chs, _plus(cu, lambda i, s: 26.0 * t * e), sw, None)
            else:
                ch.put(chs, _plus(cu, lambda i, s: 24.0 * t * s * e + 6.0 * t * e), sw, None)

    def drone(f, chs_):  # lifted high and shivering for all of the note
        e = env(f)
        s0, s1 = GAME['moves']['nug_drone']['sanity']['window']
        up = smooth(s0 - 18, s0 + 4, f) * (1.0 - smooth(s1, s1 + 18, f))
        for ch in chains:
            cu, sw = _wave(ch, f, 300, 2, 6.0 * e)
            shiver = 2.5 * up * sin(tau * f / 3.0 + ch.phase)
            if ch.kind == 'feel':
                ch.put(chs, _plus(cu, lambda i, s: -16.0 * up * s * e + shiver), _plus(sw, lambda i, s: 4.0 * up * s), (-DOWN, lambda i, s: 8.0 * up * e))
            elif ch.kind == 'stalk':
                ch.put(chs, cu, sw, (-DOWN, lambda i, s: 10.0 * up * e))
            else:
                ch.put(chs, _plus(cu, lambda i, s: shiver * 0.5), sw, None)

    def fling(f, chs_):  # the burst: drawn in as the flanks compress, flung out as it breaks
        e = env(f)
        draw = smooth(peak - 24, peak - 3, f) * (1.0 - smooth(peak - 3, peak + 2, f))
        out = bump(f, peak - 3, after + 22)
        for ch in chains:
            cu, sw = _wave(ch, f, 300, 2, 6.0 * e)
            away = np.asarray(sk.head[sk.index(ch.bones[0])], float) * [1.0, 0.0, 1.0] + [0.0, 0.3, 0.0]
            ch.put(chs, _plus(cu, lambda i, s: (14.0 * draw - 18.0 * out) * s * e), sw, (away, lambda i, s: 10.0 * out * s * e))

    def hurt(f, chs_):
        e = env(f)
        t = bump(f, 0, n * 0.45) - 0.25 * bump(f, n * 0.45, n * 0.85)
        for ch in chains:
            cu, sw = _wave(ch, f, 300, 2, 5.0 * e)
            ch.put(chs, _plus(cu, lambda i, s: 20.0 * t * (0.4 + 0.6 * s) * e + 3.0 * e * sin(tau * f / 6.0 + ch.phase) * t), sw,
                   look(ch, f, AHEAD, 6.0 * e) if ch.kind == 'stalk' else None)

    def retract(f, chs_):  # the change of phase: all drawn in, held shuddering, let out again
        e = env(f)
        t = smooth(14, 34, f) * (1.0 - smooth(96, 122, f))
        for ch in chains:
            cu, sw = _wave(ch, f, 300, 2, 5.0 * e)
            shudder = 2.0 * t * sin(tau * f / 7.0 + ch.phase)
            deep = {'feel': 30.0, 'stalk': 24.0, 'hang': 12.0}[ch.kind]
            ch.put(chs, _plus(cu, lambda i, s: deep * t * (0.5 + 0.5 * s) * e + shudder), sw, None)

    def waking(f, chs_):  # curled where they lay; risen on the groan
        e = env(f)
        lie = 1.0 - smooth(peak - 40, peak + 6, f)
        rise = bump(f, peak - 10, peak + 60)
        for ch in chains:
            cu, sw = _wave(ch, f, 300, 1, (3.0 + 6.0 * (1.0 - lie)) * e)
            deep = {'feel': 26.0, 'stalk': 20.0, 'hang': 6.0}[ch.kind]
            ch.put(chs, _plus(cu, lambda i, s: (deep * lie - 14.0 * rise) * (0.5 + 0.5 * s) * e), sw,
                   (-DOWN, lambda i, s: 8.0 * rise * e) if ch.kind != 'hang' else None)

    def death(f, chs_):  # they thrash, and fall slack toward the ground
        thrash = bump(f, 0, 0.4 * n)
        slack = smooth(0.25 * n, 0.8 * n, f)
        for ch in chains:
            cu, sw = _wave(ch, f, 40, 3, 14.0 * thrash)
            ch.put(chs, cu, sw, (DOWN, lambda i, s: {'feel': 16.0, 'stalk': 22.0, 'hang': 4.0}[ch.kind] * slack * (0.4 + 0.6 * s)))

    chs = None  # (the frame's channels, set by `run`)

    if name in LOOPS:
        fn = idle if name == 'idle' else gait
    elif name == 'death':
        fn = death
    elif name == 'phase':
        fn = retract
    elif name == 'arrive':
        fn = waking
    elif name in ('nug_roll',):
        fn = tuck
    elif name == 'nug_drone':
        fn = drone
    elif name == 'nug_burst':
        fn = fling
    elif name.startswith('nug_'):
        fn = blow
    else:
        fn = hurt  # the hurts and the stagger

    def run(f, ch_):
        nonlocal chs
        chs = ch_
        fn(f, ch_)
    return run


def writhed(sk, clips):
    """Every clip with its chains' layer laid over it."""
    chains = _chains(sk)
    for c in clips:
        c.layer(layer(sk, c, chains))
    return clips
