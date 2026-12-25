"""
What keeps a clip from moving like a machine (docs/CREATURE_MODELS.md, Brief: motion; 2026-12-05): follow-through, laid over every
clip by the solver (keykit.solve_clip), and an uneven beat for what never rests.

    FOLLOW = [(('hips_rot', 'spine', 'chest', 'neck', 'head'), 3, 0.5)]  # a creature's: channels down a chain, frames behind, share

Down a FOLLOW chain each channel comes `lag` frames behind the one above it, by `share` of the turn that one made in them: when the
chest turns, the head is carried round late and catches up. A loop looks back round itself; a clip that ends looks back no further
than its first frame and lets the lag go over its last `lag` frames, so it ends where it was keyed (seams.py holds its ends). Its
channels are rotations (degrees): a hand's place is the solver's to reach.
"""

from __future__ import annotations

from math import sin, tau


def channels(mod, clip, f):
    """The clip's channels at frame `f`, with its creature's follow-through (FOLLOW; none for the clips in FOLLOW_SKIP)."""
    ch = clip.at(f)
    follow = getattr(mod, 'FOLLOW', ())
    if not follow or clip.name in getattr(mod, 'FOLLOW_SKIP', ()):
        return ch
    backs = {}
    for names, lag, share in follow:
        if lag not in backs:
            backs[lag] = clip.at(f - lag if clip.loop else max(0.0, f - lag))
        back = backs[lag]
        keep = 1.0 if clip.loop else min(1.0, max(0.0, (clip.frames - f) / lag))  # (let go toward the end: it ends as keyed)
        now = {n: ch.v(n) for n in names}
        for a, b in zip(names, names[1:]):
            ch[b] = now[b] + keep * share * (back.v(a) - now[a])
    return ch


def wander(u, beats, seed=0.0, uneven=0.3, swells=2, depth=0.25):
    """An uneven beat at `u` of the way round a loop, about -1..1: `beats` whole beats a loop, each a little quicker or slower than
    the last (its pace swings by `uneven` of itself, `swells` times round the loop) and a little deeper or shallower (`depth`). Its
    beats are whole and its swells too, so it closes on itself: breath and sway that do not keep one sine's time."""
    phase = beats * u + uneven * beats / (tau * swells) * sin(tau * swells * u + seed)
    return sin(tau * phase) * (1.0 + depth * sin(tau * swells * u + 1.7 * seed + 1.0)) / (1.0 + depth)


def wandering(n, beats, seed=0.0, **more):
    """`wander` for frame f of an n-frame loop."""
    return lambda f: wander((f % n) / n, beats, seed, **more)

