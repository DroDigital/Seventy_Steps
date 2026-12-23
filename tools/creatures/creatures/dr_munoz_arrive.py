"""
Doctor Munoz's arrival (docs/CREATURE_MODELS.md §8), on the shots and sounds of his scene (data/cutscenesRest.ts): "Cool Air"'s door
opened by the narrator's knock, "a rush of cool air", and the best of breeding in a man already dead. He stands turned from them, two fingers
of his left hand laid to his right wrist and his head bent over them, counting nothing: a doctor at a pulse that stopped eighteen years
ago, and as still as one ("I could not even perceive that he breathed"). The cold comes in with whoever it is, and he leaves off. His
head comes round before he does; he sets himself square, settles the pince-nez, and bows from the waist, his right
hand on his breast, as a physician of his rank would. Then the hand is offered, "bloodless-looking" and trembling; and he remembers what
is wrong with it ("the ice-coldness and shakiness") and closes it and takes it back.
"""

from __future__ import annotations

import numpy as np

from biped_blow import held, place, reachable
from biped_carried import along, carried
from keykit import Clip

from dr_munoz_clips import tremor

LENGTH = 436
STILL = 62  # at his own pulse, not breathing
HEARS, TURNS = 88, 134  # the head round first; and the rest of him
GLASS = 176  # the pince-nez settled
BOWS, RISES = 226, 268  # from the waist; and up out of it
OFFERS, KEEPS = 318, 356  # his hand; and he thinks better of it
AWAY = 52.0  # degrees he stands turned to his left


