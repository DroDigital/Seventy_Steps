"""
What the clips of the window are keyed with (docs/creature_models/zann_window_thing.md, Phase 19b): how it all stands at rest in each half of the
fight, and what never rests in it: the wind in the curtains, the pages going round and in, the strings that are lit while something sounds, the
dark over the sill, and the old man playing. Channels are zann_solve.py's.
"""

from __future__ import annotations

from math import cos, pi, sin, tau

import numpy as np

import zann_rig as rig
from keykit import _sample
from rig import qinv, qmul
from zkauba_kit import GAME, Sized, bump, held, path, rung, smooth

MOVES = GAME['zann_window_thing']['moves']
FAR = np.array([0.35, -0.55, -13.0])  # where he is till he comes: far down the dark, and smaller than can be seen
OPENED = {'L': 138.0, 'R': 129.0}  # how the casements stand
AWAY = 158.0  # and the shutter


class Window(Sized):
    groups = {'man': [*rig.MEN, 'viol', 'bow'], **{f'page{k}': [f'page{k}'] for k in range(rig.PAGES)},
              **{f'str{k}': [f'str{k}', f'str{k}v'] for k in range(rig.STRINGS)},
              **{f'fume{j}': [f'fume{j}{k}' for k in range(rig.PUFFS)] for j in range(rig.FUMES)}}


def rest(stage=0):
    """Every channel the clips key, as the window stands: `stage` 0, with nobody in it; 1, with him in it, playing."""
    zero = (0.0, 0.0, 0.0)
    out = {n: zero for n in ('frame', 'frame_rot', 'dark', 'hips', 'hips_rot', 'clavL', 'clavR', 'seat_rot', 'footL', 'footR')}
    out.update(caseL=(OPENED['L'],), caseR=(OPENED['R'],), shut=(AWAY,))
    out.update({f'wind{s}': (0.62,) for s in 'LR'}, flutter=(1.0,), music=(0.0,), shake=(0.0,), over=(0.35,), parted=(0.62 if stage == 0 else 1.0,))
    out.update(seat=FAR if stage == 0 else zero, seat_rot=(0.0, 180.0 if stage == 0 else 0.0, 0.0), size_man=(0.0 if stage == 0 else 1.0,))
    out.update(hips_rot=(5.0, 0.0, 0.0), spine=(8.0, 7.0, 3.0), chest=(9.0, 9.0, 4.0), neck=(-6.0, -6.0, 2.0), head=(-12.0, -7.0, 3.0), clavL=(0.0, 0.0, 4.0), clavR=(0.0, 16.0, 0.0))
    out.update(knees=(30.0,), viol=(-0.068, 0.0, -0.055), viol_rot=(-2.0, 5.0, -14.0), bow=(0.0, 0.035, 0.0), bow_rot=(0.0, 0.0, 4.0))
    out.update(handL=(0.118, 0.800, -0.048), pointL=(-0.66, 0.34, 0.67), palmL=(-0.72, 0.0, -0.69), elbowL=(0.95, -0.35, 0.05), tieL=(1.0,))
    out.update(handR=(-0.345, 0.075, -0.045), pointR=(0.42, -0.72, 0.55), palmR=(0.10, -0.55, -0.83), elbowR=(-0.90, 0.10, -0.35), tieR=(1.0,))
    out.update(freeL=(0.330, 0.520, 0.230), restL=(0.1, -0.35, 0.93, 0.0, -0.93, -0.35), freeR=(-0.330, 0.520, 0.230), restR=(-0.1, -0.35, 0.93, 0.0, -0.93, -0.35))
    out.update(thL=(14.0, 22.0), f1L=(34.0, 58.0), f2L=(38.0, 60.0), f3L=(36.0, 60.0), f4L=(30.0, 56.0), thR=(24.0, 30.0), fiR=(30.0, 48.0))
    return out


# -- what never rests -----------------------------------------------------------------------------------------------------------------------------


def one(ch, name, default=0.0):
    return float(np.ravel(ch.get(name, default))[0])


def unit(v):
    v = np.asarray(v, float)
    return v / np.linalg.norm(v)


def tossed(k, n=1):
    """A number of `k`'s own in 0..1, the same always."""
    return (k * 0.6180339887 * n + 0.137 * n) % 1.0


def turns(c, per):
    """How far round a thing that takes about `per` frames has gone at a frame (radians): a whole number of times in a clip, so that every clip of one
    half of the fight begins and ends in one pose."""
    per = c.frames / max(1, round(c.frames / per))
    return lambda f: tau * f / per


