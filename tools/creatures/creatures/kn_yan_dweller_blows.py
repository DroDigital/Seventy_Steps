"""
The K'n-yan Dweller's close blows (docs/creature_models/kn_yan_dweller.md; data/foeMovesLesser.ts), each on its move's frames, what
strikes held inside the game's hit sphere on every frame the simulation opens it (check.py). The tale gives "a short sword or kindred
weapon at his side" and the sentinels' "partial dematerialisation"; the swordplay is the sheet's, invented to fit. The draw: the blade
drawn low from the right hip and across the waist. The hilt: both sleeves raised, the hilt held high in the right fist, the left hand
on the fist, then the whole tall body dropped forward with it and the pommel brought down. The measure: the point sent out to test the
left shoulder, a lunge; then the long cut down across the body from high on its right to low on its left (`tsathian_measure_2`); then,
turned edge-on, it fades (`tsathian_fade`: the game moves it on that frame) and stands again, the sword held low.
"""

from __future__ import annotations

import numpy as np

import biped_gait as gaitkit
from biped_blow import centre, place, polar
from keykit import Clip

from kn_yan_dweller_clips import GAME, rest

MOVES = GAME['moves']


def _short(hit, fr, back):
    """The game's hit sphere's middle on frame `fr`, brought `back` metres toward it across the ground."""
    at = centre(hit, fr)
    return at - at * [1.0, 0.0, 1.0] * (back / max(np.linalg.norm(at * [1.0, 0.0, 1.0]), 1e-6))


def _bearing(hit, fr):
    (w0, w1), (a0, a1) = hit['window'], hit['arc']
    return a0 + (a1 - a0) * min(1.0, max(0.0, (fr - w0) / max(1, w1 - w0)))


def _cut(mod, sk, keys, hit, fr, back, down=0.0, lag=0.0, lean=0.22):
    """`keys` with the sword's point on the game's hit sphere on frame `fr` (`back` short of its middle), the blade laid out along the
    sphere's bearing (`lag` degrees behind it, as a cut trails its edge) and `down` toward the ground."""
    way = polar(_bearing(hit, fr) - lag, 1.0, 0.0) - [0.0, down, 0.0]
    return place(mod, sk, keys, 'R', 'point', _short(hit, fr, back), toward=way, bone='sword', lean=lean, within=0.12)


def tsathian_draw(sk, mod):
    """The draw: the sword hand drawn back to the right hip, the blade laid back along the thigh (the tell: a short gold line), then
    drawn round low across the waist from its right to its left, the trunk turning with it; it is held across, and brought back."""
    m, hit = MOVES['tsathian_draw'], MOVES['tsathian_draw']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('tsathian_draw', f, base=b)
    r = rest(b)
    c.key(0, **r)
    drawn = dict(r, hips=(0.0, -0.04, 0.0), hips_rot=(4, -14, 0), spine=(2, -6, 0), chest=(2, -18, 0), handR=np.array([-0.36, 0.98, -0.16]),
                 elbowR=(-0.6, 0.0, -0.8), wristR=(-50, 0, 0), handL=r['handL'] + [0.04, 0.06, 0.08])
    c.key(h0 - 7, ease='smooth', **drawn)
    prev = drawn
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = dict(r, hips=(0.0, -0.06, 0.04), hips_rot=(6, -14 + 40 * p, 0), spine=(3, -6 + 16 * p, 0), chest=(3, -18 + 46 * p, 0),
                    elbowR=(-0.6, 0.2, -0.6), wristR=prev['wristR'], handL=r['handL'] + [0.16, 0.06, -0.02])
        prev = _cut(mod, sk, keys, hit, fr, 0.16, lag=12.0)
        c.key(fr, ease='in' if fr == h0 else 'linear', **prev)
    c.key(h1 + 8, ease='out', **dict(prev, chest=(3, 26, 0)))  # held across
    c.key(f, ease='smooth', **r)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'R', after=8)
    c.mark(hit0=h0, hit1=h1)
    return c