def arrive(sk, mod):
    b = mod.base(sk, hang=False)
    rest = held(b)
    hl, hr = np.asarray(b['handL'], float), np.asarray(b['handR'], float)
    c = Clip('arrive', LENGTH, base=b)
    c.key(0, **rest)
    counts = dict(rest, hips_rot=(1, 0, 0), spine=(2, 0, 0), chest=(3, 0, 0), neck=(8, 0, 0), head=(16, -4, 0), elbowL=(0.8, -0.6, -0.2), elbowR=(-0.8, -0.6, -0.2),
                  curlL=(34,), thumbL=(30,), wristL=(10, 0, -20), curlR=(26,), thumbR=(6,), wristR=(-20, 0, -40))
    counts = place(mod, sk, counts, 'R', 'palmR', (0.05, 1.04, 0.36))
    counts = place(mod, sk, counts, 'L', 'palmL', (0.02, 1.14, 0.33))  # two fingers at the wrist
    c.key(14, ease='smooth', **counts)
    c.key(STILL, ease='smooth', **dict(counts, head=(17, -4, 0)))
    c.key(STILL + 12, ease='smooth', **dict(place(mod, sk, dict(counts, neck=(5, 0, 0), head=(8, -8, 0)), 'L', 'palmL', (0.12, 1.17, 0.34)), curlL=(24,)))  # he leaves off
    c.key(HEARS, ease='smooth', **dict(rest, hips_rot=(1, 2, 0), chest=(1, -4, 0), neck=(0, -14, 0), head=(-2, -26, 3), handL=hl + [0.05, 0.16, 0.12], handR=hr + [-0.02, 0.14, 0.14], curlL=(24,)))
    c.key(TURNS, ease='smooth', **dict(rest, neck=(1, 0, 0), head=(-2, 0, 0)))
    glass = dict(rest, chest=(1, 3, 0), neck=(4, 0, 0), head=(4, 3, 0), elbowR=(-0.7, -0.7, 0.1), wristR=(-24, 0, -20), curlR=(48,), thumbR=(40,), f1R=(-30.0, 0.0, 0.0))
    c.key(GLASS - 20, ease='smooth', **place(mod, sk, dict(glass, curlR=(36,)), 'R', 'palmR', (-0.20, 1.26, 0.34)))
    c.key(GLASS, ease='smooth', **place(mod, sk, glass, 'R', 'palmR', (-0.095, 1.44, 0.265)))  # the fingers at its rim
    c.key(GLASS + 10, ease='smooth', **place(mod, sk, dict(glass, head=(1, 3, 0)), 'R', 'palmR', (-0.095, 1.452, 0.265)))
    heart = dict(rest, elbowR=(-0.9, -0.4, 0.1), wristR=(-10, 0, -40), curlR=(14,), thumbR=(8,), handL=hl + [0.03, 0.03, -0.07])
    c.key(BOWS - 24, ease='smooth', **place(mod, sk, dict(heart, neck=(2, 0, 0), head=(2, 0, 0)), 'R', 'palmR', (-0.05, 1.20, 0.27)))
    bowed = dict(heart, hips=(0.0, -0.01, -0.09), hips_rot=(22, 0, 0), spine=(8, 0, 0), chest=(6, 0, 0), neck=(8, 0, 0), head=(12, 0, 0), handL=hl + [0.04, 0.05, -0.02])
    c.key(BOWS, ease='smooth', **place(mod, sk, bowed, 'R', 'palmR', (-0.05, 1.07, 0.52)))
    c.key(BOWS + 12, ease='smooth', **place(mod, sk, dict(bowed, head=(14, 0, 0)), 'R', 'palmR', (-0.05, 1.065, 0.52)))  # held as long as is correct
    c.key(RISES, ease='smooth', **place(mod, sk, dict(heart, neck=(0, 0, 0), head=(-3, 0, 0)), 'R', 'palmR', (-0.10, 1.16, 0.32)))
    offer = dict(rest, hips=(0.0, 0.0, 0.03), hips_rot=(3, 5, 0), chest=(2, 7, 0), neck=(1, -3, 0), head=(0, -7, 3), elbowR=(-0.6, -0.7, -0.3), wristR=(-6, 0, 0), curlR=(12,), thumbR=(0,))
    c.key(OFFERS, ease='smooth', **place(mod, sk, offer, 'R', 'palmR', (-0.13, 1.06, 0.60)))
    c.key(OFFERS + 18, ease='smooth', **place(mod, sk, dict(offer, neck=(6, -4, 0), head=(10, -9, 3)), 'R', 'palmR', (-0.13, 1.06, 0.59)))  # he looks at it
    c.key(KEEPS, ease='smooth', **place(mod, sk, dict(offer, hips_rot=(1, 2, 0), chest=(1, 3, 0), neck=(4, -2, 0), head=(5, -4, 2), curlR=(52,), thumbR=(34,)), 'R', 'palmR', (-0.19, 1.02, 0.36)))
    c.key(KEEPS + 30, ease='smooth', **dict(rest, handR=hr + [-0.03, 0.04, 0.05], curlR=(40,), thumbR=(22,), head=(-1, 0, 0)))
    c.key(LENGTH, ease='smooth', **rest)

    def shakes(f, ch):  # his hands' fine tremor, which nothing else in him shares; worst as the hand is held out
        k = float(np.interp(f, (0, 20, STILL, OFFERS - 20, OFFERS, KEEPS, LENGTH - 20, LENGTH), (0.0, 0.5, 0.8, 0.9, 1.7, 1.2, 0.8, 0.0)))
        tremor(f, ch, k)
    c.layer(shakes)
    c.layer(reachable(mod, sk))

    def shifted(f, ch):  # the feet brought round under him, one and then the other
        for s, at in (('L', HEARS - 6), ('R', HEARS + 16)):
            t = float(np.clip((f - at) / 24.0, 0.0, 1.0))
            ch.add('foot' + s, (0.0, 0.05 * np.sin(np.pi * t) ** 2, 0.0))
    c.layer(shifted)
    c.layer(carried(mod, sk, along((0, 0.0), (12, AWAY), (HEARS - 6, AWAY), (HEARS + 40, 0.0)), along((0, (0.0, 0.0, 0.0)), (1, (0.0, 0.0, 0.0)))))
    c.mark(whole=[12])
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, TURNS, LENGTH)
    return c
