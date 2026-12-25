"""
Ephraim Waite's knocking and clawing (data/bossMovesFirst.ts `ephraim_knock` to `_5`, numbers kept; re-staged as decided 2026-12-07,
docs/CREATURE_REVIEWS.md "Decided (2026-12-07, Phase 9)"): three blows of the knuckles, the right, the left and the right, each a fist
hammered down and across at the breast as at a door, the foot stepping in after it; the pause (the third link's long tail, the fist
held where it struck); then the nails, twice: the left hand raised clawed and raked down through the sphere, and the right raked low
and down after it, the body falling into it. Each link ends where the next begins (seams.py), the last in her carriage. The clawing
beats as the nails are invented, fitting (the sheet).
"""

from __future__ import annotations

import numpy as np

import biped_gait as gaitkit
from biped_blow import ease, place, reachable
from keykit import Clip

from ephraim_waite_blows import carried, settled, towards
from ephraim_waite_clips import GAME

FIST = dict(curl=(88,), thumb=(55,))
CLAW = dict(curl=(38,), thumb=(18,))
COCK = {'R': [-0.27, 1.42, 0.2], 'L': [0.27, 1.42, 0.2]}  # a fist raised beside her face
RAISE = {'R': [-0.28, 1.48, 0.3], 'L': [0.28, 1.48, 0.3]}  # a clawed hand raised before her shoulder
RECOIL = {'R': [-0.24, 1.02, 0.36], 'L': [0.24, 1.02, 0.36]}  # a fist drawn back from a blow, low before her
GATHER = {'R': [-0.07, 0.10, -0.24], 'L': [0.07, 0.10, -0.24]}  # and how much further back and up it goes as she gathers herself for a blow that is long in coming
OTHER = ('hand', 'wrist', 'elbow', 'curl', 'thumb')


def _hand(keys, s, how):
    return dict(keys, **{'curl' + s: how['curl'], 'thumb' + s: how['thumb']})


def _turned(rest, yaw, pitch=0.0, ahead=0.0):
    """The trunk turned `yaw` degrees to her left and bent `pitch` forward, the head kept on what she strikes."""
    return dict(rest, hips=(0.0, -0.02 * pitch / 10.0, ahead), hips_rot=(pitch * 0.5, yaw * 0.35, 0), spine=(pitch * 0.3, yaw * 0.3, 0),
                chest=(pitch * 0.5, yaw * 0.6, 0), neck=(0, -yaw * 0.4, 0), head=(3, -yaw * 0.5, 0))


def ready(mod, sk, b, s, anchor, how, yaw, recoil=True, deep=0.0):
    """A hand drawn back to strike: `s` raised at COCK (a fist) or RAISE (a claw), the other drawn back from its blow (RECOIL) or
    closed at her side. `deep` (0 to 1): how far she gathers herself behind it, her trunk wound away and back over her heels, her knees giving."""
    o = 'L' if s == 'R' else 'R'
    keys = _hand(_hand(_turned(carried(b), yaw + (18 if s == 'R' else -18) * deep, 2.0 - 9.0 * deep, -0.07 * deep), s, how), o, FIST)
    keys['hips'] = tuple(np.asarray(keys['hips'], float) + [0.0, -0.055 * deep, 0.0])
    keys['elbow' + s] = (0.8 if s == 'L' else -0.8, -0.5, -0.2)
    if recoil:
        keys['elbow' + o] = (0.85 if o == 'L' else -0.85, -0.5, -0.1)
        keys = place(mod, sk, keys, o, 'knuckle' + o, RECOIL[o])
    return place(mod, sk, keys, s, anchor, np.asarray((COCK if how is FIST else RAISE)[s], float) + np.asarray(GATHER[s]) * deep)


def lead_in(name):
    """The string's first blow: its hand comes up from her side, which is gathering enough."""
    return name == 'ephraim_knock'


