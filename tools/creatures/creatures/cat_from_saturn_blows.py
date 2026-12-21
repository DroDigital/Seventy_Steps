"""
The cat from Saturn's blows (docs/creature_models/cat_from_saturn.md; data/foeMovesLesser.ts), each on its move's frames, what strikes
held inside the game's hit sphere on every frame the simulation opens it (check.py). The bite: crouched, the ears flat and the head
drawn in and cocked to its right (the tell), a lunge and a snap carried across from its right to its left, a shake of what it holds.
The pin: it rears, the forepaws raised with the claws out and a hiss held at the top (the tell), then falls forward onto you, both
forepaws coming down together; it presses, and lets go. The spring: crouched flat, the haunches working from side to side as a cat's do
before it leaps (the tell), a long low spring with the forepaws reaching out first and the tail streaming, a landing forepaws first.
The rakes: up on its hind legs, the right forepaw drawn back high on its right and raked across, then the left back across from its
left, then down into a crouch and onto you, the forepaws clutching and both hind paws kicking twice. The yowl: the back arched and the
tail raised, then the head lifts in a long wavering yowl. The stare: it sinks low and still, the ears pricked, the head pushed forward,
the violet eyes on you; only the tail's tip moves. All of it invented to fit.
"""

from __future__ import annotations

from math import atan2, degrees, pi, sin

import numpy as np

from biped_blow import centre, point
from keykit import Clip

from cat_from_saturn_clips import CONTACTS, GAME, bite, claw, ears, rest, shoulder

MOVES = GAME['moves']
DROOP = (40.0, 0.0, 0.0)  # a forepaw carried through the air: folded under at the wrist


def _short(hit, fr, back, y=None):
    """The game's hit sphere's middle on frame `fr`, brought `back` metres toward it across the ground (at height `y`, if given)."""
    at = centre(hit, fr)
    at = at - at * [1.0, 0.0, 1.0] * (back / max(np.linalg.norm(at * [1.0, 0.0, 1.0]), 1e-6))
    if y is not None:
        at[1] = y
    return at


def _bring(mod, sk, keys, anchor, target, most=0.14, rounds=4, rise=0.3):
    """`keys` with the hips carried (up to `most` metres from where the keys had them) so that `anchor` comes to `target`: across the
    ground, and up or down only `rise` of the way."""
    out = dict(keys)
    start = np.asarray(out.get('hips', (0.0, 0.0, 0.0)), float)
    for _ in range(rounds):
        miss = (np.asarray(target, float) - point(mod, sk, out, anchor)) * [1.0, rise, 1.0]
        if np.linalg.norm(miss) < 0.008:
            break
        go = np.asarray(out['hips'], float) + miss - start
        n = float(np.linalg.norm(go))
        out['hips'] = start + go * min(1.0, most / max(n, 1e-6))
    return out


