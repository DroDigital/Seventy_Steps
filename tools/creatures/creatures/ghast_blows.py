"""
The ghast's blows (docs/creature_models/ghast.md; data/foeMovesLesser.ts), each on its move's frames, what strikes held inside the
game's hit sphere on every frame the simulation opens it (check.py). The tale gives the ways of it: they nip and tear "with their
muzzles", maul "with their hard pointed hooves", "leap on long hind legs like kangaroos", and cough in "guttural" voices; the sheet the
rest: the nip (the head drawn back, a hop and a snap), the hooves (up on the toes with the forelegs high, then both forehooves stamped
down onto you), the leap (deep in the knees, then a long flat flight, muzzle first), the maul (a tear from its right across to its left,
then back, then a hop that lands both hind hooves on you), the cough (the throat swelling, then a fit of guttural coughs, the head
thrust at you on each) and the fling (it turns its rump in two hops, scrapes with the right hind hoof and kicks a splinter back at you).
All of it invented to fit (the sheet lists it). Each hand is keyed as the chest carries it (ghast_clips.carry); the hind legs by the
ball of each hoof and the lift of its heel (ghast_clips.hooves).
"""

from __future__ import annotations

from math import exp, pi, sin

import numpy as np

from biped_blow import centre, point
from keykit import Clip
from rig import euler, qinv, qrot

from ghast_clips import BALL, GAME, carried, chest_of, rest, toe

MOVES = GAME['moves']


def _short(hit, fr, back, y=None):
    """The game's hit sphere's middle on frame `fr`, brought `back` metres toward it across the ground (at height `y`, if given)."""
    at = centre(hit, fr)
    at = at - at * [1.0, 0.0, 1.0] * (back / max(np.linalg.norm(at * [1.0, 0.0, 1.0]), 1e-6))
    if y is not None:
        at[1] = y
    return at


def _bring(mod, sk, keys, anchor, target, most=0.25, rounds=5, rise=0.7):
    """`keys` with the hips carried (up to `most` metres from where the keys had them) so that `anchor` comes to `target`: across the
    ground, and up or down only `rise` of the way (the legs under it keep their reach)."""
    out = dict(keys)
    start = np.asarray(out.get('hips', (0.0, 0.0, 0.0)), float)
    for _ in range(rounds):
        miss = (np.asarray(target, float) - point(mod, sk, out, anchor)) * [1.0, rise, 1.0]
        if np.linalg.norm(miss) < 0.006:
            break
        go = np.asarray(out['hips'], float) + miss - start
        n = float(np.linalg.norm(go))
        out['hips'] = start + go * min(1.0, most / max(n, 1e-6))
    return out


def _aim(mod, sk, keys, s, anchor, target, rounds=5):
    """`keys` with the `s` hand moved (as the chest carries it) so that its `anchor` comes to `target` in the model."""
    out = dict(keys)
    q, _ = chest_of(mod, sk, out)
    for _ in range(rounds):
        miss = np.asarray(target, float) - point(mod, sk, carried(mod, sk, out), anchor)
        if np.linalg.norm(miss) < 0.005:
            break
        out['hand' + s] = np.asarray(out['hand' + s], float) + qrot(qinv(q), miss)
    return out


