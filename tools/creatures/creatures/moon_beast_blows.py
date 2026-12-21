"""
The moon-beast's blows (docs/creature_models/moon_beast.md; data/foeMovesLesser.ts), each on its move's frames, what strikes held inside
the game's hit sphere on every frame the simulation opens it (check.py). The tale gives the moon-beasts' spears, their galley's rowers
and their slaves driven, and a flute played; the sheet gives the rest: the cuff of the right fore paw across, the feelers' lash in a fan
before it, the swell (the trunk blown out and the body let fall forward onto you), the pole thrust twice and heaved, the javelin raised
and thrown flat, and the flute raised across the face. Its fore limbs are short and set wide on the pear of its body, so the two paws
meet only before the snout with the head bowed: the pole is worked in the right paw alone (the left thrown out for the balance), the
javelin is raised beside the head (the paw reaches no higher than the cheek) and the flute is held across the face in both. It makes no
sound. All of the staging is invented to fit (the sheet lists it).
"""

from __future__ import annotations

from math import pi, sin, tau

import numpy as np

from biped_blow import centre, point
from keykit import Clip

from moon_beast_clips import FEELERS, GAME, alive, rest

MOVES = GAME['moves']


def _short(hit, fr, back, y=None):
    """The game's hit sphere's middle on frame `fr`, brought `back` metres toward it across the ground (at height `y`, if given)."""
    at = centre(hit, fr)
    at = at - at * [1.0, 0.0, 1.0] * (back / max(np.linalg.norm(at * [1.0, 0.0, 1.0]), 1e-6))
    if y is not None:
        at[1] = y
    return at


def _bring(mod, sk, keys, anchor, target, most=0.15, rounds=4, rise=0.3):
    """`keys` with the hips carried (up to `most` metres from where the keys had them) so that `anchor` comes to `target`: across the
    ground, and up or down only `rise` of the way (the short hind legs keep their reach)."""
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


def _fan(spread, pitch=0.0):
    """The feelers opened (`spread` degrees out from the axis, each sector its own way) or clenched (less than none)."""
    from math import cos
    out = {'feelC': np.array([pitch, 0.0, 0.0])}
    for k, name in enumerate(FEELERS[1:]):
        ang = 2 * pi * k / 6
        out[name] = spread * np.array([-sin(ang), cos(ang), 0.0]) + [pitch, 0.0, 0.0]
    return out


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
            ch.add(limb + '_rot', (20.0 * sw, 0.0, 0.0))
    c.layer(layer)
    for limb, (s, e, h) in swings.items():
        if min(s, w0) > 1:
            c.plant(limb, 0, min(s, w0))
        if max(e, w1) + 1 < c.frames:
            c.plant(limb, max(e, w1) + 1, c.frames)


HOP = lambda s, e, h=0.06: {'footL': (s, e, h), 'footR': (s + 1, e + 1, h)}  # noqa: E731  (both hind paws, the right a frame behind)


