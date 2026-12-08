"""
What the Shunned House entity's clips are keyed with (its sheet, docs/creature_models/shunned_house_entity.md): the carried pose (every
channel at rest, the elbow under the floor), what never rests (the vapour bubbling and lapping, each sheet out and in on its own
uneven time; the currents rippling over the floor; the head's slow, mocking tilt; the mist curling; the nitre shifting), and what each
clip shows of what is hidden (`shows`: the elbow, the eyes a wind-up opens, those its phase opens; the head always, a little seen
through: render/models/modelShows.ts). The game's frame data is build/game.json. Its left is +x; degrees and metres.
"""

from __future__ import annotations

import json
import os
from math import pi, sin

import shunned_house_entity_vapour as vapour
from motion import wander

HERE = os.path.dirname(os.path.abspath(__file__))
MOVES = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['shunned_house_entity']['moves']
ZERO = (0.0, 0.0, 0.0)
SHEETS = [s[0] for s in vapour.SHEETS]
SHEET_DEG = {s[0]: s[2] for s in vapour.SHEETS}
CREEPS = [c[0] for c in vapour.CREEP]
CREEP_DEG = {c[0]: c[1] for c in vapour.CREEP}
BONES = ['reek', 'head', 'v1', 'v2', 'v3', 'v4', 'fume1', 'fume2', 'fume3', 'elbow', 'elbowA', 'elbowK', 'elbowB', 'fungi']
SEEN_THROUGH = 0.84  # how opaque the head is: of the vapour, not over it


def smooth(lo, hi, x):
    t = min(1.0, max(0.0, (x - lo) / (hi - lo)))
    return t * t * (3 - 2 * t)


def rest(**over):
    """The carried pose: every channel at rest (the elbow under the floor, `SUNK`), and whatever is given over it."""
    out = {'float': ZERO, 'elbow_at': ZERO, 'narrow': 0.0, 'lap': 0.0, 'reach': 0.0, 'creep0_out': 0.0, 'fungi_at': 0.0,
           'morph_quiver': 0.0, 'morph_swell': 0.0, 'morph_spread': 0.0, 'morph_burst': 0.0}
    out.update({b: ZERO for b in BONES})
    out.update({s: ZERO for s in SHEETS})
    out.update({c: ZERO for c in CREEPS})
    out.update(over)
    return out


def blown(toward, amount):
    """Its sheets blown toward `toward` (degrees from ahead to its left): those on that side lean out, the rest keep in."""
    from math import cos, radians
    out = {}
    for name in SHEETS:
        k = cos(radians(SHEET_DEG[name] - toward))
        out[name] = (amount * 0.35 * max(k, 0.0), amount * 0.7 * max(k, 0.0), amount * max(k, 0.0))
    return out


def flared(foot, mid, top):
    """Every sheet leant out from the axis alike."""
    return {name: (foot, mid, top) for name in SHEETS}


def alive(period, size=1.0, ends=0, beats=1):
    """What never stops: each sheet out and in on its own uneven beat, its top the most ("bubbled and lapped"); the currents rippling
    over the floor; the whole of it turning a little and rising and settling; the head's slow tilt; the mist curling; the nitre
    shifting. `period` frames close a loop (whole beats); a one-shot of `ends` frames has it swell in and die away at its ends."""
    whole = size

    def layer(f, ch):
        size = whole * (sin(pi * f / ends) ** 2 if ends else 1.0)
        u = (f % period) / period
        for k, name in enumerate(SHEETS):
            n = beats * (1 + k % 3)
            ch.add(name, (size * 3.0 * (1 + wander(u, n, 0.9 * k)), size * 3.5 * (1 + wander(u, n, 0.9 * k + 0.7)),
                          size * 6.0 * (1 + wander(u, n + beats, 1.3 * k + 1.5))))
        for k, name in enumerate(CREEPS):
            ch.add(name, (size * 2.0 * (1 + wander(u, 2 * beats, k)), size * 3.0 * (1 + wander(u, 2 * beats, k + 0.8)),
                          size * 4.0 * (1 + wander(u, 3 * beats, k + 1.9))))
        ch.add('float', (0.0, 0.05 * size * wander(u, beats, 0.3), 0.0))
        ch.add('reek', (1.2 * size * wander(u, beats, 1.1), 5.0 * size * wander(u, beats, 0.2), 1.5 * size * wander(u, 2 * beats, 2.0)))
        ch.add('v3', (1.5 * size * wander(u, beats, 2.4), 0.0, 1.5 * size * wander(u, 2 * beats, 0.6)))
        ch.add('head', (4.0 * size * wander(u, beats, 0.8), 8.0 * size * wander(u, beats, 2.2), 6.0 * size * wander(u, 2 * beats, 1.4)))
        for j, fume in enumerate(('fume1', 'fume2', 'fume3')):
            ch.add(fume, (10.0 * size * wander(u, beats + j, 0.6 * j), 18.0 * size * wander(u, beats, 1.1 * j + 0.3), 12.0 * size * wander(u, 2 * beats, 2.1 * j)))
        ch.add('morph_spread', 0.04 * size * (1 + wander(u, beats, 2.9)))
    return layer


def opens(start, end, close=20, most=1.0, part='eyes2'):
    """A set of eyes opening as a wind-up begins, from `start`, open by eight frames on, shut over `close` frames from `end` (part,
    in from, in by, out from, out by, how opaque)."""
    return [(part, start, start + 8, end, end + close, most)]


def shows(clips):
    """Each clip's showings: its own (`SHOWS` of the clips and blows modules); and, where it shows them not, the head a little seen
    through, and the eyes that never shut and the vapour whole (its arrival shows them coming)."""
    import shunned_house_entity_blows as blows
    import shunned_house_entity_clips as carried
    own = {**carried.SHOWS, **blows.shows()}
    out = {}
    for c in clips:
        mine = list(own.get(c.name, []))
        for part, most in (('head', SEEN_THROUGH), ('eyes', 1.0), ('vapour', 1.0), ('creep', 1.0), ('mist', 1.0)):
            if not any(s[0] == part for s in mine):
                mine.append((part, 0, 0, c.frames + 60, c.frames + 61, most))
        out[c.name] = mine
    return out