def _smooth(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def _hop(c, window, distance, lift, land, height, push=45.0, trail=0.0, ahead=0.0, since=0, until=None):
    """Both hind hooves in one hop while the simulation carries the body `distance` metres over `window`: they stand where they stood,
    the heels rising through the last frames of the push, until `lift`; are swung forward through the air (trailing `trail` behind
    first), the toes hanging, and land flat at `land` where the rest of the carry brings them home under the body (`ahead` further on);
    held planted after. Added to what the clip keys of `ball<side>` and `heel<side>`."""
    w0, w1 = window
    P = lambda f: distance * min(1.0, max(0.0, (f - w0) / max(1, w1 - w0)))  # noqa: E731

    def layer(f, ch):
        if f <= lift:
            off, up, heel = -P(f), 0.0, push * _smooth((f - (lift - 5)) / 5.0)
        elif f >= land:
            off, up, heel = P(w1) - P(f) + ahead, 0.0, 0.0
        else:
            t = (f - lift) / (land - lift)
            off = -P(lift) + (P(w1) - P(land) + ahead + P(lift)) * _smooth(t) - trail * sin(pi * t) * (1 - t)
            up, heel = height * sin(pi * t) ** 1.2, push * (1 - t) ** 2 + 22.0 * sin(pi * t) * t
        for s in 'LR':
            ch.add('ball' + s, (0.0, up, off))
            ch.add('heel' + s, (heel,))
    c.layer(layer)
    until = c.frames if until is None else until
    if min(lift, w0) > since + 1:
        c.plant('footL', since, min(lift, w0))
        c.plant('footR', since, min(lift, w0))
    if max(land, w1) + 1 < until:
        c.plant('footL', max(land, w1) + 1, until)
        c.plant('footR', max(land, w1) + 1, until)


def _hands(r, d, turn=(0.0, 0.0, 0.0)):
    """Both forehooves moved `d` from where the chest carries them at rest (the right's mirrored), each turned `turn`."""
    d = np.asarray(d, float)
    return {'handL': r['handL'] + d, 'handR': r['handR'] + d * [-1.0, 1.0, 1.0], 'handL_rot': np.asarray(turn, float),
            'handR_rot': np.asarray(turn, float) * [1.0, -1.0, -1.0]}


def ghast_nip(sk, mod):
    """The nip: the head drawn back and the jaw parting (the tell), down into the knees; a short hop and the head thrown forward and
    down at you, the jaw snapped shut on the last frame; the head jerked back with what it has, and it rises again."""
    m, hit = MOVES['ghast_nip'], MOVES['ghast_nip']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    w0, w1 = m['motion']['window']
    c = Clip('ghast_nip', f, base=mod.base(sk))
    r = rest(mod.base(sk))
    c.key(0, **r)
    tell = dict(r, hips=(0.0, -0.03, -0.03), hips_rot=(-5, 0, 0), spine=(-2, 0, 0), chest=(-3, 0, 0), neck=(-8, 0, 0), head=(-10, 0, 0),
                jaw=(12, 0, 0), throat=(8, 0, 0), **_hands(r, (0.0, 0.03, -0.03), (-10, 0, 0)))
    c.key(8, ease='smooth', **tell)
    c.key(w0 - 1, **dict(tell, hips=(0.0, -0.05, -0.035), jaw=(18, 0, 0), head=(-12, 0, 0)))  # gathered
    last = None
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        yaw = -(hit['arc'][0] + (hit['arc'][1] - hit['arc'][0]) * p)  # (turned after the sphere's arc: its right is -x)
        keys = dict(r, hips=(0.0, -0.03, 0.12), hips_rot=(32, 0.5 * yaw, 0), spine=(10, 0.2 * yaw, 0), chest=(10, 0.2 * yaw, 0), neck=(-6, 0, 0),
                    head=(-6, 0.1 * yaw, 0), jaw=(34 * (1 - p) ** 1.5, 0, 0), throat=(4, 0, 0), **_hands(r, (0.0, -0.05, 0.07), (25, 0, 0)))
        keys = _bring(mod, sk, keys, 'mouth', _short(hit, fr, 0.34, y=0.74), most=0.3)
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
        last = keys
    c.key(h1 + 4, ease='out', **dict(last, hips=np.asarray(last['hips']) * [1.0, 0.6, 0.7], hips_rot=(18, 0, 0), neck=(-14, 0, 0),
                                     head=(-16, 0, 0), jaw=(0, 0, 0), **_hands(r, (0.0, -0.02, 0.05), (15, 0, 0))))  # jerked back
    c.key(h1 + 12, **dict(r, hips=(0.0, -0.025, 0.02), hips_rot=(4, 0, 0), neck=(4, 0, 0), head=(6, 0, 0), jaw=(4, 0, 0),
                          **_hands(r, (0.0, -0.015, 0.0), (8, 0, 0))))  # settling past rest
    c.key(f, ease='smooth', **r)
    _hop(c, (w0, w1), m['motion']['distance'], w0, h0 + 1, 0.06, ahead=0.14, until=h1 + 8)
    _hop(c, (h1 + 9, h1 + 15), 0.0, h1 + 9, h1 + 15, 0.035, push=25.0, ahead=-0.14, since=h1 + 8)  # a little hop back under itself
    c.mark(hit0=h0, hit1=h1)
    return c


def ghast_hooves(sk, mod):
    """The hooves: it gathers and rears up onto its toes, the forelegs lifted high and bent, the head bowed to look down at you and the
    jaw open (the tell); a breath held at the top; then it pitches forward in a hop and stamps both forehooves down onto you, presses,
    and comes up off them again."""
    m, hit = MOVES['ghast_hooves'], MOVES['ghast_hooves']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    w0, w1 = m['motion']['window']
    c = Clip('ghast_hooves', f, base=mod.base(sk))
    r = rest(mod.base(sk))
    up_hands = dict(handL=(0.15, 0.92, 0.15), handR=(-0.15, 0.92, 0.15), handL_rot=(25, 0, 0), handR_rot=(25, 0, 0), elbowL=(0.7, -0.6, -0.3),
                    elbowR=(-0.7, -0.6, -0.3))  # (lifted high before the shoulders, wide of the face)
    c.key(0, **r)
    c.key(7, **dict(r, hips=(0.0, -0.035, -0.01), hips_rot=(5, 0, 0), chest=(3, 0, 0), neck=(4, 0, 0), head=(6, 0, 0),
                    **_hands(r, (0.0, -0.02, 0.01), (6, 0, 0))))  # gathered
    reared = dict(r, hips=(0.0, 0.06, -0.04), hips_rot=(-12, 0, 0), spine=(-4, 0, 0), chest=(-4, 0, 0), neck=(10, 0, 0), head=(12, 0, 0),
                  jaw=(14, 0, 0), throat=(10, 0, 0), heelL=(28,), heelR=(28,), **up_hands)
    c.key(18, **reared)
    c.key(26, ease='smooth', **dict(reared, hips=(0.0, 0.07, -0.05), hips_rot=(-15, 0, 0), jaw=(18, 0, 0), heelL=(30,), heelR=(30,),
                                     handL=(0.155, 0.94, 0.14), handR=(-0.155, 0.94, 0.14)))  # held at the top
    c.key(w0 + 1, ease='in', **dict(r, hips=(0.0, 0.03, 0.05), hips_rot=(12, 0, 0), spine=(4, 0, 0), chest=(4, 0, 0), neck=(-2, 0, 0),
                                    head=(0, 0, 0), jaw=(20, 0, 0), **up_hands))  # pitching forward
    last = None
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = dict(r, hips=(0.0, -0.06, 0.15), hips_rot=(34 + 4 * p, 0, 0), spine=(10, 0, 0), chest=(10, 0, 0), neck=(-16, 0, 0),
                    head=(-12, 0, 0), jaw=(16, 0, 0), throat=(6, 0, 0), handL_rot=(20, 0, 0), handR_rot=(20, 0, 0), elbowL=(0.5, 0.2, -0.8),
                    elbowR=(-0.5, 0.2, -0.8), **{k: r[k] for k in ('handL', 'handR')})
        for s, x in (('L', 0.1), ('R', -0.1)):
            keys = _aim(mod, sk, keys, s, 'claw' + s, (x, 0.5 - 0.1 * p, 0.6))
        c.key(fr, ease='smooth' if fr == h0 else 'linear', **keys)
        last = keys
    c.key(h1 + 6, ease='out', **dict(last, hips=np.asarray(last['hips']) + [0.0, 0.02, 0.0], hips_rot=(32, 0, 0), jaw=(8, 0, 0)))  # pressed
    c.key(h1 + 16, **dict(r, hips=(0.0, -0.02, 0.06), hips_rot=(12, 0, 0), chest=(4, 0, 0), neck=(-4, 0, 0), head=(-2, 0, 0), jaw=(4, 0, 0),
                          **_hands(r, (0.0, -0.03, 0.06), (14, 0, 0))))  # coming up off them
    c.key(h1 + 24, **dict(r, hips=(0.0, -0.01, 0.0), hips_rot=(-2, 0, 0), head=(4, 0, 0), **_hands(r, (0.0, 0.01, -0.01), (-4, 0, 0))))
    c.key(f, ease='smooth', **r)
    _hop(c, (w0, w1), m['motion']['distance'], w0 + 1, h0 + 2, 0.06, push=20.0)
    c.mark(hit0=h0, hit1=h1)
    return c


def ghast_leap(sk, mod):
    """The leap: deep down into the knees, the face low and forward and the forelegs drawn in (the tell, held); then off the long hind
    legs in one push, the body flat out over the ground, the muzzle first and the jaw wide, the hind legs trailing and swung under it to
    land; it lands deep in the knees, the head thrown up, and rises."""
    m, hit = MOVES['ghast_leap'], MOVES['ghast_leap']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    w0, w1 = m['motion']['window']
    c = Clip('ghast_leap', f, base=mod.base(sk))
    r = rest(mod.base(sk))
    c.key(0, **r)
    crouch = dict(r, hips=(0.0, -0.09, -0.04), hips_rot=(22, 0, 0), spine=(6, 0, 0), chest=(4, 0, 0), neck=(-16, 0, 0), head=(-12, 0, 0),
                  jaw=(6, 0, 0), throat=(6, 0, 0), **_hands(r, (0.0, 0.04, -0.05), (20, 0, 0)))
    c.key(12, **crouch)
    c.key(w0 - 2, ease='smooth', **dict(crouch, hips=(0.0, -0.11, -0.05), hips_rot=(26, 0, 0), jaw=(12, 0, 0)))  # wound down
    c.key(w0 + 3, ease='out', **dict(r, hips=(0.0, 0.1, 0.1), hips_rot=(55, 0, 0), spine=(5, 0, 0), chest=(5, 0, 0), neck=(-25, 0, 0),
                                     head=(-20, 0, 0), jaw=(30, 0, 0), **_hands(r, (0.0, 0.05, -0.06), (40, 0, 0))))  # off
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = dict(r, hips=(0.0, 0.12 - 0.05 * p, 0.12), hips_rot=(60 - 8 * p, 0, 0), spine=(6, 0, 0), chest=(6, 0, 0), neck=(-28, 0, 0),
                    head=(-22 + 6 * p, 0, 0), jaw=(32 * (1 - p) ** 1.2, 0, 0), **_hands(r, (0.0, -0.02, 0.08), (10, 0, 0)))
        keys = _bring(mod, sk, keys, 'mouth', _short(hit, fr, 0.38, y=0.66), most=0.3, rise=0.8)
        c.key(fr, ease='linear', **keys)
    land = dict(r, hips=(0.0, -0.1, 0.02), hips_rot=(20, 0, 0), chest=(6, 0, 0), neck=(-6, 0, 0), head=(4, 0, 0), jaw=(4, 0, 0),
                **_hands(r, (0.0, -0.05, 0.03), (20, 0, 0)))
    c.key(w1 + 4, ease='in', **land)  # down deep into the knees
    c.key(w1 + 14, **dict(r, hips=(0.0, -0.03, 0.0), hips_rot=(6, 0, 0), neck=(2, 0, 0), head=(-6, 0, 0), **_hands(r, (0.0, 0.01, 0.0), (-4, 0, 0))))
    c.key(w1 + 24, **dict(r, hips=(0.0, 0.005, 0.0), head=(2, 0, 0)))
    c.key(f, ease='smooth', **r)
    _hop(c, (w0, w1), m['motion']['distance'], w0, w1 + 1, 0.2, push=60.0, trail=0.35)
    c.mark(hit0=h0, hit1=h1)
    return c


def _maul_end(r, side):
    """Where a tear leaves it: still tipped forward, turned after the jaws to its `side`, the jaw shut on what it has."""
    m = 1.0 if side == 'L' else -1.0
    return dict(r, hips=(0.0, -0.035, 0.06), hips_rot=(22, 16 * m, 0), spine=(6, 6 * m, 0), chest=(6, 6 * m, 0), neck=(-6, 8 * m, 0),
                head=(-6, 8 * m, 6 * m), jaw=(4, 0, 0), throat=(4, 0, 0), **_hands(r, (0.0, -0.03, 0.04), (14, 0, 0)))


def _tear(mod, sk, r, hit, fr, jaw0):
    """One frame of a tear: the jaws carried round the game's arc a little short of the sphere's middle, the trunk turned after them."""
    h0, h1 = hit['window']
    p = (fr - h0) / max(1, h1 - h0)
    arc = hit['arc'][0] + (hit['arc'][1] - hit['arc'][0]) * p
    yaw = -arc  # (the arc is to its right, its yaw to its left)
    keys = dict(r, hips=(0.0, -0.03, 0.1), hips_rot=(30, 0.45 * yaw, 0), spine=(8, 0.15 * yaw, 0), chest=(8, 0.15 * yaw, 0),
                neck=(-8, 0.15 * yaw, 0), head=(-8, 0.1 * yaw, 0.1 * yaw), jaw=(jaw0 * (1 - 0.7 * p), 0, 0), throat=(6, 0, 0),
                **_hands(r, (0.0, -0.04, 0.06), (18, 0, 0)))
    return _bring(mod, sk, keys, 'muzzle', _short(hit, fr, 0.5, y=hit['height'] + 0.05), most=0.35)


def ghast_maul(sk, mod):
    """The maul, first: coiled to its right, the head low and the jaw opening (the tell); a hop in, and the muzzle torn across before
    it from its right to its left, the trunk turning after it."""
    m, hit = MOVES['ghast_maul'], MOVES['ghast_maul']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    w0, w1 = m['motion']['window']
    c = Clip('ghast_maul', f, base=mod.base(sk))
    r = rest(mod.base(sk))
    c.key(0, **r)
    cock = dict(r, hips=(0.0, -0.03, -0.02), hips_rot=(6, -14, 0), spine=(2, -6, 0), chest=(2, -8, 2), neck=(-4, -10, 0), head=(-6, -14, -8),
                jaw=(16, 0, 0), throat=(8, 0, 0), **_hands(r, (0.0, 0.04, 0.0), (6, 0, 0)))
    c.key(10, **cock)
    c.key(w0, **dict(cock, hips=(0.0, -0.045, -0.02), hips_rot=(10, -20, 0), head=(-4, -20, -10), jaw=(24, 0, 0)))
    for fr in range(h0, h1 + 1):
        c.key(fr, ease='in' if fr == h0 else 'linear', **_tear(mod, sk, r, hit, fr, 30.0))
    c.key(f, ease='out', **_maul_end(r, 'L'))
    _hop(c, (w0, w1), m['motion']['distance'], w0 + 1, h0 + 1, 0.05)
    c.mark(hit0=h0, hit1=h1)
    return c


def ghast_maul_2(sk, mod):
    """The maul, second: from the first, the head drawn on round to its left and the jaw opened again, a hop in, and the muzzle torn
    back across from its left to its right."""
    m, hit = MOVES['ghast_maul_2'], MOVES['ghast_maul_2']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    w0, w1 = m['motion']['window']
    c = Clip('ghast_maul_2', f, base=mod.base(sk))
    r = rest(mod.base(sk))
    start = _maul_end(r, 'L')
    c.key(0, **start)
    c.key(w0, **dict(start, hips_rot=(20, 24, 0), neck=(-6, 12, 0), head=(-6, 14, 10), jaw=(24, 0, 0)))  # drawn round, the jaw open
    for fr in range(h0, h1 + 1):
        c.key(fr, ease='in' if fr == h0 else 'linear', **_tear(mod, sk, r, hit, fr, 30.0))
    c.key(f, ease='out', **_maul_end(r, 'R'))
    _hop(c, (w0, w1), m['motion']['distance'], w0 + 1, h0 + 1, 0.05)
    c.mark(hit0=h0, hit1=h1)
    return c


def ghast_maul_3(sk, mod):
    """The maul, last: it lets go and comes square, sinks deep into the knees, and hops at you, the body leaning back in the air and
    both hind legs swung up before it, the hard hooves driven down onto you; it springs back off them, lands under itself and rises."""
    m, hit = MOVES['ghast_maul_3'], MOVES['ghast_maul_3']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    w0, w1 = m['motion']['window']
    c = Clip('ghast_maul_3', f, base=mod.base(sk))
    r = rest(mod.base(sk))
    c.key(0, **_maul_end(r, 'R'))
    c.key(10, **dict(r, hips=(0.0, -0.02, -0.02), hips_rot=(-4, 0, 0), neck=(2, 0, 0), head=(-2, 0, 0), jaw=(8, 0, 0),
                     **_hands(r, (0.0, 0.02, -0.01), (0, 0, 0))))  # square again
    gather = dict(r, hips=(0.0, -0.1, -0.05), hips_rot=(18, 0, 0), spine=(4, 0, 0), chest=(4, 0, 0), neck=(-12, 0, 0), head=(-8, 0, 0),
                  jaw=(10, 0, 0), throat=(6, 0, 0), **_hands(r, (0.0, 0.04, -0.04), (20, 0, 0)))
    c.key(22, **gather)
    c.key(w0 - 2, ease='smooth', **dict(gather, hips=(0.0, -0.11, -0.05), heelL=(30,), heelR=(30,)))
    c.key(w0, ease='out', **dict(gather, hips=(0.0, 0.0, 0.0), hips_rot=(8, 0, 0), heelL=(55,), heelR=(55,)))  # the push
    air = dict(r, hips=(0.0, 0.16, 0.12), hips_rot=(-22, 0, 0), spine=(-6, 0, 0), chest=(-4, 0, 0), neck=(18, 0, 0), head=(12, 0, 0),
               jaw=(18, 0, 0), throat=(6, 0, 0), ballL=(0.0, 0.3, 0.2), ballR=(0.0, 0.3, 0.2), heelL=(20,), heelR=(20,),
               **_hands(r, (0.03, 0.08, -0.02), (-10, 0, 0)))
    c.key(w0 + 3, ease='out', **air)  # up, leaning back, the hind legs drawn up before it
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        c.key(fr, ease='smooth' if fr == h0 else 'linear', **dict(
            air, hips=(0.0, 0.06 - 0.03 * p, 0.2), hips_rot=(-20 + 4 * p, 0, 0), neck=(16, 0, 0), head=(12, 0, 0), jaw=(14, 0, 0),
            ballL=(-0.01, 0.28 - 0.12 * p, 0.62 - 0.04 * p), ballR=(0.01, 0.28 - 0.12 * p, 0.62 - 0.04 * p), heelL=(-60 + 20 * p,),
            heelR=(-60 + 20 * p,)))
    off = dict(r, hips=(0.0, 0.04, 0.08), hips_rot=(-6, 0, 0), neck=(6, 0, 0), head=(4, 0, 0), jaw=(6, 0, 0), ballL=(0.0, 0.08, 0.12),
               ballR=(0.0, 0.08, 0.12), heelL=(20,), heelR=(20,), **_hands(r, (0.02, 0.05, 0.0), (-6, 0, 0)))
    c.key(h1 + 4, ease='out', **off)  # sprung back off them
    land = dict(r, hips=(0.0, -0.09, 0.02), hips_rot=(16, 0, 0), chest=(4, 0, 0), neck=(-6, 0, 0), head=(2, 0, 0), jaw=(4, 0, 0),
                **_hands(r, (0.0, -0.05, 0.03), (18, 0, 0)))
    c.key(h1 + 9, ease='in', **land)  # down under itself, deep in the knees
    c.key(h1 + 20, **dict(r, hips=(0.0, -0.025, 0.0), hips_rot=(4, 0, 0), head=(-4, 0, 0), **_hands(r, (0.0, 0.01, 0.0), (-4, 0, 0))))
    c.key(h1 + 30, **dict(r, hips=(0.0, 0.004, 0.0), head=(2, 0, 0)))
    c.key(f, ease='smooth', **r)
    c.plant('footL', 0, w0 - 3)
    c.plant('footR', 0, w0 - 3)
    c.plant('footL', h1 + 10, f)
    c.plant('footR', h1 + 10, f)
    c.mark(hit0=h0, hit1=h1)
    return c


def _cough(t):
    """One cough's jerk, `t` frames after it starts: a sharp attack, a slower letting go (0..1)."""
    if t < 0:
        return 0.0
    return t / 1.5 if t < 1.5 else exp(-(t - 1.5) / 2.2)


def ghast_cough(sk, mod):
    """The cough: it draws itself up, the breath drawn in and the throat swelling, the head tipped back (the tell); then a fit of
    guttural coughs, each thrusting the head and the open jaw at you, the throat pumping and the chest jerked forward, the forelegs
    bobbing; it shakes its head after and settles."""
    m = MOVES['ghast_cough']
    s0, s1 = m['sanity']['window']
    f = m['frames']
    c = Clip('ghast_cough', f, base=mod.base(sk))
    r = rest(mod.base(sk))
    c.key(0, **r)
    draw = dict(r, hips=(0.0, 0.015, -0.01), hips_rot=(-4, 0, 0), spine=(-3, 0, 0), chest=(-5, 0, 0), neck=(-6, 0, 0), head=(-14, 0, 0),
                jaw=(6, 0, 0), throat=(14, 0, 0), **_hands(r, (-0.01, 0.05, -0.03), (24, 0, 0)))
    c.key(s0 - 14, **draw)
    c.key(s0 - 2, **dict(draw, head=(-18, 0, 0), throat=(18, 0, 0), jaw=(10, 0, 0)))  # held: the tell
    fit = dict(draw, hips=(0.0, -0.01, 0.0), hips_rot=(4, 0, 0), chest=(2, 0, 0), neck=(0, 0, 0), head=(-4, 0, 0), jaw=(8, 0, 0), throat=(8, 0, 0))
    c.key(s0 + 4, **fit)
    c.key(s1 - 4, ease='linear', **fit)
    c.key(s1 + 8, **dict(r, hips=(0.0, -0.02, 0.0), chest=(3, 0, 0), neck=(4, 6, 0), head=(6, 14, 8), jaw=(6, 0, 0),
                         **_hands(r, (0.0, -0.01, 0.01), (8, 0, 0))))  # it shakes its head
    c.key(s1 + 15, **dict(r, neck=(2, -4, 0), head=(2, -10, -6), jaw=(3, 0, 0)))
    c.key(s1 + 22, **dict(r, head=(1, 3, 1)))
    c.key(f, ease='smooth', **r)
    coughs = [s0 + 9 * k for k in range(5)]

    def fit_layer(fr, ch):
        k = sum(_cough(fr - at) * (0.8 if i % 2 else 1.0) for i, at in enumerate(coughs))
        lag = sum(_cough(fr - at - 1.5) * (0.8 if i % 2 else 1.0) for i, at in enumerate(coughs))
        ch.add('hips', (0.0, -0.015 * lag, 0.0))
        ch.add('hips_rot', (3.0 * k, 0.0, 0.0))
        ch.add('chest', (8.0 * k, 0.0, 0.0))
        ch.add('neck', (6.0 * k, 0.0, 0.0))
        ch.add('head', (10.0 * k - 4.0 * lag, 0.0, 0.0))  # thrust at you, then snapped back up
        ch.add('jaw', (26.0 * k, 0.0, 0.0))
        ch.add('throat', (-14.0 * k + 6.0 * lag, 0.0, 0.0))
        for s in 'LR':
            ch.add('hand' + s, (0.0, -0.03 * lag, 0.01 * lag))
    c.layer(fit_layer)
    c.plant('footL', 0, f)
    c.plant('footR', 0, f)
    c.mark(cry=s0)
    return c


def ghast_fling(sk, mod):
    """The fling: it turns its rump on you in two hops, looking back over its right shoulder; the right hind hoof scrapes the ground
    twice, is drawn up under the belly, and kicks back, a splinter flying off it at you (frame of the volley); the leg comes down, and two
    hops turn it to face you again."""
    m = MOVES['ghast_fling']
    f, fly = m['frames'], m['volley']['frame']
    c = Clip('ghast_fling', f, base=mod.base(sk))
    r = rest(mod.base(sk))
    hops = [(8, 16, 0.0, 95.0), (19, 27, 95.0, 180.0), (57, 65, 180.0, 90.0), (68, 76, 90.0, 0.0)]  # (lift, land, yaw from, yaw to)

    def yaw_at(fr):
        for lift, land, a, b in hops:
            if fr <= lift:
                return a
            if fr < land:
                return a + (b - a) * _smooth((fr - lift) / (land - lift))
        return hops[-1][3]

    c.key(0, **r)
    c.key(5, **dict(r, hips=(0.0, -0.035, 0.0), hips_rot=(4, 6, 0), neck=(0, 10, 0), head=(-4, 14, 4), jaw=(6, 0, 0)))  # looking round
    c.key(17, **dict(r, hips=(0.0, -0.03, 0.0), hips_rot=(4, 6, 0), neck=(0, 6, 0), head=(-2, 8, 0)))
    turned = dict(r, hips=(0.0, -0.03, -0.02), hips_rot=(18, 0, 0), spine=(4, 0, 0), chest=(4, -8, 0), neck=(-6, -36, 0),
                  head=(-6, -38, -10), jaw=(10, 0, 0), throat=(6, 0, 0), **_hands(r, (0.0, 0.04, -0.03), (-6, 0, 0)))  # looking back at you
    turned['handR'] = turned['handR'] + [-0.03, 0.02, 0.0]  # (the right foreleg held up and out of the way of the right hind's knee)
    c.key(30, **turned)
    c.key(40, **dict(turned, hips=(0.0, -0.05, 0.0), hips_rot=(30, 0, 0), jaw=(16, 0, 0)))
    kick = dict(turned, hips=(0.0, -0.03, 0.03), hips_rot=(38, 0, 0), spine=(6, 0, 0), chest=(6, -8, 0), neck=(-16, -34, 0),
                head=(-10, -36, -12), jaw=(22, 0, 0), **_hands(r, (0.0, 0.02, -0.01), (6, 0, 0)))
    kick['handR'] = kick['handR'] + [-0.03, 0.02, 0.0]
    c.key(fly, ease='out', **kick)
    c.key(fly + 10, **dict(turned, hips_rot=(14, 0, 0), jaw=(6, 0, 0)))
    c.key(52, **dict(turned, hips_rot=(8, 0, 0), neck=(-4, -20, 0), head=(-4, -24, -6)))
    c.key(66, **dict(r, hips=(0.0, -0.03, 0.0), hips_rot=(4, -6, 0), neck=(0, -8, 0), head=(-2, -10, -2)))
    c.key(77, **dict(r, hips=(0.0, -0.03, 0.0), hips_rot=(3, 0, 0), head=(2, 0, 0)))
    c.key(f, ease='smooth', **r)
    scrape = [(28, 0.0, 0.0, 0.0), (30, 0.04, 0.12, 25.0), (33, 0.0, -0.14, 30.0), (35, 0.04, 0.1, 25.0), (38, 0.0, -0.14, 30.0),
              (41, 0.15, 0.06, 40.0), (fly, 0.3, -0.56, 100.0), (fly + 2, 0.3, -0.58, 100.0), (fly + 6, 0.12, -0.2, 40.0),
              (54, 0.0, 0.0, 0.0)]  # the right hind alone: (frame, up, along, heel), in the turned body's own frame

    def right(fr):
        for (a, ya, za, ha), (b, yb, zb, hb) in zip(scrape, scrape[1:]):
            if a <= fr <= b:
                t = _smooth((fr - a) / (b - a))
                return np.array([0.0, ya + (yb - ya) * t, za + (zb - za) * t]), ha + (hb - ha) * t
        return np.zeros(3), 0.0

    def legs(fr, ch):
        yaw = yaw_at(fr)
        ch['root_rot'] = np.array([0.0, yaw, 0.0])
        for s in 'LR':
            feet = yaw  # in the air the hooves come round with the body; on the ground they stand
            up, heel = 0.0, 0.0
            for lift, land, a, b in hops:
                if lift - 5 < fr <= lift:
                    heel = 40.0 * _smooth((fr - (lift - 5)) / 5.0)
                elif lift < fr < land:
                    t = (fr - lift) / (land - lift)
                    up, heel = 0.06 * sin(pi * t) ** 1.2, 40.0 * (1 - t) ** 2 + 18.0 * sin(pi * t) * t
            ball, lifted = np.array([0.0, up, 0.0]), heel
            if s == 'R' and scrape[0][0] <= fr <= scrape[-1][0]:
                ball, lifted = right(fr)
            ch['ball' + s] = ball
            ch['heel' + s] = np.array([lifted])
            ch['yaw' + s] = np.array([feet])
        w = _smooth((fr - 38) / 3.0) * (1 - _smooth((fr - 50) / 4.0))
        if w > 0:  # the kicking knee kept a right angle ahead of the leg's line as it swings from under the belly to out behind
            d = toe('R', BALL['R'] + ch['ballR'], float(ch['heelR'][0]))['footR'] - (-0.088, 0.52, -0.04)
            ahead = np.array([-0.35, d[2] / max(np.linalg.norm(d[1:]), 1e-6), -d[1] / max(np.linalg.norm(d[1:]), 1e-6)])
            ch['kneeR'] = np.asarray(r['kneeR']) * (1 - w) + ahead * w
    c.layer(legs)
    for a, b in ((0, 8), (17, 19), (28, 57), (66, 68), (77, f)):  # the left hind stands through the scrape and the kick
        c.plant('footL', a, b)
    for a, b in ((0, 8), (17, 19), (55, 57), (66, 68), (77, f)):
        c.plant('footR', a, b)
    c.mark(loose=fly)
    return c


def made():
    return (ghast_nip, ghast_hooves, ghast_leap, ghast_maul, ghast_maul_2, ghast_maul_3, ghast_cough, ghast_fling)
