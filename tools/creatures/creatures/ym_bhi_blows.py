"""
The Y'm-bhi's blows (docs/creature_models/ym_bhi.md; data/foeMovesLesser.ts), each on its move's frames, what strikes held inside the
game's hit sphere on every frame the simulation opens it (check.py). The tale gives no blow: these are work continued past its purpose,
as the sheet asks, and each is begun by the shoulder, the elbow locking late and the fingers closing last. The check: the left forearm,
its graft seam, swung out across the path as a bar is set. The tamp: both fists stacked high and brought down on a square of ground in
front, as earth is tamped. The take: the right hand reaching to lift what is not there, the fingers closing on nothing; then the left
pounding the same place, flat (`bhi_take_2`). The cast: a piece of paving scooped up with the right hand and thrown flat. The tread: the
left foot raised and held over its place, then the heel knocked down. All of it invented to fit (the sheet lists it).
"""

from __future__ import annotations

import numpy as np

import biped_gait as gaitkit
from biped_blow import centre, place
from keykit import Clip

from ym_bhi_clips import GAME, rest

MOVES = GAME['moves']


def _short(hit, fr, back):
    """The game's hit sphere's middle on frame `fr`, brought `back` metres toward it across the ground."""
    at = centre(hit, fr)
    return at - at * [1.0, 0.0, 1.0] * (back / max(np.linalg.norm(at * [1.0, 0.0, 1.0]), 1e-6))


def bhi_check(sk, mod):
    """The check: the left shoulder drawn back and the arm out to its left (the tell), then swung round across before it at the
    height of a man's ribs, the elbow locked late, the forearm leading; held, and drawn back in."""
    m, hit = MOVES['bhi_check'], MOVES['bhi_check']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('bhi_check', f, base=b)
    r = rest(b)
    c.key(0, **r)
    drawn = dict(r, hips_rot=(4, 14, 0), spine=(0, 6, 0), chest=(0, 16, -2), clavL=(0, -6, 6), handL=np.array([0.74, 1.0, 0.02]),
                 elbowL=(0.4, 0.8, -0.4), wristL=(0, 0, 0), curlL=(30.0,), handR=r['handR'] + [-0.06, 0.04, -0.06])
    c.key(h0 - 13, ease='smooth', **drawn)
    c.key(h0 - 7, ease='smooth', **dict(drawn, chest=(0, 18, -2)))  # held a moment: the tell
    first = dict(r, hips_rot=(4, 14, 0), spine=(0, 6, 0), chest=(0, 16, 2), elbowL=(0.4, 0.8, -0.4), wristL=(0, 0, 0), curlL=(30.0,),
                 handR=r['handR'] + [-0.06, 0.04, -0.06])
    swing = place(mod, sk, first, 'L', 'foreL', _short(hit, h0, 0.45), lean=0.15, within=0.3)
    c.key(h0 - 3, ease='smooth', **swing)  # the elbow turned under on the way in, so the arm comes round whole
    prev = drawn
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = dict(r, hips_rot=(4, 14 - 30 * p, 0), spine=(0, 6 - 12 * p, 0), chest=(0, 16 - 34 * p, 2), clavL=(0, 6 * p, 0),
                    elbowL=(0.4, 0.8, -0.4), wristL=prev['wristL'], curlL=(30.0 + 30.0 * p,), handR=r['handR'] + [-0.06, 0.04, -0.06])
        prev = place(mod, sk, keys, 'L', 'foreL', _short(hit, fr, 0.12), lean=0.15, within=0.2)
        c.key(fr, ease='linear', **prev)
    c.key(h1 + 8, ease='out', **dict(prev, chest=(0, -20, 2)))  # held across, the fingers closed last
    c.key(f, ease='smooth', **r)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'L', after=10)
    c.mark(hit0=h0, hit1=h1)
    return c


