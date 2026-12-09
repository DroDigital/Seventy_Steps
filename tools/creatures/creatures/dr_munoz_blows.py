"""
Dr Muñoz's blows of the hand (their numbers data/bossMovesFirst.ts): each on its move's frames, what strikes inside the game's hit
sphere on every frame the simulation opens it (check.py), his feet stepping as the simulation carries him (biped_gait.stepped). He has
nothing in his hands: the tale gives him none (2026-12-04, the author: "don't invent anything"; it was an amputating knife), and what is
his to strike with is "the ice-coldness ... of his bloodless-looking hands". The touch: the right hand raised open before his right
shoulder and swept flat across at the chest from his right to his left as the left foot steps in. The hand at the chest, which always
follows it (he "sounded my chest"): the left drawn back to his hip and driven flat at the breast in a falling lunge, the right foot far
ahead; held there, then recovered. The clasp: the left hand, bare and spread, reaches across to his right and sweeps round to his left,
slow, and closes on what it finds; held closed through the blow's stop ("it does not let go").
"""

from __future__ import annotations

import numpy as np

import biped_gait as gaitkit
from biped_blow import centre, ease, held, place, polar, reachable
from keykit import Clip

from dr_munoz_clips import GAME

def carried(b):
    return dict(held(b))


def hand(mod, sk, keys, side, at, after=None, lean=0.0, within=0.0):
    """`keys` with the `side` hand open, flat, its palm placed at `at`; `after` the key before, whose wrist the search starts from."""
    keys = dict(keys, **{'curl' + side: (8.0,), 'thumb' + side: (4.0,)})
    if after is not None:
        keys['wrist' + side] = after['wrist' + side]
    return place(mod, sk, keys, side, 'palm' + side, at, lean=lean, within=within)


THROUGH = dict(hips=(0.0, -0.03, 0.04), hips_rot=(2, 10, 0), spine=(2, 9, 0), chest=(5, 18, -2), neck=(0, -6, 0), head=(1, -10, 1), jaw=(0, 0, 0))


def through(mod, sk, b, after=None):
    """The touch carried through, low at his left: where the hand at the chest takes it up."""
    keys = dict(carried(b), **THROUGH, wristR=(0.0, 0.0, -20.0), elbowR=(-0.3, -0.8, 0.5), handL=b['handL'] + [0.06, 0.04, 0.02])
    return hand(mod, sk, keys, 'R', polar(-58, 0.5, 1.02), after=after)


def plumb(f, ch):
    """The coat's back kept hanging as he lunges: its three back columns turned back by the hips' pitch (the cloth hung from the pitched
    hips would fall in under him, against the rising thighs), twice over: the game's cloth lags the hips as they come back upright and
    hung only plumb swung in between his thighs (6.6 cm into the right). Only the pitch past the chamber's 4 degrees: none at either
    end, where the blow meets the touch before it and the carried pose after."""
    for n in ('tailBL', 'tailB', 'tailBR'):
        ch.add(n, (2.0 * max(0.0, float(ch.v('hips_rot')[0]) - 4.0), 0.0, 0.0))


