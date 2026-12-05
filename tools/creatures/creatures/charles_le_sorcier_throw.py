"""
Charles le Sorcier's phials thrown (their numbers data/bossMovesFirst.ts; his table docs/CREATURE_REVIEWS.md §3): "he drew from his
tunic a phial of colourless liquid which he threw" ("The Alchemist"). Each phial leaves his right hand where the simulation looses its
bolt, on that frame (check.py, LOOSES); the bolt is the game's (a lobbed `phial`, data/shotForms.ts), so nothing is in his hand
before it but the hand closed on it. The vial: the hand into the tunic at his breast, out closed, swung back low beside his hip and
up before him, let go at his chest's height so the phial goes up high; "a shocking sound like the hissing of a serpent" as he raises
it, the jaw a little open. The vials: three drawn at once, the right arm carried back across to his right and flung round sidearm,
let go before him.
"""

from __future__ import annotations

import numpy as np

from biped_blow import ease, held, place, reachable
from keykit import Clip

from charles_le_sorcier_blows import closed, drawn
from charles_le_sorcier_clips import GAME


def carried(b):
    return dict(held(b))


def loose_at():
    """Where the simulation looses a bolt (systems/projectiles.ts launch): before him at his aim's height."""
    return np.array([0.0, GAME['aim'], GAME['radius'] + 0.3])


def charles_vial(sk, mod):
    m = GAME['moves']['charles_vial']
    f, loose = m['frames'], m['volley']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('charles_vial', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    c.key(12, ease='smooth', **drawn(mod, sk, rest))  # into the tunic for a phial
    c.key(18, ease='smooth', **drawn(mod, sk, dict(rest, chest=(4, 4, 0))))
    low = closed(dict(rest, hips=(0.0, -0.06, -0.04), hips_rot=(4, -12, 0), spine=(2, -8, 0), chest=(4, -14, 2), neck=(0, 6, 0), head=(-10, 10, 0), jaw=(6, 0, 0),
                      wristR=(30.0, 0.0, 0.0), elbowR=(-0.7, -0.2, -0.7), handL=b['handL'] + [0.06, 0.08, 0.1], curlL=(50,)), 'R')
    c.key(loose - 19, ease='smooth', **place(mod, sk, dict(low, hips_rot=(4, -6, 0), spine=(2, -4, 0), chest=(4, -7, 1)), 'R', 'phial', [-0.36, 1.02, 0.12]))  # (out beside his hip, clear of it)
    c.key(loose - 14, ease='smooth', **place(mod, sk, low, 'R', 'phial', [-0.32, 0.86, -0.24]))  # swung back low beside his hip, the hiss in his throat
    for fr in range(loose - 8, loose + 1):  # up before him, the trunk rising after the arm
        go = ease((fr - loose + 8) / 8)
        keys = closed(dict(rest, hips=(0.0, -0.06 + 0.06 * go, -0.04 + 0.1 * go), hips_rot=(4 - 8 * go, -12 + 14 * go, 0), spine=(2 - 4 * go, -8 + 10 * go, 0),
                           chest=(4 - 10 * go, -14 + 16 * go, 2), neck=(0, 6 - 6 * go, 0), head=(-10 - 4 * go, 10 - 10 * go, 0), jaw=(6 + 4 * go, 0, 0),
                           wristR=(30.0 - 50.0 * go, 0.0, 0.0), elbowR=(-0.7, -0.2 - 0.4 * go, -0.7 + 0.6 * go), handL=b['handL'] + [0.06, 0.08, 0.1], curlL=(50,)), 'R')
        start = np.array([-0.32, 0.86, -0.24])
        c.key(fr, ease='linear', **place(mod, sk, keys, 'R', 'phial', start + (loose_at() - start) * go, lean=0.1, within=0.2))
    gone = closed(dict(rest, hips=(0.0, 0.0, 0.08), hips_rot=(-6, 2, 0), spine=(-3, 2, 0), chest=(-8, 4, 2), head=(-16, 0, 0), jaw=(4, 0, 0),
                       wristR=(-30.0, 0.0, 0.0), elbowR=(-0.7, -0.5, 0.0), handL=b['handL'] + [0.06, 0.08, 0.1], curlL=(50,)), 'R')
    after = place(mod, sk, dict(gone, curlR=(12.0,), thumbR=(8.0,)), 'R', 'palmR', [-0.12, 1.52, 0.5])
    c.key(loose + 6, ease='out', **after)  # let go, the open hand carried on up after it, his regard after it
    c.key(loose + 20, ease='smooth', **dict(after, head=(-12, 0, 0)))
    c.key(f - 14, ease='smooth', **dict(rest, handR=b['handR'] + [-0.04, 0.1, 0.1]))
    c.key(f, ease='smooth', **rest)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, f)
    c.mark(loose=loose, cry=loose - 12)
    return c.layer(reachable(mod, sk))


