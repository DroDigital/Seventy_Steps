"""
The eldritch serpent man's close blows (docs/creature_models/serpent_man.md, "Its eldritch form"; data/foeMovesLesser.ts): the standing body's moves, on the
same frames, struck as this one strikes: out of the coil. What strikes is inside the game's hit sphere on every frame the simulation opens it (check.py), and
as the game carries him forward his coil is left where it lay (`trail`) and drawn up after him, so that he goes out along the length of himself.

The nip: drawn back into a bend of the neck with the jaw let down, then the head darted out and shut on what it reaches, the arms thrown back behind it. The
butt: reared to his whole height, both hands up with the claws spread, then all of it brought down on the brow, the palms flat on the ground beside it. The
weave: wound round to his right and low, then swept across to his left, the near arm raking with it, and from there the jaws snapped back the other way
(`valusia_weave_2`). Every hand faces its work (the author, 2026-12-20). Invented to fit the tale's one word for them.
"""

from __future__ import annotations

from math import cos, radians, sin

import numpy as np

from biped_blow import centre
from hands_facing import facing
from keykit import Clip
from serpent_man_eldritch_poses import added, alive, arm, arms, bump, mixed, moves, rest, struck, turned


def begun(sk, mod, name, start=None):
    """A blow's clip, its first key laid: (the clip, the move, its hit or nothing, him as he is carried)."""
    m = moves()[name]
    c = Clip(name, m['frames'], base=mod.base(sk))
    r = rest(mod, sk)
    c.key(0, **(start or r))
    return c, m, m.get('hit'), r


def bearing(hit, f):
    """How far to his right the blow is on frame `f`, degrees."""
    (w0, w1), (a0, a1) = hit['window'], hit['arc']
    return a0 + (a1 - a0) * min(1.0, max(0.0, (f - w0) / max(1, w1 - w0)))


def near(hit, f, back, up):
    """The hit sphere's middle on frame `f`, brought `back` toward him and `up`: where what strikes is laid."""
    at = centre(hit, f)
    flat = at * [1.0, 0.0, 1.0]
    return at - flat * (back / max(float(np.linalg.norm(flat)), 1e-6)) + [0.0, up, 0.0]


def left_behind(c, m, much, home):
    """The coil left where it lay as the game carries him on, `much` metres of it, and drawn up after him by frame `home`."""
    w0, w1 = m['motion']['window']

    def layer(f, ch):
        out = min(1.0, max(0.0, (f - w0) / (w1 - w0)))
        t = min(1.0, max(0.0, (f - w1 - 2) / (home - w1 - 2)))
        ch.add('trail', (0.0, -much * out * (1.0 - t * t * (3.0 - 2.0 * t))))
    c.layer(layer)


def valusia_nip(sk, mod):
    c, m, hit, r = begun(sk, mod, 'valusia_nip')
    h0, h1 = hit['window']
    drawn = added({**r, **arms('hang', move=(0.05, 0.10, -0.02), curl=-6.0)}, hips=(0, 0.02, -0.09), hips_rot=(-12, 4, 0), spine=(-10, 3, 0), chest=(10, 2, 0), neck=(-20, -3, 0), nape=(6, -3, 0),
                  head=(24, -4, 3), jaw=(9, 0, 0), tip=(0.05, 0.08))  # the neck bent back like a drawn bow, the jaw let down (the tell)
    c.key(6, ease='smooth', **mixed(r, drawn, 0.55))
    c.key(12, ease='smooth', **drawn)
    c.key(15, ease='smooth', **added(drawn, hips=(0, -0.01, -0.02), neck=(-3, 0, 0), head=(3, 0, 2), jaw=(9, 0, 0)))
    like = added({**r, **arms('swept')}, hips=(0, -0.10, 0.16), hips_rot=(26, 0, 0), spine=(22, 0, 0), chest=(16, 0, 0), neck=(4, 0, 0), nape=(-8, 0, 0), head=(-34, 0, 0))
    last = None
    for f in range(h0, h1 + 1):
        p = (f - h0) / (h1 - h0)
        pose = struck(mod, sk, turned(like, -0.8 * bearing(hit, f)), 'mouth', near(hit, f, 0.06, 0.12), 14.0)
        last = added(pose, jaw=(36.0 * (1.0 - p) ** 2, 0, 0))  # (the jaws shut on it as it is reached)
        c.key(f, ease='in' if f == h0 else 'linear', **last)
    c.key(h1 + 3, ease='out', **added(last, hips=(0, -0.01, 0.02), neck=(-4, 0, 0), head=(6, 5, 7), jaw=(-0.0, 0, 0)))  # worried once, and let go
    c.key(h1 + 10, ease='smooth', **added(mixed(last, r, 0.55), head=(0, -6, -5), jaw=(5, 0, 0)))
    c.key(m['frames'] - 6, ease='smooth', **added(r, hips=(0, 0.01, -0.03), hips_rot=(-3, 0, 0), neck=(-4, 0, 0), head=(5, 0, 0)))
    c.key(m['frames'], ease='smooth', **r)
    left_behind(c, m, 0.30, m['frames'] - 5)
    c.mark(hit0=h0, hit1=h1)
    return alive(c, 0.3)


