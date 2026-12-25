"""
The Martense degenerate's blows from afar (docs/creature_models/martense_degenerate.md; data/foeMovesLesser.ts). The clod, invented to
fit a burrower ("the narrow burrow"; "Molehills . . . the damned place must be honeycombed"): down on its right forelimb, it rakes up a
clod of its burrow with the talons (the tell, and the dry scrape its sound), rises with it and heaves it overhand, and the clod leaves its
right paw where the game looses its lob, on that frame. The stare ("those eyes still stared with vacuous viciousness"; "One eye was blue,
the other brown"; "They were so hideously silent"): it pants, then stops; it creeps its head forward and holds it there, dead still but
for the eyes' slow drift, while the game takes the mind. No cry: it makes no sound in the stare.
"""

from __future__ import annotations

import numpy as np

from keykit import Clip

from martense_degenerate_clips import GAME
from martense_degenerate_poses import bared, carried_to, rest

MOVES = GAME['moves']


def martense_clod(sk, mod):
    m = MOVES['martense_clod']
    at = m['volley']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('martense_clod', m['frames'], base=b)
    r = rest(b)
    c.key(0, **r)
    down = bared(dict(r, hips=(0.0, -0.12, 0.0), hips_rot=(12, -10, 0), spine=(3, -4, 0), chest=(3, -8, 0), neck=(-14, 6, 0), head=(-12, 8, 0),
                      handR=np.array([-0.48, 0.16, 0.62]), elbowR=(-1.0, 0.3, -0.3), wristR=(-30, 0, 0), curlR=(10.0,),
                      handL=np.array([0.36, 0.46, 0.34]), elbowL=(0.9, 0.2, -0.5)), 10.0)
    c.key(12, ease='smooth', **down)
    for i, fr in enumerate(range(14, 32, 6)):  # the talons raked back through the earth, three times
        c.key(fr, ease='smooth', **dict(down, handR=np.array([-0.48, 0.15, 0.64 - 0.2 * (i % 2)]), curlR=(10.0 + 30.0 * (i % 2),)))
    full = dict(down, handR=np.array([-0.5, 0.24, 0.44]), curlR=(64.0,), thumbR=(30.0,))  # the clod in the closed paw
    c.key(30, ease='smooth', **full)
    c.key(36, ease='smooth', **dict(full, hips=(0.0, -0.04, -0.03), hips_rot=(2, -12, 0), chest=(-2, -12, 2), handR=np.array([-0.8, 0.92, -0.1]),
                                    elbowR=(-0.2, -0.2, -1.0), wristR=(0, 0, 0)))  # risen, the clod drawn up at its side
    back = bared(dict(r, hips=(0.0, 0.02, -0.06), hips_rot=(-6, -16, 0), spine=(-4, -6, 0), chest=(-10, -18, 4), neck=(-4, 10, 0), head=(-8, 14, 0),
                      handR=np.array([-0.62, 1.5, -0.5]), elbowR=(-0.2, -0.2, -1.0), wristR=(20, 0, 0), curlR=(64.0,), thumbR=(30.0,),
                      handL=np.array([0.5, 0.86, 0.36]), elbowL=(0.8, 0.0, -0.6)), 16.0)
    c.key(at - 8, ease='smooth', **back)  # risen with it, the arm drawn back high
    c.key(at - 3, ease='in', **dict(back, hips_rot=(2, -4, 0), chest=(-4, -4, 2), handR=np.array([-0.46, 1.5, 0.14]), elbowR=(-0.2, -0.2, -1.0)))  # over
    out = bared(dict(r, hips=(0.0, -0.06, 0.06), hips_rot=(6, 10, 0), spine=(2, 4, 0), chest=(3, 12, -2), neck=(-10, -8, 0), head=(-10, -10, 0),
                     elbowR=(-0.8, 0.4, -0.4), wristR=(-10, 0, 0), curlR=(20.0,), thumbR=(10.0,), handL=np.array([0.44, 0.7, 0.2])), 20.0)
    aim = np.array([0.0, GAME['aim'], GAME['radius'] + 0.3])  # (systems/projectiles.ts launch: the volley's source)
    out = dict(out, handR=aim + [0.02, 0.06, -0.06])
    from biped_blow import place
    out = place(mod, sk, out, 'R', 'palmR', aim, lean=0.2, within=0.08)
    out = carried_to(mod, sk, out, 'palmR', aim, hands=False) if np.linalg.norm(_miss(mod, sk, out, aim)) > 0.08 else out
    c.key(at, ease='in', **out)
    c.key(at + 10, ease='out', **dict(out, handR=np.array([0.12, 0.52, 0.46]), curlR=(12.0,)))  # flung through
    c.key(at + 26, ease='smooth', **bared(dict(r, hips=(0.0, -0.04, 0.02), hips_rot=(6, 0, 0)), 8.0))
    c.key(m['frames'], ease='smooth', **r)
    c.mark(loose=at)
    return c


def _miss(mod, sk, keys, aim):
    from biped_blow import point
    return np.asarray(aim, float) - point(mod, sk, keys, 'palmR')


def martense_stare(sk, mod):
    m = MOVES['martense_stare']
    w0, w1 = m['sanity']['window']
    b = mod.base(sk, hang=False)
    c = Clip('martense_stare', m['frames'], base=b)
    r = rest(b)
    c.key(0, **r)
    for i, fr in enumerate(range(4, w0 - 16, 4)):  # a stifled panting, quicker, then it stops
        c.key(fr, ease='smooth', **bared(dict(r, chest=(-2.5 * (i % 2), 0, 0), hips=(0.0, 0.006 * (i % 2), 0.0)), 6.0 + 6.0 * (i % 2)))
    still = bared(dict(r, hips=(0.0, -0.08, 0.02), hips_rot=(6, 0, 0), spine=(2, 0, 0), chest=(2, 0, 0), neck=(-22, 0, 0), head=(-18, 0, 4),
                       handL=r['handL'] + [0.04, -0.06, 0.1], handR=r['handR'] + [-0.04, -0.06, 0.1], curlL=(40.0,), curlR=(40.0,)), 4.0, 0.0)
    c.key(w0 - 4, ease='smooth', **still)  # the head crept forward and held: the tell, its silence
    c.key((w0 + w1) // 2, ease='smooth', **dict(still, head=(-19, 3, 5)))  # the eyes' slow drift, nothing else
    c.key(w1, ease='smooth', **dict(still, head=(-18, -1, 4)))
    c.key(w1 + 14, ease='smooth', **bared(dict(r, hips_rot=(4, 0, 0)), 8.0))
    c.key(m['frames'], ease='smooth', **r)
    c.mark(cry=w0)
    return c


def made():
    return (martense_clod, martense_stare)
