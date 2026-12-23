"""
How Hastur is carried in each phase of his fight, and what never rests in him (docs/creature_models/hastur.md, Phase 18c). First he stands with the hood
bowed and nothing in it, one hand held out low before him, the other hanging; at half his strength there is a face in the hood and both hands
are open; at a fifth the mantle stands parted from the breast, the clasp hangs from his left hand and the tatters stream from him on every side.
His cloth is never still, though no wind is blowing: folds go round it from the shoulders down, the tatters ripple out to their ends along the
ground, the dark stirs in the hood like water, and one finger after another closes a little. And now and then all of it stops at once, for half a
second. Channels are hastur_solve.py's. Invented to fit, and listed on the sheet.
"""

from __future__ import annotations

import json
import os
from math import cos, exp, sin, tau

import numpy as np

import hastur_cloth as cloth
import hastur_rig as rig_
from keykit import Clip
from motion import wander
from rig import qrot, slerp

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['hastur']
MOVES = GAME['moves']
ONE = np.array([1.0, 1.0, 1.0])
C, S, T = len(rig_.COLUMN), len(rig_.LONG), len(rig_.SHORT)
SHAPES = ('shut', 'faceaway', 'stirA', 'stirB', 'foldA', 'foldB')


def smooth(lo, hi, v):
    t = min(1.0, max(0.0, (v - lo) / (hi - lo)))
    return t * t * (3 - 2 * t)


def after(f, n, by):
    """The frame `by` frames behind `f`, caught up as a clip of `n` ends: what follows late comes to rest with the rest."""
    return f - by * (1.0 - smooth(n - 14, n, f))


def bump(v, lo, hi):
    """Nought outside [lo, hi], up to one and down again inside it, eased."""
    return sin(np.pi * smooth(lo, hi, v)) if lo < v < hi else 0.0


def held(v, lo, on, off, hi):
    """Nought before `lo` and after `hi`, one from `on` to `off`, eased between."""
    return smooth(lo, on, v) * (1.0 - smooth(off, hi, v))


def rung(f, beat=30.0, decay=12.0):
    """A jolt in something that hangs, `f` frames since: one at its first height, then past rest and back, less each time."""
    if f <= 0.0:
        return 0.0
    first = beat / tau * np.arctan(tau * decay / beat)
    return float(sin(tau * f / beat) * exp(-f / decay) / (sin(tau * first / beat) * exp(-first / decay)))


def sided(s, x, y, z):
    """A place or a way given for his left, for the side `s`."""
    return np.array([rig_.sign(s) * x, y, z])


def path(*keys, ease='smooth'):
    """A value led through `keys`, each (frame, value[, ease]): before the first and after the last it is held."""
    c = Clip('path', 1)
    for f, v, *own in keys:
        c.key(f, ease=own[0] if own else ease, v=np.atleast_1d(np.asarray(v, float)))
    return lambda f: c.at(f)['v']


# -- how he is carried ------------------------------------------------------------------------------------------------------------------------

HANDS = {  # each phase's hands: where the wrist is, the way the fingers point, the way the palm faces, how far they are shut and spread
    0: {'L': ((0.98, 2.72, 1.30), (0.10, -0.90, 0.42), (-0.72, 0.20, 0.66), 16.0, 4.0), 'R': ((-0.70, 3.36, 2.14), (0.02, -0.22, 0.97), (0.20, 0.92, 0.32), 14.0, 5.0)},
    1: {'L': ((1.38, 2.88, 1.62), (0.36, -0.56, 0.75), (-0.20, 0.66, 0.72), 10.0, 6.0), 'R': ((-1.20, 3.30, 2.00), (-0.26, -0.28, 0.92), (0.20, 0.86, 0.46), 7.0, 9.0)},
    2: {'L': ((1.62, 3.96, 1.92), (0.34, -0.34, 0.88), (-0.12, -0.92, -0.32), 46.0, 2.0), 'R': ((-1.86, 3.30, 1.60), (-0.56, -0.36, 0.74), (0.30, 0.60, 0.74), 6.0, 11.0)},
}
BOW = {0: (9.0, 0.0, 2.0), 1: (3.0, 0.0, -5.0), 2: (-4.0, 0.0, 4.0)}  # how the hood is held
APART = 0.62  # how far the mantle stands open in the last phase