def moonbeast_cuff(sk, mod):
    """The cuff: the trunk twisted to its right and the right fore paw drawn back high beside the shoulder, the breath taken (the tell);
    held; then the paw swung across before it from its right to its left at the height of a man's middle, the trunk turning through
    it and leaning in; it carries on across and down, and the body turns back square."""
    m = MOVES['moonbeast_cuff']
    hit, f = m['hit'], m['frames']
    h0, h1 = hit['window']
    b = mod.base(sk)
    c = Clip('moonbeast_cuff', f, base=b)
    r = rest(b)
    hl = np.asarray(r['handL'])
    c.key(0, **r)
    wind = dict(r, hips=(-0.08, -0.02, -0.03), hips_rot=(-3, -10, 2), spine=(-2, -6, 0), chest=(-2, -8, 0), head=(4, 14, 0),
                handR=(-0.62, 0.84, -0.1), handR_rot=(-25, 0, 0), handL=hl + [0.0, 0.05, 0.08], scapR=(0, -12, 0), curlR=(-15,),
                morph_swell=(0.4,), elbowR=(-0.7, -0.5, -0.4))
    c.key(12, ease='smooth', **wind)
    c.key(19, ease='smooth', **dict(wind, hips=(-0.11, -0.02, -0.04), hips_rot=(-3, -13, 2), chest=(-2, -11, 0),
                                    handR=(-0.63, 0.87, -0.12)))  # held, gathered, the weight over the right hind paw
    last, swing = None, []
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = dict(r, hips=(0.0, -0.025, 0.05), hips_rot=(6, -8 + 26 * p, -3 + 5 * p), spine=(4, -5 + 16 * p, 0),
                    chest=(5, -6 + 20 * p, 0), head=(6, 10 - 24 * p, 0), handL=hl + [0.03, 0.04, -0.04], handR_rot=(8, 0, -15 + 25 * p),
                    scapR=(0, 20, 0), curlR=(-20,), morph_swell=(0.35 - 0.25 * p,), elbowR=(-0.8, -0.4, -0.3))
        keys['handR'] = _short(hit, fr, 0.25, y=0.74)
        swing.append(_bring(mod, sk, keys, 'pawR', _short(hit, fr, 0.12, y=0.72), most=0.2))
    lean = np.array([k['hips'] for k in swing], float)
    for _ in range(3):  # the lean each frame finds, smoothed along the swing (alone it zigzags the hips from frame to frame)
        lean[1:-1] = 0.25 * lean[:-2] + 0.5 * lean[1:-1] + 0.25 * lean[2:]
    for fr, keys, at in zip(range(h0, h1 + 1), swing, lean):
        keys['hips'] = at
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
        last = keys
    c.key(h1 + 7, ease='out', **dict(last, hips_rot=(4, 24, 3), chest=(3, 18, 0), head=(4, -18, 0), handR=(0.2, 0.6, 0.68), elbowR=(-0.8, -0.5, -0.2),
                                     handR_rot=(20, 0, 10), curlR=(10,), morph_swell=(0.0,), morph_shrink=(0.3,)))  # carried on across and down
    c.key(h1 + 11, ease='smooth', **dict(last, hips=(0.0, -0.015, 0.02), hips_rot=(2, 14, 1), spine=(2, 6, 0), chest=(2, 9, 0), head=(2, -8, 0),
                                         handR=(-0.22, 0.58, 0.6), elbowR=(-0.8, -0.5, -0.2), handR_rot=(10, 0, 4), curlR=(10,),
                                         morph_swell=(0.0,), morph_shrink=(0.2,)))  # the trunk turning back, the paw drawn home before the belly
    c.key(h1 + 15, ease='smooth', **dict(r, hips_rot=(0, 6, 0), chest=(0, 5, 0), handR=np.asarray(r['handR']) + [0.06, 0.05, 0.08],
                                         morph_shrink=(0.15,)))
    c.key(f, ease='smooth', **r)
    c.layer(alive(f, 1.2, 0.0, rate=1.3))
    c.plant('footL', 0, f)
    c.plant('footR', 0, f)
    c.mark(hit0=h0, hit1=h1)
    return c


