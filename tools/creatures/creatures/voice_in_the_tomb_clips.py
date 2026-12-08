"""
The clips of the Voice in the Tomb (docs/creature_models/voice_in_the_tomb.md). Nothing of it is a body: what moves is the "effluence of
miasmal gases" over the "black aperture". At rest they stand and waver; when the voice is heard to "well up from the innermost depths of
that damnable open sepulcher" they shake to it; when the gases "rushed" from the aperture they are drawn down and thrown up and out; struck,
they are blown aside and gather again; at the last they go back down "where it came from" (the game's own words for its end: the tale
gives it none). The stone and the wire never move.

Every channel is a bone's own turn (pitch, yaw, roll; degrees) or `sink`, the vent's offset (metres). A wisp leans out from the plume's
middle, or in, never toward its neighbour; the plume leans as one on its vent. Every one-shot leaves the carried pose and comes back to it.
"""

from __future__ import annotations

from math import cos, pi, sin, tau

from keykit import Clip

SHARE = (0.45, 0.3, 0.25)  # how a wisp's lean is shared up its chain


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


def plume(mod, ch, spread=0.0, wave=0.0, phase=0.0, beats=1, core=0.0):
    """The wisps: each leaned out from the middle by `spread` (degrees over its whole chain; under nought, in), a wave run up them and round
    them, a little outward of its own middle so no wisp is thrown across the core; and the core nodded by `core`."""
    for k in range(mod.WISPS):
        a = mod.angle(k)
        out = (cos(a), 0.0, -sin(a))  # the turn that leans this wisp out from the plume's middle
        for j, seg in enumerate('abc'):
            w = spread * SHARE[j] + wave * (0.35 + sin(beats * phase - 0.9 * j + 2.4 * k))
            ch.add(f'gas{k}{seg}', (out[0] * w, 0.0, out[2] * w))
    for j, seg in enumerate('abc'):
        ch.add('core' + seg, (core * sin(phase - 0.8 * j), 0.0, core * cos(phase - 0.8 * j)))


def idle(sk, mod):
    """The gases standing over the aperture: they waver, lean a little as a draught takes them, and never rest."""
    F = 180
    c = Clip('idle', F, loop=True)

    def life(f, ch):
        a = tau * f / F
        ch.add('sink', (0.0, 0.025 * sin(a), 0.0))
        ch.add('vent', (2.0 * sin(a), 0.0, 2.5 * sin(a + 1.1)))
        plume(mod, ch, spread=2.0 * sin(2 * a + 0.5), wave=3.0, phase=a, beats=2, core=2.5)
    return c.layer(life)