def link(sk, mod, name, s, anchor, how, start, end, lead, back=0.45, drop=0.0, pitch=8.0, pause=0, lean=0.22):
    """One link: from `start`, the `s` hand drawn back, struck through the sphere at its near side (`back`) as the sphere goes round,
    `drop` metres from above it to below it over the window (a rake), carried through, held `pause` frames, and on to `end`."""
    m = GAME['moves'][name]
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    w0, w1 = m['motion']['window']
    b = mod.base(sk, hang=False)
    c = Clip(name, f, base=b)
    rest = carried(b)
    c.key(0, **start)
    yaw0 = -hit['arc'][0] * 0.6
    deep = 0.0 if lead_in(name) else min(1.0, max(0.0, (h0 - 14) / 14))  # (2026-12-25: the links come slower, so that each can be rolled; the hand is up already, and she stood still under it)
    cocked = ready(mod, sk, b, s, anchor, how, yaw0 + (14 if s == 'R' else -14), deep=deep)
    c.key(max(4, h0 - 10), ease='smooth', **cocked)
    first = np.asarray(COCK[s] if how is FIST else RAISE[s], float) + np.asarray(GATHER[s]) * deep
    prev = cocked
    for fr in range(h0 - 8, h1 + 1):
        go = ease((fr - h0 + 8) / (h1 - h0 + 8))
        yaw = -(hit['arc'][0] + (hit['arc'][1] - hit['arc'][0]) * min(1.0, max(0.0, (fr - h0) / max(1, h1 - h0)))) * 0.6
        o = 'L' if s == 'R' else 'R'
        wound = deep * (1.0 - ease(min(1.0, (fr - h0 + 8) / 8)))  # (what she gathered goes out of her through the eight frames before it lands)
        keys = _hand(_turned(prev, yaw + (18 if s == 'R' else -18) * wound, pitch * go - 9.0 * wound, -0.07 * wound), s, how)
        keys['hips'] = tuple(np.asarray(keys['hips'], float) + [0.0, -0.055 * wound, 0.0])
        for ch in OTHER:  # the other hand on its way to where the next link wants it
            a, z = np.asarray(cocked[ch + o], float), np.asarray(end[ch + o], float)
            keys[ch + o] = a + (z - a) * go
        aim = towards(hit, max(fr, h0), back) + [0.0, drop * (0.5 - min(1.0, max(0.0, (fr - h0) / max(1, h1 - h0)))), 0.0]
        target = first + (aim - first) * ease((fr - h0 + 8) / 8) if fr < h0 else aim
        prev = settled(place(mod, sk, keys, s, anchor, target, lean=lean, within=0.05))
        prev['hand' + o] = np.asarray(keys['hand' + o], float) + np.asarray(prev['hips'], float) - np.asarray(keys['hips'], float)  # (carried with the lean)
        c.key(fr, ease='linear', **prev)
    through = place(mod, sk, prev, s, anchor, np.asarray(prev_point(mod, sk, prev, anchor)) + [0.0, -0.1 - drop * 0.3, -0.04])
    if h1 + 4 <= f - 8:
        c.key(h1 + 4, ease='out', **through)
    if pause:
        c.key(h1 + 4 + pause, ease='smooth', **dict(through, head=(5, 0, 0)))  # the pause: the fist held where it struck
    c.key(f, ease='smooth', **end)
    after = min(12, f - w1 - 1)
    gaitkit.stepped(c, mod, (w0, w1), m['motion']['distance'], lead, after=after, roll=14, leave=0.35)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 6)
    return c.layer(reachable(mod, sk))


def prev_point(mod, sk, keys, anchor):
    from biped_blow import point
    return point(mod, sk, keys, anchor)


def _ends(sk, mod):
    """Each link's last pose, the next one's first: the next hand already drawn back."""
    b = mod.base(sk, hang=False)
    return (ready(mod, sk, b, 'L', 'knuckleL', FIST, 10.0), ready(mod, sk, b, 'R', 'knuckleR', FIST, -10.0),
            ready(mod, sk, b, 'L', 'nailsL', CLAW, -6.0), ready(mod, sk, b, 'R', 'nailsR', CLAW, 6.0), carried(b))


def ephraim_knock(sk, mod):
    e = _ends(sk, mod)
    return link(sk, mod, 'ephraim_knock', 'R', 'knuckleR', FIST, carried(mod.base(sk, hang=False)), e[0], 'L')


def ephraim_knock_2(sk, mod):
    e = _ends(sk, mod)
    return link(sk, mod, 'ephraim_knock_2', 'L', 'knuckleL', FIST, e[0], e[1], 'R')


def ephraim_knock_3(sk, mod):
    e = _ends(sk, mod)
    return link(sk, mod, 'ephraim_knock_3', 'R', 'knuckleR', FIST, e[1], e[2], 'L', pause=10)


def ephraim_knock_4(sk, mod):
    e = _ends(sk, mod)
    return link(sk, mod, 'ephraim_knock_4', 'L', 'nailsL', CLAW, e[2], e[3], 'R', back=0.4, drop=0.24, pitch=14.0, lean=0.34)


def ephraim_knock_5(sk, mod):
    e = _ends(sk, mod)
    return link(sk, mod, 'ephraim_knock_5', 'R', 'nailsR', CLAW, e[3], e[4], 'L', back=0.62, drop=0.34, pitch=18.0)


def blows():
    return (ephraim_knock, ephraim_knock_2, ephraim_knock_3, ephraim_knock_4, ephraim_knock_5)
