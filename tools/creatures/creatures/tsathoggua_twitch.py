"""
Tsathoggua's bat ears through every clip (the author, 2026-12-18: every articulated part of a boss moves, and moves for a reason; docs/
CREATURE_MODELS.md §8). Laid as a layer over each clip, after its own keys, and timed by the clip's own marks: drowsing, each ear
flicks back on its own now and then, the right a beat after the left, as at a fly; it lays both back flat over the windup of every blow
and pricks them forward as it lets the blow go; on a hurt they flatten and spring back; asleep (`tsath_slumber`) they droop out to the
sides; waking (`arrive`, `phase`) they rise and turn forward to the hall; dying they fall out slack. All of it invented to fit, and listed
in the sheet. An ear is one bone (tsathoggua.py `earL`, `earR`): (back, out, turn) degrees, its tip laid back, leant out, its hollow
turned forward.
"""

from __future__ import annotations

from math import pi, sin, tau

FLICKS = ((0.18, 0.0), (0.24, 0.03), (0.61, 0.025), (0.83, 0.0))  # at rest: (where in the loop, the right's lag) of each flick
FLICK = (14.0, 0.0, -6.0)
FLAT = (30.0, -4.0, 0.0)  # laid back over a windup
PRICKED = (-10.0, 0.0, 10.0)  # pricked forward as the blow goes, and on waking
DROOP = (6.0, 22.0, -8.0)  # asleep, and dead: out to the sides
SLOW = ('tsath_slumber',)


def smooth(lo, hi, v):
    t = min(1.0, max(0.0, (v - lo) / (hi - lo))) if hi != lo else float(v >= hi)
    return t * t * (3 - 2 * t)


def _mix(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))


def _put(ch, left, right=None):
    right = left if right is None else right
    ch.add('earL', (-left[0], left[2], -left[1]))
    ch.add('earR', (-right[0], -right[2], right[1]))


def _peak(c):
    for k in ('hit0', 'loose', 'cast', 'cry'):
        if k in c.markers:
            return c.markers[k][0]
    return c.frames // 2


def _flick(u, at):
    d = (u - at) % 1.0
    return sin(pi * d / 0.03) if d < 0.03 else 0.0


def layer(c):
    """The ears' motion over clip `c`: a function for `c.layer`."""
    n, name = c.frames, c.name
    peak = _peak(c)
    after = c.markers['hit1'][0] if 'hit1' in c.markers else peak + 8
    rest = (0.0, 0.0, 0.0)

    def idle(f, ch):
        u = f / n
        left = sum(_flick(u, at) for at, lag in FLICKS if lag == 0.0)
        right = sum(_flick(u, at + lag) for at, lag in FLICKS if lag > 0.0)
        _put(ch, _mix(rest, FLICK, left), _mix(rest, FLICK, right))

    def blow(f, ch):
        flat = smooth(max(0, peak - 24), peak - 6, f)
        prick = smooth(max(0, peak - 6), peak + 2, f)
        back = smooth(after + 6, n, f)
        _put(ch, _mix(_mix(_mix(rest, FLAT, flat), PRICKED, prick), rest, back))

    def hurt(f, ch):
        t = sin(pi * smooth(0, n * 0.7, f))
        _put(ch, _mix(rest, FLAT, t))

    def asleep(f, ch):
        droop = smooth(0, n * 0.35, f) * (1.0 - smooth(n * 0.75, n, f))
        _put(ch, _mix(rest, DROOP, droop))

    def waking(f, ch):
        rise = smooth(max(0, peak - 20), peak, f) * (1.0 - smooth(peak + 30, n, f))
        _put(ch, _mix(rest, PRICKED, rise))

    def death(f, ch):
        _put(ch, _mix(_mix(rest, FLAT, sin(pi * smooth(0, n * 0.3, f))), DROOP, smooth(n * 0.3, n * 0.8, f)))

    def gait(f, ch):
        bob = 4.0 * sin(tau * f / n * 2)
        _put(ch, (bob, 0.0, 0.0), (-bob, 0.0, 0.0))

    if name in SLOW:
        return asleep
    if name.startswith('tsath_'):
        return blow
    return {'idle': idle, 'walk': gait, 'run': gait, 'turn': gait, 'stagger': hurt, 'death': death, 'arrive': waking,
            'phase': waking, 'phase@2': waking}.get(name, hurt if name.startswith('hurt') else idle)


def twitched(clips):
    """Every clip with its ears' layer laid over it."""
    for c in clips:
        c.layer(layer(c))
    return clips
