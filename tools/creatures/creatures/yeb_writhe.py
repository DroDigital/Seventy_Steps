"""
Yeb's skirt of whips, its trunk and its two lashes through every clip (the author, 2026-12-18: every articulated part of a boss moves,
and moves for a reason; 2026-12-20: nothing stiff; docs/CREATURE_MODELS.md §8). Laid as a layer over each clip after its own keys and
timed by its marks. Each whip and the trunk bends bone by bone, the bend growing toward its tip and travelling out along it a beat
behind the bone before, no two in step, curled out the way it curls at rest (`bend`, yeb_limbs.py) or let hang, and swung across that
way; the lashes ripple (`wave_<lash>`) wherever they are not held to a place. At rest the whips stir and the trunk sways; walking, they
swing back on each stride; over a blow's windup they flare and as it goes they lash out; the whirl flings them out round it; the drop
of the flames curls them up off the ground as the trunk reaches down to touch it; a wound draws them in and lets them spring back; the
change of phase draws them all in, shuddering; the arrival lifts them from where they hung curled; dying they thrash and splay out
slack. However low the pod is carried, they are curled up enough to stay off the ground. All of it invented to fit, and listed in the
sheet.
"""

from __future__ import annotations

from math import pi, sin, tau

import numpy as np

from rig import qmat, qmul, quat

import yeb_limbs as limbs_of

LOOPS = ('idle', 'walk', 'run', 'turn')
AHEAD = np.array([0.0, 0.0, 1.0])
LIFT = {'whip': 95.0, 'trunk': 70.0}  # degrees of curl (over the chain) for each metre the pod is carried below its height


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
    """A whip's or the trunk's bones with, for each, the axis it curls about (out the way it bends) and the one it swings about."""

    def __init__(self, sk, name, k):
        c = limbs_of.BY_NAME[name]
        self.name, self.k, self.kind = name, k, c['kind']
        self.bones = limbs_of.bones(name)
        self.n = len(self.bones)
        self.bend = np.asarray(c['bend'], float)
        self.dirs, self.curl, self.swing = [], [], []
        for b in self.bones:
            i = sk.index(b)
            d = sk.tail[b] - sk.head[i]
            d = d / np.linalg.norm(d)
            a = np.cross(d, self.bend)
            if np.linalg.norm(a) < 1e-4:
                a = np.cross(d, [1.0, 0.0, 0.0])
            a /= np.linalg.norm(a)
            self.dirs.append(d)
            self.curl.append(a)
            self.swing.append(np.cross(d, a))
        self.phase = 1.9 * k + (0.7 if self.kind == 'trunk' else 0.0)

    def toward(self, i, way):
        a = np.cross(self.dirs[i], np.asarray(way, float))
        n = np.linalg.norm(a)
        return a / n if n > 1e-4 else np.zeros(3)

    def put(self, ch, curl, swing, toward=None):
        """Lay the chain's bones: `curl` and `swing` (degrees a bone, or a function of the bone and its share out along the chain), and
        `toward` (a way, degrees a bone) besides."""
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
    return [_Chain(sk, n, k) for k, n in enumerate(limbs_of.WHIPS + ['trunk'])]


def _peak(c):
    for k in ('hit0', 'loose', 'cry'):
        if k in c.markers:
            return c.markers[k][0]
    return c.frames // 2


def _wave(ch, f, n, m, amp, lag=0.9):
    """A travelling wave out along a chain at frame f, `m` waves a cycle of n frames (an integer: it loops), `amp` degrees at the tip."""
    w = tau * m * f / n
    return (lambda i, s: amp * (0.35 + 0.65 * s) * sin(w - lag * i + ch.phase),
            lambda i, s: 0.7 * amp * (0.35 + 0.65 * s) * sin(w - lag * i + ch.phase + 1.3))


def _plus(a, b):
    return lambda i, s: (a(i, s) if callable(a) else a) + (b(i, s) if callable(b) else b)


def _held(c, lash):
    """The frames a lash is held to a place in clip `c` (planted, or striking): its ripple is let go there."""
    spans = [(a, z) for k, a, z in c.contacts if k == lash]
    if 'hit0' in c.markers and c.name in HOLDS and HOLDS[c.name] == lash:
        spans.append((c.markers['hit0'][0], c.markers['hit1'][0]))
    return spans


