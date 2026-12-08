"""
The cultist's blows (docs/CREATURE_MODELS.md §8 to §10; its moveset is data/foeMovesLesser.ts, its sheet
docs/creature_models/movesets_phase3.md): each on its move's frames, the right fist's knuckles inside the game's hit sphere on every
frame the simulation opens it (check.py holds both: `biped_blow.place` lands the knuckles where the game wounds and turns the hand the
way it goes), its feet stepping as the simulation carries it (biped_gait.stepped). It has nothing in its hands (2026-12-04, the
author: "don't invent anything": the tale names no knife), and its blows are the raid's "Wild blows" ("The Call of Cthulhu", II). The
cut: the right fist drawn back at its shoulder and swung across from its right to its left, short and quick. The offering: both fists
raised together over its head, held there as at an altar, and clubbed down late and straight. The jostle: a wild rush, the head down
and the right shoulder first, off its feet and into what is before it. The rite's three are in
cthulhu_cultist_rite.py, its cries in _cries.py.
"""

from __future__ import annotations

import numpy as np

import biped
import biped_gait as gaitkit
from biped_blow import centre, ease, held, place, point, polar, reachable
from keykit import Clip

from cthulhu_cultist_clips import GAME

SHOULDER = np.array([-0.15, 1.36, 0.08])  # about where its right shoulder is carried: what the fist points out from


def fist(mod, sk, keys, tip, toward=None, lean=0.0, within=0.0, after=None, turn=True):
    """`keys` with the right fist, closed, placed so its knuckles are at `tip`, the hand pointing `toward` (or out from the shoulder);
    `after` the key before, whose wrist the search starts from (so a hand turned frame by frame turns on, not over); `turn` False keeps
    that wrist as it is and only moves the fist."""
    keys = dict(keys, curlR=(88,), thumbR=(50,))
    if after is not None:
        keys = dict(keys, wristR=after['wristR'])
    way = np.asarray(tip, float) - SHOULDER if toward is None else np.asarray(toward, float)
    return place(mod, sk, keys, 'R', 'fistR', tip, toward=way if turn else None, bone='handR', lean=lean, within=within)


def cultist_cut(sk, mod):
    """Its quick blow: the right fist drawn back and up at its shoulder, the trunk wound after it; swung round through the game's
    sphere from its right to its left as the trunk unwinds and the left foot steps in; carried through low at its left, and home."""
    m = GAME['moves']['cultist_cut']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('cultist_cut', f, base=b)
    rest = held(b)
    c.key(0, **rest)
    drawn = dict(rest, hips=(0.0, -0.01, -0.02), hips_rot=(0, -6, 0), spine=(-2, -7, 0), chest=(-5, -14, 3), neck=(0, 7, 0), head=(-4, 12, -3), jaw=(16, 0, 0),
                 curlR=(84,), thumbR=(48,), elbowR=(0.0, -0.55, -0.85), handL=b['handL'] + [0.04, 0.1, 0.14], curlL=(40,))
    back = polar(116, 0.66, 1.56)
    prev = dict(drawn, hips_rot=(0, -3, 0), spine=(-1, -3, 0), chest=(-3, -7, 2), head=(-2, 6, -2), handR=np.array([-0.5, 1.2, -0.06]), wristR=(-30, -20, 0))
    c.key(5, ease='smooth', **prev)  # (out at its side first: the fist goes round its shoulder, not through it)
    prev = fist(mod, sk, drawn, back, toward=(-0.4, 0.8, -0.3), after=prev)
    c.key(h0 - 8, ease='out', **prev)
    for fr in range(h0 - 7, h1 + 2):  # the swing, a frame at a time: the trunk unwinds, the fist comes round through the sphere
        go = ease((fr - h0 + 7) / (h1 - h0 + 8))
        p = min(1.0, max(0.0, (fr - h0) / (h1 - h0)))
        turn = -16 + 42 * go
        keys = dict(rest, hips=(0.0, -0.04 * go, 0.01 * go), hips_rot=(3 * go, turn * 0.3, 0), spine=(3 * go, turn * 0.3, 0), chest=(-5 + 14 * go, turn * 0.6, 3 - 5 * go),
                    neck=(0, -turn * 0.3, 0), head=(-4 + 4 * go, -turn * 0.4, -3), jaw=(22, 0, 0), curlR=(84,), thumbR=(48,), elbowR=(-0.8 * go, -0.55 + 0.25 * go, -0.85 + 0.25 * go),
                    handL=b['handL'] + [0.04, 0.1 - 0.04 * go, 0.14], curlL=(40 + 20 * go,))
        if fr < h0:  # still coming, from where it was drawn toward the arc's first point
            k = ease((fr - h0 + 8) / 8)
            target = back + (centre(hit, h0) - back) * k
            way = np.array([-0.4, 0.8, -0.3]) * (1 - k) + (target - SHOULDER) * k
        else:
            target = centre(hit, fr) + [0.0, 0.05 - 0.12 * p, -0.06]
            way = target - SHOULDER
        prev = fist(mod, sk, keys, target, toward=way, lean=0.08, within=0.25, after=prev)
        c.key(fr, ease='linear', **prev)
    through = dict(rest, hips=(0.0, -0.04, 0.05), hips_rot=(3, 9, 0), spine=(4, 10, 0), chest=(10, 22, -3), neck=(0, -8, 0), head=(2, -12, 2), jaw=(14, 0, 0),
                   curlR=(84,), thumbR=(48,), elbowR=(-0.6, -0.5, -0.6), handL=b['handL'] + [0.18, 0.1, -0.16], curlL=(50,))
    c.key(h1 + 8, ease='out', **fist(mod, sk, through, polar(-62, 0.72, 0.92), toward=(0.8, -0.2, 0.5)))
    c.key(h1 + 13, ease='smooth', **fist(mod, sk, dict(through, hips_rot=(2, 4, 0), spine=(2, 4, 0), chest=(6, 10, -1), head=(1, -6, 1)), polar(-20, 0.62, 0.9),
                                          toward=(0.3, -0.1, 1.0)))
    c.key(f, ease='smooth', **rest)
    gaitkit.stepped(c, mod, m['motion']['window'], m['motion']['distance'], 'L', after=min(12, f - m['motion']['window'][1] - 2), roll=18)
    c.mark(hit0=h0, hit1=h1, cry=max(2, h0 - 12))
    return c.layer(reachable(mod, sk))


