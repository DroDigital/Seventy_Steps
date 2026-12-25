"""
The Gyaa-yothn's blows (docs/creature_models/gyaa_yothn.md; data/foeMovesLesser.ts), each on its move's frames, what strikes held inside
the game's hit sphere on every frame the simulation opens it (check.py). The tale's escorts call the beasts harmless; the sheet derives
their blows from panic under a burden: the nip from feeding (the lip curled, a short snap), the brow (both forepads braced, the head
driven down), the bolt (the chest dipped between the forefeet, then a headlong run, as the beast that bolted home to Tsath), the lean
(the left shoulder heaved out, then the right hip swung across, `gyaa_lean_2`), the stamp (both forefeet raised and brought down, twice)
and the alarm (the jaw dropped and the black ridge raised, a broken bellow). All of it invented to fit (the sheet lists it).
"""

from __future__ import annotations

from math import pi, sin

import numpy as np

from biped_blow import centre, point
from keykit import Clip

from gyaa_yothn_clips import CONTACTS, GAME, rest, step

MOVES = GAME['moves']


def _short(hit, fr, back):
    """The game's hit sphere's middle on frame `fr`, brought `back` metres toward it across the ground."""
    at = centre(hit, fr)
    return at - at * [1.0, 0.0, 1.0] * (back / max(np.linalg.norm(at * [1.0, 0.0, 1.0]), 1e-6))


def _bring(mod, sk, keys, anchor, target, most=0.3, rounds=4):
    """`keys` with the hips carried (up to `most` metres from where the keys had them) so that `anchor` comes to `target`."""
    out = dict(keys)
    start = np.asarray(out.get('hips', (0.0, 0.0, 0.0)), float)
    for _ in range(rounds):
        miss = np.asarray(target, float) - point(mod, sk, out, anchor)
        if np.linalg.norm(miss) < 0.01:
            break
        go = np.asarray(out['hips'], float) + miss - start
        n = float(np.linalg.norm(go))
        out['hips'] = start + go * min(1.0, most / max(n, 1e-6))
    return out


def _smooth(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def _carried(c, window, distance, after):
    """While the simulation carries the body `distance` metres over `window`, its four pads stay where they stood on the ground; after
    it the forefeet are brought up under it over `after` frames, and then the hind, each pair stepping together. Each pad is held
    planted while it is down outside the carry."""
    w0, w1 = window
    half = after // 2

    def layer(f, ch):
        p = min(1.0, max(0.0, (f - w0) / max(1, w1 - w0)))
        for limb in CONTACTS:
            lag = 0 if limb.startswith('hand') else half
            back, lift = distance * p, 0.0
            if f > w1 + lag:
                q = min(1.0, (f - w1 - lag) / half)
                back, lift = distance * (1.0 - _smooth(q)), 0.07 * sin(pi * q)
            ch.add(limb, (0.0, lift, -back))
    c.layer(layer)
    for limb in CONTACTS:
        lag = 0 if limb.startswith('hand') else half
        c.plant(limb, 0, w0)
        c.plant(limb, w1 + lag + half + 1, c.frames)


def gyaa_nip(sk, mod):
    """The nip: the head turned a little to its right, the lip curled off the teeth (the tell, with a short bark); then a short snatch
    across before it, the jaw snapping shut on the last frame."""
    m, hit = MOVES['gyaa_nip'], MOVES['gyaa_nip']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk)
    c = Clip('gyaa_nip', f, base=b)
    r = rest(b)
    c.key(0, **r)
    curl = dict(r, neck=(2, -10, 0), head=(-4, -12, 4), jaw=(14, 0, 0), hips=(0.0, 0.0, -0.03))
    c.key(h0 - 9, ease='smooth', **curl)
    c.key(h0 - 3, ease='smooth', **dict(curl, jaw=(22, 0, 0)))
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = dict(r, hips=(0.0, -0.02, 0.06), hips_rot=(3, 0, 0), chest=(3, -4 + 6 * p, 0), neck=(6, -10 + 16 * p, 0), head=(6, -12 + 18 * p, 0),
                    jaw=(22 - 20 * p, 0, 0))
        keys = _bring(mod, sk, keys, 'mouth', _short(hit, fr, 0.12), most=0.1)
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
        last = keys
    c.key(h1 + 6, ease='out', **dict(last, jaw=(2, 0, 0)))
    c.key(f, ease='smooth', **r)
    _carried(c, m['motion']['window'], m['motion']['distance'], 14)
    c.mark(hit0=h0, hit1=h1)
    return c