HOLDS = {'yeb_tendrils': 'lashR', 'yeb_grope': 'lashL'}  # (yeb.py STRIKES: what the game's sphere is held to)


def layer(sk, c, chains):
    """The chains' and the lashes' motion over clip `c`: a function for `c.layer`."""
    n, name = c.frames, c.name
    peak = _peak(c)
    after = c.markers['hit1'][0] if 'hit1' in c.markers else peak + 10
    loop = name in LOOPS
    holds = {k: _held(c, k) for k in ('lashL', 'lashR')}

    def env(f):  # (a one-shot leaves and comes back to the carried pose: its chains too)
        return 1.0 if loop else smooth(0, 10, f) * (1.0 - smooth(n - 14, n, f))

    def free(lash, f):
        """How free a lash is to ripple at frame f: nought where it is held, eased in and out of it."""
        w = 1.0
        for a, z in holds[lash]:
            w = min(w, 1.0 - smooth(a - 6, a, f) * (1.0 - smooth(z, z + 6, f)))
        return w

    def lashes(f, ch, amp, m=2, speed=1.0):
        for k, ph in (('lashL', 0.0), ('lashR', 2.3)):
            cycle = n if loop else 120
            a = amp * free(k, f) * (env(f) if not loop else 1.0)
            ch['wave_' + k] = np.array([a, tau * m * f / cycle * speed + ph, 0.0])

    def low(ch):
        return max(0.0, -float(np.asarray(ch.get('hips', (0.0, 0.0, 0.0)), float)[1]))

    def calm(f, ch, chs, amp=1.0, m=None, lift=0.0):
        cycle = n if loop else 300
        cu, sw = _wave(ch, f, cycle, m or (2 if ch.kind == 'whip' else 1), {'whip': 7.0, 'trunk': 4.0}[ch.kind] * amp)
        up = LIFT[ch.kind] * lift / ch.n
        ch.put(chs, _plus(cu, lambda i, s: up), sw)

    def idle(f, chs):
        for ch in chains:
            calm(f, ch, chs, lift=low(chs))
        lashes(f, chs, 4.0, 1)

    def gait(f, chs):
        lift = low(chs)
        for ch in chains:
            cu, sw = _wave(ch, f, n, 2, {'whip': 8.0, 'trunk': 5.0}[ch.kind], lag=1.2)
            back = lambda i, s, f=f: 9.0 * s * (0.5 + 0.5 * sin(tau * 2 * f / n + 0.3 * i))  # noqa: E731  (swung back on each stride)
            up = LIFT[ch.kind] * lift / ch.n
            ch.put(chs, _plus(cu, lambda i, s: up), sw, (-AHEAD, back))
        lashes(f, chs, 5.0, 2)

    def blow(f, chs):
        e = env(f)
        lift = low(chs)
        rise = smooth(max(0, peak - 26), peak - 4, f) * (1.0 - smooth(peak + 2, peak + 10, f))
        lash = bump(f, peak - 4, after + 14)
        for ch in chains:
            cu, sw = _wave(ch, f, 300, 2, {'whip': 7.0, 'trunk': 4.0}[ch.kind] * e)
            quiver = 3.0 * rise * e * sin(tau * f / 5.0 + ch.phase)
            up = LIFT[ch.kind] * lift / ch.n
            ch.put(chs, _plus(cu, lambda i, s: (8.0 * rise + 12.0 * lash) * s * e + quiver + up), _plus(sw, lambda i, s: 5.0 * rise * s * e))
        lashes(f, chs, 7.0 * (1.0 + 0.6 * rise))

    def whirl(f, chs):  # flung out by the turn, trailing it
        e = env(f)
        lift = low(chs)
        spin = smooth(20, 36, f) * (1.0 - smooth(52, 72, f))
        for ch in chains:
            cu, sw = _wave(ch, f, 300, 3, {'whip': 8.0, 'trunk': 5.0}[ch.kind] * e)
            up = LIFT[ch.kind] * lift / ch.n
            fling = {'whip': 34.0, 'trunk': 18.0}[ch.kind]
            ch.put(chs, _plus(cu, lambda i, s: fling * spin * (0.5 + 0.5 * s) * e + up), _plus(sw, lambda i, s: -14.0 * spin * s * e))
        lashes(f, chs, 6.0)

    def slam(f, chs):  # the drop: curled up off the ground, the trunk reaching down to touch it
        e = env(f)
        lift = low(chs)
        for ch in chains:
            cu, sw = _wave(ch, f, 300, 2, {'whip': 6.0, 'trunk': 3.0}[ch.kind] * e)
            if ch.kind == 'trunk':
                reach = bump(f, peak - 10, peak + 22)
                up = LIFT['trunk'] * lift * (1.0 - 0.9 * reach) / ch.n
            else:
                up = LIFT['whip'] * lift / ch.n
            ch.put(chs, _plus(cu, lambda i, s: up), sw)
        lashes(f, chs, 6.0)

    def hurt(f, chs):
        e = env(f)
        lift = low(chs)
        t = bump(f, 0, n * 0.45) - 0.25 * bump(f, n * 0.45, n * 0.85)
        for ch in chains:
            cu, sw = _wave(ch, f, 300, 2, 5.0 * e)
            up = LIFT[ch.kind] * lift / ch.n
            ch.put(chs, _plus(cu, lambda i, s: -18.0 * t * (0.4 + 0.6 * s) * e + 3.0 * e * sin(tau * f / 6.0 + ch.phase) * t + up), sw)
        lashes(f, chs, 8.0 * (0.5 + abs(t)))

    def retract(f, chs):  # the change of phase: drawn in, held shuddering, let out again
        e = env(f)
        lift = low(chs)
        t = smooth(14, 34, f) * (1.0 - smooth(96, 122, f))
        for ch in chains:
            cu, sw = _wave(ch, f, 300, 2, 5.0 * e)
            shudder = 2.5 * t * sin(tau * f / 7.0 + ch.phase)
            up = LIFT[ch.kind] * lift / ch.n
            deep = 16.0 if ch.kind == 'trunk' else -16.0  # (the whips drawn in under it, the trunk curled up tight)
            ch.put(chs, _plus(cu, lambda i, s: deep * t * (0.5 + 0.5 * s) * e + shudder + up), sw)
        lashes(f, chs, 5.0)

    def waking(f, chs):  # hung curled while it is low; lifted on the rumble
        e = env(f)
        lift = min(0.45, low(chs))  # (it comes from far under: only as much of that as it hangs low)
        rise = bump(f, peak - 10, peak + 60)
        for ch in chains:
            cu, sw = _wave(ch, f, 300, 1, (3.0 + 5.0 * rise) * e)
            up = LIFT[ch.kind] * lift / ch.n
            ch.put(chs, _plus(cu, lambda i, s: 10.0 * rise * s * e + up), sw)
        lashes(f, chs, 5.0 + 4.0 * rise)

    def death(f, chs):  # they thrash, and splay out slack
        thrash = bump(f, 0, 0.45 * n)
        lift = low(chs)
        for ch in chains:
            cu, sw = _wave(ch, f, 40, 3, 14.0 * thrash)
            up = LIFT[ch.kind] * lift / ch.n
            ch.put(chs, _plus(cu, lambda i, s: up), sw)
        for k, ph in (('lashL', 0.0), ('lashR', 2.3)):
            chs['wave_' + k] = np.array([12.0 * thrash * free(k, f), tau * 3 * f / 40 + ph, 0.0])

    if name in LOOPS:
        fn = idle if name == 'idle' else gait
    elif name == 'death':
        fn = death
    elif name == 'phase':
        fn = retract
    elif name == 'arrive':
        fn = waking
    elif name == 'yeb_tendrils':
        fn = whirl
    elif name == 'yeb_flames':
        fn = slam
    elif name.startswith('yeb_'):
        fn = blow
    else:
        fn = hurt  # the hurts and the stagger
    return fn


def writhed(sk, clips):
    """Every clip with its chains' and lashes' layer laid over it."""
    chains = _chains(sk)
    for c in clips:
        c.layer(layer(sk, c, chains))
    return clips