def _smooth(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def _travel(c, window, distance, swings, fold=30.0):
    """While the simulation carries the body `distance` metres over `window`, each paw named in `swings` {limb: (lift, land, height)}
    stays where it stood until it is lifted, is swung forward through the air, and lands where the rest of the carry brings it home under
    the body; it is held planted wherever the carry no longer moves it."""
    w0, w1 = window
    P = lambda f: distance * min(1.0, max(0.0, (f - w0) / max(1, w1 - w0)))  # noqa: E731

    def layer(f, ch):
        for limb, (s, e, h) in swings.items():
            if f <= s:
                off, up, sw = -P(f), 0.0, 0.0
            elif f >= e:
                off, up, sw = P(w1) - P(f), 0.0, 0.0
            else:
                t = (f - s) / (e - s)
                off = -P(s) + (P(w1) - P(e) + P(s)) * _smooth(t)
                up, sw = h * sin(pi * t), sin(pi * t)
            ch.add(limb, (0.0, up, off))
            ch.add(limb + '_rot', (fold * sw, 0.0, 0.0))
    c.layer(layer)
    for limb, (s, e, h) in swings.items():
        if min(s, w0) > 1:
            c.plant(limb, 0, min(s, w0))
        if max(e, w1) + 1 < c.frames:
            c.plant(limb, max(e, w1) + 1, c.frames)


def _home(c, r, at, off_l, off_r):
    """Each forepaw, left where it landed (`off_l`, `off_r` from where it rests), stepped back under the body, the left and then the
    right, from frame `at`; each is held planted while it is down."""
    hl, hr = r['handL'], r['handR']
    o_l, o_r = np.asarray(off_l, float), np.asarray(off_r, float)
    c.key(at, ease='smooth', handL=hl + o_l, handR=hr + o_r, handL_rot=(0, 0, 0), handR_rot=(0, 0, 0))
    c.key(at + 4, ease='smooth', handL=hl + 0.5 * o_l + [0.0, 0.05, 0.0], handL_rot=DROOP)
    c.key(at + 8, ease='smooth', handL=hl, handL_rot=(0, 0, 0))
    c.key(at + 6, ease='smooth', handR=hr + o_r, handR_rot=(0, 0, 0))
    c.key(at + 10, ease='smooth', handR=hr + 0.5 * o_r + [0.0, 0.05, 0.0], handR_rot=DROOP)
    c.key(at + 14, ease='smooth', handR=hr, handR_rot=(0, 0, 0))
    for limb, down in (('handL', at + 9), ('handR', at + 15)):
        if down < c.frames:
            c.plant(limb, down, c.frames)


def _trunk(keys):
    """A key's channels but the forepaws': what a later key sets while the forepaws step on their own (`_home`)."""
    return {k: v for k, v in keys.items() if not k.startswith('hand')}


def _flight(c, window, height, apex, trail):
    """The body in the air through a leap over `window`: the hips carried up `height` in an arc whose top is at share `apex` of it, the
    hind paws off the ground and carried with the body, trailing out behind as they pushed (`trail` how far) and drawn under it again
    to land; the forepaws are left to the blow."""
    w0, w1 = window
    home = np.asarray(c.base.get('hips', (0.0, 0.0, 0.0)), float)

    def layer(f, ch):
        if not (w0 - 2 < f < w1 + 6):
            return
        t = (f - w0) / max(1, w1 - w0)
        arc = height * (sin(pi * min(1.0, t / (2 * apex))) if t < apex else max(0.0, 1 - ((t - apex) / (1 - apex)) ** 2)) if 0 < t < 1 else 0.0
        ch.add('hips', (0.0, arc, 0.0))
        ride = _smooth((f - w0) / 3.0) * (1.0 - _smooth((f - w1 - 1) / 5.0))
        out = sin(pi * min(1.0, max(0.0, t) * 1.15)) if t < 1 else 0.0
        follow = np.asarray(ch.v('hips'), float) - home
        for s in 'LR':
            ch.add('foot' + s, ride * follow + (0.0, 0.05 * out, -trail * out))
            ch.add('foot' + s + '_rot', (-50.0 * out, 0.0, 0.0))  # the toes pointed back off the push
            ch.add('meta' + s, (40.0 * out,))  # the cannon laid back along the push
    c.layer(layer)


def reared(r, pitch=-30.0, lift=0.03, fwd=0.07, **more):
    """Up on its hind legs: the trunk tipped back over the haunches, the neck and the head bent down again to keep the eyes on what is
    before it, the elbows down, the tail lifted off the hind legs; the forepaws are left for each blow to set."""
    out = dict(r, hips=(0.0, lift, fwd), hips_rot=(pitch, 0, 0), spine=(3, 0, 0), chest=(3, 0, 0), neck=(-0.6 * pitch, 0, 0),
               head=(-0.3 * pitch, 0, 0), tail1=(-1.6 * pitch, 0, 0), tail2=(8, 0, 0), elbowL=(0.3, -0.8, -0.5), elbowR=(-0.3, -0.8, -0.5),
               **ears(back=24, flat=16))
    return dict(out, **more)


def tuck(mod, sk, keys, s, drop=0.13, ahead=0.11, side=0.0):
    """`keys` with the `s` forepaw folded and held up before its own shoulder, wherever the trunk has carried the shoulder (no nearer
    than 0.17 m: the long forearm folds no closer, and a paw asked nearer flips its elbow)."""
    m = 1.0 if s == 'L' else -1.0
    at = shoulder(mod, sk, keys, s) + [side * m, -drop, ahead]
    return dict(keys, **{'hand' + s: at, 'hand' + s + '_rot': (70.0, 0.0, 0.0)})


def saturn_bite(sk, mod):
    """The bite: crouched, the ears flat and the head drawn in and cocked to its right (the tell); a lunge, the jaws wide, carried
    across from its right to its left and snapped shut; a shake of what it holds, and it lets go."""
    m, hit = MOVES['saturn_bite'], MOVES['saturn_bite']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    w0, w1 = m['motion']['window']
    b = mod.base(sk)
    c = Clip('saturn_bite', f, base=b)
    r = rest(b)
    c.key(0, **r)
    low = dict(r, hips=(0.0, -0.05, -0.05), hips_rot=(4, 0, 0), spine=(2, 0, 0), chest=(2, 0, 0), neck=(-4, -6, 0), head=(-6, -4, 0),
               jaw=(4, 0, 0), **ears(back=26, flat=18), tail1=(28, 0, 0), tail3=(8, 0, 0))
    c.key(7, ease='smooth', **low)
    c.key(w0, ease='smooth', **dict(low, hips=(0.0, -0.065, -0.07), neck=(-6, -16, 0), head=(-8, -8, -6), jaw=(12, 0, 0)))  # wound
    c.key(w0 + 4, ease='out', **dict(r, hips=(0.0, -0.03, 0.07), hips_rot=(5, -6, 0), chest=(2, -4, 0), neck=(2, -20, 0), head=(0, -10, -4),
                                      jaw=(36, 0, 0), **ears(back=30, flat=20), tail1=(40, 0, 0)))
    last = None
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        target = _short(hit, fr, 0.3, y=0.42)
        look = degrees(atan2(target[0], target[2]))
        keys = dict(r, hips=(0.0, -0.03, 0.1), hips_rot=(6, 0.3 * look, 0), spine=(2, 0.1 * look, 0), chest=(3, 0.2 * look, 0),
                    neck=(0, 0, 0), head=(0, 0, -0.2 * look), jaw=(36 * (1 - p) ** 1.6 + 3, 0, 0), **ears(back=30, flat=20), tail1=(40, 0, 0))
        keys = _bring(mod, sk, keys, 'mouth', target, most=0.12)
        keys = bite(mod, sk, keys, target)
        c.key(fr, ease='linear', **keys)
        last = keys
    hold = dict(last, jaw=(4, 0, 0))
    c.key(h1 + 4, ease='out', **dict(hold, head=np.asarray(last['head']) + [0, 10, 14]))  # it shakes what it holds
    c.key(h1 + 8, ease='smooth', **dict(hold, head=np.asarray(last['head']) + [0, -8, -12]))
    c.key(h1 + 14, ease='smooth', **dict(r, hips=(0.0, -0.02, 0.03), neck=(4, 4, 0), head=(2, 2, 0), jaw=(14, 0, 0), **ears(back=12, flat=6),
                                          tail1=(24, 0, 0)))  # lets go
    c.key(f, ease='smooth', **r)
    _travel(c, (w0, w1), m['motion']['distance'], {'handL': (w0 + 1, w1 - 2, 0.07), 'handR': (w0 + 2, w1 - 1, 0.07),
                                                    'footL': (w0 + 2, w1, 0.06), 'footR': (w0 + 3, w1 + 1, 0.06)})
    c.mark(hit0=h0, hit1=h1, cry=w0)
    return c


def saturn_pin(sk, mod):
    """The pin: gathered, it rears, the forepaws raised and spread with the claws out, a hiss held at the top (the tell); then it falls
    forward onto you, the hind legs hopping it in, both forepaws coming down together; it presses, the head down at you; and lets go."""
    m, hit = MOVES['saturn_pin'], MOVES['saturn_pin']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    w0, w1 = m['motion']['window']
    b = mod.base(sk)
    c = Clip('saturn_pin', f, base=b)
    r = rest(b)
    c.key(0, **r)
    c.key(6, ease='smooth', **dict(r, hips=(0.0, -0.04, -0.05), hips_rot=(5, 0, 0), neck=(-4, 0, 0), head=(-4, 0, 0), **ears(back=20, flat=12),
                                    tail1=(26, 0, 0)))  # gathered on its haunches
    up = reared(r, pitch=-38.0, lift=0.04, fwd=0.02, jaw=(10, 0, 0), neck=(12, 0, 0), head=(14, 0, 0))
    for s, mm in (('L', 1.0), ('R', -1.0)):
        up = tuck(mod, sk, up, s, drop=0.0, ahead=0.17, side=0.09)
        up['hand' + s + '_rot'] = (-55.0, 12.0 * mm, 0.0)  # the paws up, the pads out, the claws spread
        up['elbow' + s] = (0.6 * mm, -0.7, -0.4)
    c.key(18, ease='smooth', **up)
    top = reared(r, pitch=-42.0, lift=0.05, fwd=0.0, jaw=(30, 0, 0), neck=(14, 0, 0), head=(16, 0, 0), **ears(back=34, flat=26))
    for s in 'LR':
        top = dict(top, **{k: v for k, v in tuck(mod, sk, top, s, drop=-0.03, ahead=0.17, side=0.1).items() if k == 'hand' + s},
                   **{'hand' + s + '_rot': up['hand' + s + '_rot'], 'elbow' + s: up['elbow' + s]})
    c.key(w0 - 1, ease='smooth', **top)  # the hiss held at the top
    hl, hr = r['handL'], r['handR']
    for fr in range(w0 + 2, w1 + 1, 3):
        p = _smooth((fr - w0) / (w1 - w0))
        keys = dict(r, hips=(0.0, 0.05 - 0.09 * p, 0.03 + 0.11 * p), hips_rot=(-42 + 54 * p, 0, 0), spine=(3 - 3 * p, 0, 0), chest=(3, 0, 0),
                    neck=(14 - 10 * p, 0, 0), head=(16 - 10 * p, 0, 0), jaw=(30 - 10 * p, 0, 0), tail1=(60 - 30 * p, 0, 0), tail2=(8, 0, 0),
                    **ears(back=34, flat=26))
        for s in 'LR':
            land = (hl if s == 'L' else hr) + [0.0, 0.0, 0.3]
            keys['hand' + s] = np.asarray(top['hand' + s]) + (land - np.asarray(top['hand' + s])) * _smooth((fr - w0) / (w1 - w0 - 1))
            keys['hand' + s + '_rot'] = tuple(np.asarray(up['hand' + s + '_rot']) * (1 - p))
            keys['elbow' + s] = np.asarray(top['elbow' + s]) * (1 - p) + np.asarray(r['elbow' + s]) * p
        c.key(fr, ease='linear' if fr > w0 + 2 else 'in', **keys)
    press = dict(r, hips=(0.0, -0.05, 0.14), hips_rot=(12, 0, 0), chest=(3, 0, 0), neck=(4, 0, 0), head=(6, 0, 0), jaw=(22, 0, 0),
                 **ears(back=30, flat=22), tail1=(30, 0, 0), handL=hl + [0.0, 0.0, 0.3], handR=hr + [0.0, 0.0, 0.3])
    c.key(w1 + 3, ease='out', **press)
    c.key(w1 + 12, ease='smooth', **dict(press, hips=(0.0, -0.06, 0.15), head=(10, 0, 0), jaw=(10, 0, 0)))  # pressing, the head down at you
    c.key(w1 + 18, ease='smooth', **_trunk(dict(r, hips=(0.0, -0.02, 0.1), hips_rot=(6, 0, 0), neck=(2, 0, 0), jaw=(6, 0, 0), tail1=(18, 0, 0))))
    _home(c, r, w1 + 16, (0.0, 0.0, 0.3), (0.0, 0.0, 0.3))
    c.key(f, ease='smooth', **_trunk(r))
    _travel(c, (w0, w1), m['motion']['distance'], {'footL': (w0 + 1, w1 + 2, 0.05), 'footR': (w0 + 2, w1 + 3, 0.05)})
    for s in 'LR':
        c.plant('hand' + s, 0, 7)
        c.plant('hand' + s, w1 + 1, w1 + 15)
    c.mark(hit0=h0, hit1=h1, cry=w0 - 8)
    return c


def saturn_spring(sk, mod):
    """The spring: it sinks flat, the haunches working from side to side and the tail's tip twitching (the tell); a long low spring,
    the body stretched, the forepaws reaching out first with the claws spread, the jaws open, the tail streaming; it lands forepaws
    first and gathers."""
    m, hit = MOVES['saturn_spring'], MOVES['saturn_spring']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    w0, w1 = m['motion']['window']
    b = mod.base(sk)
    c = Clip('saturn_spring', f, base=b)
    r = rest(b)
    hl, hr = r['handL'], r['handR']
    c.key(0, **r)
    flat = dict(r, hips=(0.0, -0.085, -0.04), hips_rot=(2, 0, 0), spine=(2, 0, 0), chest=(3, 0, 0), neck=(-12, 0, 0), head=(-4, 0, 0),
                **ears(back=14, flat=4), tail1=(22, 0, 0), tail2=(4, 0, 0), metaL=(32,), metaR=(32,))
    c.key(7, ease='smooth', **flat)
    c.key(w0 - 1, ease='smooth', **dict(flat, hips=(0.0, -0.095, -0.06), neck=(-14, 0, 0), jaw=(8, 0, 0), metaL=(38,), metaR=(38,)))  # wound

    def wiggle(fr, ch):  # the haunches worked from side to side as it gathers to leap
        if 7 < fr < w0 - 1:
            k = min(1.0, (fr - 7) / 3.0, (w0 - 1 - fr) / 3.0)
            ch.add('hips', (0.012 * k * sin(2 * pi * (fr - 7) / 6.0), 0.0, 0.0))
            ch.add('hips_rot', (0.0, -2.0 * k * sin(2 * pi * (fr - 7) / 6.0), 3.0 * k * sin(2 * pi * (fr - 7) / 6.0)))
            ch.add('tail6', (0.0, 0.0, 14.0 * k * sin(2 * pi * (fr - 7) / 5.0)))
            ch.add('tail7', (0.0, 0.0, 12.0 * k * sin(2 * pi * (fr - 7) / 5.0 - 0.8)))
    c.layer(wiggle)
    reach = dict(r, hips=(0.0, -0.01, 0.12), hips_rot=(-3, 0, 0), spine=(-4, 0, 0), chest=(-3, 0, 0), neck=(-2, 0, 0), head=(2, 0, 0),
                 jaw=(30, 0, 0), **ears(back=30, flat=20), tail1=(74, 0, 0), tail2=(6, 0, 0), handL=(0.075, 0.3, 0.62), handR=(-0.075, 0.3, 0.62),
                 handL_rot=(-30, 0, 0), handR_rot=(-30, 0, 0), elbowL=(0.4, -0.7, -0.6), elbowR=(-0.4, -0.7, -0.6))
    c.key(w0 + 3, ease='out', **reach)  # out long, the forepaws first
    c.key(h1 - 4, ease='smooth', **dict(reach, jaw=(34, 0, 0), handL=(0.08, 0.24, 0.62), handR=(-0.08, 0.24, 0.62)))
    land = dict(r, hips=(0.0, -0.06, 0.1), hips_rot=(8, 0, 0), chest=(4, 0, 0), neck=(-6, 0, 0), head=(-2, 0, 0), jaw=(10, 0, 0),
                **ears(back=18, flat=10), tail1=(40, 0, 0), handL=hl + [0.02, 0.0, 0.26], handR=hr + [-0.02, 0.0, 0.26],
                handL_rot=(0, 0, 0), handR_rot=(0, 0, 0))
    c.key(w1, ease='in', **land)  # forepaws first
    c.key(w1 + 8, ease='out', **_trunk(dict(land, hips=(0.0, -0.07, 0.08), hips_rot=(6, 0, 0))))
    c.key(w1 + 22, ease='smooth', **_trunk(dict(r, hips=(0.0, -0.015, 0.02), tail1=(16, 0, 0))))
    _home(c, r, w1 + 14, (0.02, 0.0, 0.26), (-0.02, 0.0, 0.26))
    c.key(f, ease='smooth', **_trunk(r))
    _flight(c, (w0, w1), 0.12, 0.42, 0.18)
    for s in 'LR':
        c.plant('foot' + s, 0, w0)
        c.plant('foot' + s, w1 + 7, f)
        c.plant('hand' + s, 0, w0 - 1)
        c.plant('hand' + s, w1 + 1, w1 + 13)
    c.mark(hit0=h0, hit1=h1, cry=w0 - 6)
    return c


SIDE = dict(drop=0.13, ahead=0.05, side=0.11)  # the rakes' other forepaw: held down at its own side for the balance, out of the raking paw's way


def _turned(r, look, pitch=-30.0):
    """Reared, the trunk turned after `look` (degrees, + to its left), the head the rest of the way."""
    turn = float(np.clip(0.5 * look, -30.0, 30.0))
    return reared(r, pitch=pitch, hips_rot=(pitch, 0.5 * turn, 0), spine=(3, 0.2 * turn, 0), chest=(3, 0.35 * turn, 0),
                  neck=(-0.6 * pitch, 0.4 * (look - turn), 0), head=(-0.3 * pitch, 0.2 * (look - turn), 0))


def _swipe(mod, sk, r, hit, fr, s, hand):
    """One frame of a rake with the `s` forepaw, reared: its claws brought round the game's arc short of its middle, the trunk turned
    after them, the other forepaw held up before its shoulder, the paw turned the way it goes with the pads leading."""
    m = 1.0 if s == 'L' else -1.0
    o = 'R' if s == 'L' else 'L'
    target = _short(hit, fr, 0.42, y=hit['height'])
    look = degrees(atan2(target[0], target[2]))
    keys = tuck(mod, sk, _turned(r, look, pitch=-26.0), o, **SIDE)
    keys['hand' + s] = hand
    keys['elbow' + s] = (0.15 * m, -0.5, -0.85)  # the elbow down and back: across the reach, never along it
    keys['hand' + s + '_rot'] = (-10.0, 0.8 * look, -55.0 * m)
    keys['jaw'] = (24.0, 0.0, 0.0)
    return claw(mod, sk, keys, s, target)


def _drawn(mod, sk, r, s):
    """Reared, turned to its `s` side, that forepaw drawn back high on it (the tell), the other held up before its shoulder."""
    m = 1.0 if s == 'L' else -1.0
    o = 'R' if s == 'L' else 'L'
    keys = tuck(mod, sk, _turned(r, 60.0 * m, pitch=-30.0), o, **SIDE)
    keys['elbow' + s] = (0.5 * m, -0.6, -0.6)
    keys['hand' + s] = shoulder(mod, sk, keys, s) + [0.16 * m, 0.1, -0.02]
    keys['hand' + s + '_rot'] = (-60.0, 50.0 * m, 30.0 * m)
    keys['jaw'] = (16.0, 0.0, 0.0)
    return keys


def _out(mod, sk, r, s):
    """On the way to drawing the `s` forepaw back: turned half to that side, the paw carried out level with the shoulder, round it
    rather than through it."""
    m = 1.0 if s == 'L' else -1.0
    o = 'R' if s == 'L' else 'L'
    keys = tuck(mod, sk, _turned(r, 30.0 * m, pitch=-28.0), o, **SIDE)
    keys['elbow' + s] = (0.3 * m, -0.7, -0.6)
    keys['hand' + s] = shoulder(mod, sk, keys, s) + [0.2 * m, -0.04, 0.1]
    keys['hand' + s + '_rot'] = (-20.0, 30.0 * m, 10.0 * m)
    return keys


def _after(mod, sk, r, s):
    """Where a rake of the `s` forepaw ends: still reared, turned after it, the paw carried through low across before it."""
    m = 1.0 if s == 'L' else -1.0
    o = 'R' if s == 'L' else 'L'
    keys = tuck(mod, sk, _turned(r, -36.0 * m, pitch=-28.0), o, **SIDE)
    keys['hand' + s] = r['hand' + s]
    keys['elbow' + s] = (0.7 * m, -0.5, -0.3)
    keys['hand' + s + '_rot'] = (30.0, -20.0 * m, 0.0)
    keys['jaw'] = (12.0, 0.0, 0.0)
    return claw(mod, sk, keys, s, np.array([-0.1 * m, 0.34, 0.46]))


def _rake(name, s, start):
    def make(sk, mod):
        m, hit = MOVES[name], MOVES[name]['hit']
        f, (h0, h1) = m['frames'], hit['window']
        w0, w1 = m['motion']['window']
        b = mod.base(sk)
        c = Clip(name, f, base=b)
        r = rest(b)
        o = 'R' if s == 'L' else 'L'
        if start is None:
            c.key(0, **r)
            up = reared(r, pitch=-22.0, lift=0.02, fwd=0.05)
            c.key(7, ease='smooth', **tuck(mod, sk, tuck(mod, sk, up, 'L'), 'R'))  # up it goes
        else:
            c.key(0, **_after(mod, sk, r, start))
        drawn = _drawn(mod, sk, r, s)
        c.key(12 if start is None else 6, ease='smooth', **_out(mod, sk, r, s))
        c.key(h0 - 4, ease='smooth', **drawn)  # the paw drawn back high on its side: the tell
        first = _swipe(mod, sk, r, hit, h0, s, np.asarray(drawn['hand' + s], float))
        mm = 1.0 if s == 'L' else -1.0
        half = {k: (np.asarray(drawn[k], float) + np.asarray(first[k], float)) / 2 for k in drawn if not k.startswith('hand' + s)}
        half['hand' + s] = shoulder(mod, sk, half, s) + [0.24 * mm, -0.04, -0.07]  # (the arm let out half way: the swat whips it straight)
        half['hand' + s + '_rot'] = (np.asarray(drawn['hand' + s + '_rot']) + np.asarray(first['hand' + s + '_rot'])) / 2
        c.key(h0 - 2, ease='in', **half)
        hand = np.asarray(drawn['hand' + s], float)
        for fr in range(h0, h1 + 1):
            keys = _swipe(mod, sk, r, hit, fr, s, hand)
            hand = np.asarray(keys['hand' + s], float)
            c.key(fr, ease='linear', **keys)
        c.key(f, ease='out', **_after(mod, sk, r, s))
        _travel(c, (w0, w1), m['motion']['distance'], {'footL': (w0 + 1, w1 - 1, 0.04), 'footR': (w0 + 2, w1, 0.04)})
        c.mark(hit0=h0, hit1=h1, cry=h0 - 6)
        return c
    return make


saturn_rake = _rake('saturn_rake', 'R', None)
saturn_rake_2 = _rake('saturn_rake_2', 'L', 'R')


def saturn_rake_3(sk, mod):
    """The rakes' end: down onto its hind legs in a crouch, the forepaws drawn in; it springs onto you, clutches with both forepaws,
    the jaws at you, and kicks twice with both hind paws; it lets go and drops, forepaws last."""
    m, hit = MOVES['saturn_rake_3'], MOVES['saturn_rake_3']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    w0, w1 = m['motion']['window']
    b = mod.base(sk)
    c = Clip('saturn_rake_3', f, base=b)
    r = rest(b)
    hl, hr, fl, fr_ = r['handL'], r['handR'], r['footL'], r['footR']
    c.key(0, **_after(mod, sk, r, 'L'))
    crouch = reared(r, pitch=-16.0, lift=-0.05, fwd=0.02, jaw=(8, 0, 0), metaL=(34,), metaR=(34,))
    crouch = tuck(mod, sk, tuck(mod, sk, crouch, 'L', drop=0.1, ahead=0.12), 'R', drop=0.1, ahead=0.12)
    c.key(10, ease='smooth', **crouch)
    c.key(w0 - 1, ease='smooth', **dict(crouch, hips=(0.0, -0.07, 0.0), neck=(6, 0, 0), jaw=(16, 0, 0), metaL=(40,), metaR=(40,)))  # gathered
    cling = reared(r, pitch=-46.0, lift=0.13, fwd=0.13, jaw=(30, 0, 0), neck=(36, 0, 0), head=(14, 0, 0), **ears(back=34, flat=26),
                   metaL=(62,), metaR=(62,), footL_rot=(-50, 0, 0), footR_rot=(-50, 0, 0))
    tuck_l, tuck_r = fl + [0.0, 0.36, 0.34], fr_ + [0.0, 0.36, 0.34]  # the hind paws drawn up under the belly
    kick_l, kick_r = fl + [0.0, 0.24, 0.5], fr_ + [0.0, 0.24, 0.5]  # and driven out at you
    cling.update(footL=tuck_l, footR=tuck_r)
    grip = {'L': np.array([0.075, 0.4, 0.62]), 'R': np.array([-0.075, 0.4, 0.62])}
    for s in 'LR':
        cling['elbow' + s] = (0.5 * (1 if s == 'L' else -1), -0.8, -0.3)
        cling['hand' + s + '_rot'] = (-20.0, 0.0, 0.0)
        cling = claw(mod, sk, dict(cling, **{'hand' + s: grip[s] - [0.0, 0.0, 0.06]}), s, grip[s])
    c.key(w0 + 4, ease='out', **cling)  # onto you, clutching
    for fr, out in ((h0, 0.0), (h0 + 2, 1.0), (h0 + 4, 0.1), (h1, 1.0), (h1 + 2, 0.0)):  # two kicks of both hind paws
        c.key(fr, ease='smooth' if out < 0.5 else 'out', footL=tuck_l + (kick_l - tuck_l) * out, footR=tuck_r + (kick_r - tuck_r) * out)
    c.key(h1 + 2, ease='smooth', **{k: v for k, v in cling.items() if not k.startswith('foot')})
    drop = dict(r, hips=(0.0, -0.06, 0.08), hips_rot=(6, 0, 0), chest=(3, 0, 0), neck=(-2, 0, 0), jaw=(12, 0, 0), **ears(back=16, flat=8),
                tail1=(30, 0, 0), handL=hl + [0.0, 0.0, 0.22], handR=hr + [0.0, 0.0, 0.22], handL_rot=(0, 0, 0), handR_rot=(0, 0, 0))
    c.key(h1 + 8, ease='in', **dict(drop, handL=hl + [0.0, 0.1, 0.24], handR=hr + [0.0, 0.1, 0.24], handL_rot=DROOP, handR_rot=DROOP,
                                     hips=(0.0, -0.03, 0.07), hips_rot=(-6, 0, 0)))  # the hind paws down first
    c.key(h1 + 12, ease='in', **drop)  # then the fore
    c.key(h1 + 22, ease='smooth', **_trunk(dict(drop, hips=(0.0, -0.03, 0.05), hips_rot=(4, 0, 0), jaw=(6, 0, 0), tail1=(18, 0, 0))))
    _home(c, r, h1 + 20, (0.0, 0.0, 0.22), (0.0, 0.0, 0.22))
    c.key(f, ease='smooth', **_trunk(r))
    for s in 'LR':
        c.plant('foot' + s, 0, w0 - 1)
        c.plant('foot' + s, h1 + 9, f)
    c.mark(hit0=h0, hit1=h1, cry=w0 - 4)
    return c


def saturn_yowl(sk, mod):
    """The yowl: the legs stiffen and the back arches, the ears flat and the tail raised and bristling, a low growl; the head drawn
    back, then lifted in a long wavering yowl, the jaw working and the head swaying; it lets the cry go and settles."""
    m = MOVES['saturn_yowl']
    s0, s1 = m['sanity']['window']
    f = m['frames']
    b = mod.base(sk)
    c = Clip('saturn_yowl', f, base=b)
    r = rest(b)
    c.key(0, **r)
    arch = dict(r, hips=(0.0, 0.012, -0.02), hips_rot=(-9, 0, 0), spine=(9, 0, 0), chest=(6, 0, 0), neck=(-4, 6, 0), head=(4, 4, 0),
                jaw=(5, 0, 0), **ears(back=30, flat=24), tail1=(58, 0, 0), tail2=(26, 0, 0), tail3=(20, 0, 0), tail4=(12, 0, 0))  # (the root held to 58: past it the rump's skin folds)
    c.key(16, ease='smooth', **arch)
    c.key(36, ease='smooth', **dict(arch, hips_rot=(-11, 0, 0), spine=(11, 0, 0), neck=(-2, 10, 0), head=(4, 6, 4), jaw=(8, 0, 0)))  # the growl
    back = dict(arch, chest=(4, 0, 0), neck=(-18, 0, 0), head=(-6, 0, 0), jaw=(10, 0, 0))
    c.key(s0 - 6, ease='smooth', **back)
    cry = dict(arch, chest=(3, 0, 0), neck=(-42, 0, 0), head=(-20, 0, 0), jaw=(38, 0, 0), **ears(back=36, flat=20))
    c.key(s0, ease='out', **cry)
    c.key(s1, ease='smooth', **dict(cry, neck=(-38, 0, 0), jaw=(34, 0, 0)))
    c.key(s1 + 10, ease='smooth', **dict(back, jaw=(14, 0, 0)))
    c.key(f - 10, ease='smooth', **dict(r, hips=(0.0, 0.0, -0.01), tail1=(30, 0, 0), **ears(back=10, flat=6)))
    c.key(f, ease='smooth', **r)

    def waver(fr, ch):  # the cry rises and falls; the tail lashes all through
        if s0 - 2 < fr < s1 + 6:
            k = min(1.0, (fr - s0 + 2) / 4.0, (s1 + 6 - fr) / 6.0)
            ch.add('jaw', (7.0 * k * sin(2 * pi * (fr - s0) / 11.0), 0.0, 0.0))
            ch.add('head', (3.0 * k * sin(2 * pi * (fr - s0) / 15.0), 9.0 * k * sin(2 * pi * (fr - s0) / 30.0), 5.0 * k * sin(2 * pi * (fr - s0) / 30.0 + 0.5)))
        if 10 < fr < f - 8:
            k = min(1.0, (fr - 10) / 8.0, (f - 8 - fr) / 8.0)
            for i in range(3, 8):
                ch.add(f'tail{i}', (0.0, 0.0, 12.0 * k * sin(2 * pi * fr / 26.0 - 0.7 * i)))
    c.layer(waver)
    for limb in CONTACTS:
        c.plant(limb, 0, f)
    c.mark(cry=s0)
    return c


def saturn_stare(sk, mod):
    """The stare: it sinks low and goes still, the ears pricked and the head pushed slowly forward, the violet eyes fixed on you; the
    breath held, only the tail's tip moving; then it rises out of it."""
    m = MOVES['saturn_stare']
    s0, s1 = m['sanity']['window']
    f = m['frames']
    b = mod.base(sk)
    c = Clip('saturn_stare', f, base=b)
    r = rest(b)
    c.key(0, **r)
    low = dict(r, hips=(0.0, -0.07, -0.03), hips_rot=(3, 0, 0), spine=(2, 0, 0), chest=(3, 0, 0), neck=(-14, 0, 0), head=(-4, 0, 0),
               **ears(back=-10), tail1=(50, 0, 0), tail2=(6, 0, 0), metaL=(30,), metaR=(30,))
    c.key(22, ease='smooth', **low)
    c.key(s0 - 8, ease='smooth', **dict(low, hips=(0.0, -0.075, -0.01), neck=(-16, 0, 0), head=(-6, 0, 2)))
    fix = dict(low, hips=(0.0, -0.075, 0.01), neck=(-19, 0, 0), head=(-7, 0, 4), **ears(back=-12, turn=(-6, -6)))
    c.key(s0, ease='smooth', **fix)  # the head pushed forward: now
    c.key(s1, ease='linear', **dict(fix, hips=(0.0, -0.077, 0.02), head=(-7, 0, 6)))
    c.key(s1 + 12, ease='smooth', **dict(low, tail1=(36, 0, 0)))
    c.key(f, ease='smooth', **r)

    def tip(fr, ch):
        if 18 < fr < f - 6:
            k = min(1.0, (fr - 18) / 6.0, (f - 6 - fr) / 6.0)
            ch.add('tail6', (0.0, 0.0, 16.0 * k * sin(2 * pi * fr / 14.0)))
            ch.add('tail7', (0.0, 0.0, 14.0 * k * sin(2 * pi * fr / 14.0 - 0.9)))
            ch.add('chest', (-0.6 * k * sin(2 * pi * fr / 70.0), 0.0, 0.0))  # a slow breath
    c.layer(tip)
    for limb in CONTACTS:
        c.plant(limb, 0, f)
    c.mark(cry=s0)
    return c


def made():
    return (saturn_bite, saturn_pin, saturn_spring, saturn_rake, saturn_rake_2, saturn_rake_3, saturn_yowl, saturn_stare)
