"""
Yig's wings and claws through every clip (the author, 2026-12-18: every articulated part of a boss moves, and moves for a reason; docs/
CREATURE_MODELS.md §8). Laid as a layer over each clip, after its own keys, and timed by the clip's own marks: the wings breathe half
folded at rest and the claws flex; they fold back along his flanks as he slides; they flare wide and high on his threats (the venom, the
rattle, the summon) and tremble with the buzz; they rise spread over the windup of a bite or a strike and come down in one heavy beat on
the blow; through the coils' sweeps they stay half raised, counter-swinging the whip; they flinch open on a hurt and flail on the stagger;
they unfurl on his arrival and on his phase; they slump and fold as he dies. All of it invented to fit, and listed in the sheet.

A wing is two bones (yig.py): `wing` the arm to the knuckle, `wingtip` the fingers to the tip. Its pose here is (rise, fold, curl):
`rise` degrees lifting the wing up about its root, `fold` degrees sweeping it back along the flank (open when below 0), `curl` degrees the
fingers bend in at the knuckle.
"""

from __future__ import annotations

from math import cos, pi, sin, tau

import numpy as np

BREATH = {'rise': 4.0, 'fold': (6.0, 6.0), 'curl': 8.0}  # at rest: about a half fold, the slow breath on it
SLIDE = (2.0, 22.0, 18.0)  # sliding: folded back along the flanks
FLARE = (24.0, -22.0, -8.0)  # a threat: spread wide and high
WINDUP = (28.0, -16.0, -6.0)  # over a bite or a strike, raised spread
DOWN = (-14.0, -4.0, 14.0)  # the beat on the blow
POISED = (12.0, 6.0, 6.0)  # through the coils: half raised, for balance
FLINCH = (18.0, -12.0, -6.0)
SLUMP = (-26.0, 24.0, 32.0)
CLAWS = {'fore': 6.0, 'hand': 12.0}  # the claws' slow flex at rest (degrees)
THREATS = ('yig_venom', 'yig_rattle', 'summon')
STRIKES = ('yig_fangs', 'yig_strike', 'yig_slither')
COILS = ('yig_coils', 'yig_coils_2', 'yig_coils_3')


def smooth(lo, hi, v):
    t = min(1.0, max(0.0, (v - lo) / (hi - lo))) if hi != lo else float(v >= hi)
    return t * t * (3 - 2 * t)


def _put(ch, rise, fold, curl):
    for s, sx in (('L', 1.0), ('R', -1.0)):
        ch.add('wing' + s, (0.0, fold * sx, rise * sx))
        ch.add('wingtip' + s, (0.0, curl * sx, -0.4 * rise * sx))


def _mix(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))


def _rest_at(u):
    a = tau * u
    return (BREATH['rise'] * sin(a), BREATH['fold'][0] + BREATH['fold'][1] * sin(a + 0.6), BREATH['curl'] * (0.5 + 0.5 * sin(a + 1.2)))


def _peak(c):
    for k in ('hit0', 'loose', 'cast', 'cry'):
        if k in c.markers:
            return c.markers[k][0]
    return c.frames // 2


def _after(c):
    return c.markers['hit1'][0] if 'hit1' in c.markers else _peak(c) + 6


def layer(c):
    """The wings' (and at rest the claws') motion over clip `c`: a function for `c.layer`."""
    n, name = c.frames, c.name
    rest = _rest_at(0.0)
    peak, after = _peak(c), _after(c)

    def blow(f, ch):
        up = smooth(max(0, peak - 26), peak - 4, f)
        down = smooth(max(0, peak - 4), peak + 2, f)
        back = smooth(after + 4, n, f)
        pose = _mix(_mix(_mix(rest, WINDUP, up), DOWN, down), rest, back)
        _put(ch, *pose)

    def threat(f, ch):
        open_ = smooth(max(0, peak - 30), peak - 6, f) * (1.0 - smooth(after + 10, n, f))
        rise, fold, curl = _mix(rest, FLARE, open_)
        shiver = 2.5 * sin(f * 1.9) * open_ if name == 'yig_rattle' else 0.0
        _put(ch, rise + shiver, fold, curl)

    def coils(f, ch):
        rises = smooth(0, 16, f) if name == 'yig_coils' else 1.0  # (the three are one chain: poised from the first to the last)
        poise = rises * (1.0 - smooth(n - 14, n, f)) if name == 'yig_coils_3' else rises
        swing = 6.0 * sin(pi * smooth(peak, after, f))  # the wings counter-swing the whip, one side up as it passes
        rise, fold, curl = _mix(rest, POISED, poise)
        for s, sx in (('L', 1.0), ('R', -1.0)):
            ch.add('wing' + s, (0.0, fold * sx, (rise + swing * sx) * sx))
            ch.add('wingtip' + s, (0.0, curl * sx, -0.4 * rise * sx))

    def idle(f, ch):
        u = f / n
        _put(ch, *_rest_at(u))
        a = tau * u * 2
        for s, lag in (('L', 0.0), ('R', 0.35)):
            ch.add('fore' + s, (-CLAWS['fore'] * (0.5 + 0.5 * sin(a + lag)), 0.0, 0.0))
            ch.add('hand' + s, (-CLAWS['hand'] * (0.5 + 0.5 * sin(a + lag + 0.8)), 0.0, 0.0))

    def slide(f, ch):
        u = f / n
        rise, fold, curl = _mix(rest, SLIDE, smooth(0, 10, f) if not c.loop else 1.0)
        _put(ch, rise + 3.0 * sin(tau * u * 2), fold, curl)

    def hurt(f, ch):
        t = sin(pi * smooth(0, n, f)) * (1.0 - smooth(n * 0.5, n, f))
        _put(ch, *_mix(rest, FLINCH, min(1.0, 2.0 * t)))

    def stagger(f, ch):
        flail = sin(pi * smooth(0, n * 0.4, f))
        droop = smooth(n * 0.3, n * 0.7, f) * (1.0 - smooth(n * 0.75, n, f))
        _put(ch, *_mix(_mix(rest, FLINCH, flail), (-10.0, 12.0, 20.0), droop))

    def death(f, ch):
        _put(ch, *_mix(_mix(rest, FLINCH, sin(pi * smooth(0, peak, f))), SLUMP, smooth(peak, n * 0.85, f)))

    def unfurl(f, ch):
        spread = smooth(max(0, peak - 30), peak, f)
        settle = smooth(peak + 20, n, f)
        beat = 10.0 * sin(tau * smooth(peak, peak + 40, f)) * (1.0 - settle)
        rise, fold, curl = _mix(_mix(rest, FLARE, spread), rest, settle)
        _put(ch, rise + beat, fold, curl)

    if name in STRIKES:
        return blow
    if name in THREATS:
        return threat
    if name in COILS:
        return coils
    return {'idle': idle, 'walk': slide, 'run': slide, 'turn': slide, 'stagger': stagger, 'death': death, 'arrive': unfurl,
            'phase': unfurl}.get(name, hurt if name.startswith('hurt') else idle)


def winged(clips):
    """Every clip with its wings' layer laid over it."""
    for c in clips:
        c.layer(layer(c))
    return clips


def rest_pose():
    """The wings as every clip begins and ends: the half fold (for a clip keyed whole)."""
    out = {}
    rise, fold, curl = _rest_at(0.0)
    for s, sx in (('L', 1.0), ('R', -1.0)):
        out['wing' + s] = np.array([0.0, fold * sx, rise * sx])
        out['wingtip' + s] = np.array([0.0, curl * sx, -0.4 * rise * sx])
    return out
