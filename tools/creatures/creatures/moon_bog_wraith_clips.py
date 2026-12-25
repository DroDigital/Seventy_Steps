"""
The moon-bog wraith's clips (docs/creature_models/moon_bog_wraith.md). The tale: "half gliding, half floating in the air", "in fantastic
formations suggesting some ancient and solemn ceremonial dance", "their waving translucent arms, guided by the detestable piping of
those unseen flutes, beckoned in uncanny rhythm", and at the last they "melted one by one into the ancient bog". So it never steps: it
glides, its hem trailing; its arms wave slow and beckon; its blows are the piping heard through it, the beckoning, and the drowning
embrace; it dies sinking into water that is not there.

Every channel is a bone's own (pitch nose down, yaw to its left, roll; degrees) or `float`, the hips' offset (metres). A bone keyed for
the left side is keyed for the right by `side()`, mirrored (pitch kept, yaw and roll turned). Every one-shot leaves the carried pose
and comes back to it: what it adds is weighed by an envelope that is nought at both ends.
"""

from __future__ import annotations

from math import cos, pi, sin, tau

import numpy as np

from keykit import Clip

PANELS = 8


def env(f, frames, rise=0.25):
    """Nought at the ends, whole between, eased in over the first `rise` of the clip and out over its last."""
    u = f / frames
    if u <= 0 or u >= 1:
        return 0.0
    a = min(1.0, u / rise, (1 - u) / rise)
    return a * a * (3 - 2 * a)


def side(ch, name, value, which='L'):
    """A limb's bone keyed on one side, or (`LR`) on both, mirrored."""
    x, y, z = value
    for s in which:
        ch.add(name + s, (x, y, z) if s == 'L' else (x, -y, -z))


def arms(ch, raise_, forward, bend, which='LR', twist=0.0, hand=0.0):
    """The arms: raised (degrees above their hang), swung forward (from out to the side toward ahead), the elbow bent forward, the
    forearm turned, the hand lifted at the wrist."""
    side(ch, 'arm', (0.0, -forward, raise_), which)
    side(ch, 'fore', (twist, -bend, 0.0), which)
    side(ch, 'hand', (0.0, 0.0, hand), which)


def hem(ch, trail, wave=0.0, phase=0.0, spread=0.0):
    """The gown's panels: trailing back by `trail` (degrees, growing toward the hem), a wave run round them, and flared out by `spread`."""
    for k in range(PANELS):
        a = tau * k / PANELS
        way = np.array([-cos(a), 0.0, sin(a)])  # the turn that lifts this panel's hem away from the body, round its own side
        for j, seg in enumerate('abc'):
            w = wave * sin(phase - 0.9 * j + 0.7 * k) + spread * (0.2, 0.3, 0.5)[j]  # a wave and a flare (its joints together turn `spread`), out and in: never toward a neighbour
            ch.add(f'skirt{k}{seg}', (trail * (0.6 + 0.4 * j) + way[0] * w, 0.0, way[2] * w))


def idle(sk, mod):
    """Hovering where it is, a hand's breadth over the ground, swaying to the piping; its arms wave slow."""
    F = 150
    c = Clip('idle', F, loop=True)

    def life(f, ch):
        a = tau * f / F
        ch.add('float', (0.0, 0.035 * sin(a), 0.0))
        ch.add('hips', (1.5 * sin(a + 0.6), 0.0, 3.0 * sin(a)))
        ch.add('chest', (2.0 * sin(2 * a), 0.0, -2.5 * sin(a + 0.4)))
        ch.add('head', (3.0 * sin(a + 1.2), 4.0 * sin(a + 0.3), 3.0 * sin(a + 0.8)))
        arms(ch, 8 + 7 * sin(a), 14 + 4 * sin(a + 1.0), 12 + 6 * sin(a + 0.5), 'L', hand=6 * sin(a + 1.4))
        arms(ch, 8 + 7 * sin(a + pi), 14 + 4 * sin(a + pi + 1.0), 12 + 6 * sin(a + pi + 0.5), 'R', hand=6 * sin(a + pi + 1.4))
        hem(ch, 0.0, 3.0, a)
    return c.layer(life)