def moonbeast_feelers(sk, mod):
    """The feelers' lash: the head drawn back and turned to its right, the trunk swelling and the feelers bunched tight (the tell); then
    the snout swept low before it in a fan from its right to its left, the feelers flung open, the trunk turning under it; the head runs
    on past and comes back, and the feelers close."""
    m = MOVES['moonbeast_feelers']
    hit, f = m['hit'], m['frames']
    h0, h1 = hit['window']
    b = mod.base(sk)
    c = Clip('moonbeast_feelers', f, base=b)
    r = rest(b)
    hl, hr = np.asarray(r['handL']), np.asarray(r['handR'])
    c.key(0, **r)
    draw = dict(r, hips=(0.0, -0.015, -0.04), hips_rot=(-5, -6, 0), spine=(-3, -4, 0), chest=(-3, -6, 0), head=(-16, -20, 0),
                handL=hl + [0.0, 0.05, 0.04], handR=hr + [0.0, 0.05, 0.04], curlL=(30,), curlR=(30,), morph_swell=(0.7,), **_fan(-10.0, -6.0))
    c.key(16, ease='smooth', **draw)
    c.key(27, ease='smooth', **dict(draw, head=(-14, -32, 0), hips_rot=(-5, -10, 0), chest=(-3, -10, 0), **_fan(-12.0, -8.0)))  # held
    last = None
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = dict(r, hips=(0.0, -0.03, 0.03), hips_rot=(5, -6 + 12 * p, 0), spine=(7, -7 + 14 * p, 0), chest=(8, -13 + 26 * p, 0),
                    head=(16, -30 + 60 * p, 4 - 8 * p), handL=hl + [0.06, 0.05, 0.1], handR=hr + [-0.06, 0.05, 0.1], curlL=(20,),
                    curlR=(20,), morph_swell=(0.6 - 0.4 * p,), **_fan(22.0, 4.0))
        keys = _bring(mod, sk, keys, 'feelTip', _short(hit, fr, 0.4, y=0.98), most=0.06)
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
        last = keys
    c.key(h1 + 8, ease='out', **dict(last, hips_rot=(3, 12, 0), chest=(3, 14, 0), head=(8, 36, -6), morph_swell=(0.0,),
                                     morph_shrink=(0.3,), **_fan(10.0)))  # run on past
    c.key(h1 + 18, ease='smooth', **dict(r, head=(2, 8, 0), morph_shrink=(0.15,), **_fan(-4.0)))
    c.key(f, ease='smooth', **r)
    c.layer(alive(f, 1.6, 0.0, rate=1.6))
    c.plant('footL', 0, f)
    c.plant('footR', 0, f)
    c.mark(hit0=h0, hit1=h1)
    return c


def moonbeast_swell(sk, mod):
    """The swell: the trunk blown out to its fullest, reared back, the paws lifted out from the sides and the feelers flared (the tell);
    held a breath; then it lets itself fall forward onto you, a hop of both hind paws carrying it, the belly first, the paws thrown
    down before it; it lies forward a moment, the trunk going slack, and heaves itself back up."""
    m = MOVES['moonbeast_swell']
    hit, f = m['hit'], m['frames']
    h0, h1 = hit['window']
    b = mod.base(sk)
    c = Clip('moonbeast_swell', f, base=b)
    r = rest(b)
    hl, hr = np.asarray(r['handL']), np.asarray(r['handR'])
    c.key(0, **r)
    full = dict(r, hips=(0.0, 0.01, -0.03), hips_rot=(-7, 0, 0), spine=(-4, 0, 0), chest=(-4, 0, 0), head=(-10, 0, 0),
                handL=hl + [0.08, 0.16, 0.0], handR=hr + [-0.08, 0.16, 0.0], handL_rot=(-20, 0, 0), handR_rot=(-20, 0, 0),
                scapL=(0, 0, 10), scapR=(0, 0, -10), curlL=(-15,), curlR=(-15,), morph_swell=(1.0,), **_fan(16.0, -6.0))
    c.key(24, ease='smooth', **full)
    c.key(33, ease='smooth', **dict(full, hips=(0.0, 0.015, -0.035), head=(-12, 0, 0)))  # held full
    fall = dict(r, hips=(0.0, -0.05, 0.16), hips_rot=(22, 0, 0), spine=(9, 0, 0), chest=(7, 0, 0), head=(-14, 0, 0),
                handL=hl + [-0.04, 0.0, 0.3], handR=hr + [0.04, 0.0, 0.3], handL_rot=(-10, 0, 0), handR_rot=(-10, 0, 0),
                curlL=(-10,), curlR=(-10,), morph_swell=(1.0,), **_fan(20.0, 8.0))
    c.key(h0, ease='in', **fall)
    c.key(h1, ease='linear', **dict(fall, hips=(0.0, -0.07, 0.2), hips_rot=(26, 0, 0), morph_swell=(0.85,)))
    c.key(h1 + 10, ease='out', **dict(fall, hips=(0.0, -0.07, 0.18), hips_rot=(24, 0, 0), head=(-8, 0, 0), morph_swell=(0.1,),
                                      morph_shrink=(0.3,), **_fan(8.0, 12.0)))  # lying forward, slack
    c.key(h1 + 22, ease='smooth', **dict(r, hips=(0.0, -0.03, 0.04), hips_rot=(6, 0, 0), head=(4, 0, 0), morph_shrink=(0.2,)))
    c.key(f, ease='smooth', **r)
    c.layer(alive(f, 1.4, 0.0, rate=1.4))
    _travel(c, m['motion']['window'], m['motion']['distance'], HOP(34, 44, 0.07))
    c.mark(hit0=h0, hit1=h1)
    return c


