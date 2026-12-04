"""
Dr Muñoz's blows of the hand (docs/CREATURE_REVIEWS.md, decided 2026-12-02; their numbers data/bossMovesFirst.ts): each on its move's
frames, what strikes inside the game's hit sphere on every frame the simulation opens it (check.py), his feet stepping as the simulation
carries him (biped_gait.stepped). The cut: the amputating knife drawn from the coat's inner breast pocket by the right hand, drawn back
at his right shoulder, cut flat across at the chest from his right to his left as the left foot steps in ("a physician's cut, quick and
narrow"). The incision, which always follows it: the point brought back to his right hip and driven low at the belly in a falling lunge,
the right foot far ahead; held, recovered, and the knife put away. The clasp: the left hand, bare and spread, reaches across to his
right and sweeps round to his left, slow, and closes on what it finds; held closed through the blow's stop ("it does not let go").
"""

from __future__ import annotations

import numpy as np

import biped_gait as gaitkit
from biped_blow import centre, ease, held, place, point, polar, reachable
from keykit import Clip

from dr_munoz_clips import GAME

SHOULDER = np.array([-0.185, 1.33, 0.0])  # about where his right shoulder is carried: what the blade points out from


def carried(b):
    return dict(held(b), drawn=(0.0,), held=(0.0,))


def knife(mod, sk, keys, tip, toward=None, after=None, lean=0.0, within=0.0):
    """`keys` with the knife drawn and the right fist placed so that its point is at `tip`, the blade pointing `toward` (or out from the
    shoulder); `after` the key before, whose wrist the search starts from."""
    keys = dict(keys, drawn=(1.0,))
    if after is not None:
        keys['wristR'] = after['wristR']
    way = np.asarray(tip, float) - SHOULDER if toward is None else np.asarray(toward, float)
    return place(mod, sk, keys, 'R', 'knifeTip', tip, toward=way, bone='knife', lean=lean, within=within)


def to_pocket(mod, sk, keys):
    """The right hand at the coat's breast, where the knife is put away or drawn from."""
    return place(mod, sk, dict(keys, wristR=(-30.0, 0.0, 40.0), curlR=(60.0,), thumbR=(40.0,), elbowR=(-0.5, -0.7, 0.3)), 'R', 'palmR',
                 point(mod, sk, keys, 'pocket') + [-0.01, 0.0, 0.06])  # (at the lapel, the hand not in the cloth)


def before(mod, sk, keys):
    """The right hand out before his breast, clear of the coat: the way to the pocket and from it."""
    return place(mod, sk, dict(keys, wristR=(-20.0, 0.0, 20.0), curlR=(50.0,), thumbR=(30.0,), elbowR=(-0.6, -0.7, 0.2)), 'R', 'palmR', [-0.09, 1.12, 0.33])


THROUGH = dict(hips=(0.0, -0.03, 0.04), hips_rot=(2, 10, 0), spine=(2, 9, 0), chest=(5, 18, -2), neck=(0, -6, 0), head=(1, -10, 1), jaw=(0, 0, 0))


def through(mod, sk, b, after=None):
    """The cut carried through, low at his left: where the incision takes it up."""
    keys = dict(carried(b), **THROUGH, curlR=(84,), thumbR=(48,), handL=b['handL'] + [0.06, 0.04, 0.02])
    return knife(mod, sk, keys, polar(-58, 0.62, 0.98), toward=(0.75, -0.25, 0.55), after=after)