def valusia_butt(sk, mod):
    c, m, hit, r = begun(sk, mod, 'valusia_butt')
    h0, h1 = hit['window']
    tall = added({**r, **arms('raised')}, hips=(0, 0.13, -0.08), hips_rot=(-10, -3, 0), spine=(-9, -2, 0), chest=(-6, 0, 0), neck=(-8, 0, 0), nape=(6, 0, 0), head=(20, 3, 0), jaw=(7, 0, 0), clavL=(0, 0, 9),
                 clavR=(0, 0, -9), tip=(0.12, 0.12))  # reared to his whole height, the hands up, the brow over the prey (the tell)
    c.key(8, ease='smooth', **added(r, hips=(0, -0.05, 0.02), hips_rot=(6, 0, 0), neck=(-4, 0, 0), handL=(0.04, -0.05, 0.0), handR=(-0.04, -0.03, 0.0)))  # (sunk first, to rise)
    c.key(21, ease='smooth', **tall)
    c.key(28, ease='smooth', **added(tall, hips=(0, 0.015, -0.03), hips_rot=(-3, 0, 0), head=(-6, -3, 0), jaw=(8, 0, 0), handL=(0.02, 0.04, -0.04), handR=(-0.02, 0.05, -0.03)))
    like = added({**r, **arms('slammed')}, hips=(0, -0.10, 0.03), hips_rot=(36, 0, 0), spine=(30, 0, 0), chest=(16, 0, 0), neck=(4, 0, 0), nape=(-2, 0, 0), head=(-14, 0, 0))
    last = None
    for f in range(h0, h1 + 1):
        p = (f - h0) / (h1 - h0)
        last = struck(mod, sk, turned(like, -bearing(hit, f)), 'brow', near(hit, f, 0.06, 0.36 - 0.34 * p), 34.0 + 8.0 * p, ahead=0.10)
        last['hold'] = np.array([0.0])  # (the palms on the ground, wherever the shoulders are)
        for s, sx in (('L', 1.0), ('R', -1.0)):
            last['hand' + s] = np.array([sx * 0.35, 0.52 - 0.30 * min(1.0, 1.6 * p), 0.68 + 0.02 * sx])
        c.key(f, ease='in' if f == h0 else 'linear', **last)
    c.key(h1 + 3, ease='out', **added(last, hips=(0, 0.02, -0.02), neck=(-4, 0, 0), head=(-5, 0, 3)))
    c.key(h1 + 9, ease='smooth', **added(last, hips=(0, -0.01, 0), chest=(2, 3, 0), head=(4, -7, -5), jaw=(4, 0, 0)))  # (stunned by it a moment)
    c.key(h1 + 12, ease='smooth', **added(mixed(last, r, 0.15), handL=(0.06, 0.20, 0.0), handR=(-0.05, 0.16, 0.0), head=(2, 0, 0)))  # (the hands off the ground first, over the coil)
    c.key(h1 + 16, ease='smooth', **added({**mixed(last, r, 0.4), **arms('hang'), 'hold': r['hold']}, head=(0, 9, 6), hips_rot=(0, 3, 2), jaw=(6, 0, 0)))
    c.key(m['frames'] - 7, ease='smooth', **added(r, hips=(0, 0.015, -0.03), hips_rot=(-3, 0, 0), neck=(-4, -3, 0), head=(6, -3, 0)))
    c.key(m['frames'], ease='smooth', **r)
    left_behind(c, m, 0.46, m['frames'] - 9)
    c.mark(hit0=h0, hit1=h1)
    return alive(c, 1.1)


def _raking(b, s, up=0.0):
    """The `s` hand of a sweep going to his left (+1) or his right (-1 of `b`): the palm the way it goes, the claws out before him."""
    a = radians(b)
    return facing((s * cos(a), -0.15 + up, s * sin(a)), (-0.55 * sin(a), -0.25, 0.9 * cos(a) + 0.15))


def _wound(mod, sk):
    """The end of the weave: swept over to his left, low, the head come round to look back across. The snap goes from here."""
    r = rest(mod, sk)
    keys = added({**r, **arm('L', 'swept'), **arm('R', 'hang', move=(-0.14, 0.10, 0.04))}, hips=(0.13, -0.13, 0.10), hips_rot=(20, 0, -7), spine=(16, 0, -6), chest=(12, 0, -4), neck=(-10, -8, 6),
                 nape=(-10, -12, 6), head=(-14, -16, 4), jaw=(8, 0, 0), tip=(0.05, -0.12))
    return turned(keys, 44.0)


