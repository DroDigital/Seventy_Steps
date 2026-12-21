"""
The zoog's blows (docs/creature_models/zoog.md; data/foeMovesLesser.ts), each on its move's frames, what strikes held inside the game's
hit sphere on every frame the simulation opens it (check.py). The tale gives only "a slight taste for meat" and surprise attacks taking
"individual cats or groups of cats unawares"; the sheet gives the rest, the small biter's ways in: the nibble at the ankle (the crest laid
flat, a hop and a snap), the pounce (it rises on its hind legs, the hands high, and drops both onto you), the worry (a scratch of the
right hand across, then of the left, then a lunge with the mouth), the dart (low out of the grass, mouth first, when the crest drops),
the spring (a high leap, the hands spread), the flutter (sat up, the throat and the crest quivering in the zoogs' speech) and the eyes
(flat to the ground, the face alone held up, unblinking). All of it invented to fit (the sheet lists it).
"""

from __future__ import annotations

from math import pi, sin

import numpy as np

from biped_blow import centre, point
from keykit import Clip

from zoog_clips import CONTACTS, GAME, rest

MOVES = GAME['moves']
DROOP = (30.0, 0.0, 0.0)  # a hand carried through the air: the fingers hang a little from the wrist


def _short(hit, fr, back, y=None):
    """The game's hit sphere's middle on frame `fr`, brought `back` metres toward it across the ground (at height `y`, if given)."""
    at = centre(hit, fr)
    at = at - at * [1.0, 0.0, 1.0] * (back / max(np.linalg.norm(at * [1.0, 0.0, 1.0]), 1e-6))
    if y is not None:
        at[1] = y
    return at


def _bring(mod, sk, keys, anchor, target, most=0.14, rounds=4, rise=0.3):
    """`keys` with the hips carried (up to `most` metres from where the keys had them) so that `anchor` comes to `target`: across the
    ground, and up or down only `rise` of the way (the short legs under it keep their reach)."""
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


def _trunk(keys):
    """A key's channels but the hands': what a later key sets while the hands step on their own (`_home`)."""
    return {k: v for k, v in keys.items() if not k.startswith('hand')}


def _home(c, r, at, off_l, off_r):
    """Each hand, left where it landed (`off_l`, `off_r` from where it rests), stepped back under the body, the left and then the
    right, from frame `at`; each is held planted while it is down."""
    hl, hr = np.asarray(r['handL']), np.asarray(r['handR'])
    o_l, o_r = np.asarray(off_l, float), np.asarray(off_r, float)
    c.key(at, ease='smooth', handL=hl + o_l, handR=hr + o_r, handL_rot=(0, 0, 0), handR_rot=(0, 0, 0))
    c.key(at + 3, ease='smooth', handL=hl + 0.5 * o_l + [0.0, 0.03, 0.0], handL_rot=DROOP)
    c.key(at + 6, ease='smooth', handL=hl, handL_rot=(0, 0, 0))
    c.key(at + 5, ease='smooth', handR=hr + o_r, handR_rot=(0, 0, 0))
    c.key(at + 8, ease='smooth', handR=hr + 0.5 * o_r + [0.0, 0.03, 0.0], handR_rot=DROOP)
    c.key(at + 11, ease='smooth', handR=hr, handR_rot=(0, 0, 0))
    c.plant('handL', at + 7, c.frames)
    c.plant('handR', at + 12, c.frames)


