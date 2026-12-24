"""
The Elder Shoggoth's arrival (docs/CREATURE_MODELS.md §8), on the shots and sounds of its scene (data/cutscenesRest.ts), bid in the
black after the first "Tekeli-li!". At the Mountains of Madness: "a shapeless congeries of protoplasmic bubbles, faintly self-luminous,
and with myriads of temporary eyes forming and unforming as pustules of greenish light all over the tunnel-filling front that bore down
upon us". So what the dark gives back is low and spread and black, with no eye open in it; the eyes come one after another, up from the
floor to the crest; the tunnel's floor is seen to be moving, for it heaves itself up behind them until it fills the picture; it comes on
in three surges, its limbs poured out along the walls; and it answers itself, every mouth of it, and settles to look at them.
"""

from __future__ import annotations

from math import pi, sin, tau

import numpy as np

from keykit import Clip
import shoggoth_boss_body as bd
import shoggoth_kit as sk_kit

FRAMES = 372
LOW = 8  # down and spread, every eye of it shut (in the scene's black)
EYES = (16, 122)  # the first eye to open, and the last
FILLS = 118  # heaved up behind them
SURGES = (144, 186, 226)  # it comes on: "The tunnel is moving."
PIPES = 262  # "Tekeli-li! Tekeli-li!"
SETTLES = 338


def _opens():
    """The frame each eye opens on: from the floor to the crest, no two together and not in a clean line."""
    spots = [np.asarray(sp['surface'], float) for sp in bd.EYE_SPECS]
    rank = np.argsort([p[1] + 1.1 * sin(5.0 * k) for k, p in enumerate(spots)])
    at = np.linspace(0.0, 1.0, len(spots)) ** 0.8  # (few at first, then faster than they can be told)
    return {int(k): EYES[0] + (EYES[1] - EYES[0]) * t for k, t in zip(rank, at)}


def eyes():
    """Shut; each flared open past its size on its frame; and from there forming and unforming with the rest."""
    opens = _opens()

    def eye_fn(k, esp, f, ch):
        fade = sin(pi * f / FRAMES) ** 2
        pus = float(np.clip(np.asarray(ch.get('morph_pustules', 0.0)).ravel()[0], 0.0, 1.5))
        live = 0.72 + (0.12 + 0.45 * pus + 0.26 * sin(3.0 * tau * f / FRAMES + esp['phase'] * tau)) * fade
        t0 = opens[k]
        if f <= t0:
            return 0.72 + (0.045 - 0.72) * sk_kit.smooth01(f / LOW)
        if f <= t0 + 8:
            return 0.045 + (1.42 - 0.045) * sk_kit.smooth01((f - t0) / 8.0)
        u = sk_kit.smooth01((f - t0 - 8) / 18.0)
        return 1.42 * (1.0 - u) + live * u
    return eye_fn


def _heaves(f, ch):
    """The mass labouring up: a slow swell from side to side as it fills, the crown a little after the chest."""
    k = sk_kit.smooth01((f - 24) / 30.0) * sk_kit.smooth01((SURGES[0] - f) / 30.0)
    for j, part in enumerate(('core', 'chest', 'crown')):
        t = tau * (f - 7 * j) / 52.0
        ch.add(part, (2.4 * k * sin(1.3 * t), 0.0, (3.2 + j) * k * sin(t)))
    ch.add('morph_quiver', 0.6 * k * sin(0.55 * f))
    ch.add('morph_quiver2', 0.6 * k * sin(0.47 * f + 0.8))