def gait(name, F, stride, lean, trail, sway, lift):
    """A glide: no step, the hips bobbing twice a cycle, the body leaning into its way, swaying from side to side, the arms trailing and
    the hem streaming behind; the game steps it by the ground it covers. Its markers are the turns of its sway."""
    c = Clip(name, F, loop=True, stride=stride)

    def life(f, ch):
        a = tau * f / F
        ch.add('float', (0.0, lift * (0.5 + 0.5 * sin(2 * a)), 0.0))
        ch.add('hips', (lean * 0.4, 0.0, sway * sin(a)))
        ch.add('spine', (lean * 0.3, 0.0, -sway * 0.4 * sin(a)))
        ch.add('chest', (lean * 0.3, 2.0 * sin(a), -sway * 0.5 * sin(a + 0.4)))
        ch.add('head', (-lean * 0.5, -1.5 * sin(a), 2.0 * sin(a + 0.6)))
        arms(ch, 10 + 6 * sin(a), -trail * 0.8 + 5 * sin(a + 0.5), 10, 'L', hand=-8)
        arms(ch, 10 - 6 * sin(a), -trail * 0.8 - 5 * sin(a + 0.5), 10, 'R', hand=-8)
        side(ch, 'sleeve', (trail * 0.7, 0.0, 0.0), 'LR')
        hem(ch, trail, 4.0, 2 * a)
    c.layer(life)
    return c.mark(swayL=F // 4, swayR=3 * F // 4)


def turn(sk, mod):
    """Turning where it hovers, to its left (the game runs it backward for the right): the head leads, the hem lags, a cycle 0.8 rad."""
    F = 60
    c = Clip('turn', F, loop=True, stride=0.8)

    def life(f, ch):
        a = tau * f / F
        ch.add('float', (0.0, 0.02 * sin(2 * a), 0.0))
        ch.add('chest', (0.0, 6.0, 2.0 * sin(a)))
        ch.add('head', (0.0, 10.0, 0.0))
        arms(ch, 10 + 4 * sin(a), 10, 12, 'LR')
        hem(ch, 0.0, 3.0, a)
        for k in range(PANELS):  # the hem drags round behind the turn
            for j, seg in enumerate('abc'):
                ch.add(f'skirt{k}{seg}', (0.0, -4.0 * (j + 1), 0.0))
    c.layer(life)
    return c.mark(swayL=0, swayR=F // 2)


def flinch(name, F, pitch, roll, yaw):
    """A wound's shudder from one side: the veils blown back from the blow, the head turned away, back to the carried pose."""
    c = Clip(name, F)

    def life(f, ch):
        k = env(f, F, 0.2) * (1 + 0.25 * sin(tau * f / 8))
        ch.add('hips', (pitch * 0.5 * k, yaw * 0.3 * k, roll * 0.5 * k))
        ch.add('chest', (pitch * k, yaw * k, roll * k))
        ch.add('head', (pitch * 0.8 * k, yaw * 1.2 * k, roll * 0.6 * k))
        arms(ch, 25 * k, -15 * k, 25 * k, 'LR', hand=-15 * k)
        hem(ch, -pitch * 0.8 * k, 6.0 * k, tau * f / 10)
    return c.layer(life)


def stagger(sk, mod):
    """Struck through: it reels back and up, its form loosening, its arms flung, and gathers itself again."""
    F = 34
    c = Clip('stagger', F)

    def life(f, ch):
        k = env(f, F, 0.3)
        ch.add('float', (0.0, 0.08 * k, -0.08 * k))
        ch.add('hips', (-3 * k, 0.0, 2 * k * sin(tau * f / 17)))
        ch.add('spine', (-6 * k, 0.0, 0.0))
        ch.add('chest', (-12 * k, 6 * k, 0.0))
        ch.add('head', (-16 * k, -8 * k, 6 * k))
        arms(ch, 40 * k, -20 * k, 20 * k, 'LR', hand=-20 * k)
        hem(ch, 8 * k, 5 * k, tau * f / 12)
    return c.layer(life)


def death(sk, mod):
    """It rises, its arms lift as in the dance's last figure, and it sinks straight down into the bog that is not there, its hem
    spreading on the water as the rest goes under. Held at its last frame (the game unravels it into mist)."""
    F = 80
    c = Clip('death', F)

    def life(f, ch):
        u = f / F
        up = sin(pi * min(1.0, u / 0.35)) if u < 0.35 else 0.0
        down = max(0.0, (u - 0.25) / 0.75) ** 1.6
        rise = min(1.0, u / 0.2)
        rise = rise * rise * (3 - 2 * rise)
        ch.add('float', (0.0, 0.12 * up - 1.05 * down, 0.0))
        ch.add('chest', (-10 * rise + 18 * down, 0.0, 0.0))
        ch.add('head', (-22 * rise + 30 * down, 0.0, 0.0))
        arms(ch, 70 * rise - 30 * down, 25 * rise, 30 * rise, 'LR', hand=20 * rise)
        hem(ch, 0.0, 3.0 * rise * (1 - down), tau * f / 20, spread=75 * down)  # (from the carried pose: the wave eased in)
    return c.layer(life)


def pipes(sk, mod):
    """The piping heard through it (the mind's blow, by its veils, from its face): it rises with its head thrown back and its arms
    lifted in the dance's figure, its veils flaring to the flutes while the sound goes out of it (frames 40 to 54), and sinks back."""
    F = 84
    c = Clip('wraith_pipes', F)

    def life(f, ch):
        k = env(f, F, 0.42)
        beat = sin(tau * f / 14)
        ch.add('float', (0.0, 0.14 * k, 0.0))
        ch.add('chest', (-8 * k, 0.0, 3 * k * beat))
        ch.add('neck', (-8 * k, 0.0, 0.0))
        ch.add('head', (-18 * k, 0.0, 5 * k * beat))
        arms(ch, 85 * k, 20 * k + 6 * k * beat, 40 * k, 'L', hand=25 * k)
        arms(ch, 85 * k, 20 * k - 6 * k * beat, 40 * k, 'R', hand=25 * k)
        hem(ch, 0.0, 9 * k, tau * f / 14, spread=28 * k)
    c.layer(life)
    return c.mark(pipe=40, hush=54)


def beckon(sk, mod):
    """The beckoning (by its arms, from its face): it leans to its prey, one arm and then the other reaching out and drawing back in
    the dance's rhythm while it pulls (frames 44 to 84), and straightens."""
    F = 114
    c = Clip('wraith_beckon', F)

    def life(f, ch):
        k = env(f, F, 0.3)
        call = max(0.0, min(1.0, (f - 36) / 8, (92 - f) / 8))  # the beckoning proper
        rhythm = sin(tau * (f - 44) / 20)
        ch.add('float', (0.0, 0.05 * k, 0.06 * k))
        ch.add('hips', (6 * k, 0.0, 3 * k * rhythm * call))
        ch.add('chest', (8 * k, 4 * k * rhythm * call, 0.0))
        ch.add('head', (-6 * k, -3 * k * rhythm * call, 4 * k))
        reach_l = 0.5 + 0.5 * rhythm * call
        reach_r = 0.5 - 0.5 * rhythm * call
        arms(ch, k * (30 + 25 * reach_l), k * (40 + 15 * reach_l), k * (10 + 60 * (1 - reach_l)), 'L', twist=-30 * k, hand=k * (35 - 50 * reach_l))
        arms(ch, k * (30 + 25 * reach_r), k * (40 + 15 * reach_r), k * (10 + 60 * (1 - reach_r)), 'R', twist=-30 * k, hand=k * (35 - 50 * reach_r))
        side(ch, 'sleeve', (-10 * k, 0.0, 0.0), 'LR')
        hem(ch, -6 * k, 5 * k, tau * f / 20)
    c.layer(life)
    return c.mark(beckon=44, still=84)


def drown(sk, mod):
    """The drowning embrace (by its arms): it rises and turns to its right with both arms spread, then sweeps them round from its right
    to its left, gathering its prey to it (frames 38 to 48: the right hand leads, the left closes), and sinks as it lets go."""
    F = 92
    c = Clip('wraith_drown', F)

    def life(f, ch):
        k = env(f, F, 0.3)
        wind = min(1.0, f / 32)
        wind = wind * wind * (3 - 2 * wind)
        s = min(1.0, max(0.0, (f - 34) / 18))
        s = s * s * (3 - 2 * s)  # the sweep: 0 at frame 34, 1 at frame 52
        turn_ = -45 * wind if f < 34 else -45 + 105 * s
        ch.add('float', (0.0, 0.12 * k, 0.16 * k * s))
        ch.add('hips', (10 * k, 0.1 * turn_ * k, 0.0))
        ch.add('spine', (6 * k, 0.45 * turn_ * k, 0.0))
        ch.add('chest', (8 * k, 0.45 * turn_ * k, 0.0))
        ch.add('head', (-6 * k, -0.4 * turn_ * k, 0.0))
        arms(ch, 40 * k, k * (40 + 30 * s), k * (15 + 45 * s), 'L', twist=-25 * k, hand=-10 * k)
        arms(ch, 40 * k, k * (40 + 18 * s), k * (15 + 30 * s), 'R', twist=-25 * k, hand=-10 * k)  # the right, leading, does not cross the left
        hem(ch, 3 * k * s, 5 * k, tau * f / 16, spread=5 * k)
    c.layer(life)
    return c.mark(hit0=38, hit1=48)


def clips(sk, mod):
    return [idle(sk, mod), gait('walk', 90, 1.8, 6.0, 12.0, 4.0, 0.035), gait('run', 60, 3.2, 14.0, 24.0, 6.0, 0.05), turn(sk, mod),
            flinch('hurt_front', 24, -14.0, 0.0, 0.0), flinch('hurt_back', 24, 12.0, 0.0, 0.0),
            flinch('hurt_left', 24, 0.0, -14.0, -8.0), flinch('hurt_right', 24, 0.0, 14.0, 8.0),
            stagger(sk, mod), death(sk, mod), pipes(sk, mod), beckon(sk, mod), drown(sk, mod)]
