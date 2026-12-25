"""
The Colour's blows (docs/creature_models/colour_out_of_space.md; data/bossMovesFirst.ts; decided 2026-12-06, docs/CREATURE_REVIEWS.md
§7). Each clip is made for its move's frames (tools/creatures/build/game.json) and shows what the blow follows from:

  colour_shaft, _2   the shaft stands at the well, not here ("shoot up from the black pit like a softened ray from a searchlight"):
                     the body sinks half into the ground it has soaked and turns as the shaft turns, one way and then back.
  colour_well        by its stream: the currents rear and lie down again, and the water shines where the investigator stands.
  colour_bloom       the whole of it sinks, stills and flares ("flared suddenly stronger"): the ring is about its heart.
  colour_blight      by its stream: the longest current rears and a piece of it comes away ("a detached piece of the phosphorescence").
  colour_flicker     it goes into the ground and is elsewhere ("what live beast of earth can pass through solid obstacles?"), and
  colour_flare       wells up there and flares.
  colour_column      by its arms: they lift, come level and are carried round, each across half the yard ("feeling ... reaching").
  colour_draw        it draws: waves run down every sheet from its tip to the ground, and the currents creep in ("can't git away ... draws ye").
"""

from __future__ import annotations

from math import pi, sin, tau

from keykit import Clip

from colour_out_of_space_clips import STREAMS, blown, ease, env, seethe, sheets

LOW = -1.5  # how far it sinks while the shaft stands at the well: half of it in the ground
UNDER = -3.6  # and where none of it shows


def _sunk(ch, k):
    """Sunk by `k` of the way toward LOW, its sheets leant out over the ground."""
    ch.add('float', (0.0, LOW * k, 0.0))
    sheets(ch, 7.0 * k, 10.0 * k, 12.0 * k)
    for s in STREAMS:
        ch.add(s, (4.0 * k, 6.0 * k, 8.0 * k))


def shaft(sk, mod):
    """It sinks (to frame 44), and turns once round to its left with the shaft (frames 48 to 120); it ends sunk, for the shaft's return."""
    F = 132
    c = Clip('colour_shaft', F)

    def life(f, ch):
        _sunk(ch, ease(f, 4, 44))
        ch.add('whorl', (0.0, 360.0 * (f - 48) / 72 if 48 <= f <= 120 else 0.0, 0.0))
        seethe(ch, f / F, env(f, F, 0.2) * 0.8, 3)
    return c.layer(life)


def shaft_back(sk, mod):
    """Still sunk, it turns back round to its right (frames 30 to 102) and stands up out of the ground again."""
    F = 146
    c = Clip('colour_shaft_2', F)

    def life(f, ch):
        _sunk(ch, 1.0 - ease(f, 104, 142))
        ch.add('whorl', (0.0, -360.0 * (f - 30) / 72 if 30 <= f <= 102 else 0.0, 0.0))
        seethe(ch, f / F, env(f, F, 0.2) * 0.8, 3)
    return c.layer(life)


def well(sk, mod):
    """It bows toward its prey and its currents rear off the ground, then lie down (frame 36: the water shines)."""
    F = 81
    c = Clip('colour_well', F)

    def life(f, ch):
        k = env(f, F, 0.3)
        up = ease(f, 4, 30) * (1 - ease(f, 32, 38))
        ch.add('whorl', (9.0 * k, 0.0, 0.0))
        ch.add('float', (0.0, 0.1 * up, 0.0))
        for j, s in enumerate(STREAMS):
            ch.add(s, (22.0 * up, 16.0 * up + 3.0 * k * sin(tau * f / 14 + j), 12.0 * up))
        blown(ch, 0.0, 7.0 * k)
    return c.layer(life)


def bloom(sk, mod):
    """It sinks a little and stills, turning (to frame 36), then every sheet is thrown out at once (42 to 48), and closes again."""
    F = 93
    c = Clip('colour_bloom', F)

    def life(f, ch):
        gather = ease(f, 2, 34) * (1 - ease(f, 36, 42))
        out = ease(f, 36, 42) * (1 - ease(f, 52, 88))
        ch.add('float', (0.0, -0.2 * gather + 0.3 * out, 0.0))
        ch.add('whorl', (0.0, 30.0 * ease(f, 2, 42) * (1 - ease(f, 50, 90)), 0.0))
        sheets(ch, 12.0 * out, 22.0 * out, 30.0 * out)
        for s in STREAMS:
            ch.add(s, (18.0 * out, 14.0 * out, 10.0 * out))
    c.layer(life)
    return c.mark(hit0=42, hit1=48)