def arrive(b, key_exts, soft, swells, churn):
    """Its coming, from its first phase's carried pose and back to it (shoggoth_boss_clips: the pods' reach keyed by `key_exts`, the
    jelly by `soft`, the eyes' and pods' swells by `swells`, the mass's churn by `churn`)."""
    c = Clip('arrive', FRAMES, base=b)
    c.key(0, **b)
    low = dict(core=(2.0, 0.0, 0.0), core_at=(0.0, -0.80, 0.0), chest=(1.0, 0.0, 0.0), crown=(0.0, 0.0, 0.0), morph_spread=[0.94], morph_sag_z=[0.0])
    c.key(LOW, ease='smooth', **low)
    c.key(30, ease='smooth', **low)
    c.key(72, ease='smooth', core=(4.0, 0.0, 0.0), core_at=(0.0, -0.46, -0.10), chest=(2.0, 0.0, 0.0), crown=(0.0, 0.0, 0.0), morph_spread=[0.62], morph_pustules=[0.45], morph_rear=[0.1])
    c.key(FILLS, ease='smooth', core=(-13.0, 0.0, 0.0), core_at=(0.0, 0.44, -0.24), chest=(-10.0, 0.0, 0.0), crown=(-8.0, 0.0, 0.0), morph_spread=[0.0], morph_pustules=[0.8],
          morph_rear=[0.92], morph_sag_z=[-0.1])
    for i, at in enumerate(SURGES):  # each surge: the top thrown over the foot, the foot flooding on under it
        k = 1.0 - 0.18 * i
        side = 1 if i % 2 else -1
        c.key(at, ease='in', core=(17.0 * k, 5.0 * side, 3.0 * side), core_at=(0.0, -0.30 * k, 0.52 * k), chest=(9.0 * k, 3.0 * side, 0.0), crown=(8.0 * k, 0.0, 0.0),
              morph_spread=[0.34 * k], morph_rear=[0.10], morph_sag_z=[0.55 * k], morph_pustules=[0.7])
        c.key(at + 20, ease='smooth', core=(-5.0 * k, 2.0 * side, 0.0), core_at=(0.0, 0.16 * k, 0.12), chest=(-4.0, 0.0, 0.0), crown=(-4.0, 0.0, 0.0), morph_spread=[0.05], morph_rear=[0.42 * k],
              morph_sag_z=[0.0], morph_pustules=[0.5])
    c.key(PIPES - 2, ease='smooth', core=(-6.0, 0.0, 0.0), core_at=(0.0, 0.10, 0.0), morph_maw=[0.0], morph_mouths=[0.0], mawLipU=(0.0, 0.0, 0.0), mawLipD=(0.0, 0.0, 0.0),
          mawLipL=(0.0, 0.0, 0.0), mawLipR=(0.0, 0.0, 0.0))
    c.key(PIPES + 12, ease='out', core=(-13.0, 0.0, 0.0), core_at=(0.0, 0.28, -0.12), chest=(-11.0, 0.0, 0.0), crown=(-8.0, 0.0, 0.0), morph_maw=[0.9], morph_mouths=[0.85], morph_rear=[0.55],
          morph_pustules=[0.9], mawLipU=(-28.0, 0.0, 0.0), mawLipD=(28.0, 0.0, 0.0), mawLipL=(0.0, -22.0, 0.0), mawLipR=(0.0, 22.0, 0.0))
    c.key(PIPES + 36, ease='smooth', core=(-11.0, 4.0, 0.0), chest=(-10.0, 3.0, 0.0), morph_maw=[0.7], morph_mouths=[0.6], mawLipU=(-22.0, 0.0, 0.0), mawLipD=(22.0, 0.0, 0.0),
          mawLipL=(0.0, -17.0, 0.0), mawLipR=(0.0, 17.0, 0.0))
    c.key(SETTLES, ease='smooth', core=(4.0, 0.0, 0.0), core_at=(0.0, -0.12, 0.05), chest=(3.0, 0.0, 0.0), crown=(1.0, 0.0, 0.0), morph_maw=[0.0], morph_mouths=[0.0], morph_rear=[0.0],
          morph_spread=[0.16], morph_pustules=[0.25], mawLipU=(0.0, 0.0, 0.0), mawLipD=(0.0, 0.0, 0.0), mawLipL=(0.0, 0.0, 0.0), mawLipR=(0.0, 0.0, 0.0))
    c.key(FRAMES, ease='smooth', **b)
    # its limbs: none while it lies; poured out as it comes on, and drawn in when it has come
    for at, out in ((0, 0.05), (LOW, 0.02), (FILLS, 0.10), (SURGES[0] + 4, 0.62), (SURGES[1], 0.40), (SURGES[1] + 22, 0.72), (SURGES[2] + 6, 0.45), (PIPES + 14, 0.60), (SETTLES - 12, 0.12)):
        key_exts(c, at, out, loose=at > LOW)
    key_exts(c, FRAMES, 0.05)
    c.layer(_heaves)
    c.mark(whole=[6], cry=PIPES, snd_gather=30, snd_erupt=[EYES[0] + 30, EYES[1] - 26], snd_settle=[SURGES[0] - 4, SURGES[1] - 4, SURGES[2] - 4], snd_tekeli=PIPES)
    return swells(soft(c.layer(churn(FRAMES, 0.6, FRAMES)), 4, 0.7), eyes())