def drawn(name, F, stride, lean, wave):
    """Asked of every model by the player (walk, run): the Voice never leaves its place (its speed is nought), so these are never played.
    The plume drawn back as by its own passage, in case the game should ever carry it."""
    c = Clip(name, F, loop=True, stride=stride)

    def life(f, ch):
        a = tau * f / F
        ch.add('vent', (-lean + 1.5 * sin(2 * a), 0.0, 2.0 * sin(a)))
        plume(mod_ref[0], ch, spread=-2.0, wave=wave, phase=a, beats=2, core=2.0)
    c.layer(life)
    return c.mark(waver1=0, waver2=F // 4, waver3=F // 2, waver4=3 * F // 4)


mod_ref = [None]


def turn(sk, mod):
    """Asked of every model by the player (turn): the Voice is rooted and never turns; the plume wrung a little about its middle."""
    F = 60
    c = Clip('turn', F, loop=True, stride=0.8)

    def life(f, ch):
        a = tau * f / F
        ch.add('vent', (0.0, 6.0, 1.5 * sin(a)))
        plume(mod, ch, wave=2.5, phase=a, core=2.0)
    c.layer(life)
    return c.mark(waver1=0, waver2=F // 2)


def blown(name, F, pitch, roll):
    """A blow through the gases: the plume blown from it and shaken, and standing again. Nothing is hurt that can be seen: steel parts it."""
    c = Clip(name, F)

    def life(f, ch):
        k = env(f, F, 0.2) * (1 + 0.25 * sin(tau * f / 8))
        ch.add('vent', (pitch * k, 0.0, roll * k))
        plume(mod_ref[0], ch, spread=9.0 * k, wave=4.0 * k, phase=tau * f / 12, core=4.0 * k)
    return c.layer(life)


def stagger(sk, mod):
    """Its poise broken: the gases beaten down and scattered wide, and they gather over the aperture again."""
    F = 34
    c = Clip('stagger', F)

    def life(f, ch):
        k = env(f, F, 0.3)
        ch.add('sink', (0.0, -0.22 * k, 0.0))
        ch.add('vent', (-7.0 * k, 0.0, 3.0 * k * sin(tau * f / 17)))
        plume(mod, ch, spread=20.0 * k, wave=5.0 * k, phase=tau * f / 12, core=5.0 * k)
    return c.layer(life)


def death(sk, mod):
    """Its end (the game's: "goes back down where it came from"): the gases stand a moment, then are drawn straight down into the aperture,
    drawing in as they go. Held at its last frame, all of it under the stone (the game thins what is left into the air)."""
    F = 80
    c = Clip('death', F)

    def life(f, ch):
        u = f / F
        down = ease((u - 0.12) / 0.88) ** 1.4
        ch.add('sink', (0.0, 0.05 * sin(pi * min(1.0, u / 0.12)) - 2.42 * down, 0.0))
        plume(mod, ch, spread=-6.0 * ease(u / 0.5), wave=3.0 * ease(u / 0.15) * (1 - down), phase=tau * f / 20, core=2.0 * ease(u / 0.15) * (1 - down))
    return c.layer(life)


def voice(sk, mod):
    """The voice (by the tomb, from its aperture): the gases gather and rise as it comes, shake outward to each of its words while the mind
    is taken (frames 30 to 50), and settle."""
    F = 80
    c = Clip('tomb_voice', F)

    def life(f, ch):
        k = env(f, F, 0.36)
        said = ease((f - 26) / 4) * ease((54 - f) / 4)  # the words themselves
        word = sin(tau * (f - 30) / 5)
        ch.add('sink', (0.0, 0.07 * k + 0.02 * said * word, 0.0))
        plume(mod, ch, spread=10.0 * k + 6.0 * said * (0.5 + 0.5 * word), wave=3.0 * k, phase=tau * f / 16, core=3.0 * k + 3.0 * said)
    c.layer(life)
    return c.mark(cry=30, hush=50)


def gases(sk, mod):
    """The gases that "rushed" from the aperture (by the gases, from the aperture): the plume is drawn down into the tomb and narrows, a long
    breath (to frame 34); then it is thrown up and out all round as the bank rises (frame 40), and falls back to stand as it stood."""
    F = 87
    c = Clip('tomb_gases', F)

    def life(f, ch):
        gather = ease(f / 30) * (1 - ease((f - 34) / 6))  # drawn down
        rush = ease((f - 34) / 6) * (1 - ease((f - 46) / 38))  # thrown out
        ch.add('sink', (0.0, -0.5 * gather + 0.1 * rush, 0.0))
        plume(mod, ch, spread=-5.0 * gather + 38.0 * rush, wave=2.0 * gather + 5.0 * rush, phase=tau * f / 14, core=2.0 * gather + 6.0 * rush)
    c.layer(life)
    return c.mark(gather=4, rush=40)


def speak(sk, mod):
    """Its recorded words, laid over whatever plays by how loud the line is (render/models/modelPlayer.ts): the gases shake to the voice."""
    F = 40
    c = Clip('speak', F, loop=True)

    def life(f, ch):
        a = tau * f / F
        ch.add('sink', (0.0, 0.03 + 0.02 * sin(2 * a), 0.0))
        plume(mod, ch, spread=8.0 + 4.0 * sin(2 * a), wave=2.0, phase=a, beats=2, core=3.0)
    return c.layer(life)


def clips(sk, mod):
    mod_ref[0] = mod
    return [idle(sk, mod), drawn('walk', 90, 1.8, 5.0, 3.0), drawn('run', 60, 3.2, 10.0, 4.0), turn(sk, mod),
            blown('hurt_front', 24, -9.0, 0.0), blown('hurt_back', 24, 9.0, 0.0), blown('hurt_left', 24, 0.0, -9.0), blown('hurt_right', 24, 0.0, 9.0),
            stagger(sk, mod), death(sk, mod), voice(sk, mod), gases(sk, mod), speak(sk, mod)]