def _guard(r):
    """The pole held: drawn out of the right paw, low at the right hip and aimed ahead; the left paw out for the balance."""
    hl = np.asarray(r['handL'])
    return dict(r, hips=(0.0, -0.03, -0.02), hips_rot=(3, -8, 0), spine=(1, -3, 0), chest=(1, -5, 0), head=(4, 8, 0),
                handR=(-0.6, 0.66, 0.12), handR_rot=(-10, 0, 0), curlR=(70,), handL=hl + [0.03, 0.08, 0.1], handL_rot=(-15, 0, 0),
                curlL=(20,), morph_pole=(0.0,), pole_at=(-0.2, 0.72, 2.1, 1.0))


def _thrust(c, mod, sk, r, hit, back_hand, wind_at, last_turn=0.0):
    """A thrust through the hit window: the right paw driven ahead along its line, the trunk turning in behind it, the pole aimed at the
    sphere's middle and its point brought there."""
    h0, h1 = hit['window']
    g = _guard(r)
    last = None
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = dict(g, hips=(0.0, -0.035, 0.05), hips_rot=(7, 4 + 6 * p + last_turn, 0), spine=(4, 3 + 3 * p, 0), chest=(4, 4 + 4 * p, 0),
                    head=(6, -4, 0), handR=(-0.5 + 0.06 * p, 0.74, 0.36 + 0.06 * p), handR_rot=(-4, 0, 0), handL=g['handL'] + [0.02, -0.04, -0.08],
                    pole_at=(*centre(hit, fr), 1.0))
        keys = _bring(mod, sk, keys, 'poleTip', centre(hit, fr), most=0.06)  # (a little: more and the hips jump between frames)
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
        last = keys
    return last


def moonbeast_pole(sk, mod):
    """The first thrust: the pole drawn out of the right paw and held low at the hip (the tell), drawn back with the trunk turned to its
    right; then driven ahead at the middle, a hop of the hind paws carrying it in; it draws the pole back to the hip, held for the next."""
    m = MOVES['moonbeast_pole']
    hit, f = m['hit'], m['frames']
    h0, h1 = hit['window']
    b = mod.base(sk)
    c = Clip('moonbeast_pole', f, base=b)
    r = rest(b)
    g = _guard(r)
    c.key(0, **r)
    c.key(3, ease='smooth', **dict(r, handR=np.asarray(r['handR']) + [0.0, 0.05, 0.04], curlR=(40,)))
    c.key(10, ease='smooth', **g)  # drawn
    c.key(18, ease='smooth', **dict(g, hips=(0.0, -0.045, -0.04), hips_rot=(4, -16, 0), chest=(2, -10, 0), handR=(-0.62, 0.66, -0.04),
                                    morph_swell=(0.4,)))  # back
    _thrust(c, mod, sk, r, hit, 0.0, None)
    c.key(f, ease='smooth', **g)  # held for the next
    c.layer(alive(f, 1.2, 0.0, rate=1.2))
    _travel(c, m['motion']['window'], m['motion']['distance'], HOP(19, 28, 0.05))
    c.mark(hit0=h0, hit1=h1)
    return c


def moonbeast_pole_2(sk, mod):
    """The second thrust, from where the first left it: drawn back a little and driven in again, a hop carrying it."""
    m = MOVES['moonbeast_pole_2']
    hit, f = m['hit'], m['frames']
    h0, h1 = hit['window']
    b = mod.base(sk)
    c = Clip('moonbeast_pole_2', f, base=b)
    r = rest(b)
    g = _guard(r)
    c.key(0, **g)
    c.key(9, ease='smooth', **dict(g, hips=(0.0, -0.045, -0.03), hips_rot=(4, -12, 0), chest=(2, -8, 0), handR=(-0.62, 0.68, -0.02),
                                   morph_swell=(0.3,)))
    _thrust(c, mod, sk, r, hit, 0.0, None, last_turn=-6.0)
    c.key(f, ease='smooth', **g)
    c.layer(alive(f, 1.2, 0.0, rate=1.2))
    _travel(c, m['motion']['window'], m['motion']['distance'], HOP(11, 20, 0.05))
    c.mark(hit0=h0, hit1=h1)
    return c


