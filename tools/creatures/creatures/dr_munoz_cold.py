"""
Dr Muñoz's blows of the cold (their numbers data/bossMovesFirst.ts), which are his rooms', not his: "an absorption system of ammonia
cooling", the "pungent odour of ammonia", the "icy air from around the connecting door" ("Cool Air"). He calls nothing up and lets
nothing out (2026-12-04, the author: "don't invent anything": the canister, its nozzle and its cock are gone, and the chill he shot
from the nozzle with them). The ammonia: he steps back half a pace from the fumes and turns his face from them, his forearm before it.
The cold running round the walls: he draws his coat about him, a hand at each lapel and his head bowed, and stands so while it runs;
then lets it go.
"""

from __future__ import annotations

import numpy as np

from biped_blow import held, reachable
from keykit import Clip

from dr_munoz_clips import GAME
from dr_munoz_hands import shift


def carried(b):
    return dict(held(b))


def munoz_ammonia(sk, mod):
    m = GAME['moves']['munoz_ammonia']
    f, at = m['frames'], m['cloud']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('munoz_ammonia', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    fl, fr = b['footL'], b['footR']
    away = dict(rest, hips=(0.0, -0.02, -0.14), hips_rot=(-4, -10, 0), spine=(-4, -8, 0), chest=(-8, -12, 0), neck=(-4, -6, 0), head=(-10, -24, 4),
                handL=np.array([0.04, 1.42, 0.3]), wristL=(-40, 0, 30), curlL=(30,), elbowL=(0.6, -0.6, 0.0), handR=b['handR'] + [0.02, 0.1, 0.04], curlR=(50,),
                footR=fr + [0.0, 0.0, -0.26])
    c.key(at - 14, ease='smooth', **dict(rest, chest=(2, -4, 0), head=(-2, -8, 0)))  # the fumes rise: he marks them
    c.key(at - 6, footR=fr)
    c.key(at - 2, ease='out', footR=fr + [0.0, 0.07, -0.16])
    c.key(at + 6, ease='in', **away)  # he steps back half a pace and leans away from the fumes, his forearm before his face
    c.key(at + 26, ease='smooth', **dict(away, head=(-8, -20, 3), hips=(0.0, -0.02, -0.12)))
    c.key(f - 20, ease='smooth', **dict(rest, handL=b['handL'] + [0.0, 0.08, 0.06], hips=(0.0, -0.01, -0.1), footR=fr + [0.0, 0.0, -0.26]))
    c.key(f - 13, ease='out', footR=fr + [0.0, 0.06, -0.12])
    c.key(f - 6, ease='in', footR=fr)  # and back to his place
    c.key(f, ease='smooth', **rest)
    for a in ('heelL', 'ballL'):
        c.plant(a, 0, f)
    for a in ('heelR', 'ballR'):
        c.plant(a, 0, at - 6)
        c.plant(a, at + 7, f - 20)
    c.mark(cry=at - 4)
    return c.layer(reachable(mod, sk))


def munoz_thaw(sk, mod):
    m = GAME['moves']['munoz_thaw']
    f, at = m['frames'], m['marks']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('munoz_thaw', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    drawn = dict(rest, hips=(0.0, -0.01, -0.02), spine=(2, 0, 0), chest=(4, 0, 0), neck=(4, 0, 0), head=(10, 0, 0),
                 handL=np.array([0.12, 1.22, 0.26]) + shift(mod, sk, (0.1, 1.22, 0.1)), wristL=(-20, 0, -20), curlL=(58,), thumbL=(40,), elbowL=(0.8, -0.5, -0.1),
                 handR=np.array([-0.12, 1.22, 0.26]) + shift(mod, sk, (-0.1, 1.22, 0.1)), wristR=(-20, 0, 20), curlR=(58,), thumbR=(40,), elbowR=(-0.8, -0.5, -0.1))
    c.key(at - 18, ease='smooth', **drawn)  # his coat drawn about him, a hand at each lapel, his head bowed
    c.key(at + 24, ease='smooth', **dict(drawn, head=(12, -2, 0), chest=(5, 0, 0)))  # and held while the cold runs
    c.key(f - 14, ease='smooth', **dict(rest, handL=b['handL'] + [0.0, 0.06, 0.06], handR=b['handR'] + [0.0, 0.06, 0.06]))
    c.key(f, ease='smooth', **rest)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, f)
    c.mark(cry=at - 10)
    return c.layer(reachable(mod, sk))


def blows():
    return (munoz_ammonia, munoz_thaw)