def _travel(c, window, distance, swings):
    """While the simulation carries the body `distance` metres over `window`, each limb named in `swings` {limb: (lift, land, height)}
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
            ch.add(limb + '_rot', (35.0 * sw, 0.0, 0.0))
    c.layer(layer)
    for limb, (s, e, h) in swings.items():
        if min(s, w0) > 1:
            c.plant(limb, 0, min(s, w0))
        if max(e, w1) + 1 < c.frames:
            c.plant(limb, max(e, w1) + 1, c.frames)


def _reared(r, lift=0.06, pitch=-26.0, forward=0.04):
    """Up on the short hind legs: the trunk raised and tipped back over the haunch, the neck and head bent down again to keep the eyes
    on what is before it; the hands are left for each blow to set."""
    return dict(r, hips=(0.0, lift, forward), hips_rot=(pitch, 0, 0), spine=(-4, 0, 0), chest=(-2, 0, 0), neck=(-0.55 * pitch, 0, 0),
                head=(-0.4 * pitch, 0, 0), crest=(-14, 0, 0))


def zoog_nibble(sk, mod):
    """The nibble: the crest laid flat and the head drawn low and back (the tell); a quick hop forward, the head darted down at the
    ankle, the jaw open, snapped shut on the last frame; it settles and lifts its crest again."""
    m, hit = MOVES['zoog_nibble'], MOVES['zoog_nibble']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk)
    c = Clip('zoog_nibble', f, base=b)
    r = rest(b)
    c.key(0, **r)
    low = dict(r, hips=(0.0, -0.025, -0.035), hips_rot=(3, 0, 0), chest=(2, 0, 0), neck=(12, 0, 0), head=(6, 0, 0), crest=(20, 0, 0),
               throat=(6, 0, 0))
    c.key(9, ease='smooth', **low)
    c.key(13, ease='smooth', **dict(low, jaw=(6, 0, 0)))
    last = None
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = dict(r, hips=(0.0, -0.02, 0.05), hips_rot=(10, 0, 0), spine=(4, 0, 0), chest=(5, 0, 0), neck=(4, 0, 0), head=(8, 0, 0),
                    crest=(16, 0, 0), jaw=(26 * (1 - p) ** 1.5, 0, 0), throat=(4, 0, 0))
        keys = _bring(mod, sk, keys, 'mouth', _short(hit, fr, 0.4, y=0.25), most=0.1)
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
        last = keys
    c.key(h1 + 6, ease='out', **dict(last, hips=np.asarray(last['hips']) * [1.0, 0.5, 0.6], jaw=(3, 0, 0), crest=(6, 0, 0)))
    c.key(f, ease='smooth', **r)
    _travel(c, m['motion']['window'], m['motion']['distance'], {'handL': (12, 17, 0.04), 'handR': (13, 18, 0.04),
                                                                'footL': (12, 20, 0.03), 'footR': (13, 21, 0.03)})
    c.mark(hit0=h0, hit1=h1)
    return c


def zoog_pounce(sk, mod):
    """The pounce: it rises on its hind legs, the long arms lifted high over the head and the crest raised (the tell); a breath held at
    the top; then it drops forward onto you with both hands, the palms coming down flat; it lands on its hands and the haunch comes up
    under it."""
    m, hit = MOVES['zoog_pounce'], MOVES['zoog_pounce']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    w0, w1 = m['motion']['window']
    b = mod.base(sk)
    c = Clip('zoog_pounce', f, base=b)
    r = rest(b)
    c.key(0, **r)
    c.key(6, ease='smooth', **dict(r, hips=(0.0, -0.02, -0.02), hips_rot=(4, 0, 0), neck=(6, 0, 0), crest=(10, 0, 0)))  # gathered
    up = _reared(r, lift=0.08, pitch=-30.0, forward=0.03)
    up.update(handL=(0.13, 0.52, 0.12), handR=(-0.13, 0.52, 0.12), handL_rot=(-95, 10, 20), handR_rot=(-95, -10, -20),
              elbowL=(0.8, -0.2, -0.3), elbowR=(-0.8, -0.2, -0.3), crest=(-22, 0, 0), jaw=(8, 0, 0), throat=(8, 0, 0))
    c.key(18, ease='smooth', **up)
    c.key(w0, ease='smooth', **dict(up, hips=(0.0, 0.09, 0.02), handL=(0.14, 0.54, 0.1), handR=(-0.14, 0.54, 0.1)))  # held at the top
    fall = dict(_reared(r, lift=0.05, pitch=-8.0, forward=0.1), crest=(-10, 0, 0), jaw=(12, 0, 0),
                handL=(0.15, 0.36, 0.38), handR=(-0.15, 0.36, 0.38), handL_rot=(-40, 0, 0), handR_rot=(-40, 0, 0))
    c.key(h0, ease='in', **fall)
    press = dict(fall, hips=(0.0, 0.0, 0.11), hips_rot=(10, 0, 0), neck=(4, 0, 0), head=(4, 0, 0), handL=(0.16, 0.22, 0.42),
                 handR=(-0.16, 0.22, 0.42), handL_rot=(8, 0, 0), handR_rot=(8, 0, 0))
    c.key(h1, ease='linear', **press)  # the palms brought down flat on what is before it
    hl, hr = np.asarray(r['handL']), np.asarray(r['handR'])
    land = dict(r, hips=(0.0, -0.035, 0.04), hips_rot=(8, 0, 0), chest=(4, 0, 0), neck=(-4, 0, 0), head=(-6, 0, 0), crest=(4, 0, 0),
                jaw=(4, 0, 0), handL=hl + [0.0, 0.0, 0.06], handR=hr + [0.0, 0.0, 0.06])
    c.key(h1 + 5, ease='in', **land)  # down on its hands
    c.key(h1 + 16, ease='smooth', **_trunk(dict(r, hips=(0.0, -0.01, 0.0), crest=(-4, 0, 0))))
    _home(c, r, h1 + 15, (0.0, 0.0, 0.06), (0.0, 0.0, 0.06))
    c.key(f, ease='smooth', **_trunk(r))
    _travel(c, (w0, w1), m['motion']['distance'], {'footL': (w0 + 1, w1 + 4, 0.05), 'footR': (w0 + 1, w1 + 4, 0.05)})
    c.plant('handL', 0, 6)
    c.plant('handR', 0, 6)
    c.plant('handL', h1 + 6, h1 + 15)
    c.plant('handR', h1 + 6, h1 + 20)
    c.mark(hit0=h0, hit1=h1)
    return c


def _sweep(mod, sk, base, hit, fr, side):
    """One frame of a scratch with the `side` hand: its claws brought round the game's arc a hand's reach out, the trunk turned with
    them and the palm leading across."""
    h0, h1 = hit['window']
    p = (fr - h0) / max(1, h1 - h0)
    m = 1.0 if side == 'R' else -1.0  # the right hand sweeps to its left (+x), the left to its right
    yaw = m * (-26 + 52 * p)
    keys = dict(base, hips_rot=(base['hips_rot'][0], yaw * 0.5, m * (3 - 6 * p)), spine=(-4, yaw * 0.2, 0), chest=(-2, yaw * 0.3, 0),
                neck=(base['neck'][0], -yaw * 0.3, 0), head=(base['head'][0], -yaw * 0.2, 0))
    keys['hand' + side] = _short(hit, fr, 0.44, y=0.3) * [1.0, 1.0, 1.0]
    keys['hand' + side + '_rot'] = (-55, m * (-30 + 60 * p), m * 60)
    keys = _bring(mod, sk, keys, 'claw' + side, _short(hit, fr, 0.45, y=0.3), most=0.06)
    for _ in range(3):  # the wrist moved so that the claws, not the wrist, come round the arc
        miss = _short(hit, fr, 0.45, y=0.3) - point(mod, sk, keys, 'claw' + side)
        keys['hand' + side] = np.asarray(keys['hand' + side]) + miss
    return keys


def _guard(r, side):
    """The other hand held in close before the chest, the palm turned out."""
    m = 1.0 if side == 'L' else -1.0
    return {'hand' + side: (0.1 * m, 0.33, 0.2), 'hand' + side + '_rot': (-70, 0, -30 * m), 'elbow' + side: (0.8 * m, -0.3, -0.4)}


def _worry_end(r, side):
    """Where a scratch leaves it: still up on its hind legs, turned after the hand that has gone across, that hand low on the far side."""
    m = 1.0 if side == 'R' else -1.0
    out = _reared(r, lift=0.05, pitch=-22.0, forward=0.06)
    out.update(hips_rot=(-22, 16 * m, -3 * m), spine=(-4, 6 * m, 0), chest=(-2, 8 * m, 0), neck=(12, -6 * m, 0), head=(9, -4 * m, 0))
    out['hand' + side] = (0.14 * m, 0.24, 0.24)
    out['hand' + side + '_rot'] = (-30, 40 * m, 50 * m)
    out['elbow' + side] = (0.8 * m, -0.3, -0.4)
    out.update(_guard(r, 'L' if side == 'R' else 'R'))
    return out


def zoog_worry(sk, mod):
    """The worry, first: up on its hind legs with a hop, the right hand drawn back high on its right (the tell), then raked across
    before it to the left, the palm leading and the trunk turning after it."""
    m, hit = MOVES['zoog_worry'], MOVES['zoog_worry']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    w0, w1 = m['motion']['window']
    b = mod.base(sk)
    c = Clip('zoog_worry', f, base=b)
    r = rest(b)
    c.key(0, **r)
    up = _reared(r, lift=0.05, pitch=-22.0, forward=0.03)
    cock = dict(up, hips_rot=(-22, -14, 3), chest=(-2, -6, 0), neck=(12, 8, 0), head=(9, 6, 0), handR=(-0.22, 0.42, 0.06),
                handR_rot=(-80, 30, -20), elbowR=(-0.8, 0.1, -0.5), crest=(-20, 0, 0), jaw=(6, 0, 0), **_guard(r, 'L'))
    c.key(10, ease='smooth', **cock)
    c.key(h0 - 3, ease='smooth', **dict(cock, handR=(-0.25, 0.43, 0.04), hips_rot=(-22, -18, 3)))  # drawn back the last of it
    for fr in range(h0, h1 + 1):
        keys = _sweep(mod, sk, dict(up, hips=(0.0, 0.05, 0.07), **_guard(r, 'L'), jaw=(10, 0, 0), elbowR=(-0.8, -0.1, -0.4)), hit, fr, 'R')
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
    c.key(f, ease='out', **_worry_end(r, 'R'))
    _travel(c, (w0, w1), m['motion']['distance'], {'footL': (w0 + 1, w1 - 1, 0.04), 'footR': (w0 + 2, w1, 0.04)})
    c.mark(hit0=h0, hit1=h1)
    return c


def zoog_worry_2(sk, mod):
    """The worry, second: from the first, the left hand drawn back on its left as the right comes in to guard, then raked across to
    its right; another hop after you."""
    m, hit = MOVES['zoog_worry_2'], MOVES['zoog_worry_2']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    w0, w1 = m['motion']['window']
    b = mod.base(sk)
    c = Clip('zoog_worry_2', f, base=b)
    r = rest(b)
    start = _worry_end(r, 'R')
    c.key(0, **start)
    up = _reared(r, lift=0.05, pitch=-22.0, forward=0.03)
    cock = dict(up, hips_rot=(-22, 14, -3), chest=(-2, 6, 0), neck=(12, -8, 0), head=(9, -6, 0), handL=(0.22, 0.42, 0.06),
                handL_rot=(-80, -30, 20), elbowL=(0.8, 0.1, -0.5), crest=(-20, 0, 0), jaw=(6, 0, 0), **_guard(r, 'R'))
    c.key(h0 - 4, ease='smooth', **cock)
    for fr in range(h0, h1 + 1):
        keys = _sweep(mod, sk, dict(up, hips=(0.0, 0.05, 0.07), **_guard(r, 'R'), jaw=(10, 0, 0), elbowL=(0.8, -0.1, -0.4)), hit, fr, 'L')
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
    c.key(f, ease='out', **_worry_end(r, 'L'))
    _travel(c, (w0, w1), m['motion']['distance'], {'footL': (w0 + 2, w1, 0.04), 'footR': (w0 + 1, w1 - 1, 0.04)})
    c.mark(hit0=h0, hit1=h1)
    return c


def zoog_worry_3(sk, mod):
    """The worry, last: it comes down off its hind legs onto its hands, gathers, and leaps in mouth first with the jaw wide, snaps it
    shut, shakes its head on what it has, and lets go."""
    m, hit = MOVES['zoog_worry_3'], MOVES['zoog_worry_3']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    w0, w1 = m['motion']['window']
    b = mod.base(sk)
    c = Clip('zoog_worry_3', f, base=b)
    r = rest(b)
    hl, hr = np.asarray(r['handL']), np.asarray(r['handR'])
    c.key(0, **_worry_end(r, 'L'))
    down = dict(r, hips=(0.0, -0.03, -0.02), hips_rot=(4, 0, 0), chest=(2, 0, 0), neck=(4, 0, 0), head=(-4, 0, 0), crest=(14, 0, 0),
                jaw=(10, 0, 0), handL=hl + [0.0, 0.0, 0.0], handR=hr + [0.0, 0.0, 0.0])
    c.key(9, ease='in', **down)  # down on its hands
    c.key(w0, ease='smooth', **dict(down, hips=(0.0, -0.045, 0.0), hips_rot=(6, 0, 0), jaw=(18, 0, 0), head=(-8, 0, 0)))  # gathered
    leap = dict(r, hips=(0.0, 0.03, 0.06), hips_rot=(-4, 0, 0), spine=(2, 0, 0), chest=(4, 0, 0), neck=(10, 0, 0), head=(4, 0, 0),
                crest=(10, 0, 0), jaw=(30, 0, 0), handL=hl + [0.0, 0.08, 0.09], handR=hr + [0.0, 0.08, 0.09], handL_rot=(-30, 0, 0),
                handR_rot=(-30, 0, 0))
    c.key(h0 - 2, ease='out', **leap)
    last = None
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = dict(leap, hips=(0.0, 0.0, 0.1), hips_rot=(4, 0, 0), neck=(14, 0, 0), head=(8, 0, 0), jaw=(30 * (1 - p) ** 2, 0, 0),
                    handL=hl + [0.0, 0.04 * (1 - p), 0.1], handR=hr + [0.0, 0.04 * (1 - p), 0.1], handL_rot=(-10 * (1 - p), 0, 0),
                    handR_rot=(-10 * (1 - p), 0, 0))
        keys = _bring(mod, sk, keys, 'mouth', _short(hit, fr, 0.4, y=0.27), most=0.12)
        c.key(fr, ease='linear', **keys)
        last = keys
    shake = _trunk(dict(last, hips=np.asarray(last['hips']) * [1.0, 0.0, 0.8] + [0.0, -0.02, 0.0], jaw=(2, 0, 0)))
    c.key(h1 + 4, ease='out', **dict(shake, head=(8, 14, 10), neck=(14, 6, 0)))  # it worries what it has
    c.key(h1 + 8, ease='smooth', **dict(shake, head=(8, -14, -10), neck=(14, -6, 0)))
    c.key(h1 + 12, ease='smooth', **dict(shake, head=(8, 10, 6), neck=(14, 4, 0)))
    c.key(h1 + 18, ease='smooth', **dict(shake, head=(0, 0, 0), neck=(4, 0, 0), jaw=(14, 0, 0)))  # and lets go
    _home(c, r, h1 + 18, (0.0, 0.0, 0.1), (0.0, 0.0, 0.1))
    c.key(f, ease='smooth', **_trunk(r))
    _travel(c, (w0, w1), m['motion']['distance'], {'footL': (w0, w1 + 3, 0.05), 'footR': (w0, w1 + 3, 0.05)})
    c.plant('handL', 9, w0)
    c.plant('handR', 9, w0)
    c.plant('handL', h1 + 2, h1 + 18)
    c.plant('handR', h1 + 2, h1 + 23)
    c.mark(hit0=h0, hit1=h1)
    return c


def _flight(c, window, distance, height, apex, tuck):
    """The body in the air through a leap over `window`: the hips carried up `height` in an arc whose top is at share `apex` of it, the
    hind feet off the ground and carried with the body, trailing behind as they pushed (`tuck` how far back) and drawn under it again to
    land; the hands are left to the blow."""
    w0, w1 = window
    rest_hips = np.asarray(c.base.get('hips', (0.0, 0.0, 0.0)), float)

    def layer(f, ch):
        if not (w0 - 2 < f < w1 + 6):
            return
        t = (f - w0) / max(1, w1 - w0)
        arc = height * (sin(pi * min(1.0, t / (2 * apex))) if t < apex else max(0.0, 1 - ((t - apex) / (1 - apex)) ** 2)) if 0 < t < 1 else 0.0
        ch.add('hips', (0.0, arc, 0.0))
        ride = _smooth((f - w0) / 3.0) * (1.0 - _smooth((f - w1 - 1) / 5.0))  # off the ground with the push, down again after landing
        trail = sin(pi * min(1.0, max(0.0, t) * 1.15)) if t < 1 else 0.0
        follow = (np.asarray(ch.v('hips'), float) - rest_hips) * [1.0, 1.0, 1.0]
        for s in 'LR':
            ch.add('foot' + s, ride * follow + (0.0, 0.025 * trail, -tuck * trail))
            ch.add('foot' + s + '_rot', (-45.0 * trail, 0.0, 0.0))  # the toes pointed back off the push
    c.layer(layer)


def zoog_dart(sk, mod):
    """The dart: it sinks into the grass, the crest dropping flat (the tell the sheet gives the player); then out low and straight
    over the ground, stretched long, the mouth wide and first, the hands reaching; it lands on its hands and comes up, the crest
    lifting again."""
    m, hit = MOVES['zoog_dart'], MOVES['zoog_dart']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    w0, w1 = m['motion']['window']
    b = mod.base(sk)
    c = Clip('zoog_dart', f, base=b)
    r = rest(b)
    hl, hr = np.asarray(r['handL']), np.asarray(r['handR'])
    c.key(0, **r)
    sink = dict(r, hips=(0.0, -0.05, 0.0), hips_rot=(6, 0, 0), spine=(3, 0, 0), chest=(3, 0, 0), neck=(-2, 0, 0), head=(-6, 0, 0),
                crest=(26, 0, 0), throat=(4, 0, 0))
    c.key(10, ease='smooth', **sink)
    c.key(w0 - 2, ease='smooth', **dict(sink, hips=(0.0, -0.06, -0.01), jaw=(6, 0, 0)))  # the crest down: now
    out = dict(r, hips=(0.0, -0.01, 0.12), hips_rot=(8, 0, 0), spine=(-2, 0, 0), chest=(-2, 0, 0), neck=(-4, 0, 0), head=(-6, 0, 0),
               crest=(24, 0, 0), jaw=(28, 0, 0), handL=(0.17, 0.1, 0.36), handR=(-0.17, 0.1, 0.36), handL_rot=(-20, 0, 0),
               handR_rot=(-20, 0, 0))
    c.key(w0 + 4, ease='smooth', **out)
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = dict(out, jaw=(28 - 6 * p, 0, 0), handL=(0.17, 0.1 - 0.05 * p, 0.36), handR=(-0.17, 0.1 - 0.05 * p, 0.36))
        keys = _bring(mod, sk, keys, 'mouth', _short(hit, fr, 0.36, y=0.27), most=0.1)
        c.key(fr, ease='linear', **keys)
    land = dict(r, hips=(0.0, -0.04, 0.06), hips_rot=(8, 0, 0), chest=(4, 0, 0), neck=(-2, 0, 0), head=(-6, 0, 0), crest=(16, 0, 0),
                jaw=(4, 0, 0), handL=hl + [0.0, 0.0, 0.05], handR=hr + [0.0, 0.0, 0.05])
    c.key(w1 + 3, ease='in', **land)
    c.key(w1 + 14, ease='smooth', **_trunk(dict(r, hips=(0.0, -0.01, 0.0), crest=(-6, 0, 0))))
    _home(c, r, w1 + 13, (0.0, 0.0, 0.05), (0.0, 0.0, 0.05))
    c.key(f, ease='smooth', **_trunk(r))
    _flight(c, (w0, w1), m['motion']['distance'], 0.03, 0.4, 0.16)
    for limb in ('footL', 'footR'):
        c.plant(limb, 0, w0)
        c.plant(limb, w1 + 6, f)
    c.plant('handL', 0, w0 - 2)
    c.plant('handR', 0, w0 - 2)
    c.plant('handL', w1 + 4, w1 + 13)
    c.plant('handR', w1 + 4, w1 + 18)
    c.mark(hit0=h0, hit1=h1)
    return c


def zoog_spring(sk, mod):
    """The spring: it crouches deep on the hind legs, the head lifted to look up at you and the throat swelling (the tell); then it
    springs high, the long arms flung wide and the fingers spread, and comes down onto you hands first; it lands in a crouch."""
    m, hit = MOVES['zoog_spring'], MOVES['zoog_spring']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    w0, w1 = m['motion']['window']
    b = mod.base(sk)
    c = Clip('zoog_spring', f, base=b)
    r = rest(b)
    hl, hr = np.asarray(r['handL']), np.asarray(r['handR'])
    c.key(0, **r)
    coil = dict(r, hips=(0.0, -0.05, -0.01), hips_rot=(-6, 0, 0), spine=(-2, 0, 0), chest=(-4, 0, 0), neck=(-10, 0, 0), head=(-12, 0, 0),
                crest=(-12, 0, 0), throat=(12, 0, 0), jaw=(4, 0, 0))
    c.key(12, ease='smooth', **coil)
    c.key(w0 - 2, ease='smooth', **dict(coil, hips=(0.0, -0.065, -0.015), throat=(14, 0, 0), head=(-14, 0, 0)))  # wound down
    launch = dict(r, hips=(0.0, 0.0, 0.04), hips_rot=(-16, 0, 0), spine=(-6, 0, 0), chest=(-4, 0, 0), neck=(4, 0, 0), head=(0, 0, 0),
                  crest=(-24, 0, 0), jaw=(16, 0, 0), throat=(4, 0, 0), handL=(0.24, 0.34, 0.24), handR=(-0.24, 0.34, 0.24),
                  handL_rot=(-60, 0, 30), handR_rot=(-60, 0, -30), elbowL=(0.9, -0.2, -0.3), elbowR=(-0.9, -0.2, -0.3))
    c.key(w0 + 4, ease='out', **launch)  # flung wide
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = dict(launch, hips_rot=(-12 + 22 * p, 0, 0), neck=(4 + 6 * p, 0, 0), head=(2 + 4 * p, 0, 0), jaw=(16, 0, 0),
                    handL=(0.22 - 0.04 * p, 0.32 - 0.12 * p, 0.3 + 0.04 * p), handR=(-0.22 + 0.04 * p, 0.32 - 0.12 * p, 0.3 + 0.04 * p),
                    handL_rot=(-60 + 60 * p, 0, 30 * (1 - p)), handR_rot=(-60 + 60 * p, 0, -30 * (1 - p)))
        c.key(fr, ease='linear', **keys)
    land = dict(r, hips=(0.0, -0.05, 0.05), hips_rot=(10, 0, 0), chest=(6, 0, 0), neck=(-6, 0, 0), head=(-8, 0, 0), crest=(6, 0, 0),
                jaw=(6, 0, 0), handL=hl + [0.03, 0.0, 0.06], handR=hr + [-0.03, 0.0, 0.06])
    c.key(w1 + 3, ease='in', **land)  # hands first into the leaf litter
    c.key(w1 + 12, ease='out', **_trunk(dict(land, hips=(0.0, -0.06, 0.03), hips_rot=(6, 0, 0))))
    c.key(w1 + 24, ease='smooth', **_trunk(dict(r, hips=(0.0, -0.01, 0.0))))
    _home(c, r, w1 + 22, (0.03, 0.0, 0.06), (-0.03, 0.0, 0.06))
    c.key(f, ease='smooth', **_trunk(r))
    _flight(c, (w0, w1), m['motion']['distance'], 0.24, 0.45, 0.14)
    for limb in ('footL', 'footR'):
        c.plant(limb, 0, w0)
        c.plant(limb, w1 + 6, f)
    c.plant('handL', 0, 14)
    c.plant('handR', 0, 14)
    c.plant('handL', w1 + 4, w1 + 22)
    c.plant('handR', w1 + 4, w1 + 27)
    c.mark(hit0=h0, hit1=h1)
    return c


def zoog_flutter(sk, mod):
    """The flutter: it sits up on its haunch, the hands drawn in to the chest, the crest lifted and the pale throat swelling (the
    tell); then the zoogs' fluttering speech, the throat and the crest quivering together, the jaw chattering, the head cocked from side
    to side; it drops back onto its hands."""
    m = MOVES['zoog_flutter']
    s0, s1 = m['sanity']['window']
    f = m['frames']
    b = mod.base(sk)
    c = Clip('zoog_flutter', f, base=b)
    r = rest(b)
    hl, hr = np.asarray(r['handL']), np.asarray(r['handR'])
    c.key(0, **r)
    c.key(4, ease='linear', handL=hl, handR=hr)
    sit = _reared(r, lift=0.05, pitch=-28.0, forward=0.02)
    sit.update(handL=(0.11, 0.3, 0.21), handR=(-0.11, 0.3, 0.21), handL_rot=(-50, -20, -40), handR_rot=(-50, 20, 40),
               elbowL=(0.8, -0.4, -0.3), elbowR=(-0.8, -0.4, -0.3), crest=(-24, 0, 0), throat=(10, 0, 0), neck=(10, 0, 0),
               head=(-2, 0, 0))
    c.key(s0 - 30, ease='smooth', **sit)
    c.key(s0 - 6, ease='smooth', **dict(sit, crest=(-30, 0, 0), throat=(16, 0, 0), head=(-6, 0, 0)))  # swelling, the tell
    c.key(s0, ease='smooth', **dict(sit, crest=(-30, 0, 0), throat=(14, 0, 0), head=(-6, 0, 0)))
    c.key(s1, ease='linear', **dict(sit, crest=(-30, 0, 0), throat=(14, 0, 0), head=(-6, 0, 0)))
    c.key(s1 + 10, ease='smooth', **dict(sit, crest=(-10, 0, 0), throat=(4, 0, 0)))
    c.key(f - 8, ease='smooth', **dict(r, hips=(0.0, -0.015, 0.0), handL=hl, handR=hr))
    c.key(f, ease='smooth', **r)

    def flutter(fr, ch):
        if not (s0 - 2 < fr < s1 + 4):
            return
        k = min(1.0, (fr - s0 + 2) / 4.0, (s1 + 4 - fr) / 6.0)
        t = fr - s0
        q = sin(2 * pi * t / 4.0)
        ch.add('throat', (9.0 * k * q, 0.0, 0.0))
        ch.add('crest', (6.0 * k * sin(2 * pi * t / 4.0 + 1.2), 0.0, 3.0 * k * sin(2 * pi * t / 6.0)))
        ch.add('jaw', (5.0 * k * max(0.0, sin(2 * pi * t / 8.0)), 0.0, 0.0))
        ch.add('head', (2.0 * k * sin(2 * pi * t / 17.0), 10.0 * k * sin(2 * pi * t / 34.0), 8.0 * k * sin(2 * pi * t / 34.0 + 0.4)))
        ch.add('chest', (1.0 * k * q, 0.0, 0.0))
    c.layer(flutter)
    for limb in ('footL', 'footR'):
        c.plant(limb, 0, f)
    c.plant('handL', 0, 4)
    c.plant('handR', 0, 4)
    c.plant('handL', f - 7, f)
    c.plant('handR', f - 7, f)
    c.mark(cry=s0)
    return c


def zoog_eyes(sk, mod):
    """The eyes: it sinks flat into the ground, the crest laid down and the body still, the face alone held up and pushed a little
    forward, the eyes unblinking on you; then it rises out of it."""
    m = MOVES['zoog_eyes']
    s0, s1 = m['sanity']['window']
    f = m['frames']
    b = mod.base(sk)
    c = Clip('zoog_eyes', f, base=b)
    r = rest(b)
    c.key(0, **r)
    flat = dict(r, hips=(0.0, -0.06, -0.02), hips_rot=(10, 0, 0), spine=(4, 0, 0), chest=(4, 0, 0), neck=(-12, 0, 0), head=(-12, 0, 0),
                crest=(24, 0, 0), throat=(-4, 0, 0))
    c.key(s0 - 26, ease='smooth', **flat)
    stare = dict(flat, hips=(0.0, -0.065, 0.0), neck=(-16, 0, 0), head=(-14, 0, 2), crest=(26, 0, 0))
    c.key(s0, ease='smooth', **stare)  # the face pushed forward: now
    c.key(s1, ease='linear', **dict(stare, hips=(0.0, -0.065, 0.015), head=(-15, 0, 4)))
    c.key(s1 + 12, ease='smooth', **dict(flat, crest=(12, 0, 0)))
    c.key(f, ease='smooth', **r)
    for limb in CONTACTS:
        c.plant(limb, 0, f)
    c.mark(cry=s0)
    return c


def made():
    return (zoog_nibble, zoog_pounce, zoog_worry, zoog_worry_2, zoog_worry_3, zoog_dart, zoog_spring, zoog_flutter, zoog_eyes)
