"""
The serpent man's coil, its moves (docs/creature_models/serpent_man.md; data/foeMovesLesser.ts): the standing body's, keyed anew on this
one, what strikes held inside the game's hit sphere on every frame the simulation opens it (check.py). The nip: the reared trunk drawn
back, the hood spread, the jaw tipped (the tell), then the head struck forward and down from the coil. The butt: drawn up tall, the brow
high, then the whole trunk brought down on the brow. The weave: the neck swept low across from its right to its left; then the jaw
snapped up the other side (`valusia_weave_2`). The drop: the chin lifted, the jaw wide over the mouth, the head nodded down as the bead
leaves it. The fix: the brow levelled and held, the hood wide and still, the head drawn back as the fang leaves the eyes. Invented to fit.
"""

from __future__ import annotations

import numpy as np

from biped_blow import centre, point
from keykit import Clip

from serpent_man_eldritch_clips import GAME, rest

MOVES = GAME['moves']


def _short(hit, fr, back):
    at = centre(hit, fr)
    return at - at * [1.0, 0.0, 1.0] * (back / max(np.linalg.norm(at * [1.0, 0.0, 1.0]), 1e-6))


def _bent(r, s, yaw, jaw=0.0, brow=0.0):
    """The reared trunk bent forward and down by `s` (0 upright, 1 struck low), turned `yaw` degrees to its left, the head kept nearly
    level (`brow` more forward); the jaw open `jaw`, the hood spread."""
    out = dict(r, hips_rot=(30.0 * s, yaw * 0.4, 0.0), spine=(24.0 * s, yaw * 0.3, 0.0), chest=(18.0 * s, yaw * 0.2, 0.0),
               neck=(8.0 * s, yaw * 0.1, 0.0), head=(-55.0 * s + brow, 0.0, 0.0), jaw=(jaw, 0.0, 0.0))
    for s_, sign in (('L', 1.0), ('R', -1.0)):
        out['hood' + s_ + '1'] = np.array([0.0, 0.0, 10.0 * sign])
        out['hood' + s_ + '2'] = np.array([0.0, 0.0, 8.0 * sign])
    return out


def _struck(mod, sk, r, anchor, target, yaw, jaw=0.0, brow=0.0, ahead=0.12):
    """The bend (`_bent`) that brings `anchor` nearest `target`, then the coil's front slid across the ground (up to `ahead`) for what
    is left."""
    best = None
    for s in np.linspace(0.0, 2.0, 41):
        keys = _bent(r, s, yaw, jaw, brow)
        d = float(np.linalg.norm(np.asarray(target) - point(mod, sk, keys, anchor)))
        if best is None or d < best[0]:
            best = (d, keys)
    keys = best[1]
    miss = (np.asarray(target, float) - point(mod, sk, keys, anchor)) * [1.0, 0.0, 1.0]
    n = float(np.linalg.norm(miss))
    keys['hips'] = np.asarray(keys['hips'], float) + (miss * min(1.0, ahead / n) if n > 1e-6 else 0.0)
    return keys


def _bearing(hit, fr):
    (w0, w1), (a0, a1) = hit['window'], hit['arc']
    return a0 + (a1 - a0) * min(1.0, max(0.0, (fr - w0) / max(1, w1 - w0)))


def _close(sk, mod, name, anchor, back, tell, jaw, brow=0.0, start=None, end=None):
    m, hit = MOVES[name], MOVES[name]['hit']
    f, (h0, h1) = m['frames'], hit['window']
    c = Clip(name, f, base=mod.base(sk))
    r = rest(mod)
    c.key(0, **(start or r))
    c.key(h0 - 7, ease='smooth', **tell)
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = _struck(mod, sk, r, anchor, _short(hit, fr, back), -_bearing(hit, fr), jaw * (1.0 - p) + 2.0, brow)
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
        last = keys
    if end is None:
        c.key(h1 + 10, ease='out', **dict(last, jaw=(4, 0, 0)))
        c.key(f, ease='smooth', **r)
    else:
        c.key(f, ease='out', **end)
    c.mark(hit0=h0, hit1=h1)
    return c


