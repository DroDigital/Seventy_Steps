"""
Charles Le Sorcier's arrival (docs/CREATURE_MODELS.md §8), on the shots and sounds of his scene (data/cutscenesRest.ts). In "The Alchemist"
he stands in the black doorway of his vault, "strangely bent and almost lost within the voluminous folds of his peculiar garment", and
speaks "in a rumbling voice that chilled me through with its dull hollowness and latent malevolence", before he "raised a glass phial
with the evident intent of ending my life". So the fumes part on a cap and a heap of dark folds, the head sunk and the arms gathered in;
the head comes up out of them to look from under the brow; the long white hands come out, low and wide, and are lifted claw by claw
over what burns before him while the chant goes; the right goes into the tunic; the cork; and the phial is held up between his eyes and
theirs.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

from biped_blow import held, place, reachable
from keykit import Clip

from charles_le_sorcier_blows import closed, drawn

LENGTH = 432
LOST = 50  # lost within the folds
LOOKS = 84  # "the chant": the head up, the hands coming out of the sleeves
RAISED = 158  # the hands lifted over the embers
TUNIC, CORK = 196, 214  # into the tunic; and the thumb takes out the cork
PHIAL, GLOATS = 246, 330  # held up between them, and looked at through it
LOWERS = 384


def arrive(sk, mod):
    b = mod.base(sk, hang=False)
    rest = held(b)
    hl, hr = np.asarray(b['handL'], float), np.asarray(b['handR'], float)
    c = Clip('arrive', LENGTH, base=b)
    c.key(0, **rest)
    lost = dict(rest, hips=(0.0, -0.10, 0.0), hips_rot=(6, 0, 0), spine=(8, 0, 0), chest=(10, 0, 0), neck=(10, 0, 0), head=(22, 0, 0), clavL=(0, 0, 8), clavR=(0, 0, -8),
                elbowL=(1.0, -0.2, -0.1), elbowR=(-1.0, -0.2, -0.1), curlL=(62,), curlR=(62,), thumbL=(30,), thumbR=(30,))
    lost = place(mod, sk, place(mod, sk, lost, 'L', 'palmL', (0.13, 0.98, 0.44)), 'R', 'palmR', (-0.13, 0.94, 0.42))
    c.key(14, ease='smooth', **lost)
    c.key(LOST, ease='smooth', **dict(lost, head=(23, 0, 0)))
    wide = dict(rest, hips=(0.0, -0.05, 0.0), hips_rot=(4, 0, 0), spine=(3, 0, 0), chest=(4, 0, 0), neck=(6, 0, 0), head=(-10, 0, 0), jaw=(4, 0, 0),
                elbowL=(0.9, -0.5, -0.4), elbowR=(-0.9, -0.5, -0.4), wristL=(-28, 0, 30), wristR=(-28, 0, -30), curlL=(16,), curlR=(16,), thumbL=(0,), thumbR=(0,))
    wide = place(mod, sk, place(mod, sk, wide, 'L', 'palmL', (0.44, 0.92, 0.40)), 'R', 'palmR', (-0.44, 0.92, 0.40))
    c.key(LOOKS, ease='smooth', **wide)  # he looks out from under his brow
    c.key(LOOKS + 26, ease='smooth', **dict(wide, hips=(0.0, -0.04, 0.0), head=(-12, 5, 3)))
    up = dict(rest, hips=(0.0, 0.0, -0.02), hips_rot=(-3, 0, 0), spine=(-3, 0, 0), chest=(-6, 0, 0), neck=(-2, 0, 0), head=(-8, -4, -3), jaw=(6, 0, 0),
              elbowL=(0.9, -0.6, -0.2), elbowR=(-0.9, -0.6, -0.2), wristL=(-50, 0, 20), wristR=(-50, 0, -20), curlL=(46,), curlR=(46,), thumbL=(18,), thumbR=(18,), spreadL=(8,), spreadR=(8,))
    up = place(mod, sk, place(mod, sk, up, 'L', 'palmL', (0.40, 1.46, 0.42)), 'R', 'palmR', (-0.42, 1.38, 0.40))
    c.key(RAISED, ease='smooth', **up)  # the claws lifted over the embers
    c.key(TUNIC - 18, ease='smooth', **dict(up, head=(-6, 2, 0), curlL=(54,)))
    keeps = place(mod, sk, dict(up), 'L', 'palmL', (0.42, 1.24, 0.40))
    into = dict(drawn(mod, sk, rest), handL=keeps['handL'], elbowL=up['elbowL'], wristL=(-30, 0, 20), curlL=(50,))
    c.key(TUNIC, ease='smooth', **into)
    out_ = closed(dict(rest, chest=(0, 4, 0), neck=(2, 0, 0), head=(4, 4, 0), jaw=(2, 0, 0), handL=hl + [0.05, 0.16, 0.10], wristL=(-10, 0, 0), elbowR=(-0.9, -0.5, 0.0), wristR=(-20, 0, -10)), 'R')
    out_ = place(mod, sk, out_, 'R', 'palmR', (-0.20, 1.20, 0.46))
    c.key(CORK - 4, ease='smooth', **out_)
    c.key(CORK, ease='out', **dict(out_, thumbR=(4.0,)))  # the thumb takes the cork off it
    shown = closed(dict(rest, hips=(0.0, 0.0, 0.02), hips_rot=(-2, 5, 0), spine=(-3, 3, 0), chest=(-6, 7, 0), neck=(-2, 0, 0), head=(-6, -8, -5), jaw=(5, 0, 0), handL=hl + [0.07, 0.14, 0.04],
                        elbowR=(-0.9, -0.5, -0.1), wristR=(-14, 0, 0), curlL=(48,)), 'R')
    shown = dict(place(mod, sk, shown, 'R', 'palmR', (-0.27, 1.60, 0.52)), thumbR=(16.0,))
    c.key(PHIAL, ease='smooth', **shown)  # held up between his eyes and theirs
    c.key(PHIAL + 44, ease='smooth', **dict(shown, head=(-7, -10, -9), wristR=(-14, 0, 14)))  # tilted, to see it run
    c.key(GLOATS, ease='smooth', **dict(shown, head=(-4, 0, 3), jaw=(8, 0, 0)))  # and then the eyes past it, to them
    c.key(LOWERS, ease='smooth', **closed(dict(rest, head=(2, 0, 0), handR=hr + [-0.05, 0.18, 0.12], elbowR=(-0.9, -0.4, -0.3)), 'R'))
    c.key(LENGTH, ease='smooth', **rest)

    def chants(f, ch):  # the jaw on the chant, and the claws working over the embers, no two together
        k = float(np.interp(f, (LOOKS - 8, LOOKS + 12, RAISED, TUNIC - 10), (0.0, 1.0, 1.0, 0.0)))
        ch.add('jaw', (4.0 * k * max(0.0, sin(tau * f / 34.0)), 0.0, 0.0))
        for s, off in (('L', 0.0), ('R', 2.0)):
            ch.add('fingers' + s, [k * 13.0 * sin(tau * f / 40.0 + off - 0.8 * (3 - i)) for i in range(4)])
    c.layer(chants)
    c.mark(whole=[12])
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, 0, LENGTH)
    return c.layer(reachable(mod, sk))
