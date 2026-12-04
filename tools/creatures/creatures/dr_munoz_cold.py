"""
Dr Muñoz's blows of the cold (docs/CREATURE_REVIEWS.md, decided 2026-12-02; their numbers data/bossMovesFirst.ts). The chill: the left
hand takes the brass nozzle off its clip on the canister, raises it to his shoulder and levels it, and the cold is let out of its mouth
on the frame the simulation looses its bolts ("a rush of cool air"), the hand braced against the rush; the nozzle is clipped back. The
ammonia: the left hand steadies the canister at his hip, the right reaches across and wrenches open its drain cock, and he leans away
from the fumes with his forearm before his face. The thaw, the room's blow he calls: the right hand raised high, open, and brought down
hard on the frame the marks are laid; held, and let fall.
"""

from __future__ import annotations

import numpy as np

from biped_blow import held, place, point, reachable
from keykit import Clip

from dr_munoz_clips import GAME

AIMED = np.array([0.0, GAME['aim'], GAME['radius'] + 0.3])  # where the simulation looses the chill's bolts (systems/projectiles.ts launch)


def carried(b):
    return dict(held(b), drawn=(0.0,), held=(0.0,))


def nozzle(mod, sk, keys, mouth, toward=(0.0, 0.0, 1.0)):
    """`keys` with the nozzle in the left hand and its mouth at `mouth`, pointing `toward`."""
    return place(mod, sk, dict(keys, held=(1.0,)), 'L', 'nozzle', mouth, toward=toward, bone='nozzle', lean=0.06, within=0.05)


def at_clip(mod, sk, keys):
    """The left hand at the canister's clip, where the nozzle is taken from and given back."""
    return place(mod, sk, dict(keys, wristL=(-10.0, 0.0, -20.0), curlL=(70.0,), thumbL=(40.0,)), 'L', 'palmL', point(mod, sk, keys, 'clip'))


def munoz_chill(sk, mod):
    m = GAME['moves']['munoz_chill']
    f, at = m['frames'], m['volley']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('munoz_chill', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    take = at_clip(mod, sk, dict(rest, chest=(4, 8, 0), head=(6, 10, 0)))
    c.key(9, ease='smooth', **take)
    c.key(14, ease='smooth', **dict(take, held=(1.0,)))  # taken off its clip
    up = dict(rest, hips=(0.0, -0.01, -0.02), hips_rot=(0, 8, 0), spine=(-1, 6, 0), chest=(-3, 10, 0), neck=(0, -6, 0), head=(-2, -10, 0), curlL=(80,), thumbL=(50,),
              handR=b['handR'] + [0.08, 0.12, 0.1], curlR=(40,))
    prev = nozzle(mod, sk, up, [0.24, 1.36, 0.12], toward=(0.1, 0.9, 0.4))  # raised to his left shoulder, the mouth up
    c.key(26, ease='smooth', **prev)
    level = dict(up, hips=(0.0, -0.03, 0.02), hips_rot=(1, 2, 0), spine=(1, 2, 0), chest=(2, 3, 0), neck=(0, -2, 0), head=(2, -3, 0),
                 handR=b['handR'] + [0.04, 0.1, 0.12])
    aim = nozzle(mod, sk, level, AIMED + [0.0, 0.0, -0.02])
    c.key(at - 8, ease='smooth', **aim)  # levelled at what is before him
    c.key(at - 1, ease='smooth', **dict(aim, head=(3, -2, 0)))
    c.key(at, ease='linear', **nozzle(mod, sk, level, AIMED))
    rush = nozzle(mod, sk, dict(level, hips=(0.0, -0.03, -0.01), chest=(-2, 3, 0), head=(-3, -3, 0)), AIMED + [0.0, 0.03, -0.07], toward=(0.0, 0.1, 1.0))
    c.key(at + 4, ease='out', **rush)  # braced against the rush
    c.key(at + 14, ease='smooth', **nozzle(mod, sk, level, AIMED + [0.0, -0.02, -0.04]))
    back = at_clip(mod, sk, dict(rest, chest=(4, 8, 0), head=(6, 10, 0), held=(1.0,)))
    c.key(f - 20, ease='smooth', **back)
    c.key(f - 15, ease='smooth', **dict(back, held=(0.0,)))  # clipped again
    c.key(f, ease='smooth', **rest)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, f)
    c.mark(loose=at, cry=at - 14)
    return c.layer(reachable(mod, sk))