def moonbeast_pole_3(sk, mod):
    """The heave: from the second thrust it sinks low, the pole drawn back along its flank and the trunk blown out (the tell); then it
    heaves its whole weight in behind the pole, driven low and long, the hind paws hopping it on; it stands over the shove, then draws
    itself up and puts the pole away into the paw."""
    m = MOVES['moonbeast_pole_3']
    hit, f = m['hit'], m['frames']
    h0, h1 = hit['window']
    b = mod.base(sk)
    c = Clip('moonbeast_pole_3', f, base=b)
    r = rest(b)
    g = _guard(r)
    hl = np.asarray(r['handL'])
    c.key(0, **g)
    low = dict(g, hips=(0.0, -0.07, -0.06), hips_rot=(2, -18, 0), spine=(2, -6, 0), chest=(2, -8, 0), head=(6, 14, 0),
               handR=(-0.64, 0.56, -0.12), handL=hl + [0.06, 0.12, 0.12], morph_swell=(0.8,), pole_at=(-0.2, 0.55, 2.1, 1.0), **_fan(-8.0))
    c.key(16, ease='smooth', **low)
    c.key(27, ease='smooth', **dict(low, hips=(0.0, -0.075, -0.07), hips_rot=(2, -20, 0)))  # sunk, gathered
    last = None
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = dict(g, hips=(0.0, -0.06, 0.08), hips_rot=(12, 6 + 6 * p, 0), spine=(6, 4, 0), chest=(6, 5, 0), head=(4, -6, 0),
                    handR=(-0.48, 0.66, 0.4), handR_rot=(-4, 0, 0), handL=hl + [0.0, 0.0, 0.12], curlL=(30,),
                    morph_swell=(0.8 - 0.6 * p,), pole_at=(*centre(hit, fr), 1.0), **_fan(14.0))
        keys = _bring(mod, sk, keys, 'poleTip', centre(hit, fr), most=0.22)
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
        last = keys
    c.key(h1 + 8, ease='out', **dict(last, hips_rot=(10, 14, 0), morph_swell=(0.0,), morph_shrink=(0.3,)))  # over the shove
    c.key(56, ease='smooth', **dict(g, morph_shrink=(0.2,)))
    c.key(64, ease='smooth', **dict(r, handR=np.asarray(r['handR']) + [0.0, 0.05, 0.05], curlR=(40,), morph_pole=(0.0,),
                                    pole_at=(-0.3, 0.3, 1.5, 1.0)))
    c.key(71, ease='smooth', **dict(r, curlR=(20,), pole_at=(-0.3, 0.3, 1.5, 0.0)))  # put away
    c.key(f, ease='smooth', **r)
    c.layer(alive(f, 1.3, 0.0, rate=1.3))
    _travel(c, m['motion']['window'], m['motion']['distance'], HOP(28, 41, 0.08))
    c.mark(hit0=h0, hit1=h1)
    return c