def tsathian_hilt(sk, mod):
    """The hilt: both sleeves raised, the right fist high with the blade laid back over the shoulder and the bare left hand on it (the
    tell: brass rings, a flash), then the tall body carried forward and down onto it, the pommel first."""
    m, hit = MOVES['tsathian_hilt'], MOVES['tsathian_hilt']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('tsathian_hilt', f, base=b)
    r = rest(b)
    c.key(0, **r)
    c.key(10, ease='smooth', **dict(r, handR=np.array([-0.46, 1.36, 0.36]), elbowR=(-0.9, 0.2, -0.2), wristR=(-10, 0, 0)))  # the sword brought up clear
    high = dict(r, hips=(0.0, 0.01, -0.03), hips_rot=(-6, 0, 0), spine=(-4, 0, 0), chest=(-8, 0, 0), neck=(-2, 0, 0), head=(-6, 0, 0),
                handR=np.array([-0.2, 1.96, 0.26]), elbowR=(-0.8, 0.4, 0.2), wristR=(20, 0, 0), handL=np.array([0.08, 1.9, 0.28]),
                elbowL=(0.8, 0.4, 0.2), curlL=(40.0,), thumbL=(20.0,))
    c.key(h0 - 14, ease='smooth', **high)
    c.key(h0 - 4, ease='smooth', **dict(high, handR=np.array([-0.2, 2.0, 0.22]), handL=np.array([0.08, 1.94, 0.24])))
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = dict(high, hips=(0.0, -0.1, 0.06), hips_rot=(14, 0, 0), spine=(8, 0, 0), chest=(10, 0, 0), neck=(-6, 0, 0), head=(-8, 0, 0),
                    elbowR=(-0.8, 0.0, -0.4), elbowL=(0.8, 0.0, -0.4), wristR=(60, 0, 0))
        mid = _short(hit, fr, 0.42) + [0.0, 0.18 * (1.0 - p), 0.0]
        keys = place(mod, sk, keys, 'R', 'palmR', mid + [-0.06, 0.0, 0.0], lean=0.2, within=0.15)
        keys = place(mod, sk, keys, 'L', 'palmL', mid + [0.1, 0.06, -0.02])
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
        last = keys
    c.key(h1 + 12, ease='smooth', **dict(last, hips=np.asarray(last['hips']) + [0.0, 0.02, -0.02]))
    c.key(h1 + 24, ease='smooth', **dict(r, hips_rot=(4, 0, 0), chest=(3, 0, 0)))
    c.key(f, ease='smooth', **r)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'R', after=12, roll=14.0)
    c.mark(hit0=h0, hit1=h1)
    return c


def _measure_end(b):
    """Where the measure leaves it: lunged, the sword out before it at the height of a man's shoulder, ready to come round high."""
    r = rest(b)
    return dict(r, hips=(0.0, -0.07, 0.14), hips_rot=(7, 4, 0), chest=(4, 7, 0), handR=np.array([-0.27, 1.1, 0.62]), elbowR=(-0.8, 0.2, -0.4),
                wristR=(-20, -24, 27), handL=r['handL'] + [0.1, 0.05, -0.08])


def tsathian_measure(sk, mod):
    """The measure: the point brought up and levelled at the left shoulder (the tell: a thin glint), then sent out with a lunge across
    the ground; it stays out, measuring."""
    m, hit = MOVES['tsathian_measure'], MOVES['tsathian_measure']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('tsathian_measure', f, base=b)
    r = rest(b)
    c.key(0, **r)
    level = dict(r, hips=(0.0, -0.02, -0.04), hips_rot=(0, -10, 0), chest=(0, -14, 0), handR=np.array([-0.3, 1.24, 0.06]), elbowR=(-0.8, 0.0, -0.6),
                 wristR=(10, 0, 0), handL=r['handL'] + [0.06, 0.04, -0.04])
    c.key(h0 - 8, ease='smooth', **level)
    prev = level
    for fr in range(h0, h1 + 1):
        keys = dict(r, hips=(0.0, -0.08, 0.06), hips_rot=(8, 2, 0), spine=(4, 0, 0), chest=(4, 6, 0), elbowR=(-0.8, 0.2, -0.4), wristR=prev['wristR'],
                    handL=r['handL'] + [0.12, 0.06, -0.1])
        prev = _cut(mod, sk, keys, hit, fr, 0.2)
        c.key(fr, ease='in' if fr == h0 else 'linear', **prev)
    c.key(f, ease='out', **_measure_end(b))
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'R', after=min(5, f - m['motion']['window'][1] - 1), roll=12.0)
    c.mark(hit0=h0, hit1=h1)
    return c