def valusia_weave(sk, mod):
    c, m, hit, r = begun(sk, mod, 'valusia_weave')
    h0, h1 = hit['window']
    wound = added({**r, **arm('R', 'swept', move=(0.06, 0.10, 0.05)), **arm('L', 'hang', move=(-0.10, 0.12, 0.04))}, hips=(-0.12, -0.07, 0.0), hips_rot=(10, 0, 6), spine=(12, 0, 6), chest=(8, 0, 4), neck=(-10, 12, -4),
                  nape=(-8, 14, -4), head=(-8, 16, -2), jaw=(6, 0, 0), tip=(0.05, 0.14))
    wound = turned(wound, -62.0)  # wound round to his right, his eyes left on the prey (the tell)
    c.key(8, ease='smooth', **mixed(r, wound, 0.6))
    c.key(15, ease='smooth', **wound)
    c.key(19, ease='smooth', **added(wound, hips=(-0.02, -0.02, 0.0), hips_rot=(3, -4, 1), head=(0, -3, 0)))
    for f in range(h0, h1 + 1):
        p = (f - h0) / (h1 - h0)
        b = bearing(hit, f)
        like = added({**r, **arm('L', 'swept', move=(0.04, 0.05, 0.05)), **arm('R', 'low', move=(-0.02 - 0.30 * p, 0.05, 0.10 + 0.14 * p))}, hips=(-0.10 * sin(radians(b)), -0.11, 0.16 * cos(radians(b))), hips_rot=(24, 0, 9 - 14 * p),
                     spine=(22, 0, 5 - 8 * p), chest=(16, 0, 0), neck=(2, 0, 0), nape=(-6, 0, 0), head=(-30, 0, 0), jaw=(7, 0, 0))
        like = turned(like, -b)
        pose = struck(mod, sk, like, 'throat', near(hit, f, 0.36, 0.16), 6.0)
        pose['faceR'] = _raking(0.0, 1.0, 0.2)
        c.key(f, ease='in' if f == h0 else 'linear', **pose)
    c.key(m['frames'], ease='out', **_wound(mod, sk))
    w0, w1 = m['motion']['window']
    c.layer(lambda f, ch: ch.add('trail', (0.0, -0.34 * min(1.0, max(0.0, (f - w0) / (w1 - w0))) * (1.0 - bump(f, w1, m['frames'], m['frames'] + 8)))))
    c.mark(hit0=h0, hit1=h1)
    return c


def valusia_weave_2(sk, mod):
    start = _wound(mod, sk)
    c, m, hit, r = begun(sk, mod, 'valusia_weave_2', start)
    h0, h1 = hit['window']
    c.key(8, ease='smooth', **added(start, hips=(0.03, 0.01, -0.04), neck=(-8, 6, 0), nape=(-4, 4, 0), head=(12, 2, 0), jaw=(16, 0, 0)))
    c.key(13, ease='smooth', **added(start, hips=(0.04, 0.0, -0.06), neck=(-11, 9, 0), nape=(-6, 5, 0), head=(14, 3, 2), jaw=(26, 0, 0)))  # the jaws let wide (the tell)
    last = None
    for f in range(h0, h1 + 1):
        p = (f - h0) / (h1 - h0)
        b = bearing(hit, f)
        like = added({**r, **arm('R', 'swept', move=(0.03, 0.04, 0.0)), **arm('L', 'low', move=(0.10 - 0.12 * p, 0.27, 0.02 + 0.14 * p))}, hips=(-0.12 * sin(radians(b)), -0.14, 0.17 * cos(radians(b))), hips_rot=(26, 0, -8 + 15 * p),
                     spine=(22, 0, -4 + 8 * p), chest=(16, 0, 0), neck=(2, 0, 0), nape=(-8, 0, 0), head=(-32, 0, 10 - 16 * p))
        pose = struck(mod, sk, turned(like, -b), 'mouth', near(hit, f, 0.08, 0.10), 10.0)
        pose['faceL'] = _raking(0.0, -1.0, 0.2)
        last = added(pose, jaw=(34.0 * (1.0 - p) ** 1.5, 0, 0))
        c.key(f, ease='in' if f == h0 else 'linear', **last)
    c.key(h1 + 4, ease='out', **added(last, hips_rot=(0, -5, 3), head=(4, -6, -8)))
    c.key(h1 + 13, ease='smooth', **added(mixed(last, r, 0.55), head=(-2, 8, 5), jaw=(6, 0, 0)))
    c.key(m['frames'] - 7, ease='smooth', **added(r, hips=(0, 0.012, -0.025), hips_rot=(-3, 2, 0), neck=(-3, 0, 0), head=(5, 2, 0)))
    c.key(m['frames'], ease='smooth', **r)
    left_behind(c, m, 0.20, m['frames'] - 8)
    c.mark(hit0=h0, hit1=h1)
    return c


def made():
    return (valusia_nip, valusia_butt, valusia_weave, valusia_weave_2)
