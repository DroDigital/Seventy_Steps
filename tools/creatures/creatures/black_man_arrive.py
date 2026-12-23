"""
The Black Man's arrival (docs/CREATURE_MODELS.md §8), on the shots and sounds of his scene (data/cutscenesMore.ts). In "The Dreams in the
Witch House" he is not seen to come: he stands beyond the table where "a book of prodigious size" lies open, and "the man did not speak,
and bore no trace of expression ... He merely pointed". So nothing of him hastens: he stands with his head bent to the page and is still;
he is told from a statue only by his head's coming up. He changes his position, one foot and then the other, and each is heard ("there
was a clicking whenever he changed position"). The left arm goes out and down, straight, to where the book is; and the hand is turned
over, open, and waits for the other's.
"""

from __future__ import annotations

import numpy as np

from biped_blow import held, place, reachable
from keykit import Clip

LENGTH = 420
READS = 74  # his head bent to the page
REGARDS = 112  # and lifted, and nothing else
CLICKS = (138, 170)  # his position changed: each foot set down
RAISES, POINTS = 184, 226  # the left arm out, and down to the book
TURNS, ASKS = 290, 322  # the hand turned over, and waiting
SETTLES = 372


def arrive(sk, mod):
    b = mod.base(sk, hang=False)
    rest = {k: v for k, v in held(b).items() if not k.startswith('foot')}
    fl, fr = np.asarray(b['footL'], float), np.asarray(b['footR'], float)
    c = Clip('arrive', LENGTH, base=b)
    c.key(0, footL=fl, footR=fr, **rest)
    reads = dict(rest, chest=(2, 0, 0), neck=(11, 0, 0), head=(17, 0, 0))
    c.key(14, ease='smooth', footL=fl + [0.0, 0.0, -0.10], footR=fr + [0.0, 0.0, -0.05], **reads)
    c.key(READS, ease='smooth', **reads)
    c.key(REGARDS, ease='smooth', **dict(rest, neck=(1, 0, 0), head=(-2, 0, 0)))
    for s, at, foot, back in (('L', CLICKS[0], fl, -0.10), ('R', CLICKS[1], fr, -0.05)):  # each foot forward to its place, set down on the heel
        c.key(at - 18, **{'foot' + s: foot + [0.0, 0.0, back], f'foot{s}_rot': b[f'foot{s}_rot']})
        c.key(at - 8, ease='smooth', **{'foot' + s: foot + [0.0, 0.035, back * 0.4], f'foot{s}_rot': np.asarray(b[f'foot{s}_rot'], float) + [-9, 0, 0]})
        c.key(at, ease='in', **{'foot' + s: foot, f'foot{s}_rot': b[f'foot{s}_rot']})
    still = dict(rest, neck=(1, 0, 0), head=(-2, 0, 0))
    c.key(RAISES, ease='smooth', **still)
    to_page = dict(rest, chest=(1, -4, 0), neck=(2, 0, 0), head=(-1, 3, 0), curlL=(0.0,), thumbL=(30.0,), wristL=(8.0, 0.0, 0.0), elbowL=(0.6, 0.2, -0.8), f2L=(70.0, 0.0, 0.0))
    points = place(mod, sk, to_page, 'L', 'palmL', (0.20, 1.06, 0.62))
    c.key(RAISES + 20, ease='smooth', **place(mod, sk, dict(to_page, curlL=(8.0,), f2L=(30.0, 0.0, 0.0)), 'L', 'palmL', (0.36, 0.98, 0.36)))
    c.key(POINTS, ease='smooth', **points)  # to the open book between them
    c.key(TURNS, ease='smooth', **points)
    asks = dict(rest, chest=(2, -5, 0), neck=(3, 0, 0), head=(-3, 4, 0), curlL=(8.0,), thumbL=(-6.0,), wristL=(-30.0, 0.0, 66.0), elbowL=(0.7, -0.7, -0.2), f2L=(0.0, 0.0, 0.0))
    asks = place(mod, sk, asks, 'L', 'palmL', (0.20, 1.10, 0.60))
    c.key(ASKS, ease='smooth', **asks)  # and turned over: the hand is held out for theirs
    c.key(SETTLES, ease='smooth', **asks)
    c.key(LENGTH - 6, ease='smooth', **dict(rest, f2L=(0.0, 0.0, 0.0)))
    c.key(LENGTH, ease='smooth', **dict(rest, f2L=(0.0, 0.0, 0.0)))
    c.mark(snd_step=list(CLICKS), whole=[12])
    for a in ('heelL', 'ballL', 'heelR', 'ballR'):
        c.plant(a, CLICKS[1] + 2, LENGTH)
    return c.layer(reachable(mod, sk))