def munoz_ammonia(sk, mod):
    m = GAME['moves']['munoz_ammonia']
    f, at = m['frames'], m['cloud']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('munoz_ammonia', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    bent = dict(rest, hips=(0.0, -0.05, -0.05), hips_rot=(6, 10, 0), spine=(6, 10, 0), chest=(14, 16, 0), neck=(6, 0, 0), head=(12, 4, 0))
    steady = place(mod, sk, dict(bent, wristL=(0, 0, 10), curlL=(30,), thumbL=(20,), elbowL=(0.9, 0.0, -0.3)), 'L', 'palmL',
                   point(mod, sk, bent, 'canister') + [0.02, 0.088, 0.0])  # (on its lid, not in it)
    out = place(mod, sk, dict(steady, wristR=(-10, 0, 20), curlR=(50,), elbowR=(-0.3, -0.5, 0.8)), 'R', 'palmR', [0.08, 1.0, 0.36])
    c.key(6, ease='smooth', handL=np.array([0.42, 1.18, -0.02]), wristL=(0, 0, 10), elbowL=(0.9, 0.0, -0.3))  # (the left hand up outside the canister, not through it)
    c.key(9, ease='smooth', **dict(out, handL=steady['handL'] + [0.03, 0.1, 0.0]))  # the right hand out before him, across; the left over the lid
    c.key(13, ease='smooth', handL=steady['handL'])  # and down onto it
    grip = place(mod, sk, dict(steady, wristR=(-20, 0, 40), curlR=(60,), thumbR=(40,), elbowR=(-0.1, -0.4, 1.0)), 'R', 'palmR',
                 point(mod, sk, bent, 'cock') + [0.03, 0.0, 0.095], lean=0.04, within=0.03)  # round the hip to the cock's handle
    c.key(18, ease='smooth', **grip)  # the left hand on the canister, the right on its cock
    c.key(28, ease='smooth', **dict(grip, wristR=(-20, 0, 34)))
    c.key(36, ease='in', **dict(grip, wristR=(-24, 0, -40), curlR=(70,)))  # wrenched open
    c.key(39, ease='smooth', handL=np.array([0.31, 1.2, 0.02]), wristL=(-10, 0, 10), elbowL=(0.9, -0.15, -0.25))  # (the left hand lifted off the lid, not flung)
    c.key(41, ease='out', **dict(rest, hips=(0.0, -0.03, -0.06), chest=(2, -2, 0), head=(-2, -10, 0), handL=np.array([0.3, 1.24, 0.22]), wristL=(-20, 0, 10),
                                 curlL=(30,), elbowL=(0.9, -0.3, -0.2), handR=np.array([-0.04, 1.02, 0.36]), elbowR=(-0.5, -0.7, 0.3), curlR=(50,)))  # both hands away
    fl, fr = b['footL'], b['footR']
    away = dict(rest, hips=(0.0, -0.02, -0.14), hips_rot=(-4, -10, 0), spine=(-4, -8, 0), chest=(-8, -12, 0), neck=(-4, -6, 0), head=(-10, -24, 4),
                handL=np.array([0.04, 1.42, 0.3]), wristL=(-40, 0, 30), curlL=(30,), elbowL=(0.6, -0.6, 0.0), handR=b['handR'] + [0.02, 0.1, 0.04], curlR=(50,),
                footR=fr + [0.0, 0.0, -0.26])
    c.key(38, footR=fr)
    c.key(42, ease='out', footR=fr + [0.0, 0.07, -0.16])
    c.key(at + 6, ease='in', **away)  # he steps back half a pace and leans away from the fumes, his forearm before his face
    c.key(at + 26, ease='smooth', **dict(away, head=(-8, -20, 3), hips=(0.0, -0.02, -0.12)))
    c.key(f - 20, ease='smooth', **dict(rest, handL=b['handL'] + [0.0, 0.08, 0.06], hips=(0.0, -0.01, -0.1), footR=fr + [0.0, 0.0, -0.26]))
    c.key(f - 13, ease='out', footR=fr + [0.0, 0.06, -0.12])
    c.key(f - 6, ease='in', footR=fr)  # and back to his place
    c.key(f, ease='smooth', **rest)
    for a in ('heelL', 'ballL'):
        c.plant(a, 0, f)
    for a in ('heelR', 'ballR'):
        c.plant(a, 0, 38)
        c.plant(a, 47, f - 20)
    c.mark(cry=at - 4)
    return c.layer(reachable(mod, sk))


def munoz_thaw(sk, mod):
    m = GAME['moves']['munoz_thaw']
    f, at = m['frames'], m['marks']['frame']
    b = mod.base(sk, hang=False)
    c = Clip('munoz_thaw', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    high = dict(rest, hips=(0.0, 0.0, -0.03), hips_rot=(-2, -4, 0), spine=(-3, -4, 0), chest=(-6, -8, 0), neck=(-6, 0, 0), head=(-14, 4, 0),
                handR=np.array([-0.3, 2.02, 0.16]), wristR=(-30, 0, 0), curlR=(6,), thumbR=(0,), handL=b['handL'] + [0.08, 0.06, -0.02], curlL=(40,))
    c.key(14, ease='smooth', **dict(rest, handR=np.array([-0.34, 1.5, 0.18]), wristR=(-20, 0, 0), curlR=(14,), chest=(-2, -4, 0), head=(-6, 2, 0)))
    c.key(28, ease='smooth', **high)  # raised high, open
    c.key(at - 8, ease='smooth', **dict(high, handR=np.array([-0.3, 2.06, 0.12]), head=(-16, 4, 0)))
    c.key(at - 4, ease='in', **dict(high, handR=np.array([-0.3, 1.72, 0.36]), wristR=(0, 0, 0), chest=(2, -2, 0), head=(-4, 2, 0)))
    down = dict(rest, hips=(0.0, -0.07, 0.04), hips_rot=(6, 4, 0), spine=(4, 4, 0), chest=(12, 6, 0), neck=(4, 0, 0), head=(10, -2, 0),
                handR=np.array([-0.26, 0.86, 0.46]), wristR=(40, 0, 0), curlR=(10,), thumbR=(0,), handL=b['handL'] + [0.06, 0.04, 0.02], curlL=(50,))
    c.key(at, ease='in', **down)  # brought down hard
    c.key(at + 18, ease='smooth', **dict(down, chest=(10, 6, 0), head=(8, -2, 0)))
    c.key(f - 16, ease='smooth', **dict(rest, handR=b['handR'] + [0.0, 0.06, 0.06]))
    c.key(f, ease='smooth', **rest)
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, f)
    c.mark(cry=at - 10)
    return c.layer(reachable(mod, sk))


def blows():
    return (munoz_chill, munoz_ammonia, munoz_thaw)