def gyaa_brow(sk, mod):
    """The brow: both forepads braced and the weight drawn back over the haunches, the head raised (the tell, with a grunt); then
    the head driven down and forward, the horn's boss leading, and held a moment on the ground before it."""
    m, hit = MOVES['gyaa_brow'], MOVES['gyaa_brow']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk)
    c = Clip('gyaa_brow', f, base=b)
    r = rest(b)
    c.key(0, **r)
    brace = dict(r, hips=(0.0, -0.04, -0.1), hips_rot=(-4, 0, 0), chest=(-4, 0, 0), neck=(-14, 0, 0), head=(-10, 0, 0), jaw=(6, 0, 0))
    c.key(h0 - 22, ease='smooth', **brace)
    c.key(h0 - 6, ease='smooth', **dict(brace, hips=(0.0, -0.05, -0.13), neck=(-18, 0, 0), head=(-12, 0, 0)))  # held braced: the tell
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = dict(brace, hips=(0.0, -0.1, 0.08), hips_rot=(8, 0, 0), chest=(6, 2 - 4 * p, 0), neck=(20, 4 - 8 * p, 0), head=(18, 4 - 8 * p, 0),
                    jaw=(4, 0, 0))
        keys = _bring(mod, sk, keys, 'hornTip', _short(hit, fr, 0.3), most=0.1)
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
        last = keys
    c.key(h1 + 10, ease='out', **last)
    c.key(h1 + 24, ease='smooth', **dict(r, hips=(0.0, -0.02, 0.02), neck=(6, 0, 0)))
    c.key(f, ease='smooth', **r)
    _carried(c, m['motion']['window'], m['motion']['distance'], 16)
    c.mark(hit0=h0, hit1=h1)
    return c


def gyaa_bolt(sk, mod):
    """The bolt: the chest dipped low between the forepads, the head down (the tell: a rolling stamp of the feet); then it bolts
    straight ahead at a headlong run, breast first, and pulls up, blowing."""
    m, hit = MOVES['gyaa_bolt'], MOVES['gyaa_bolt']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    w0, w1 = m['motion']['window']
    dist = m['motion']['distance']
    b = mod.base(sk)
    c = Clip('gyaa_bolt', f, base=b)
    r = rest(b)
    c.key(0, **r)
    dip = dict(r, hips=(0.0, -0.08, -0.06), hips_rot=(6, 0, 0), spine=(4, 0, 0), chest=(6, 0, 0), neck=(10, 0, 0), head=(10, 0, 0), jaw=(10, 0, 0))
    c.key(14, ease='smooth', **dip)
    c.key(w0 - 2, ease='smooth', **dict(dip, hips=(0.0, -0.1, -0.08)))
    run = dict(r, hips=(0.0, -0.06, 0.04), hips_rot=(4, 0, 0), spine=(2, 0, 0), chest=(4, 0, 0), neck=(12, 0, 0), head=(8, 0, 0), jaw=(16, 0, 0))
    c.key(w0 + 2, ease='smooth', **run)
    c.key(w1, ease='linear', **run)
    stop = dict(r, hips=(0.0, -0.04, -0.08), hips_rot=(-4, 0, 0), chest=(-2, 0, 0), neck=(-10, 0, 0), head=(-8, 0, 0), jaw=(18, 0, 0))
    c.key(w1 + 8, ease='out', **stop)  # pulled up, the forefeet braced
    c.key(w1 + 24, ease='smooth', **dict(r, jaw=(12, 0, 0)))
    c.key(f, ease='smooth', **r)
    cycles = 2.5
    period = (w1 - w0) / cycles
    stride = dist / cycles
    duty = 0.34
    phases = {'footL': 0.0, 'footR': 0.12, 'handL': 0.5, 'handR': 0.62}  # a gallop's beat: the hind pair, then the fore

    def gallop(fr, ch):
        if not (w0 < fr < w1):
            return
        u = (fr - w0) / period
        fade = min(1.0, (fr - w0) / 3.0, (w1 - fr) / 3.0)
        for limb, ph in phases.items():
            dz, dy, sw = step(u - ph, duty, stride * duty / 2, 0.12)
            ch.add(limb, (0.0, dy * fade, dz * fade))
            ch.add(limb + '_rot', (30.0 * sin(pi * sw) * fade * (1.0 if limb.startswith('foot') else -1.0), 0.0, 0.0))
    c.layer(gallop)
    for limb in CONTACTS:
        c.plant(limb, 0, w0)
        c.plant(limb, w1 + 2, f)
    c.mark(hit0=h0, hit1=h1)
    return c


