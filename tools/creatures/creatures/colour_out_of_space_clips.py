"""
The Colour's carried clips (docs/creature_models/colour_out_of_space.md): what it does when it strikes nothing. The tale: "seething,
feeling, lapping, reaching, scintillating, straining, and malignly bubbling"; "brushed as if by some hateful current of vapour"; and
at the last it "shot vertically up toward the sky like a rocket or meteor, leaving behind no trail". So it never steps and never
holds a shape: every sheet of it leans out from the axis and back on its own uneven time; it goes as a current, its sheets blown
back the way it came; struck, it is blown from the blow and closes again; felled, it gathers and goes straight up.

Every channel is a bone's own turn (pitch nose down, yaw to its left, roll; degrees), `float` (the whorl's offset, metres), a sheet's
name (how far its foot, middle and top lean out from the axis, degrees) or a current's (how far its three bones lift, degrees). A
sheet moves only in its own plane, so no two can cross. Every one-shot leaves the carried pose and comes back to it.
"""

from __future__ import annotations

from math import cos, pi, radians, sin, tau

from keykit import Clip
from motion import wander

import colour_out_of_space as body

SHEETS = [(s[0], s[2]) for s in body.SHEETS]  # name, the angle of its plane
STREAMS = [s[0] for s in body.STREAMS]


def env(f, frames, rise=0.25):
    """Nought at the ends, whole between, eased in over the first `rise` of the clip and out over its last."""
    u = f / frames
    if u <= 0 or u >= 1:
        return 0.0
    a = min(1.0, u / rise, (1 - u) / rise)
    return a * a * (3 - 2 * a)


def ease(f, a, b):
    """Nought before frame `a`, one after `b`, smooth between."""
    t = min(1.0, max(0.0, (f - a) / (b - a)))
    return t * t * (3 - 2 * t)


def sheets(ch, foot, mid, top, only=None):
    """Every sheet (or those named) leant out from the axis by so much at its foot, its middle and its top."""
    for name, _ in SHEETS:
        if only is None or name in only:
            ch.add(name, (foot, mid, top))


def blown(ch, toward, amount):
    """Its sheets blown toward `toward` (degrees from ahead to its left): those on that side lean out; those against it keep to the axis."""
    for name, deg in SHEETS:
        k = cos(radians(deg - toward))
        if k > 0:
            ch.add(name, (amount * 0.4 * k, amount * 0.7 * k, amount * k))


def seethe(ch, u, amount=1.0, beats=1):
    """What never rests, at `u` of the way round a loop: each sheet out and in on its own uneven beat, its top the most, and the
    currents rippling along the ground. Whole beats, so a loop closes."""
    for k, (name, _) in enumerate(SHEETS):
        n = beats * (1 + k % 3)
        ch.add(name, (amount * 3.0 * (1 + wander(u, n, 0.9 * k)), amount * 3.0 * (1 + wander(u, n, 0.9 * k + 0.7)),
                      amount * 5.0 * (1 + wander(u, n + beats, 1.3 * k + 1.5))))
    for k, name in enumerate(STREAMS):
        ch.add(name, (amount * 3.0 * (1 + wander(u, beats * 2, k)), amount * 4.0 * (1 + wander(u, beats * 2, k + 0.8)), amount * 6.0 * (1 + wander(u, beats * 3, k + 1.9))))


def idle(sk, mod):
    """Where it is: seething, the whole of it turning a little one way and back, rising and settling a hand's breadth."""
    F = 200
    c = Clip('idle', F, loop=True)

    def life(f, ch):
        u = f / F
        ch.add('float', (0.0, 0.05 * wander(u, 2, 0.3), 0.0))
        ch.add('whorl', (1.5 * wander(u, 1, 1.1), 7.0 * wander(u, 1, 0.2), 1.5 * wander(u, 2, 2.0)))
        ch.add('s2', (0.0, 0.0, 2.0 * wander(u, 2, 0.6)))
        ch.add('s4', (2.5 * wander(u, 3, 1.4), 0.0, 2.5 * wander(u, 2, 2.6)))
        seethe(ch, u)
    return c.layer(life)


def gait(name, F, stride, lean, trail):
    """A current of vapour: no step; it leans the way it goes and its sheets are blown back behind it, the currents streaming. The
    game steps it by the ground it covers. It marks no footfall: it has no feet."""
    c = Clip(name, F, loop=True, stride=stride)

    def life(f, ch):
        u = f / F
        ch.add('float', (0.0, 0.04 * wander(u, 2, 0.5), 0.0))
        ch.add('whorl', (lean, 3.0 * wander(u, 1, 0.4), 2.0 * wander(u, 2, 1.2)))
        ch.add('s3', (-lean * 0.5, 0.0, 0.0))
        blown(ch, 180.0, trail * (1.0 + 0.2 * wander(u, 2, 0.9)))
        seethe(ch, u, 0.7, 2)
        for k, s in enumerate(STREAMS):
            ch.add(s, (2.0, 3.0 + 2.0 * wander(u, 4, k), 5.0))
    return c.layer(life)


