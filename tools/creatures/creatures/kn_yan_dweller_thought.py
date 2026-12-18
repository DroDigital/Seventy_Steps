"""
The K'n-yan Dweller's blows from afar (docs/creature_models/kn_yan_dweller.md; data/foeMovesLesser.ts), both the spokesman's gesture:
"pointed first to his own eyes, then to his forehead, and then to his eyes again", the speech of "unvocal radiations of thought". The
thought: the bare left hand's fingers brought to the eyes, then to the brow, then to the eyes again, and the hand opened out toward
what it looks at as the thought leaves its brow (the game looses it from there, on that frame). The command: the hand brought back to
the eyes and held there, the head lowered a little, still, while the game presses on the mind; then let down. The sword hangs low.
"""

from __future__ import annotations

import numpy as np

from biped_blow import place, point
from keykit import Clip

from kn_yan_dweller_clips import FEET, GAME, rest

MOVES = GAME['moves']


def _to(mod, sk, keys, anchor, out=0.07):
    """`keys` with the left forefinger's tip `out` before the face's `anchor` (its eyes, its brow), the elbow out."""
    at = point(mod, sk, keys, anchor) + [0.0, 0.0, out]
    return place(mod, sk, dict(keys, elbowL=(1.0, -0.2, -0.2), curlL=(10.0,), thumbL=(20.0,)), 'L', 'tipL', at)


def tsathian_thought(sk, mod):
    m = MOVES['tsathian_thought']
    at = m['volley']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('tsathian_thought', m['frames'], base=b)
    r = rest(b)
    c.key(0, **r)
    still = dict(r, chest=(-2, 0, 0), head=(-2, 0, 0), handR=np.asarray(r['handR']) + [-0.04, 0.0, 0.04])
    eyes = _to(mod, sk, still, 'eyeL')
    c.key(12, ease='smooth', **eyes)  # to its eyes
    c.key(20, ease='smooth', **eyes)
    brow = _to(mod, sk, still, 'brow')
    c.key(28, ease='smooth', **brow)  # to its forehead
    c.key(34, ease='smooth', **brow)
    c.key(at - 8, ease='smooth', **eyes)  # and to its eyes again
    out = dict(still, head=(-4, 0, 0), handL=np.array([0.36, 1.42, 0.5]), elbowL=(0.8, -0.2, -0.4), curlL=(0.0,), thumbL=(10.0,), wristL=(-20, 0, 0))
    c.key(at, ease='out', **out)  # the hand opened out toward it as the thought leaves the brow
    c.key(at + 16, ease='smooth', **dict(out, handL=np.array([0.36, 1.36, 0.46])))
    c.key(at + 32, ease='smooth', **dict(r, chest=(-1, 0, 0)))
    c.key(m['frames'], ease='smooth', **r)
    for a in FEET:
        c.plant(a, 0, m['frames'])
    c.mark(loose=at, cry=at - 8)
    return c


def tsathian_command(sk, mod):
    m = MOVES['tsathian_command']
    w0, w1 = m['sanity']['window']
    b = mod.base(sk, hang=False)
    c = Clip('tsathian_command', m['frames'], base=b)
    r = rest(b)
    c.key(0, **r)
    still = dict(r, chest=(-2, 0, 0), neck=(4, 0, 0), head=(6, 0, 0), handR=np.asarray(r['handR']) + [-0.04, 0.0, 0.04])
    eyes = _to(mod, sk, still, 'eyeL', 0.06)
    c.key(w0 - 30, ease='smooth', **eyes)  # the hand back to the eyes, and held
    c.key(w0, ease='smooth', **dict(eyes, head=(7, 0, 0)))
    c.key(w1, ease='smooth', **dict(eyes, head=(8, 0, 0)))
    c.key(w1 + 18, ease='smooth', **dict(r, chest=(-1, 0, 0)))
    c.key(m['frames'], ease='smooth', **r)
    for a in FEET:
        c.plant(a, 0, m['frames'])
    c.mark(cry=w0 - 16)
    return c


def made():
    return (tsathian_thought, tsathian_command)