def keyed(c, name):
    """What a clip keys of a channel, at any frame: before it begins and after it ends, as it is carried."""
    keys = sorted(c.keys.get(name, []), key=lambda k: k[0])
    if not keys:
        still = float(np.ravel(c.base[name])[0])
        return lambda f: still
    return lambda f: float(np.ravel(_sample(keys, f, c.frames if c.loop else 0))[0])


def shot(name, n, stage, only=False, **tracks):
    """A clip that is played once, from the carried pose of its half of the fight and back to it: each track a list of (frame, value[, ease]).
    `only`: that half alone has it, and it is named without its mark (the model's STAGES say whose it is)."""
    base = rest(stage)
    c = Window(name + ('@1' if stage and not only else ''), n, base=base)
    for channel, keys in tracks.items():
        for f, v, *ease in [(0, base[channel]), *keys, (n, base[channel])]:
            c.key(f, *ease, **{channel: np.ravel(np.asarray(v, float))})
    return c


def _quat(pitch, roll):
    """The turn that swings what hangs `pitch` degrees out into the room and `roll` degrees toward +x."""
    a, b = np.radians(-pitch) / 2, np.radians(roll) / 2
    x, z = np.array([sin(a), 0.0, 0.0, cos(a)]), np.array([0.0, 0.0, sin(b), cos(b)])
    return qmul(z, x)


LAG = 1.7  # frames each link of a curtain is behind the one above it


def curtains(c):
    """Blown in, always: `wind<s>` how hard (below nought: drawn out into the dark), `flutter` how much they beat, `parted` how far apart they hang
    (0: drawn across the window, 1: as they stand). The wind goes down them link by link, and the two edges of one cloth never swing together."""
    slow, fast = turns(c, 118.0), turns(c, 47.0)
    wind = {s: keyed(c, 'wind' + s) for s in 'LR'}

    def late(f):  # (what is played once is caught up with as it ends)
        return 1.0 if c.loop else 1.0 - smooth(c.frames - 12, c.frames, f)

    def layer(f, ch):
        part, flutter = one(ch, 'parted'), one(ch, 'flutter', 1.0)
        for s, sign in rig.SIDES.items():
            gone = {'a': -0.02 + 0.47 * part, 'b': 0.60 + 0.25 * part}
            for e in 'ab':
                own = {('L', 'a'): 0.0, ('L', 'b'): 1.1, ('R', 'a'): 2.3, ('R', 'b'): 3.7}[s, e]
                ch[f'cur{s}{e}0_at'] = np.array([sign * (gone[e] - rig.CURTAIN[e]), 0.0, 0.0])
                up = np.array([0.0, 0.0, 0.0, 1.0])
                for k, n in enumerate(rig.chain(s, e)):
                    at, by = f - late(f) * (LAG * k + (1.0 if e == 'b' else 0.0)), 0.0 if c.loop else 0.42 * k * late(f)
                    w = (wind[s](at - by) + wind[s](at) + wind[s](at + by)) / 3 if by > 0.0 else wind[s](at)  # (a blow of it reaches the foot of the cloth late, and blunted)
                    gust = w * (1.0 + 0.16 * flutter * sin(slow(f) + 0.8 * own))
                    lift = 100.0 * np.tanh(gust * (15.0 + 9.5 * k) / 100.0)
                    much = flutter * min(1.35, 0.25 + abs(w)) * (3.0 + 2.1 * k)
                    lift += much * (sin(fast(f) - 0.78 * k + own) + 0.45 * sin(2 * fast(f) - 1.25 * k + 2.0 * own))
                    out = sign * (3.0 + 2.4 * k) * min(1.2, max(0.0, gust)) * (0.7 if e == 'a' else 1.15) + 0.35 * much * sin(slow(f) - 0.5 * k + 1.7 * own)
                    if gust < 0.0:  # (drawn out through the opening, and in toward its middle, clear of the posts)
                        out += sign * 34.0 * max(-1.2, gust) * (0.25 if e == 'a' else 1.0) * (0.3 + 0.1 * k)
                    q = _quat(lift, out)
                    ch[n + '_q'] = qmul(qinv(up), q)
                    up = q
    c.layer(layer)
    return c


WAY = 480.0  # frames a page takes to go round the window, in, and out of sight
IN = 0.60  # how much of that it is in the room