def turn(sk, mod):
    """Turning where it is, to its left (the game runs it backward for the right): the axis winds a little ahead of its sheets."""
    F = 60
    c = Clip('turn', F, loop=True, stride=0.8)

    def life(f, ch):
        u = f / F
        ch.add('float', (0.0, 0.03 * sin(tau * 2 * u), 0.0))
        ch.add('whorl', (0.0, 0.0, 2.0 * sin(tau * u)))
        ch.add('s2', (0.0, 4.0, 0.0))
        ch.add('s4', (0.0, 6.0, 0.0))
        sheets(ch, 2.0, 4.0, 7.0)
        seethe(ch, u, 0.6, 1)
    return c.layer(life)


def flinch(name, F, toward, pitch, roll):
    """A blow's passing: its sheets blown from the blow (toward `toward`), the whole of it rocked that way, and closed again."""
    c = Clip(name, F)

    def life(f, ch):
        k = env(f, F, 0.2) * (1 + 0.2 * sin(tau * f / 8))
        ch.add('whorl', (pitch * k, 0.0, roll * k))
        ch.add('s3', (pitch * 0.6 * k, 0.0, roll * 0.6 * k))
        blown(ch, toward, 16.0 * k)
    return c.layer(life)


def stagger(sk, mod):
    """Struck through: it is thrown open, every sheet flung out and up from the axis, and gathers itself again."""
    F = 34
    c = Clip('stagger', F)

    def life(f, ch):
        k = env(f, F, 0.3)
        ch.add('float', (0.0, 0.14 * k, -0.1 * k))
        ch.add('whorl', (-5.0 * k, 0.0, 3.0 * k * sin(tau * f / 17)))
        sheets(ch, 8.0 * k, 12.0 * k, 16.0 * k)
        for s in STREAMS:
            ch.add(s, (10.0 * k, 12.0 * k, 14.0 * k))
    return c.layer(life)


def death(sk, mod):
    """It gathers to the axis, turning, and goes straight up ("shot vertically up toward the sky like a rocket or meteor"), its sheets
    drawn out behind it. Held at its last frame (the game unravels it; a little falls back in the fall's own cues)."""
    F = 80
    c = Clip('death', F)

    def life(f, ch):
        gather = ease(f, 0, 28)
        up = max(0.0, (f - 26) / (F - 26)) ** 2.2
        ch.add('float', (0.0, -0.25 * gather * (1 - ease(f, 26, 40)) + 9.0 * up, 0.0))
        ch.add('whorl', (0.0, 150.0 * ease(f, 0, F), 0.0))
        trail = ease(f, 30, 60)
        sheets(ch, 6.0 * trail, 16.0 * trail, 30.0 * trail)  # drawn out and down behind it as it goes
        for s in STREAMS:
            ch.add(s, (30.0 * gather, 25.0 * gather, 20.0 * gather))
    return c.layer(life)


def phase(sk, mod):
    """Its phase's change (laid over whatever plays): "the column of unknown colour flared suddenly stronger": it stands up taller and
    opens three times, each wider, and settles."""
    F = 96
    c = Clip('phase', F)

    def life(f, ch):
        k = env(f, F, 0.2)
        beat = 0.5 - 0.5 * cos(tau * 3 * f / F)
        ch.add('float', (0.0, 0.3 * k, 0.0))
        ch.add('whorl', (0.0, 25.0 * k * sin(pi * f / F), 0.0))
        ch.add('s4', (0.0, 0.0, 4.0 * k * sin(tau * 3 * f / F)))
        sheets(ch, 6.0 * k * beat, 13.0 * k * beat, 20.0 * k * beat * (0.6 + 0.4 * f / F))
        for s in STREAMS:
            ch.add(s, (12.0 * k * beat, 10.0 * k * beat, 8.0 * k * beat))
    return c.layer(life)


def clips(sk, mod):
    return [idle(sk, mod), gait('walk', 110, 2.4, 5.0, 9.0), gait('run', 70, 4.0, 11.0, 17.0), turn(sk, mod),
            flinch('hurt_front', 24, 180.0, -6.0, 0.0), flinch('hurt_back', 24, 0.0, 6.0, 0.0),
            flinch('hurt_left', 24, 270.0, 0.0, -6.0), flinch('hurt_right', 24, 90.0, 0.0, 6.0),
            stagger(sk, mod), death(sk, mod), phase(sk, mod)]