def rest(stage=0):
    """Every channel his clips key, as he is carried in that phase: a one-shot's first key and its last."""
    three = ('root', 'root_rot', 'chest', 'chest_rot', 'hood', 'peak', 'brow', 'nape', 'cheekL', 'cheekR', 'hem_at', 'face', 'face_rot', 'dark', 'dark_rot', 'sign_rot', 'sign_at', 'light', *rig_.INNER)
    out = {n: (0.0, 0.0, 0.0) for n in three}
    out.update({n: (0.0,) for n in ('hood_flat', 'hem', 'hem_turn', 'belly', 'open', 'heap', 'coil', 'drag', 'trail', 'stream', 'stream_up', 'flare', 'signR', 'signL', 'drawL', 'drawR')})
    out.update({n: (0.0, 0.0) for n in ('ruffle', 'sway', 'flap', 'flap_sway')}, stream_wave=(16.0, 0.0))
    out.update(feet=np.zeros(3 * C), bellies=np.zeros(C), curl=np.zeros(S), fly=np.zeros(S), tips=np.zeros(3 * S), bows=np.zeros(3 * S), whip=np.zeros(2 * S))
    out['hood_rot'] = BOW[stage]
    for s in 'LR':
        wrist, aim, palm, grip, fan = HANDS[stage][s]
        out.update({'wrist' + s: wrist, 'aim' + s: aim, 'palm' + s: palm, 'grip' + s: (grip,), 'fan' + s: (fan,), 'fing' + s: np.zeros(5), 'lip' + s: (0.0, 0.0), 'ride' + s: (1.0,)})
        out['elbow' + s] = sided(s, 0.34, -0.62, -0.70)
    out.update({'morph_' + n: (0.0,) for n in SHAPES})
    out.update(scale_sign=ONE, scale_light=ONE, scale_dark=ONE, morph_shut=(1.0,), morph_faceaway=(1.0,))
    if stage >= 1:
        out.update(morph_faceaway=(0.0,), chest_rot=(-1.5, 0.0, 0.0))
    if stage == 2:
        out.update(morph_shut=(0.0,), open=(APART,), stream=(1.0,), signL=(1.0,), chest=(0.0, 0.10, -0.06), chest_rot=(-3.0, 0.0, 0.0), belly=(0.10,), hem=(0.08,))
    return {k: np.asarray(v, float) for k, v in out.items()}


def envelope(f, n, edge=8):
    """A one-shot's life faded in over its first `edge` frames and out over its last, where it meets the carried pose."""
    return smooth(0.0, 1.0, f / edge) * smooth(0.0, 1.0, (n - f) / edge)


# -- what never rests ---------------------------------------------------------------------------------------------------------------------


def stilled(u, stops):
    """Time that stops: `u` 0 to 1 round a loop, held still for each of `stops` (its middle, how long, both of the loop); what is lost is made up."""
    lost = sum(w for _, w in stops)
    t = u
    for m, w in stops:
        a, b = m - w / 2, m + w / 2
        if u >= b:
            t -= w
        elif u > a:
            t -= u - a
    return t / (1.0 - lost)


def folds(ch, turns, deep):
    """Folds that go round the mantle and down it, and the cloth that fills and falls with nobody in it."""
    ch.add('morph_foldA', (deep * cos(tau * turns),))
    ch.add('morph_foldB', (deep * sin(tau * turns),))
    k = np.arange(C)
    ch.add('bellies', 0.055 * deep * (0.4 + np.sin(tau * (turns - 2.0 * k / C))))


