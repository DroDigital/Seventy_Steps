"""
The standing serpent man's close blows (docs/creature_models/serpent_man.md; data/foeMovesLesser.ts), each on its move's frames, what
strikes held inside the game's hit sphere on every frame the simulation opens it (check.py). The tale gives none; the sheet asks that the
head lead and the arms counterbalance it. The nip: the head drawn back on the neck, the jaw tipped (the tell), then the whole tall body
bowed forward and down behind the muzzle, the jaws closing, the arms swung back. The butt: drawn up tall, the brow high above the
spine, then driven down and forward onto the chin's height. The weave: the neck cut low across from its right to its left, the head
leading; then the jaw snapped up the other side (`valusia_weave_2`). All of it invented to fit (the sheet lists it).
"""

from __future__ import annotations

import numpy as np

import biped
import biped_gait as gaitkit
from biped_blow import centre, point
from keykit import Clip

from serpent_man_clips import GAME, rest

MOVES = GAME['moves']


def _short(hit, fr, back):
    at = centre(hit, fr)
    return at - at * [1.0, 0.0, 1.0] * (back / max(np.linalg.norm(at * [1.0, 0.0, 1.0]), 1e-6))


def _head_to(mod, sk, keys, anchor, target, drop=0.3, ahead=0.4):
    """`keys` with the hips carried so that `anchor` (on the head) is on `target`: across the ground up to `ahead` and down up to
    `drop` (the knees bend), never lifted, the hands with it; what is left is the bow's."""
    miss = np.asarray(target, float) - point(mod, sk, keys, anchor)
    flat = miss * [1.0, 0.0, 1.0]
    n = float(np.linalg.norm(flat))
    if n > ahead:
        flat *= ahead / n
    go = flat + [0.0, max(-drop, min(0.0, miss[1])), 0.0]
    out = dict(keys)
    for n in ('hips', 'handL', 'handR'):  # (the hands carried with it: they hang from the shoulders it carries)
        out[n] = np.asarray(keys[n], float) + go
    return out


def _bow(r, pitch, yaw=0.0, neck=0.0, jaw=0.0, arms=0.0):
    """The carried pose bowed `pitch` degrees forward from the hips up (the trunk and the neck share it), turned `yaw` to its left, the
    neck bent `neck` more (+ down), the jaw open `jaw`, the arms swung back `arms` degrees against it."""
    out = dict(r, hips_rot=(pitch * 0.4, yaw * 0.4, 0.0), spine=(pitch * 0.2, yaw * 0.2, 0.0), chest=(pitch * 0.25, yaw * 0.3, 0.0),
               neck=(pitch * 0.15 + neck, yaw * 0.1, 0.0), head=(-pitch * 0.3, 0.0, 0.0), jaw=(jaw, 0.0, 0.0))
    import serpent_man as made
    for s in 'LR':  # (each hand hung from where the bow carries its shoulder, swung back against it)
        out['hand' + s] = biped.shoulder(made, made.skeleton_once(), out, s) + made.HANG[s] + biped.swung(made, s, -arms - pitch * 0.6, 10.0)
    return out


def valusia_nip(sk, mod):
    m, hit = MOVES['valusia_nip'], MOVES['valusia_nip']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('valusia_nip', f, base=b)
    r = rest(b)
    c.key(0, **r)
    drawn = dict(r, chest=(-4, 0, 0), neck=(-14, 0, 6), head=(6, 0, 8), jaw=(10, 0, 0))  # drawn back, the jaw tipped: the tell
    c.key(h0 - 6, ease='smooth', **drawn)
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = _head_to(mod, sk, _bow(r, 52.0, -6.0 + 12.0 * p, 10.0, 26.0 * (1.0 - p) + 2.0, 20.0), 'mouth', _short(hit, fr, 0.1))
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
        last = keys
    c.key(h1 + 8, ease='out', **dict(last, jaw=(4, 0, 0)))
    c.key(f, ease='smooth', **r)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'R', after=10)
    c.mark(hit0=h0, hit1=h1)
    return c


def valusia_butt(sk, mod):
    m, hit = MOVES['valusia_butt'], MOVES['valusia_butt']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('valusia_butt', f, base=b)
    r = rest(b)
    c.key(0, **r)
    tall = dict(_bow(r, -14.0, 0.0, -14.0, 0.0, 6.0), hips=(0.0, 0.01, -0.04), head=(20, 0, 0))
    c.key(h0 - 14, ease='smooth', **tall)  # the brow drawn back high above the spine: the tell
    c.key(h0 - 4, ease='smooth', **dict(tall, neck=(-18, 0, 0), head=(22, 0, 0)))
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = _head_to(mod, sk, _bow(r, 44.0 + 6.0 * p, 0.0, 8.0, 0.0, 24.0), 'brow', _short(hit, fr, 0.3))
        keys['head'] = np.asarray(keys['head'], float) + [24.0, 0.0, 0.0]  # the brow foremost, the muzzle tucked
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
        last = keys
    c.key(h1 + 12, ease='smooth', **last)
    c.key(h1 + 24, ease='smooth', **dict(r, hips_rot=(6, 0, 0), chest=(4, 0, 0)))
    c.key(f, ease='smooth', **r)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'L', after=12, roll=12.0)
    c.mark(hit0=h0, hit1=h1)
    return c


def _weave_end(r):
    """Where the weave leaves it: bowed, the head low and out on its left."""
    return dict(_bow(r, 40.0, 20.0, 6.0, 8.0, 10.0), hips=(0.0, -0.1, 0.12))


def valusia_weave(sk, mod):
    m, hit = MOVES['valusia_weave'], MOVES['valusia_weave']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('valusia_weave', f, base=b)
    r = rest(b)
    c.key(0, **r)
    wound = dict(_bow(r, 20.0, -40.0, 0.0, 6.0, 0.0), neck=(4, -16, 0), head=(-6, -10, 0))  # the neck wound back to its right: the tell
    c.key(h0 - 6, ease='smooth', **wound)
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = _head_to(mod, sk, _bow(r, 44.0, -50.0 + 72.0 * p, 8.0, 8.0, 10.0), 'throat', _short(hit, fr, 0.2))
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
    c.key(f, ease='out', **_weave_end(r))
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'R', after=min(5, f - m['motion']['window'][1] - 1))
    c.mark(hit0=h0, hit1=h1)
    return c


def valusia_weave_2(sk, mod):
    m, hit = MOVES['valusia_weave_2'], MOVES['valusia_weave_2']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('valusia_weave_2', f, base=b)
    r = rest(b)
    start = _weave_end(r)
    c.key(0, **start)
    c.key(h0 - 5, ease='smooth', **dict(start, jaw=(30, 0, 0)))  # the jaw wide, low on its left
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = _head_to(mod, sk, _bow(r, 54.0 - 8.0 * p, 26.0 - 66.0 * p, 10.0, 30.0 * (1.0 - p) + 2.0, 14.0), 'mouth', _short(hit, fr, 0.12))
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
        last = keys
    c.key(h1 + 8, ease='out', **dict(last, jaw=(4, 0, 0)))
    c.key(h1 + 20, ease='smooth', **dict(r, hips_rot=(4, 0, 0)))
    c.key(f, ease='smooth', **r)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'L', after=10)
    c.mark(hit0=h0, hit1=h1)
    return c


def made():
    return (valusia_nip, valusia_butt, valusia_weave, valusia_weave_2)