def _both(mod, sk, keys, tip, toward, after=None):
    """The right fist's knuckles at `tip`, the left fist raised with it close at its side."""
    out = fist(mod, sk, keys, tip, toward=toward, after=after)
    out['handL'] = np.asarray(out['handR'], float) + [0.3, -0.03, -0.02]
    return out


def cultist_offering(sk, mod):
    """Its heavy blow: both fists brought together before its chest; raised over its head, the trunk arched back and the face turned up,
    held there as at an altar; clubbed down late and straight through the game's sphere, the trunk folding after them; it straightens,
    and goes home."""
    m = GAME['moves']['cultist_offering']
    f, hit = m['frames'], m['hit']
    h0, h1 = hit['window']
    b = mod.base(sk, hang=False)
    c = Clip('cultist_offering', f, base=b)
    rest = held(b)
    c.key(0, **rest)
    clasp = dict(rest, chest=(-2, 0, 0), head=(-4, 0, 0), jaw=(10, 0, 0), curlR=(84,), thumbR=(48,), curlL=(70,), thumbL=(40,), elbowL=(0.9, -0.3, 0.0),
                 elbowR=(-0.9, -0.3, 0.0))
    prev = _both(mod, sk, clasp, [0.0, 1.42, 0.62], (0.0, 0.9, 0.4))
    c.key(10, ease='smooth', **prev)
    lifted = dict(clasp, hips=(0.0, 0.02, -0.03), hips_rot=(-3, 0, 0), spine=(-6, 0, 0), chest=(-14, 0, 0), neck=(-8, 0, 0), head=(-22, 0, 0), jaw=(30, 0, 0),
                  elbowL=(1.0, 0.1, -0.2), elbowR=(-1.0, 0.1, -0.2))
    high = [0.0, 1.98, 0.5]
    prev = _both(mod, sk, lifted, high, (0.0, 0.3, 1.0), after=prev)
    c.key(26, ease='smooth', **prev)
    prev = _both(mod, sk, dict(lifted, chest=(-16, 0, 0), head=(-26, 0, 0), jaw=(34, 0, 0)), np.add(high, [0.0, 0.04, -0.04]), (0.0, 0.4, 1.0), after=prev)
    c.key(h0 - 4, ease='smooth', **prev)
    for fr in range(h0 - 2, h1 + 3):  # clubbed down: the fists fall through the sphere, the trunk folds after them
        go = ease((fr - h0 + 2) / (h1 - h0 + 4))
        keys = dict(lifted, hips=(0.0, 0.02 - 0.09 * go, -0.03 + 0.08 * go), hips_rot=(-3 + 12 * go, 0, 0), spine=(-6 + 14 * go, 0, 0), chest=(-16 + 40 * go, 0, 0),
                    neck=(-8 + 8 * go, 0, 0), head=(-26 + 30 * go, 0, 0), jaw=(34 - 12 * go, 0, 0), elbowL=(1.0, 0.1 - 0.3 * go, -0.2 + 0.2 * go),
                    elbowR=(-1.0, 0.1 - 0.3 * go, -0.2 + 0.2 * go))
        tip = np.array([0.03, 1.78 - 1.0 * go, 0.86 + 0.14 * go])
        prev = _both(mod, sk, keys, tip, (0.0, 0.2 - 1.0 * go, 1.0 - 0.6 * go), after=prev)
        c.key(fr, ease='linear', **prev)
    sunk = dict(lifted, hips=(0.0, -0.07, 0.05), hips_rot=(9, 0, 0), spine=(8, 0, 0), chest=(24, 0, 0), neck=(0, 0, 0), head=(4, 0, 0), jaw=(18, 0, 0),
                elbowL=(1.0, -0.2, 0.0), elbowR=(-1.0, -0.2, 0.0))
    prev = _both(mod, sk, sunk, [0.03, 0.74, 0.98], (0.0, -1.0, 0.4), after=prev)
    c.key(h1 + 10, ease='smooth', **prev)
    torn = dict(sunk, hips=(0.0, -0.04, 0.0), hips_rot=(4, -4, 0), spine=(2, -4, 0), chest=(6, -8, 2), head=(-6, 6, 0), jaw=(26, 0, 0))
    c.key(h1 + 17, ease='out', **fist(mod, sk, dict(torn, handL=b['handL'] + [0.06, 0.12, 0.2], curlL=(40,)), [-0.12, 1.18, 0.62], toward=(0.0, 0.6, 1.0), after=prev))
    c.key(f, ease='smooth', **rest)
    c.mark(hit0=h0, hit1=h1, cry=h0 - 4)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, f)
    return c