def moonbeast_javelin(sk, mod):
    """The javelin: the right paw reaches back over its shoulder and draws the javelin out (it comes out of the paw), raises it beside
    the head aimed high ahead, the trunk leant back and turned to its right, the left paw held out before it at what it means to hit,
    the breath taken (the tell); held; then it hops in and throws, the trunk turning through and pitching over, the javelin let go flat
    from the paw at the end of the reach; the arm carries on across and down, and it hops back to its place."""
    m = MOVES['moonbeast_javelin']
    f, at = m['frames'], m['volley']['frame']
    leave = np.array([0.0, GAME['aim'], GAME['radius'] + 0.3])  # where the simulation looses the bolt (systems/projectiles.ts launch)
    b = mod.base(sk)
    c = Clip('moonbeast_javelin', f, base=b)
    r = rest(b)
    hl = np.asarray(r['handL'])
    fl, fr_ = np.asarray(r['footL']), np.asarray(r['footR'])
    c.key(0, **r)
    reach = dict(r, hips_rot=(-2, -6, 0), chest=(-2, -6, 0), head=(-2, 6, 0), handR=(-0.78, 1.1, -0.16), handR_rot=(-40, 0, 0),
                 elbowR=(-0.9, 0.3, -0.3),
                 scapR=(0, -10, -8), curlR=(50,), morph_javelin=(1.0,), javelin_at=(-0.6, 1.4, -1.0, 0.0))
    c.key(4, ease='smooth', **dict(r, handR=np.array([-0.8, 0.85, 0.05]), handR_rot=(-20, 0, 0), elbowR=(-0.9, 0.2, -0.4)))  # out
    c.key(8, ease='smooth', **reach)
    raised = dict(r, hips=(0.0, -0.02, -0.05), hips_rot=(-6, -18, 2), spine=(-3, -8, 0), chest=(-3, -10, 0), head=(-4, 20, 0),
                  handR=(-0.62, 1.12, -0.02), handR_rot=(-30, 0, 0), elbowR=(-0.8, 0.4, 0.2), scapR=(0, -6, -12), curlR=(70,),
                  handL=hl + [-0.06, 0.26, 0.24],
                  handL_rot=(-30, 0, 0), curlL=(-10,), morph_javelin=(0.0,), javelin_at=(-0.3, 1.7, 2.4, 1.0), morph_swell=(0.6,),
                  **_fan(-8.0))
    c.key(16, ease='smooth', **dict(raised, morph_swell=(0.2,)))
    c.key(30, ease='smooth', **raised)
    c.key(43, ease='smooth', **dict(raised, hips=(0.0, -0.035, -0.07), hips_rot=(-7, -22, 2), chest=(-3, -13, 0)))  # held, gathered
    throw = dict(r, hips=(0.0, -0.04, 0.3), hips_rot=(6, 20, -4), spine=(3, 14, 0), chest=(3, 16, 0), head=(-14, -40, 0),
                 handR=(-0.04, 0.88, 1.16), handR_rot=(0, 0, 0), elbowR=(-0.5, -0.7, -0.3), scapR=(0, 30, 0), curlR=(60,), handL=hl + [0.04, 0.0, -0.08],
                 handL_rot=(10, 0, 0), curlL=(20,), morph_javelin=(0.0,), javelin_at=(0.9, 0.94, 4.0, 1.0), morph_swell=(0.0,),
                 morph_shrink=(0.4,), footL=fl + [0.0, 0.0, 0.3], footR=fr_ + [0.0, 0.0, 0.3], **_fan(12.0))
    throw = _bring(mod, sk, throw, 'pawR', leave, most=0.16, rise=0.4)
    mid = {k: (np.asarray(raised[k], float) + np.asarray(throw[k], float)) / 2 for k in throw}
    mid.update(footL=fl + [0.0, 0.07, 0.15], footR=fr_ + [0.0, 0.07, 0.15], hips_rot=(2, -2, 0), handR=np.array([-0.52, 1.0, 0.45]),
               javelin_at=np.array([-0.3, 0.2, 2.5, 1.0]))  # (aimed down through the swing: its tail rides over the shoulder)
    c.key(48, ease='in', **mid)
    c.key(at - 1, ease='linear', **dict(throw, morph_javelin=(0.0,)))
    c.key(at, ease='linear', **dict(throw, morph_javelin=(1.0,)))  # let go: the shot is the game's
    follow = dict(throw, hips_rot=(18, 12, -6), spine=(8, 16, 0), chest=(8, 22, 0), head=(-2, -24, 0), handR=(0.12, 0.6, 0.86), handR_rot=(20, 0, 0),
                  curlR=(10,), morph_javelin=(1.0,))
    c.key(at + 9, ease='out', **follow)
    c.key(66, ease='smooth', **dict(r, hips=(0.0, -0.03, 0.3), hips_rot=(6, 6, 0), footL=fl + [0.0, 0.0, 0.3],
                                    footR=fr_ + [0.0, 0.0, 0.3], morph_javelin=(1.0,), javelin_at=(0.9, 0.94, 4.0, 1.0)))
    c.key(71, ease='smooth', **dict(r, hips=(0.0, 0.02, 0.15), footL=fl + [0.0, 0.07, 0.15], footR=fr_ + [0.0, 0.07, 0.15]))
    c.key(76, ease='smooth', **dict(r, hips=(0.0, -0.03, 0.0), hips_rot=(3, 0, 0)))  # hopped back
    c.key(f, ease='smooth', **r)
    c.layer(alive(f, 1.2, 0.0, rate=1.2))
    for limb in ('footL', 'footR'):
        c.plant(limb, 0, 44)
        c.plant(limb, at, 66)
        c.plant(limb, 77, f)
    c.mark(loose=at)
    return c