def blight(sk, mod):
    """Its longest current rears high behind it and is thrown over toward its prey (frame 40: a piece of it comes away)."""
    F = 99
    c = Clip('colour_blight', F)

    def life(f, ch):
        k = env(f, F, 0.25)
        up = ease(f, 4, 34) * (1 - ease(f, 38, 46))
        ch.add('whorl', (-7.0 * up + 6.0 * ease(f, 38, 44) * (1 - ease(f, 50, 90)), 0.0, 0.0))
        ch.add(STREAMS[0], (48.0 * up, 30.0 * up, 22.0 * up))
        for s in STREAMS[1:]:
            ch.add(s, (8.0 * up, 8.0 * up, 6.0 * up))
        blown(ch, 180.0, 6.0 * up)
        seethe(ch, f / F, 0.6 * k, 2)
    return c.layer(life)


def flicker(sk, mod):
    """It goes down into the ground (gone by frame 20; the game moves it on frame 22) and stays under: the flare begins there."""
    F = 43
    c = Clip('colour_flicker', F)

    def life(f, ch):
        k = ease(f, 0, 20)
        ch.add('float', (0.0, UNDER * k * k, 0.0))
        ch.add('whorl', (0.0, 60.0 * k, 0.0))
    return c.layer(life)


def flare(sk, mod):
    """It wells up out of the ground where it has come (to frame 30) and flares (35 to 41), and settles."""
    F = 86
    c = Clip('colour_flare', F)

    def life(f, ch):
        under = 1.0 - ease(f, 2, 30)
        out = ease(f, 28, 35) * (1 - ease(f, 44, 82))
        ch.add('float', (0.0, UNDER * under * under + 0.25 * out, 0.0))
        ch.add('whorl', (0.0, 60.0 * (1.0 - ease(f, 0, 40)), 0.0))
        sheets(ch, 10.0 * out, 18.0 * out, 26.0 * out)
        for s in STREAMS:
            ch.add(s, (14.0 * out, 10.0 * out, 8.0 * out))
    c.layer(life)
    return c.mark(hit0=35, hit1=41)


def column(sk, mod):
    """Its arms lift (to frame 40) and come down level (46 to 50), and all of it is carried round to its left: half a turn while the
    arms wound (50 to 100), each across half the yard, and the rest of the way round as it settles."""
    F = 147
    c = Clip('colour_column', F)

    def life(f, ch):
        lift = ease(f, 4, 40) * (1 - ease(f, 44, 50))
        held = ease(f, 44, 50) * (1 - ease(f, 104, 140))
        spin = 0.0 if f < 50 else 180.0 * (f - 50) / 50 if f <= 100 else 180.0 + 180.0 * (1 - (1 - (f - 100) / 47) ** 2)
        ch.add('whorl', (0.0, spin, 0.0))
        ch.add('float', (0.0, 0.12 * lift, 0.0))
        sheets(ch, -18.0 * lift + 16.0 * held, 12.0 * held, 10.0 * held, only=('armL', 'armR'))  # held out level and long while they wound
        seethe(ch, f / F, 0.5 * env(f, F, 0.15) * (1.0 - 0.8 * held), 3)  # (the column stills about them: the arms are what is seen to move)
    return c.layer(life)


def draw(sk, mod):
    """It draws (frames 36 to 96): a wave runs down every sheet from its top to its foot, again and again, the currents creeping in
    along the ground under them, the whole of it sunk a little and turned; it ends as it is carried, for the shaft that follows stands at the well."""
    F = 97
    c = Clip('colour_draw', F)

    def life(f, ch):
        k = env(f, F, 0.22)
        beat = tau * (f - 36) / 20
        ch.add('float', (0.0, -0.12 * k, 0.0))
        ch.add('whorl', (0.0, -20.0 * k * sin(pi * f / F), 0.0))
        sheets(ch, k * 3.0 * (1 + sin(beat - 1.8)), k * 4.0 * (1 + sin(beat - 0.9)), k * 6.0 * (1 + sin(beat)))  # (outward only: a wave of it runs down each sheet to the ground)
        for j, s in enumerate(STREAMS):
            ch.add(s, (k * (6.0 + 5.0 * sin(beat - 1.8 + j)), k * (5.0 + 5.0 * sin(beat - 0.9 + j)), k * (4.0 + 5.0 * sin(beat + j))))
    return c.layer(life)


def clips(sk, mod):
    return [make(sk, mod) for make in (shaft, shaft_back, well, bloom, blight, flicker, flare, column, draw)]