def bhi_tamp(sk, mod):
    """The tamp: the shoulders lifted first, the two fists brought up high, one over the other (the tell, long), then the whole bowed
    trunk dropped with them onto a square of ground before it; held there, pressed, and raised."""
    m, hit = MOVES['bhi_tamp'], MOVES['bhi_tamp']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('bhi_tamp', f, base=b)
    r = rest(b)
    c.key(0, **r)
    c.key(12, ease='smooth', **dict(r, clavL=(0, 0, -8), clavR=(0, 0, 8)))  # the shoulders start it
    high = dict(r, hips=(0.0, 0.02, -0.04), hips_rot=(-8, 0, 0), spine=(-6, 0, 0), chest=(-10, 0, 0), neck=(-4, 0, 0), head=(-6, 0, 0),
                clavL=(0, 0, -10), clavR=(0, 0, 10), handL=np.array([0.17, 1.8, 0.3]), handR=np.array([-0.17, 1.96, 0.22]),
                elbowL=(0.8, 0.2, 0.4), elbowR=(-0.8, 0.2, 0.4), curlL=(70.0,), curlR=(70.0,), thumbL=(30.0,), thumbR=(30.0,))
    c.key(h0 - 14, ease='smooth', **high)
    c.key(h0 - 4, ease='smooth', **dict(high, handL=np.array([0.17, 1.84, 0.26]), handR=np.array([-0.17, 2.0, 0.18])))  # stacked, held
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = dict(high, hips=(0.0, -0.12, 0.06), hips_rot=(14, 0, 0), spine=(8, 0, 0), chest=(10, 0, 0), neck=(-8, 0, 0), head=(-10, 0, 0),
                    clavL=(0, 0, 0), clavR=(0, 0, 0), elbowL=(0.8, 0.0, -0.4), elbowR=(-0.8, 0.0, -0.4))
        mid = centre(hit, fr) * [1.0, 1.0, 0.75] + [0.0, 0.2 * (1.0 - p), 0.0]
        keys = place(mod, sk, keys, 'L', 'palmL', mid + [0.13, 0.06, 0.0], lean=0.15, within=0.3)
        keys = place(mod, sk, keys, 'R', 'palmR', mid + [-0.13, 0.0, 0.0])
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
        last = keys
    c.key(h1 + 10, ease='smooth', **dict(last, hips=np.asarray(last['hips']) + [0.0, -0.02, 0.0]))  # pressed
    c.key(h1 + 24, ease='smooth', **dict(r, hips_rot=(6, 0, 0), chest=(4, 0, 0)))
    c.key(f, ease='smooth', **r)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'R', after=12)
    c.mark(hit0=h0, hit1=h1)
    return c


def _take_end(b):
    """Where the take leaves it: the right hand closed on nothing before it, the left drawn up beside the shoulder to pound."""
    r = rest(b)
    return dict(r, hips=(0.0, -0.04, 0.06), hips_rot=(6, -8, 0), chest=(4, -10, 0), handR=np.array([-0.16, 1.02, 0.82]), elbowR=(-0.6, 0.2, -0.6),
                curlR=(80.0,), thumbR=(40.0,), handL=np.array([0.42, 1.48, 0.2]), elbowL=(0.8, 0.2, -0.4), curlL=(10.0,), clavL=(0, 0, -6))


def bhi_take(sk, mod):
    """The take: the right shoulder rolled forward, the hand opened wide round what is not there (the tell: the fingers spread), the
    arm thrust out at the height of a man's chest and the fingers closed on it last."""
    m, hit = MOVES['bhi_take'], MOVES['bhi_take']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('bhi_take', f, base=b)
    r = rest(b)
    c.key(0, **r)
    spread = dict(r, hips_rot=(2, 10, 0), chest=(0, 12, 0), clavR=(0, 8, 0), handR=np.array([-0.5, 1.12, 0.18]), elbowR=(-0.8, 0.0, -0.6),
                  wristR=(-20, 0, 0), curlR=(-10.0,), thumbR=(-10.0,))
    c.key(h0 - 12, ease='smooth', **spread)
    c.key(h0 - 3, ease='smooth', **dict(spread, handR=np.array([-0.52, 1.14, 0.12])))
    prev = spread
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = dict(r, hips=(0.0, -0.04, 0.04), hips_rot=(6, 10 - 18 * p, 0), chest=(4, 12 - 22 * p, 0), clavR=(0, 8 - 8 * p, 0),
                    elbowR=(-0.6, 0.2, -0.6), wristR=prev['wristR'], curlR=(-10.0 + 50.0 * p,), thumbR=(-10.0 + 30.0 * p,),
                    handL=r['handL'] + [0.06, 0.1, -0.02])
        prev = place(mod, sk, keys, 'R', 'palmR', _short(hit, fr, 0.1), lean=0.2, within=0.25)
        c.key(fr, ease='in' if fr == h0 else 'linear', **prev)
    c.key(f, ease='out', **_take_end(b))
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'R', after=min(8, f - m['motion']['window'][1] - 1))
    c.mark(hit0=h0, hit1=h1)
    return c