def moonbeast_flute(sk, mod):
    """The flute: the left paw draws it out and both paws bring it up across the face, the shoulders drawn in and the head held up over
    it (a bowed head would sit its jowls on the paws), the feelers let down onto the pipe; it fills its trunk (the tell); then plays,
    the breath let slowly out of the swollen trunk, the paws' fingers working on the pipe and the head swaying with the playing; it
    lowers the flute and puts it away."""
    m = MOVES['moonbeast_flute']
    f = m['frames']
    b = mod.base(sk)
    c = Clip('moonbeast_flute', f, base=b)
    r = rest(b)
    c.key(0, **r)
    c.key(6, ease='smooth', **dict(r, handL=np.asarray(r['handL']) + [0.0, 0.06, 0.05], curlL=(40,)))
    up = dict(r, hips=(0.0, -0.01, 0.0), hips_rot=(1, 0, 0), spine=(1, 0, 0), chest=(2, 0, 0), head=(-4, 0, 0),
              scapL=(0, -34, 0), scapR=(0, 34, 0), handL=(0.2, 0.78, 0.5), handR=(-0.2, 0.78, 0.5), handL_rot=(-10, 0, 0),
              handR_rot=(-10, 0, 0), curlL=(60,), curlR=(60,), morph_flute=(0.0,), flute_at=(0.0, 0.0, 0.0, 1.0), **_fan(8.0, 24.0))
    c.key(16, ease='smooth', **dict(up, head=(-8, 0, 0), handL=(0.32, 0.7, 0.4), handR=(-0.32, 0.7, 0.4), morph_flute=(0.0,)))
    c.key(28, ease='smooth', **up)
    c.key(43, ease='smooth', **dict(up, morph_swell=(0.85,), hips_rot=(-1, 0, 0), head=(-8, 0, 0)))  # filled, the head lifted
    c.key(80, ease='linear', **dict(up, morph_swell=(0.05,), morph_shrink=(0.3,), head=(2, 0, 0)))  # the breath let out, playing
    c.key(88, ease='smooth', **dict(up, head=(-6, 0, 0), handL=(0.32, 0.68, 0.4), handR=(-0.32, 0.68, 0.4), morph_shrink=(0.1,)))
    c.key(96, ease='smooth', **dict(r, handL=np.asarray(r['handL']) + [0.0, 0.06, 0.05], curlL=(40,), morph_flute=(1.0,),
                                    flute_at=(0.0, 0.0, 0.0, 0.0)))  # put away
    c.key(f, ease='smooth', **r)

    def play(fr, ch):
        """The playing between the tell and the lowering: the fingers working, the head and the trunk swaying."""
        e = _smooth((fr - 44) / 6) * _smooth((84 - fr) / 6)
        u = fr / 60.0
        ch.add('curlL', (e * 14.0 * sin(tau * 3.1 * u),))
        ch.add('curlR', (e * 14.0 * sin(tau * 2.7 * u + 1.0),))
        ch.add('head', e * np.array([2.0 * sin(tau * 0.9 * u), 5.0 * sin(tau * 0.45 * u), 2.0 * sin(tau * 0.45 * u + 0.5)]))
        ch.add('hips_rot', e * np.array([0.0, 1.5 * sin(tau * 0.45 * u + 0.4), 1.5 * sin(tau * 0.45 * u + 0.2)]))
    c.layer(play)
    c.layer(alive(f, 0.8, 0.0, rate=0.9))
    c.plant('footL', 0, f)
    c.plant('footR', 0, f)
    return c


def made():
    return (moonbeast_cuff, moonbeast_feelers, moonbeast_swell, moonbeast_pole, moonbeast_pole_2, moonbeast_pole_3, moonbeast_javelin,
            moonbeast_flute)
