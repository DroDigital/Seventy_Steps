"""
Where a winged creature's wings are driven down, clip by clip (2026-12-25, asked for: the wings' sound on the flaps that are seen): each
stroke is marked `snd_flap`, laid by foley.py and heard from src/data/creatureFoley.ts. Only the bodies in WINGS, none of them great ones, so
foley.py marks no landings on them. The shantak's strokes are its own (foley.py `beats`), and the night-gaunt has none: its wings "made no
sound". A clip whose module marks sounds of its own (the Whisperer's unfolding, Lilith's change) keeps those alone.
"""

from __future__ import annotations

import re

import numpy as np

import weigh

WINGS = {  # by its name: the bones of its wings; the bone they hang from, against which their fall is read; and what is a stroke: how far the middle of them comes down at the least, of its height, and how fast at the fastest, m/s
    'mi_go': (re.compile(r'^wing'), 'thorax', 0.055, 1.0),
    'winged_hybrid': (re.compile(r'^(wing|finger)'), 'chest', 0.055, 1.0),
    'whisperer_eldritch': (re.compile(r'^wing'), 'thorax', 0.1, 1.5),
    'haunter_of_the_dark': (re.compile(r'^wing'), 'mass', 0.1, 1.5),
    'the_hound': (re.compile(r'^wing'), 'chest', 0.1, 1.5),
    'lilith': (re.compile(r'^wing'), 'chest', 0.1, 1.5),
}
LEAD = 3  # frames a cut sound opens before it is in full (tools/creature_sounds.py `LEAD`): so many before the wing is at its fastest


def height(body, c):
    """How high the middle of its wings is over their root on each frame of a clip, metres in the game."""
    names = [b['name'] for b in body.meta['bones']]
    wing, root, _, _ = WINGS[body.name]
    y = weigh.middles(body.meta, c['rot'], c['pos'], body.centre)[:, :, 1] * body.scale
    return y[:, [i for i, n in enumerate(names) if wing.match(n)]].mean(axis=1) - y[:, names.index(root)]


def strokes(y, loop):
    """[(from, to, fastest)]: the frames each stroke down is made over, on a loop's own round (its last pose is its first)."""
    n = len(y) - 1
    first = int(y[:n].argmax()) if loop else 0  # (a loop is read from the top of a stroke, so that none is cut in two)
    fall = -np.diff(np.concatenate([y[:n], y[:n], y[:1]]) if loop else y)[first:first + n]
    out, f = [], 0
    while f < len(fall):
        g = f
        while g < len(fall) and fall[g] > (0 if g == f else -1e-4):  # (a tremble on the way down is no new stroke)
            g += 1
        if g > f:
            out.append((first + f, first + g, first + f + int(fall[f:g].argmax()), float(fall[f:g].sum()), float(fall[f:g].max()) * 60))
        f = max(g, f + 1)
    return out


def flaps(body, c, at):
    """The frames a clip's wingbeats are heard from. A stroke that is the blow itself (`at`: weigh.strike) is not among them: it sounds as the blow."""
    n = c['frames']
    _, _, least, quick = WINGS[body.name]
    out = []
    for start, stop, fastest, drop, speed in strokes(height(body, c), c['loop']):
        if drop < least * body.height or speed < quick:
            continue
        if at and start <= at[0] <= stop:
            continue
        f = fastest - LEAD
        out.append(f % n if c['loop'] else max(1, f))
    return sorted(out)