def page_at(k, u):
    """Where sheet `k` is `u` of its way along: picked up from the floor at one side, swung across before the window and back, over the sill above
    his head and away down the dark; and how large it is drawn."""
    u %= 1.0
    a, b, d = tossed(k), tossed(k, 2), tossed(k, 3)
    if u < IN:
        s = u / IN
        about = np.radians((108.0 + 22.0 * a) * (1 if k % 2 else -1)) * cos(1.5 * pi * s)
        r = (1.42 + 0.22 * b) * (1.0 - s ** 1.7) + 0.42 * s ** 1.7
        y = 0.10 + 0.55 * d + (1.60 - 0.55 * d) * smooth(0.10, 0.95, s) + 0.10 * sin(tau * (1.3 * s + a))
        at = np.array([r * sin(about) + 0.30 * (a - 0.5) * s, y, 0.22 + r * cos(about)])
    else:
        s = (u - IN) / (1.0 - IN)
        wide = 0.10 + 2.6 * max(0.0, s - 0.24)
        spin = tau * (1.4 * s + a)
        in_ = np.array([0.30 * (a - 0.5), 1.70 + 0.10 * sin(tau * (1.3 + a)), 0.64])
        at = np.array([in_[0] * (1 - s), in_[1] - 0.55 * smooth(0.15, 0.7, s), in_[2] - 15.0 * s ** 1.9]) + [wide * (cos(spin) - cos(tau * a)) * smooth(0, 0.3, s), wide * 0.8 * (sin(spin) - sin(tau * a)) * smooth(0, 0.3, s), 0.0]
    return at, smooth(0.0, 0.05, u) * (1.0 - smooth(0.93, 1.0, u))


def sheet(ch, k, u, size=1.0):
    """Sheet `k` laid `u` of its way along (page_at), turning over and over as it goes: a whole number of times in the whole way."""
    at, own = page_at(k, u)
    ch[f'page{k}_at'] = at - [0.0, 1.0, rig.PLANE - 1.0 - 0.05 * k]
    ch[f'page{k}'] = np.array([360.0 * (2 + k % 2) * u, 360.0 * (1 + k % 3) * u, 360.0 * u]) + 26.0 * np.array([sin(tau * 5 * u + k), 0.0, cos(tau * 4 * u + 2 * k)])
    ch[f'size_page{k}'] = np.array([own * size])


def begun(k):
    """How far along its way sheet `k` is as the loop that has them begins."""
    return (k * 0.6180339887) % 1.0


def drift():
    """The sheets of his music, going round and in: a loop of their own, on a clock of its own (render/models/modelAdrift.ts)."""
    def layer(f, ch):
        for k in range(rig.PAGES):
            sheet(ch, k, begun(k) + f / WAY)
    return Window('drift', WAY, loop=True, base=rest(0)).layer(layer)  # (nothing else in it moves: only what a loop of this kind moves is its own)


def strings(c):
    """Lit while something sounds (`music`, 0..1): each string drawn as wide as it is loud, shaken across (`shake`)."""
    rounds = [turns(c, p) for p in (7.3, 8.9, 6.1, 10.7, 9.7, 5.3)]
    swell = turns(c, 90.0)

    def layer(f, ch):
        m, a = one(ch, 'music'), one(ch, 'shake')
        for k in range(rig.STRINGS):
            own = m * (0.78 + 0.30 * sin(swell(f) * (1 + k % 2) + 1.9 * k))
            ch[f'size_str{k}'] = np.array([max(0.0, own), 1.0, 1.0])
            ch[f'str{k}v_at'] = np.array([0.075 * (0.25 * m + a) * sin(rounds[k](f) + k), 0.0, 0.0])
    c.layer(layer)
    return c


def spilled(c):
    """The dark that comes in over the sill (`over`: how much of it): ribbons that run along the sill and hang from its edge, never still."""
    slow = turns(c, 160.0)

    def layer(f, ch):
        o = one(ch, 'over')
        for j in range(rig.FUMES):
            own = o * (0.85 + 0.25 * sin(slow(f) + 0.6 * j))
            ch[f'size_fume{j}'] = np.maximum([0.4 + 0.6 * own if own > 0.01 else 0.0, min(1.0, 4 * own), min(1.0, 0.25 + own) if own > 0.01 else 0.0], 0.0)
            for k in range(rig.PUFFS):
                down = (0.0, -9.0, 34.0, 52.0)[k] * (1.0 - 0.75 * smooth(0.7, 1.4, o))
                ch[f'fume{j}{k}'] = np.array([down + 9.0 * sin(slow(f) * 2 - 0.9 * k + 0.35 * j), 9.0 * sin(slow(f) - 0.8 * k + 0.35 * j) + (j - 2) * (0.0, 9.0, 4.0, 0.0)[k], 5.0 * sin(slow(f) - 0.6 * k + 0.35 * j)])  # (each a little after the one beside it, or they would go through one another)
    c.layer(layer)
    return c


# -- the old man ------------------------------------------------------------------------------------------------------------------------------------

STROKE = 0.185  # metres of bow either way of its middle