def charles_vials(sk, mod):
    m = GAME['moves']['charles_vials']
    f, loose = m['frames'], m['volley']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('charles_vials', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    c.key(12, ease='smooth', **drawn(mod, sk, rest))  # into the tunic: three phials together in the long fingers
    c.key(20, ease='smooth', **drawn(mod, sk, dict(rest, chest=(4, 6, 0), head=(6, 6, 0))))
    start = np.array([-0.56, 1.2, -0.16])
    back = closed(dict(rest, hips=(0.0, -0.06, -0.02), hips_rot=(2, -18, 0), spine=(2, -12, 0), chest=(2, -24, 4), neck=(0, 10, 0), head=(-10, 18, -2), jaw=(8, 0, 0),
                       wristR=(0.0, 0.0, 30.0), elbowR=(-0.6, -0.1, -0.8), handL=b['handL'] + [0.1, 0.18, 0.16], curlL=(40,)), 'R')
    c.key(loose - 21, ease='smooth', **place(mod, sk, dict(back, hips_rot=(2, -6, 0), spine=(2, -4, 0), chest=(2, -8, 1), head=(-4, 6, 0)), 'R', 'phial', [-0.36, 1.24, 0.26]))  # (out before his right shoulder first)
    c.key(loose - 14, ease='smooth', **place(mod, sk, back, 'R', 'phial', start))  # carried back across to his right, at his chest's height
    for fr in range(loose - 8, loose + 1):  # and flung round sidearm, the trunk unwinding after the arm
        go = ease((fr - loose + 8) / 8)
        keys = closed(dict(rest, hips=(0.0, -0.06 + 0.03 * go, -0.02 + 0.08 * go), hips_rot=(2, -18 + 24 * go, 0), spine=(2, -12 + 16 * go, 0),
                           chest=(2, -24 + 30 * go, 4 - 4 * go), neck=(0, 10 - 10 * go, 0), head=(-10, 18 - 18 * go, -2), jaw=(8 + 4 * go, 0, 0),
                           wristR=(0.0, 0.0, 30.0 - 40.0 * go), elbowR=(-0.6 + 0.2 * go, -0.1 - 0.3 * go, -0.8 + 0.8 * go),
                           handL=b['handL'] + [0.1, 0.18, 0.16], curlL=(40,)), 'R')
        a = np.radians(90.0 * (1 - go))  # round from his right to before him
        target = np.array([-np.sin(a) * 0.56, start[1] + (loose_at()[1] - start[1]) * go, start[2] + (loose_at()[2] - start[2]) * go])
        c.key(fr, ease='linear', **place(mod, sk, keys, 'R', 'phial', target, lean=0.1, within=0.2))
    gone = dict(rest, hips=(0.0, -0.02, 0.06), hips_rot=(2, 12, 0), spine=(2, 10, 0), chest=(2, 18, -2), neck=(0, -6, 0), head=(-12, -8, 0), jaw=(4, 0, 0),
                wristR=(0.0, 0.0, -20.0), elbowR=(-0.3, -0.6, 0.4), curlR=(12,), thumbR=(8,), handL=b['handL'] + [0.1, 0.18, 0.16], curlL=(40,))
    after = place(mod, sk, gone, 'R', 'palmR', [0.3, 1.16, 0.46])
    c.key(loose + 7, ease='out', **after)  # let go, the arm carried on round across him
    c.key(loose + 22, ease='smooth', **dict(after, head=(-10, -4, 0)))
    c.key(f - 14, ease='smooth', **dict(rest, handR=b['handR'] + [-0.04, 0.1, 0.1]))
    c.key(f, ease='smooth', **rest)
    for a_ in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a_, 0, f)
    c.mark(loose=loose, cry=loose - 12)
    return c.layer(reachable(mod, sk))


def blows():
    return (charles_vial, charles_vials)