def ripples(ch, turns, deep, aside=0.6):
    """Waves down the tatters, off the mantle and along the ground: `deep` metres."""
    ch['ruffle'] = np.array([ch.v('ruffle', (0.0, 0.0))[0] + deep, turns])
    ch['sway'] = np.array([ch.v('sway', (0.0, 0.0))[0] + aside * deep, turns])
    ch['flap'] = np.array([ch.v('flap', (0.0, 0.0))[0] + 0.55 * deep, turns + 0.3])
    ch['flap_sway'] = np.array([ch.v('flap_sway', (0.0, 0.0))[0] + 0.30 * deep, turns + 0.1])


def streams(ch, turns, deep=0.0, up=0.0):
    """The tatters that stream from him, in the last phase: the wave in them."""
    ch['stream_wave'] = np.array([ch.v('stream_wave', (0.0, 0.0))[0] + deep, turns])
    ch.add('stream_up', (up,))


def water(ch, turns, deep):
    """The dark in the hood."""
    ch.add('morph_stirA', (deep * cos(tau * turns),))
    ch.add('morph_stirB', (deep * sin(tau * turns),))


def cowl(ch, u, beats, seed, deep=1.0):
    """The hood's own cloth, that gives a little after it."""
    ch.add('peak', (3.5 * deep * wander(u, beats, seed), 0.0, 4.0 * deep * wander(u, beats, seed + 1.1)))
    ch.add('brow', (2.5 * deep * wander(u - 0.03, beats, seed + 0.6), 0.0, 1.5 * deep * wander(u, beats, seed + 2.0)))
    ch.add('nape', (2.5 * deep * wander(u - 0.05, beats, seed + 1.9), 0.0, 0.0))
    ch.add('cheekL', (0.0, 3.0 * deep * wander(u - 0.02, beats, seed + 0.9), 0.0))
    ch.add('cheekR', (0.0, 3.0 * deep * wander(u - 0.06, beats, seed + 2.6), 0.0))


def fingers(ch, turns, deep, only='LR'):
    """One finger after another, closing a little."""
    k = np.arange(5)
    for s in only:
        ch.add('fing' + s, deep * np.sin(tau * (turns - 0.13 * k + (0.4 if s == 'L' else 0.0))) * (0.7, 1.0, 1.0, 1.0, 1.1))


def lips(ch, u, beats, seed, deep=1.0):
    """The hanging mouths of the sleeves."""
    for i, s in enumerate('LR'):
        ch.add('lip' + s, (5.0 * deep * wander(u, beats, seed + i), 4.0 * deep * wander(u - 0.04, beats, seed + 1.7 + i)))


def curtains(ch, turns, deep):
    """What hangs within, one behind another."""
    for i, n in enumerate(rig_.INNER):
        ch.add(n, (2.0 * deep * sin(tau * (turns - 0.17 * i)), 2.2 * deep * sin(tau * (turns - 0.17 * i + 0.3)), 1.6 * deep * sin(tau * (turns - 0.17 * i + 0.55))))
    ch['scale_light'] = np.asarray(ch['scale_light'], float) * (1.0 + 0.07 * sin(tau * turns), 1.0 + 0.05 * sin(tau * turns + 1.0), 1.0)


def thrown(ch, f, at, by, lag=2.0, beat=34.0, decay=13.0):
    """The shoulders jerked at frame `at` (pitch, yaw, roll): the hood after them, its peak after that."""
    by = np.asarray(by, float)
    for i, (n, k) in enumerate((('chest_rot', 1.0), ('hood_rot', -0.7), ('peak', -0.9), ('nape', -0.5))):
        ch.add(n, k * by * rung(f - at - lag * i, beat, decay))