def plays(c, per=62.0, vigour=None, begin=0.0):
    """He plays: the bow drawn there and back every `per` frames, his back and his head going with it a little after, the left hand up and down the neck.
    `vigour(f)`: how hard (1: as he does at rest; 0: not at all)."""
    turn, slow, sway = turns(c, per), turns(c, 210.0), turns(c, 70.0)
    vibr, up_, jump = turns(c, 9.0), turns(c, 105.0), turns(c, 48.0)
    down = [turns(c, p) for p in (42.0, 35.0, 30.0, 26.0)]

    def layer(f, ch):
        v = vigour(f) if vigour else 1.0
        if v <= 1e-4:
            return
        p = turn(f) + begin
        draw = np.arcsin(0.965 * sin(p)) / np.arcsin(0.965)  # (even down the bow, quick at its ends)
        late, later = sin(p - 0.45), sin(p - 0.95)
        beat = max(0.0, cos(p - 0.35)) ** 2 + max(0.0, -cos(p - 0.35)) ** 2 * 0.6
        w = min(v, 1.5)
        ch.add('bow', (STROKE * min(1.0, 0.35 + 0.65 * v) * min(1.0, 4 * v) * draw, 0.012 * sin(slow(f)), 0.0))
        ch.add('bow_rot', (0.0, 3.0 * w * sin(p + 0.6), 5.0 * w * sin(sway(f) + 0.4)))
        ch.add('hips_rot', (1.3 * w * beat, 0.0, 1.2 * w * later)).add('spine', (2.4 * w * beat, 3.0 * w * later, -1.8 * w * late))
        ch.add('chest', (2.0 * w * beat, 4.6 * w * late, -2.6 * w * late)).add('clavR', (0.0, 4.0 * w * draw, 3.0 * w * late))
        ch.add('neck', (3.5 * w * (beat - 0.4), -2.5 * w * later, 1.5 * w * later)).add('head', (6.5 * w * (max(0.0, cos(p - 0.85)) ** 2 + 0.6 * max(0.0, -cos(p - 0.85)) ** 2 - 0.4), -3.0 * w * later, 4.0 * w * sin(p - 1.3)))
        ch.add('viol_rot', (0.7 * w * beat, 1.4 * w * late, 1.0 * w * late))
        up = 0.038 * w * (sin(up_(f) + 0.5) + 0.6 * np.tanh(4 * sin(jump(f) + 1.0)))  # (between the viol's shoulders and its pegs)
        ch.add('handL', (0.0, up, 0.0035 * w * sin(vibr(f))))
        ch.add('elbowR', (0.0, 0.10 * draw, 0.0))
        for k, n in enumerate(('f1L', 'f2L', 'f3L', 'f4L')):
            on = np.tanh(3.0 * sin(down[k](f) + 1.9 * k))
            ch.add(n, (7.0 * w * on, 10.0 * w * on))
        ch.add('fiR', (4.0 * w * late, 7.0 * w * late)).add('thR', (3.0 * w * late, 3.0 * w * late))
    c.layer(layer)
    return c


def leans(c, much=1.0):
    """The window leans, and rights itself, as a door does in a house that is settling."""
    slow, shut = turns(c, 240.0), turns(c, 160.0)

    def layer(f, ch):
        p, on = slow(f), much * (1.0 if c.loop else smooth(0, 16, f) * (1.0 - smooth(c.frames - 16, c.frames, f)))
        lean = np.tanh(2.2 * sin(p)) * 1.15 + 0.25 * sin(3 * p + 0.6)
        ch.add('frame_rot', (0.55 * on * sin(p + 1.2) + 0.2 * on * sin(2 * p), 0.8 * on * sin(p - 0.5), 1.05 * on * lean))
        ch.add('caseL', (7.0 * on * sin(shut(f)) + 3.0 * on * sin(2 * shut(f) + 1.0),)).add('caseR', (8.0 * on * sin(shut(f) + 2.0) + 3.0 * on * sin(3 * shut(f)),))
    c.layer(layer)
    return c


def bangs(f, at, wide=AWAY, over=26):
    """The shutter slamming on frame `at`: caught by the wind before it, struck, and thrown back. Degrees it stands open."""
    if f < at:
        return wide - (wide - 2.0) * smooth(at - 15, at, f) ** 2.2
    return 2.0 + (wide - 2.0) * smooth(at + 1, at + over, f) + 9.0 * rung(f - at - over * 0.8, 24, 10)


def breathing(c, stage, much=1.0, per=62.0, vigour=None, begin=0.0):
    """Everything that never rests, on a clip of either half of the fight."""
    if stage:
        plays(c, per, vigour, begin)
    leans(c, much)
    strings(c)
    spilled(c)
    return curtains(c)