def munoz_touch(sk, mod):
    m = GAME['moves']['munoz_touch']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('munoz_touch', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    drawn = dict(rest, hips=(0.0, -0.01, -0.02), hips_rot=(0, -6, 0), spine=(-1, -7, 0), chest=(-3, -14, 2), neck=(0, 6, 0), head=(-2, 10, -2),
                 handL=b['handL'] + [0.03, 0.06, 0.08], curlL=(30,))
    lift = hand(mod, sk, dict(drawn, chest=(-1, -6, 1), head=(0, 4, 0), wristR=(-10.0, 0.0, 30.0), elbowR=(-0.6, -0.6, 0.2)), 'R', [-0.3, 1.5, 0.26])
    c.key(12, ease='smooth', **lift)  # raised open before his right shoulder
    prev = hand(mod, sk, dict(drawn, wristR=(-10.0, 0.0, 30.0), elbowR=(-0.3, -0.9, -0.2)), 'R', polar(100, 0.44, 1.37), after=lift)  # (the elbow down: out at his side the arm runs along a pole pointed out, and flips)
    c.key(h0 - 9, ease='smooth', **prev)
    for fr in range(h0 - 7, h1 + 2):  # the touch, a frame at a time: the trunk unwinds, the open hand comes round through the sphere
        go = ease((fr - h0 + 7) / (h1 - h0 + 8))
        turn = -14 + 34 * go
        keys = dict(rest, hips=(0.0, -0.03 * go, 0.02 * go), hips_rot=(2 * go, turn * 0.3, 0), spine=(2 * go, turn * 0.3, 0), chest=(-3 + 8 * go, turn * 0.6, 2 - 4 * go),
                    neck=(0, -turn * 0.3, 0), head=(-2 + 3 * go, -turn * 0.35, -2), handL=b['handL'] + [0.03 + 0.05 * go, 0.06 - 0.03 * go, 0.08 + 0.06 * go], curlL=(30,),
                    wristR=(-10.0, 0.0, 30.0 - 50.0 * go), elbowR=(-0.3, -0.9 + 0.1 * go, -0.2 + 0.7 * go))
        if fr < h0:
            k = ease((fr - h0 + 8) / 8)
            target = polar(100, 0.44, 1.37) + (centre(hit, h0) - polar(100, 0.44, 1.37)) * k
        else:
            target = centre(hit, fr) + [0.0, 0.0, -0.08]
        prev = hand(mod, sk, keys, 'R', target, lean=0.16, within=0.2, after=prev)
        c.key(fr, ease='linear', **prev)
    c.key(f, ease='smooth', **through(mod, sk, b))  # (solved as the hand at the chest solves its first frame: the chain runs on without a seam)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'L', after=min(5, f - m['motion']['window'][1] - 1), roll=14)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 10)
    return c.layer(reachable(mod, sk))


def munoz_chest(sk, mod):
    m = GAME['moves']['munoz_chest']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    w0, w1 = m['motion']['window']
    b = mod.base(sk, hang=False)
    c = Clip('munoz_chest', f, base=b)
    rest = carried(b)
    prev = through(mod, sk, b)
    c.key(0, **prev)
    chamber = dict(rest, hips=(0.0, -0.05, -0.04), hips_rot=(4, 14, 0), spine=(2, 10, 0), chest=(2, 16, 0), neck=(0, -8, 0), head=(-2, -14, 0),
                   handR=b['handR'] + [-0.02, 0.1, 0.06], curlR=(30,), elbowL=(0.6, -0.7, -0.2), wristL=(0.0, 0.0, -10.0))
    prev = hand(mod, sk, chamber, 'L', [0.27, 1.02, 0.16])  # the left hand drawn back to his hip, open
    c.key(9, ease='smooth', handR=(np.asarray(through(mod, sk, b)['handR']) + np.asarray(chamber['handR'])) / 2 + [-0.04, 0.04, 0.16])  # (the right
    # hand brought back round before him, not through his belly)
    c.key(w0 - 2, ease='smooth', **prev)
    for fr in range(w0, h1 + 3):  # the lunge: the trunk falls forward after the hand, which is driven flat at the breast
        go = ease((fr - w0) / (h0 - w0 + 2))
        keys = dict(rest, hips=(0.0, -0.05 - 0.1 * go, -0.04 + 0.16 * go), hips_rot=(4 + 14 * go, 14 - 12 * go, 0), spine=(2 + 8 * go, 10 - 9 * go, 0),
                    chest=(2 + 10 * go, 16 - 14 * go, 0), neck=(0, -8 + 6 * go, 0), head=(-2 - 16 * go, -14 + 10 * go, 0),
                    handR=b['handR'] + [-0.02, 0.1 + 0.04 * go, 0.06 + 0.04 * go], curlR=(30,), elbowL=(0.6 - 0.3 * go, -0.7 + 0.3 * go, -0.2), wristL=(0.0, 0.0, -10.0))
        start = np.array([0.27, 1.02, 0.16])
        at = start + (centre(hit, h0) + [0.0, 0.0, -0.05] - start) * ease((fr - w0) / (h0 - w0)) if fr < h0 else centre(hit, fr) + [0.0, 0.0, -0.05]
        prev = hand(mod, sk, keys, 'L', at, lean=0.2, within=0.15, after=prev)
        prev['handR'] = np.asarray(keys['handR']) + (np.asarray(prev['hips']) - np.asarray(keys['hips'])) * [1.0, 0.0, 1.0]  # (the other hand carried with the lean)
        if fr >= w0 + 4:  # (its first frames eased from the chamber into the lunge)
            c.key(fr, ease='smooth' if fr == w0 + 4 else 'linear', **prev)
    c.key(h1 + 12, ease='smooth', **prev)  # held, the cold hand on what it found
    upright = dict(rest, hips=(0.0, -0.04, 0.02), hips_rot=(4, 2, 0), spine=(2, 0, 0), chest=(2, -2, 0), head=(-2, 0, 0))
    c.key(h1 + 26, ease='smooth', **hand(mod, sk, upright, 'L', [0.14, 1.1, 0.38], after=prev))
    c.key(f, ease='smooth', **rest)
    gaitkit.stepped(c, mod, (w0, w1), m['motion']['distance'], 'R', lift=0.1, after=16, roll=26, leave=0.15)
    c.layer(plumb)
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
                    handR=b['handR'] + [-0.09, 0.06, 0.03], wristL=(10, 0, -10 + 20 * go), elbowL=(0.5 + 0.3 * go, -0.7 + 0.4 * go, 0.3 - 0.5 * go))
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
    return (munoz_touch, munoz_chest, munoz_clasp)