def alive(n, stage=0, amp=1.0, seed=0.0, beat=64.0):
    """A one-shot's layer: what never rests in it. The waves go on from rest to rest, whole turns of them."""
    whole = max(1, round(n / beat))

    def layer(f, ch):
        e, u = amp * envelope(f, n, 10), f / n
        t = whole * u
        folds(ch, t + seed, 0.8 * e)
        ripples(ch, t, 0.10 * e)
        water(ch, 1.5 * t + seed, 0.8 * e)
        cowl(ch, u, whole + 1, seed, 0.7 * e)
        fingers(ch, t + seed, 5.0 * e)
        lips(ch, u, whole, seed, 0.6 * e)
        if stage == 2:
            streams(ch, float(whole) * u, 0.0, 0.0)
            curtains(ch, t, e)
    return layer


def strike(name, stage=0):
    """A clip of the move's own length in the carried pose of that phase, with the game's marks on it."""
    move = MOVES[name.split('@')[0]]
    c = Clip(name, move['frames'], base=rest(stage))
    if 'hit' in move:
        a, b = move['hit']['window']
        c.mark(hit0=a, hit1=b)
    return c


def facing(aim, palm):
    """A hand's own turn, from the way its fingers point and the way its palm faces."""
    d = cloth.unit(aim)
    n = cloth.unit(np.asarray(palm, float) - d * (np.asarray(palm, float) @ d) + 1e-9)
    return cloth.quats(np.stack([np.cross(d, n), d, n], 1))


def faced(ch, s, q, t):
    """A hand turned from how it is carried to `q` by `t`: round, never through itself."""
    own = facing(ch.v('aim' + s), ch.v('palm' + s))
    q = slerp(own, q / np.linalg.norm(q), float(t))
    ch['aim' + s], ch['palm' + s] = qrot(q, np.array([0.0, 1.0, 0.0])), qrot(q, np.array([0.0, 0.0, 1.0]))


def led(ch, f, s, *keys, ride=0.0):
    """A hand taken from how it is carried through `keys` and back: each (frame, how far taken, (wrist, aim, palm), grip, fan[, ease]). Where it goes
    is in the air, not on his shoulders, by `ride` (1: carried by them)."""
    t = path(*((k[0], k[1], *k[5:]) for k in keys))(f)[0]
    if t <= 0.0:
        return
    turns = [facing(k[2][1], k[2][2]) for k in keys]
    for i in range(1, len(turns)):
        turns[i] = turns[i] * (1.0 if turns[i] @ turns[i - 1] >= 0.0 else -1.0)
    faced(ch, s, path(*((k[0], q, *k[5:]) for k, q in zip(keys, turns)))(f), t)
    to = path(*((k[0], k[2][0], *k[5:]) for k in keys))(f)
    ch['wrist' + s] = ch.v('wrist' + s) * (1.0 - t) + to * t
    for i, n in ((3, 'grip'), (4, 'fan')):
        ch[n + s] = ch.v(n + s) * (1.0 - t) + path(*((k[0], k[i], *k[5:]) for k in keys))(f) * t
    ch['ride' + s] = ch.v('ride' + s) * (1.0 - t) + ride * t


def bowed(ch, t, deep=1.0, side=0.0):
    """After a blow he bows, and the hood comes down to where a cane reaches it: `t`, 0 to 1."""
    ch.add('chest', (0.10 * side * t, -1.35 * deep * t, 0.42 * deep * t))
    ch.add('chest_rot', (25.0 * deep * t, 5.0 * side * t, 5.0 * side * t))
    ch.add('hood_rot', (17.0 * deep * t, -3.0 * side * t, 5.0 * side * t))
    ch.add('nape', (-7.0 * t, 0.0, 0.0))
    ch.add('peak', (9.0 * t, 0.0, 4.0 * side * t))
    ch.add('hem', (0.10 * deep * t,))


def grown(ch, bone, k):
    """A bone's swell taken `k` times as large as it was."""
    ch['scale_' + bone] = np.asarray(ch['scale_' + bone], float) * k