def _lean_end(b):
    """Where the heave leaves it: leaning hard to its left on the left forefoot, the right hind gathered to swing."""
    r = rest(b)
    return dict(r, hips=(0.1, -0.06, 0.04), hips_rot=(0, 8, 8), spine=(0, 4, 4), chest=(0, 6, 6), neck=(0, -10, 0), head=(0, -8, 0), jaw=(8, 0, 0))


def gyaa_lean(sk, mod):
    """The heave: the weight rocked to its right (the tell, with a low scrape of the pads), then the whole left shoulder heaved out and
    round across before it, the blade sliding under the black pelt."""
    m, hit = MOVES['gyaa_lean'], MOVES['gyaa_lean']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk)
    c = Clip('gyaa_lean', f, base=b)
    r = rest(b)
    c.key(0, **r)
    rock = dict(r, hips=(-0.08, -0.02, 0.0), hips_rot=(0, -4, -6), chest=(0, -4, -6), neck=(0, 8, 0), head=(0, 6, 0), jaw=(8, 0, 0))
    c.key(h0 - 8, ease='smooth', **rock)
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = dict(r, hips=(0.08, -0.06, 0.02), hips_rot=(0, 14 - 6 * p, 10), spine=(0, 6 - 2 * p, 6), chest=(0, 10 - 4 * p, 8), scapL=(0, 0, 10),
                    neck=(0, -10, 0), head=(0, -8, 0), jaw=(8, 0, 0))
        keys = _bring(mod, sk, keys, 'shoulderL', _short(hit, fr, 0.3), most=0.16)
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
    c.key(f, ease='out', **_lean_end(b))
    _carried(c, m['motion']['window'], m['motion']['distance'], 8)
    c.mark(hit0=h0, hit1=h1)
    return c


def gyaa_lean_2(sk, mod):
    """The other end: from the lean the hind end is swung round across to its right, the right hip leading in a heavy shuffle, the
    forefeet kept planted; it settles square."""
    m, hit = MOVES['gyaa_lean_2'], MOVES['gyaa_lean_2']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk)
    c = Clip('gyaa_lean_2', f, base=b)
    r = rest(b)
    start = _lean_end(b)
    c.key(0, **start)
    c.key(h0 - 6, ease='smooth', **start)
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = dict(r, hips=(-0.06, -0.06, 0.0), hips_rot=(0, 20 - 36 * p, -6), spine=(0, -4, -4), chest=(0, -6, -4), neck=(0, 6, 0), head=(0, 6, 0),
                    jaw=(8, 0, 0))
        keys = _bring(mod, sk, keys, 'flankR', _short(hit, fr, 0.3), most=0.16)
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
        last = keys
    c.key(h1 + 10, ease='out', **dict(last, hips_rot=(0, -18, -2)))
    c.key(h1 + 26, ease='smooth', **dict(r, hips_rot=(0, -4, 0)))
    c.key(f, ease='smooth', **r)
    _carried(c, m['motion']['window'], m['motion']['distance'], 14)
    c.mark(hit0=h0, hit1=h1)
    return c