def bhi_take_2(sk, mod):
    """The second: the left hand, raised beside the shoulder, brought down flat on the same place, a slap; it stays there a while, as
    if what it pounded might still be taken, and is drawn back."""
    m, hit = MOVES['bhi_take_2'], MOVES['bhi_take_2']['hit']
    f, (h0, h1) = m['frames'], hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('bhi_take_2', f, base=b)
    r = rest(b)
    start = _take_end(b)
    c.key(0, **start)
    up = dict(start, handL=np.array([0.36, 1.62, 0.3]), clavL=(0, 0, -10), curlL=(0.0,), thumbL=(0.0,), wristL=(-20, 0, 0))
    c.key(h0 - 8, ease='smooth', **up)
    for fr in range(h0, h1 + 1):
        p = (fr - h0) / max(1, h1 - h0)
        keys = dict(start, hips=(0.0, -0.1, 0.06), hips_rot=(12, 4 * p, 0), spine=(4, 0, 0), chest=(8, 6 * p, 0), clavL=(0, 0, 0),
                    elbowL=(0.8, 0.2, -0.4), curlL=(0.0,), thumbL=(0.0,), wristL=(-30, 0, 0), handR=np.array([-0.4, 0.9, 0.42]))
        keys = place(mod, sk, keys, 'L', 'palmL', _short(hit, fr, 0.1) + [0.0, 0.12 * (1.0 - p), 0.0], lean=0.15, within=0.3)
        c.key(fr, ease='in' if fr == h0 else 'linear', **keys)
        last = keys
    c.key(h1 + 14, ease='smooth', **dict(last, curlL=(30.0,)))  # left there, the fingers closing last
    c.key(h1 + 26, ease='smooth', **dict(r, hips_rot=(4, 0, 0)))
    c.key(f, ease='smooth', **r)
    c.mark(hit0=h0, hit1=h1)
    return c