def valusia_nip(sk, mod):
    r = rest(mod)
    tell = dict(_bent(r, -0.15, 0.0, 14.0), head=(0, 0, 10))  # drawn back, the jaw tipped
    return _close(sk, mod, 'valusia_nip', 'mouth', 0.1, tell, 30.0)


def valusia_butt(sk, mod):
    r = rest(mod)
    tell = dict(_bent(r, -0.25, 0.0), head=(20, 0, 0), hips=(0.0, 0.03, -0.05))  # drawn up tall, the brow high
    return _close(sk, mod, 'valusia_butt', 'brow', 0.3, tell, 0.0, brow=40.0)


def _weave_end(mod):
    return _bent(rest(mod), 0.8, 30.0, 8.0)


def valusia_weave(sk, mod):
    r = rest(mod)
    tell = _bent(r, 0.4, -50.0, 6.0)  # wound back to its right
    return _close(sk, mod, 'valusia_weave', 'throat', 0.2, tell, 8.0, end=_weave_end(mod))


def valusia_weave_2(sk, mod):
    tell = dict(_weave_end(mod), jaw=(30, 0, 0))
    return _close(sk, mod, 'valusia_weave_2', 'mouth', 0.12, tell, 30.0, start=_weave_end(mod))


def valusia_drop(sk, mod):
    m = MOVES['valusia_drop']
    at = m['volley']['frame']
    c = Clip('valusia_drop', m['frames'], base=mod.base(sk))
    r = rest(mod)
    c.key(0, **r)
    lifted = dict(_bent(r, -0.2, 0.0, 8.0), head=(-14, 0, 0))
    c.key(at - 26, ease='smooth', **lifted)  # the chin lifted
    c.key(at - 10, ease='smooth', **dict(lifted, jaw=(36, 0, 0), head=(-20, 0, 0)))  # the jaw wide over the mouth
    c.key(at, ease='in', **dict(_bent(r, 0.25, 0.0, 28.0), head=(-2, 0, 0)))  # nodded down as the bead leaves
    c.key(at + 14, ease='out', **_bent(r, 0.1, 0.0, 6.0))
    c.key(m['frames'], ease='smooth', **r)
    c.mark(loose=at, cry=at - 10)
    return c


def valusia_fix(sk, mod):
    m = MOVES['valusia_fix']
    at = m['volley']['frame']
    c = Clip('valusia_fix', m['frames'], base=mod.base(sk))
    r = rest(mod)
    c.key(0, **r)
    level = _bent(r, 0.15, 0.0)
    hood_wide = dict(level)
    for s, sign in (('L', 1.0), ('R', -1.0)):
        hood_wide['hood' + s + '1'] = np.array([0.0, 0.0, 18.0 * sign])
        hood_wide['hood' + s + '2'] = np.array([0.0, 0.0, 14.0 * sign])
    c.key(16, ease='smooth', **dict(_bent(r, -0.15, 0.0), head=(-12, 0, 0)))  # the chin lifted
    c.key(28, ease='smooth', **hood_wide)  # the brow levelled, the hood wide, and held: the whine gathers
    c.key(at - 1, ease='smooth', **dict(hood_wide, head=(-9, 0, 0)))
    c.key(at + 4, ease='out', **dict(hood_wide, head=(-16, 0, 0), neck=(-4, 0, 0), jaw=(10, 0, 0)))  # drawn back as it leaves
    c.key(at + 26, ease='smooth', **_bent(r, 0.05, 0.0))
    c.key(m['frames'], ease='smooth', **r)
    c.mark(loose=at, cry=28)
    return c


def made():
    return (valusia_nip, valusia_butt, valusia_weave, valusia_weave_2, valusia_drop, valusia_fix)