def gyaa_stamp(sk, mod):
    """The stamp: the weight sat back on the haunches and both forefeet lifted (the tell), then brought down, once and again harder,
    the second thump on the game's frame; it stands square."""
    m = MOVES['gyaa_stamp']
    at = m['wave']['frame']
    b = mod.base(sk)
    c = Clip('gyaa_stamp', m['frames'], base=b)
    r = rest(b)
    hl, hr = r['handL'], r['handR']
    c.key(0, **r)
    sit = dict(r, hips=(0.0, -0.08, -0.12), hips_rot=(-12, 0, 0), spine=(-4, 0, 0), chest=(-4, 0, 0), neck=(-10, 0, 0), head=(-6, 0, 0),
               jaw=(10, 0, 0), handL=hl + [0.0, 0.26, 0.02], handR=hr + [0.0, 0.26, 0.02], handL_rot=(-50, 0, 0), handR_rot=(-50, 0, 0))
    c.key(at - 30, ease='smooth', **r)
    c.key(at - 20, ease='smooth', **sit)
    first = dict(r, hips=(0.0, -0.06, -0.04), hips_rot=(-2, 0, 0), jaw=(10, 0, 0))
    c.key(at - 14, ease='in', **first)  # the first thump
    c.key(at - 7, ease='out', **dict(sit, hips=(0.0, -0.06, -0.1), hips_rot=(-9, 0, 0), handL=hl + [0.0, 0.18, 0.02], handR=hr + [0.0, 0.18, 0.02]))
    c.key(at, ease='in', **dict(r, hips=(0.0, -0.08, 0.0), hips_rot=(3, 0, 0), chest=(2, 0, 0), neck=(6, 0, 0), jaw=(14, 0, 0)))  # the second
    c.key(at + 10, ease='out', **dict(r, hips=(0.0, -0.04, 0.0), jaw=(8, 0, 0)))
    c.key(m['frames'], ease='smooth', **r)
    c.plant('footL', 0, m['frames'])
    c.plant('footR', 0, m['frames'])
    for a in ('handL', 'handR'):
        c.plant(a, 0, at - 30)
        c.plant(a, at + 1, m['frames'])
    c.mark(cast=at, cry=at - 14)
    return c


def gyaa_alarm(sk, mod):
    """The alarm: the head flung up, the jaw dropped and the black ridge over the shoulders raised (the tell); a broken bellow, the
    head shaken; it drops its head again."""
    m = MOVES['gyaa_alarm']
    s0, s1 = m['sanity']['window']
    b = mod.base(sk)
    c = Clip('gyaa_alarm', m['frames'], base=b)
    r = rest(b)
    c.key(0, **r)
    up = dict(r, hips=(0.0, -0.02, -0.04), hips_rot=(-3, 0, 0), spine=(-3, 0, 0), chest=(-6, 0, 0), scapL=(0, 0, -6), scapR=(0, 0, 6),
              neck=(-24, 0, 0), head=(-14, 0, 0), jaw=(8, 0, 0))
    c.key(s0 - 26, ease='smooth', **up)
    c.key(s0 - 6, ease='smooth', **dict(up, jaw=(26, 0, 0), neck=(-28, 0, 0)))
    bellow = dict(up, hips=(0.0, -0.03, 0.0), hips_rot=(-1, 0, 0), chest=(-4, 0, 0), neck=(-16, 0, 0), head=(-20, 0, 0), jaw=(32, 0, 0))
    c.key(s0, ease='out', **bellow)
    c.key(s0 + 7, ease='smooth', **dict(bellow, head=(-18, 8, 4), jaw=(24, 0, 0)))  # broken, the head shaken
    c.key(s0 + 14, ease='smooth', **dict(bellow, head=(-20, -8, -4), jaw=(30, 0, 0)))
    c.key(s1, ease='smooth', **dict(bellow, jaw=(18, 0, 0)))
    c.key(s1 + 18, ease='smooth', **dict(r, jaw=(10, 0, 0)))
    c.key(m['frames'], ease='smooth', **r)
    for limb in CONTACTS:
        c.plant(limb, 0, m['frames'])
    c.mark(cry=s0)
    return c


def made():
    return (gyaa_nip, gyaa_brow, gyaa_bolt, gyaa_lean, gyaa_lean_2, gyaa_stamp, gyaa_alarm)