def _cut_end(b):
    """Where the long cut leaves it: low on its left, the blade down across the hem, the trunk turned after it."""
    r = rest(b)
    return dict(r, hips=(0.0, -0.08, 0.02), hips_rot=(8, 20, 0), spine=(4, 8, 0), chest=(6, 16, 0), handR=np.array([0.3, 0.84, 0.62]),
                elbowR=(-0.6, -0.2, -0.8), wristR=(-20, 0, 0), handL=np.array([0.5, 1.08, -0.04]), elbowL=(0.8, 0.2, -0.6))


def tsathian_measure_2(sk, mod):
    """The long cut: from the measure the blade carried up high over its right shoulder (the tell), then down across the body on the
    diagonal to low on its left (a bright slash), the left hand flung out of its way."""
    m, hit = MOVES['tsathian_measure_2'], MOVES['tsathian_measure_2']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('tsathian_measure_2', f, base=b)
    start = _measure_end(b)
    c.key(0, **start)
    up = dict(start, hips=(0.0, -0.02, 0.0), hips_rot=(0, -26, 0), spine=(0, -8, 0), chest=(-4, -26, 0), handR=np.array([-0.4, 1.86, -0.02]), elbowR=(-0.8, 0.4, -0.2),
              wristR=(50, 0, 0), handL=np.array([0.46, 1.2, 0.1]), elbowL=(0.8, 0.2, -0.6))
    c.key(h0 - 8, ease='smooth', **up)
    prev = up
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = dict(start, hips=(0.0, -0.08, 0.04), hips_rot=(8, -30 + 58 * p, 0), spine=(4, -10 + 20 * p, 0), chest=(6, -30 + 60 * p, 0),
                    elbowR=(-0.7, 0.2, -0.6), wristR=prev['wristR'], handL=np.array([0.5, 1.1, -0.04]), elbowL=(0.8, 0.2, -0.6))
        prev = _cut(mod, sk, keys, hit, fr, 0.3, down=0.3 - 0.3 * p, lean=0.3)
        c.key(fr, ease='in' if fr == h0 else 'linear', **prev)
    c.key(f, ease='out', **_cut_end(b))
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'L', after=min(10, f - m['motion']['window'][1] - 1))
    c.mark(hit0=h0, hit1=h1)
    return c


def tsathian_fade(sk, mod):
    """The fade: from the long cut it draws itself up and turns edge-on, the sword along its leg and the bare hand across its chest (the
    tell: a hollow chime), and is gone on the game's frame; where it stands again it turns square and lets the sword hang low."""
    m = MOVES['tsathian_fade']
    f, (e0, _) = m['frames'], m['effect']['window']
    b = mod.base(sk, hang=False)
    c = Clip('tsathian_fade', f, base=b)
    r = rest(b)
    c.key(0, **_cut_end(b))
    edge = dict(r, hips_rot=(0, 30, 0), spine=(0, 8, 0), chest=(0, 10, 0), neck=(0, -22, 0), head=(0, -20, 0),
                handR=np.asarray(r['handR']) + [-0.04, 0.0, 0.0], handL=np.array([0.04, 1.3, 0.42]), elbowL=(0.8, -0.2, -0.4), curlL=(30.0,))
    c.key(e0 - 6, ease='smooth', **edge)
    c.key(e0, ease='smooth', **dict(edge, hips=(0.0, 0.01, 0.0)))
    c.key(e0 + 8, ease='hold', **dict(edge, hips=(0.0, 0.01, 0.0)))  # (gone, and stood again where the game put it)
    c.key(e0 + 22, ease='smooth', **dict(r, hips_rot=(0, 10, 0), chest=(0, 4, 0)))
    c.key(f, ease='smooth', **r)
    for a in ('heelR', 'ballR'):
        c.plant(a, 0, e0)
        c.plant(a, e0 + 1, f)
    c.mark(cry=e0 - 6)
    return c


def made():
    return (tsathian_draw, tsathian_hilt, tsathian_measure, tsathian_measure_2, tsathian_fade)