def cultist_jostle(sk, mod):
    """Its rush: it gathers low, the head down and the right shoulder turned before it; it flings itself off its feet across the
    ground the simulation carries it over, the shoulder driven through the game's sphere; it lands stumbling and straightens."""
    m = GAME['moves']['cultist_jostle']
    f, hit = m['frames'], m['hit']
    (h0, h1), (w0, w1) = hit['window'], m['motion']['window']
    b = mod.base(sk, hang=False)
    c = Clip('cultist_jostle', f, base=b)
    rest = held(b)
    c.key(0, **rest)
    tucked = lambda keys: fist(mod, sk, keys, biped.shoulder(mod, sk, keys, 'R') + [0.12, -0.36, 0.32], toward=(0.2, 0.3, 1.0))  # noqa: E731  the fist held in
    low = dict(rest, hips=(0.0, -0.08, -0.04), hips_rot=(14, 10, 0), spine=(10, 8, 0), chest=(14, 12, 0), neck=(-6, -6, 0), head=(-14, -10, 0), jaw=(20, 0, 0),
               curlR=(84,), thumbR=(48,), elbowR=(-0.8, -0.5, -0.3), handL=b['handL'] + [0.02, 0.0, -0.14], curlL=(56,))
    c.key(14, ease='smooth', **tucked(low))
    c.key(w0, ease='smooth', **tucked(dict(low, hips=(0.0, -0.11, -0.06), hips_rot=(18, 14, 0), chest=(18, 16, 0), head=(-18, -12, 0))))
    for fr in range(w0 + 2, h1 + 2, 2):  # off its feet, the shoulder driven at what is before it
        go = ease((fr - w0) / (h0 - w0))
        fly = min(1.0, (fr - w0) / (w1 - w0))
        keys = dict(low, hips=(0.0, -0.11 + 0.14 * np.sin(np.pi * fly) - 0.02 * fly, -0.06 + 0.2 * go), hips_rot=(18 + 14 * go, 14 + 10 * go, 0), spine=(10 + 6 * go, 8 + 6 * go, 0),
                    chest=(18 + 8 * go, 16 + 8 * go, 0), neck=(-6 - 6 * go, -6, 0), head=(-18 - 8 * go, -12 - 6 * go, 0), jaw=(20 + 10 * go, 0, 0),
                    handL=b['handL'])
        if fr >= h0:
            for _ in range(2):  # the hips carried so that the shoulder is well inside where the game wounds
                miss = centre(hit, fr) - point(mod, sk, keys, 'shoulderR')
                gap = float(np.linalg.norm(miss))
                if gap > 0.3:
                    keys['hips'] = np.asarray(keys['hips'], float) + miss * [0.6, 0.3, 0.8] * (gap - 0.3) / gap
        keys['handL'] = biped.shoulder(mod, sk, keys, 'L') + [0.13, -0.42 + 0.06 * go, 0.09 - 0.2 * go]  # flung back from its shoulder, not left behind
        c.key(fr, ease='linear', **tucked(keys))
    landed = dict(low, hips=(0.0, -0.1, 0.08), hips_rot=(14, 6, 0), spine=(8, 4, 0), chest=(10, 6, 0), neck=(-2, 0, 0), head=(-6, -4, 4), jaw=(14, 0, 0),
                  handL=b['handL'] + [0.12, 0.1, 0.12], curlL=(30,))
    c.key(h1 + 8, ease='out', **tucked(landed))
    c.key(h1 + 18, ease='smooth', **tucked(dict(landed, hips=(0.0, -0.04, 0.03), hips_rot=(6, 2, 0), chest=(4, 2, 0), head=(-2, 0, 2))))
    c.key(f, ease='smooth', **rest)
    gaitkit.stepped(c, mod, (w0, w1), m['motion']['distance'], 'R', lift=0.2, after=12, roll=24, leave=0.08)
    c.mark(hit0=h0, hit1=h1, cry=w0 - 8)
    return c.layer(reachable(mod, sk))


def blows():
    import cthulhu_cultist_rite as rite
    return (cultist_cut, cultist_offering, cultist_jostle, rite.cultist_rite, rite.cultist_rite_2, rite.cultist_rite_3)
