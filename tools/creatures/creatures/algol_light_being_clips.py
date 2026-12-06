"""
The Brother of Light's clips (docs/creature_models/algol_light_being.md). The tale: "We floated thus for a little time"; "flying through
space and burning all that impeded his progress"; "the resplendent aura of my brother of light drew near". So it never steps: it floats,
its strands of light never still; carried, they stream behind it; its one blow is its burning, the whole of its light drawn back and then
turned on what stands in its way; struck, its light is blown from the blow and gathers again; at its end it rises, its strands streaming
down behind it, and goes out (the game's: the tale gives it no end here, only that it goes on its way).

Channels (algol_light_being.py `solve`): `float`, the heart's offset (metres); `sweep`, the way all its strands are swept and how far;
`heart`, the whole of it turned (degrees); and a strand bone's own turn. Every one-shot leaves the carried pose and comes back to it.
"""

from __future__ import annotations

from math import pi, sin, tau

import numpy as np

from keykit import Clip

BACK, AHEAD, DOWN = np.array([0.0, 0.0, -1.0]), np.array([0.0, 0.0, 1.0]), np.array([0.0, -1.0, 0.0])


def env(f, frames, rise=0.25):
    """Nought at the ends, whole between, eased in over the first `rise` of the clip and out over its last."""
    u = f / frames
    if u <= 0 or u >= 1:
        return 0.0
    a = min(1.0, u / rise, (1 - u) / rise)
    return a * a * (3 - 2 * a)


def ease(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def waver(mod, ch, amount, phase, beats=1):
    """Each strand turned a little about its own root, no two in time: the light never still."""
    for k in range(len(mod.STRANDS)):
        m = beats * (1 + k % 2)
        ch.add(f's{k}a', (amount * sin(m * phase + 1.7 * k), amount * 0.7 * sin(m * phase + 2.9 * k + 1.0), 0.0))
        ch.add(f's{k}b', (amount * 0.8 * sin(m * phase + 1.7 * k - 0.9), 0.0, amount * 0.6 * sin(m * phase + 2.3 * k)))


def idle(sk, mod):
    """Floating where it is: its strands waver, and the whole of it breathes, drawn a little down and let go."""
    F = 160
    c = Clip('idle', F, loop=True)

    def life(f, ch):
        a = tau * f / F
        ch.add('float', (0.0, 0.02 * sin(a), 0.0))
        ch.add('heart', (2.0 * sin(a + 0.4), 0.0, 2.0 * sin(a)))
        ch.add('sweep', DOWN * 5.0 * (0.5 + 0.5 * sin(a)))
        waver(mod, ch, 4.5, a)
    return c.layer(life)


def flight(name, F, stride, sweep, lean):
    """Carried: no step; the whole of it leans into its way and its strands stream behind. The game steps it by the ground it covers; its
    markers are the turns of its wavering (it has no footfall)."""
    c = Clip(name, F, loop=True, stride=stride)

    def life(f, ch):
        a = tau * f / F
        ch.add('float', (0.0, 0.015 * sin(2 * a), 0.0))
        ch.add('heart', (lean + 1.0 * sin(a), 0.0, 1.5 * sin(a + 0.5)))
        ch.add('sweep', (BACK + 0.15 * DOWN) * sweep)
        waver(MOD[0], ch, 3.5, a)
    c.layer(life)
    return c.mark(waver1=0, waver2=F // 4, waver3=F // 2, waver4=3 * F // 4)


MOD = [None]


def turn(sk, mod):
    """Turning where it floats, to its left (the game runs it backward for the right): its strands lag the turn."""
    F = 60
    c = Clip('turn', F, loop=True, stride=0.8)

    def life(f, ch):
        a = tau * f / F
        ch.add('sweep', np.array([-1.0, 0.0, -0.2]) * 14.0)
        waver(mod, ch, 3.5, a)
    c.layer(life)
    return c.mark(waver1=0, waver2=F // 2)


def blown(name, F, to):
    """A blow through it: its light blown the way the blow went, shaken, and gathered again. Steel goes through it; nothing is cut."""
    c = Clip(name, F)

    def life(f, ch):
        k = env(f, F, 0.2)
        ch.add('float', tuple(np.asarray(to) * 0.05 * k))
        ch.add('sweep', np.asarray(to, float) * 28.0 * k)
        waver(MOD[0], ch, 5.0 * k, tau * f / 8)
    return c.layer(life)


def stagger(sk, mod):
    """Its poise broken: thrown back and up, all its light streaming from the blow, and it gathers itself."""
    F = 34
    c = Clip('stagger', F)

    def life(f, ch):
        k = env(f, F, 0.3)
        ch.add('float', (0.0, 0.07 * k, -0.1 * k))
        ch.add('heart', (-8.0 * k, 0.0, 4.0 * k * sin(tau * f / 17)))
        ch.add('sweep', (BACK + 0.25 * DOWN) * 42.0 * k)
        waver(mod, ch, 6.0 * k, tau * f / 9)
    return c.layer(life)


def death(sk, mod):
    """Its end: it rises, its strands streaming down behind it as it goes, held at its last frame (the game lets its light go out)."""
    F = 80
    c = Clip('death', F)

    def life(f, ch):
        u = f / F
        up = ease(u / 0.9)
        ch.add('float', (0.0, 0.42 * up * up, 0.0))
        ch.add('sweep', DOWN * 46.0 * ease(u / 0.6))
        waver(mod, ch, 4.0 * ease(u / 0.2) * (1 - 0.6 * up), tau * f / 20)
    return c.layer(life)


def burning(sk, mod):
    """Its burning (by the whole of it, from its heart): "burning all that impeded his progress". Its light is drawn back and up from what
    stands in its way, a long breath (to frame 40); then all of it is turned on it at once and it goes forward into it (the beam leaves on
    frame 46), holds, and lets its strands go back where they were."""
    F = 86
    c = Clip('brother_burning', F)

    def life(f, ch):
        drawn = ease(f / 34) * (1 - ease((f - 40) / 6))  # drawn back
        turned = ease((f - 40) / 6) * (1 - ease((f - 56) / 28))  # turned on it
        ch.add('float', (0.0, 0.04 * drawn - 0.02 * turned, -0.07 * drawn + 0.12 * turned))
        ch.add('heart', (-5.0 * drawn + 7.0 * turned, 0.0, 0.0))
        ch.add('sweep', (BACK + 0.3 * np.array([0.0, 1.0, 0.0])) * 34.0 * drawn + AHEAD * 52.0 * turned)
        waver(mod, ch, 2.0 * env(f, F, 0.15) + 3.0 * drawn, tau * f / 10)
    c.layer(life)
    return c.mark(gather=6, burn=46)


def clips(sk, mod):
    MOD[0] = mod
    return [idle(sk, mod), flight('walk', 90, 1.8, 24.0, 4.0), flight('run', 60, 3.2, 40.0, 9.0), turn(sk, mod),
            blown('hurt_front', 24, (0.0, 0.0, -1.0)), blown('hurt_back', 24, (0.0, 0.0, 1.0)), blown('hurt_left', 24, (-1.0, 0.0, 0.0)), blown('hurt_right', 24, (1.0, 0.0, 0.0)),
            stagger(sk, mod), death(sk, mod), burning(sk, mod)]