def bhi_cast(sk, mod):
    """The cast: bowed lower, the right hand drags across the ground and scoops up a piece of paving (the tell: the scrape), rises
    with it drawn back at the hip, and throws it flat, side-arm, at the height of its chest."""
    m = MOVES['bhi_cast']
    at = m['volley']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('bhi_cast', m['frames'], base=b)
    r = rest(b)
    c.key(0, **r)
    down = dict(r, hips=(0.0, -0.26, -0.02), hips_rot=(18, -10, 0), spine=(8, -4, 0), chest=(8, -8, 0), neck=(-12, 4, 0), head=(-10, 4, 0),
                kneeL=(0.4, 0.0, 1.0), kneeR=(-0.4, 0.0, 1.0), handR=np.array([-0.34, 0.12, 0.58]), elbowR=(-0.8, 0.2, -0.4), curlR=(10.0,),
                handL=r['handL'] + [0.04, 0.0, 0.12])
    c.key(16, ease='smooth', **down)
    c.key(26, ease='smooth', **dict(down, handR=np.array([-0.3, 0.1, 0.36]), curlR=(30.0,)))  # dragged back across the ground
    full = dict(down, handR=np.array([-0.34, 0.12, 0.3]), curlR=(60.0,), thumbR=(40.0,))  # the piece in the closed hand
    c.key(32, ease='smooth', **full)
    back = dict(r, hips=(0.0, -0.04, -0.04), hips_rot=(4, 26, 0), spine=(0, 8, 0), chest=(0, 22, 0), neck=(0, -10, 0), head=(0, -14, 0),
                clavR=(0, -8, 0), handR=np.array([-0.72, 1.02, -0.32]), elbowR=(-0.8, 0.0, -0.6), curlR=(60.0,), thumbR=(40.0,),
                handL=np.array([0.5, 1.02, 0.3]), elbowL=(0.8, 0.2, -0.4))
    c.key(at - 10, ease='smooth', **back)  # risen, drawn back at the hip
    aim = np.array([0.0, GAME['aim'], GAME['radius'] + 0.3])  # (systems/projectiles.ts launch: the volley's source)
    out = dict(r, hips=(0.0, -0.04, 0.06), hips_rot=(6, -12, 0), spine=(2, -4, 0), chest=(4, -16, 0), neck=(-4, 4, 0), head=(-4, 0, 0),
               elbowR=(-0.8, 0.0, -0.6), curlR=(40.0,), thumbR=(20.0,), wristR=(0, 0, 0), handL=np.array([0.5, 0.9, 0.1]), elbowL=(0.8, 0.2, -0.4))
    out = dict(out, handR=aim + [0.0, 0.0, -0.05])
    out = place(mod, sk, out, 'R', 'palmR', aim, lean=0.2, within=0.05)
    c.key(at - 5, ease='in', **dict(back, hips_rot=(5, 8, 0), chest=(2, 4, 0), handR=np.array([-0.66, 1.06, 0.12])))  # coming round
    c.key(at, ease='linear', **out)
    c.key(at + 10, ease='out', **dict(out, handR=np.array([-0.08, 0.74, 0.62]), elbowR=(-0.8, -0.2, -0.4), curlR=(10.0,), thumbR=(6.0,)))  # flung through
    c.key(at + 28, ease='smooth', **dict(r, hips_rot=(4, 0, 0)))
    c.key(m['frames'], ease='smooth', **r)
    c.mark(loose=at, cry=26)
    return c


def bhi_tread(sk, mod):
    """The tread: the weight taken on the right foot, the left lifted high and held over its place (the tell, long), the shoulders
    hunched; then the heel knocked down hard, the trunk dropped with it, and the arms jarred."""
    m = MOVES['bhi_tread']
    at = m['wave']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('bhi_tread', m['frames'], base=b)
    r = rest(b)
    c.key(0, **r)
    foot = np.asarray(r['footL'], float)
    over = dict(r, hips=(-0.07, 0.02, 0.0), hips_rot=(0, 0, -6), spine=(0, 0, 3), chest=(0, 0, 4), clavL=(0, 0, -6), clavR=(0, 0, 6),
                footL=foot + [0.0, 0.3, 0.16], footL_rot=(-6, 0, 0), kneeL=(0.2, 0.0, 1.0), handL=r['handL'] + [0.12, 0.08, 0.0],
                handR=r['handR'] + [-0.06, 0.04, 0.0])
    c.key(at - 34, ease='smooth', **over)
    c.key(at - 4, ease='smooth', **dict(over, footL=foot + [0.0, 0.34, 0.18]))  # held over its place: the tell
    down = dict(r, hips=(-0.02, -0.08, 0.02), hips_rot=(8, 0, 0), spine=(3, 0, 0), chest=(6, 0, 0), footL=foot + [0.0, 0.0, 0.16],
                footL_rot=(-10, 0, 0), handL=r['handL'] + [0.08, -0.06, 0.06], handR=r['handR'] + [-0.08, -0.06, 0.06])
    c.key(at, ease='in', **down)
    c.key(at + 4, ease='out', **dict(down, footL_rot=(0, 0, 0)))  # the heel knocked, then the sole flat
    c.key(at + 30, ease='smooth', **dict(down, hips=(0.0, -0.03, 0.0), footL_rot=(0, 0, 0), hips_rot=(4, 0, 0)))
    c.key(at + 38, ease='smooth', **dict(r, footL=foot + [0.0, 0.06, 0.08]))
    c.key(m['frames'], ease='smooth', **r)
    c.plant('heelR', 0, m['frames'])
    c.plant('ballR', 0, m['frames'])
    c.plant('heelL', at + 5, at + 30)
    c.mark(cast=at, cry=at - 30)
    return c


def made():
    return (bhi_check, bhi_tamp, bhi_take, bhi_take_2, bhi_cast, bhi_tread)