def munoz_scalpel(sk, mod):
    m = GAME['moves']['munoz_scalpel']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('munoz_scalpel', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    reach = to_pocket(mod, sk, dict(rest, chest=(0, 6, 0), head=(4, 4, 0)))
    c.key(5, ease='smooth', **before(mod, sk, dict(rest, chest=(0, 3, 0), head=(2, 2, 0))))
    c.key(9, ease='smooth', **reach)
    c.key(14, ease='smooth', **dict(reach, drawn=(1.0,)))  # drawn
    drawn = dict(rest, hips=(0.0, -0.01, -0.02), hips_rot=(0, -6, 0), spine=(-1, -7, 0), chest=(-3, -14, 2), neck=(0, 6, 0), head=(-2, 10, -2),
                 curlR=(84,), thumbR=(48,), handL=b['handL'] + [0.03, 0.06, 0.08], curlL=(30,))
    lift = knife(mod, sk, dict(drawn, chest=(-1, -6, 1), head=(0, 4, 0)), [-0.24, 1.6, 0.3], toward=(-0.1, 1.0, 0.05), after=reach)
    c.key(19, ease='out', **lift)  # up before his right shoulder
    prev = knife(mod, sk, drawn, polar(112, 0.6, 1.42), toward=(-0.4, 0.75, -0.35), after=lift)
    c.key(h0 - 9, ease='smooth', **prev)
    for fr in range(h0 - 7, h1 + 2):  # the cut, a frame at a time: the trunk unwinds, the point comes round through the sphere
        go = ease((fr - h0 + 7) / (h1 - h0 + 8))
        turn = -14 + 34 * go
        keys = dict(rest, hips=(0.0, -0.03 * go, 0.02 * go), hips_rot=(2 * go, turn * 0.3, 0), spine=(2 * go, turn * 0.3, 0), chest=(-3 + 8 * go, turn * 0.6, 2 - 4 * go),
                    neck=(0, -turn * 0.3, 0), head=(-2 + 3 * go, -turn * 0.35, -2), curlR=(84,), thumbR=(48,), handL=b['handL'] + [0.03, 0.06 - 0.03 * go, 0.08], curlL=(30,))
        if fr < h0:
            k = ease((fr - h0 + 8) / 8)
            target = polar(112, 0.6, 1.42) + (centre(hit, h0) - polar(112, 0.6, 1.42)) * k
            way = np.array([-0.4, 0.75, -0.35]) * (1 - k) + (target - SHOULDER) * k
        else:
            target = centre(hit, fr) + [0.0, 0.03, -0.08]
            way = target - SHOULDER
        prev = knife(mod, sk, keys, target, toward=way, lean=0.08, within=0.2, after=prev)
        c.key(fr, ease='linear', **prev)
    c.key(f, ease='smooth', **through(mod, sk, b))  # (solved as the incision solves its first frame: the chain runs on without a seam)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'L', after=min(5, f - m['motion']['window'][1] - 1), roll=14)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 10)
    return c.layer(reachable(mod, sk))


def munoz_incision(sk, mod):
    m = GAME['moves']['munoz_incision']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    w0, w1 = m['motion']['window']
    b = mod.base(sk, hang=False)
    c = Clip('munoz_incision', f, base=b)
    rest = carried(b)
    prev = through(mod, sk, b)
    c.key(0, **prev)
    chamber = dict(rest, hips=(0.0, -0.05, -0.04), hips_rot=(4, -14, 0), spine=(2, -10, 0), chest=(2, -16, 0), neck=(0, 8, 0), head=(-2, 14, 0),
                   curlR=(84,), thumbR=(48,), handL=b['handL'] + [0.05, 0.12, 0.08], curlL=(40,))
    sweep = dict(chamber, hips_rot=(3, -2, 0), spine=(2, 0, 0), chest=(3, -2, 0), head=(0, 4, 0), handL=b['handL'] + [0.06, 0.08, 0.06])
    prev = knife(mod, sk, sweep, [-0.04, 1.02, 0.56], toward=(-0.6, -0.1, 0.8), after=prev)
    c.key(9, ease='smooth', **prev)  # out before him
    prev = knife(mod, sk, chamber, [-0.29, 0.98, 0.22], toward=(0.05, -0.15, 1.0), after=prev)  # the point drawn back to his right hip, aimed
    c.key(w0 - 2, ease='smooth', **prev)
    for fr in range(w0, h1 + 3):  # the lunge: the trunk falls forward after the point, the arm drives it home low
        go = ease((fr - w0) / (h0 - w0 + 2))
        keys = dict(rest, hips=(0.0, -0.05 - 0.12 * go, -0.04 + 0.16 * go), hips_rot=(4 + 18 * go, -14 + 10 * go, 0), spine=(2 + 10 * go, -10 + 8 * go, 0),
                    chest=(2 + 14 * go, -16 + 10 * go, 0), neck=(0, 8 - 6 * go, 0), head=(-2 - 22 * go, 14 - 10 * go, 0), curlR=(84,), thumbR=(48,),
                    handL=b['handL'] + [0.04, 0.16 * go, -0.22 * go], curlL=(40,))
        tip = np.array([-0.22 * (1 - go), 0.98 - 0.26 * go, 0.18 + 1.14 * go]) if fr < h0 else centre(hit, fr) + [0.0, 0.0, -0.05]
        prev = knife(mod, sk, keys, tip, toward=(0.0, -0.12, 1.0), lean=0.2, within=0.15, after=prev)
        if fr >= w0 + 4:  # (its first frames eased from the chamber into the lunge: solved a frame at a time, the wrist's grip drops in one)
            c.key(fr, ease='smooth' if fr == w0 + 4 else 'linear', **prev)
    c.key(h1 + 12, ease='smooth', **prev)  # held, the point in what it found
    upright = dict(rest, hips=(0.0, -0.04, 0.02), hips_rot=(4, -2, 0), spine=(2, 0, 0), chest=(2, 2, 0), head=(-2, 0, 0), curlR=(84,), thumbR=(48,))
    prev = knife(mod, sk, upright, [-0.2, 1.02, 0.42], toward=(0.0, 0.3, 1.0), after=prev)
    c.key(h1 + 26, ease='smooth', **prev)
    put = to_pocket(mod, sk, dict(rest, chest=(0, 6, 0), head=(4, 4, 0), drawn=(1.0,)))
    c.key(f - 18, ease='smooth', **put)
    c.key(f - 13, ease='smooth', **dict(put, drawn=(0.0,)))  # put away
    c.key(f - 8, ease='smooth', **before(mod, sk, dict(rest, chest=(0, 3, 0), head=(2, 2, 0))))
    c.key(f, ease='smooth', **rest)
    gaitkit.stepped(c, mod, (w0, w1), m['motion']['distance'], 'R', lift=0.1, after=16, roll=26, leave=0.15)
    c.mark(hit0=h0, hit1=h1, cry=w0 - 6)
    return c.layer(reachable(mod, sk))


def munoz_clasp(sk, mod):
    m = GAME['moves']['munoz_clasp']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('munoz_clasp', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    wide = dict(rest, hips_rot=(0, -10, 0), spine=(0, -10, 0), chest=(-2, -20, 2), neck=(0, 8, 0), head=(-2, 12, 0), curlL=(4,), thumbL=(0,),
                handR=b['handR'] + [-0.06, 0.08, 0.0])
    start = polar(70, 0.62, 1.2)
    c.key(8, ease='smooth', **place(mod, sk, dict(rest, chest=(-1, -6, 1), curlL=(10,), wristL=(0, 0, -6), elbowL=(0.6, -0.6, 0.0)), 'L', 'palmL', [0.18, 1.16, 0.42]))
    prev = place(mod, sk, dict(wide, wristL=(10, 0, -10), elbowL=(0.5, -0.7, 0.3)), 'L', 'palmL', start, lean=0.04, within=0.3)
    c.key(h0 - 12, ease='smooth', **prev)  # slow: the hand reaches across to his right, open
    for fr in range(h0 - 8, h1 + 1):
        go = ease((fr - h0 + 8) / (h1 - h0 + 8))
        turn = -20 + 40 * go
        keys = dict(rest, hips=(0.0, -0.02, 0.03 * go), hips_rot=(2 * go, turn * 0.4, 0), spine=(2 * go, turn * 0.4, 0), chest=(-2 + 6 * go, turn * 0.8, 0),
                    neck=(0, -turn * 0.3, 0), head=(-2, -turn * 0.4, 0), curlL=(4 + 30 * max(0.0, (fr - h1 + 3) / 3),), thumbL=(0,),
                    handR=b['handR'] + [-0.06, 0.06, 0.0], wristL=(10, 0, -10 + 20 * go), elbowL=(0.5 + 0.3 * go, -0.7 + 0.4 * go, 0.3 - 0.5 * go))
        target = start + (centre(hit, h0) - start) * ease((fr - h0 + 8) / 8) if fr < h0 else centre(hit, fr) + [0.0, 0.0, -0.1]
        prev = place(mod, sk, keys, 'L', 'palmL', target, lean=0.08, within=0.25)
        c.key(fr, ease='linear', **prev)
    grip = dict(prev, curlL=(88,), thumbL=(60,))
    c.key(h1 + 3, ease='snap', **grip)  # closed
    c.key(h1 + 16, ease='smooth', **grip)  # and held: it does not let go
    c.key(h1 + 30, ease='smooth', **dict(rest, handL=b['handL'] + [0.04, 0.12, 0.12], curlL=(30,)))
    c.key(f, ease='smooth', **rest)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'L', after=10, roll=10)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 14)
    return c.layer(reachable(mod, sk))


def blows():
    return (munoz_scalpel, munoz_incision, munoz_clasp)
