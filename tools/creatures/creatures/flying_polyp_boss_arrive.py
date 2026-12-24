"""
The Polyp Swarm's arrival (docs/CREATURE_MODELS.md §8), on the shots, sounds and captions of its scene (data/cutscenesRest.ts): "The air
is whistling. There is nothing there to whistle." In "The Shadow out of Time" the elder things are "only partly material", have
"monstrous plasticity, and ... temporary lapses of visibility", fly with no wings, and are known by "singular whistling noises" and
their "control and military use of great winds". So for as long as the whistling is all there is, there is all of it but the body: the
winds go round nothing (`LAPSES`). The lamps go, and it is overhead. It lapses twice more, and each time is somewhere else, lower and
nearer; and it lets itself down onto its five round toes.
"""

from __future__ import annotations

from math import sin, tau

import numpy as np

from keykit import Clip

FRAMES = 384
SEEN = (128, 136)  # nothing, until the lamps are out; and then all of it
SHRIEKS = 142
LAPSED = ((186, 189, 197, 201), (234, 236, 243, 246))  # and twice not there
LANDS = 300  # its five toes on the ground
LAPSES = [(0, 0, *SEEN), *LAPSED]
REACH = ('podL0', 'podR0', 'podL1', 'podR1')
SHOWS = [
    ('mass', 130, 146, 180, 188, 0.96), ('mass', 198, 206, 230, 236, 0.92), ('mass', 244, 254, 336, FRAMES, 0.90),
    *[(pod, 148, 162, 178, 186, 0.9) for pod in REACH], *[(pod, 250, 266, 300, 336, 0.9) for pod in REACH],
]


def arrive(rest, alive, swells):
    """Its coming, down to its first phase's carried pose `rest` (`alive`, `swells`: what every clip of its is laid over with)."""
    c = Clip('arrive', FRAMES, base=rest)
    c.key(0, **rest)
    c.key(10, 'smooth', base_at=(0.0, 3.1, -0.9), core=(-4, 0, 0), veil_flare=0.55, vort_spin=-20.0, vort_out=0.5)
    c.key(70, 'smooth', base_at=(0.1, 3.3, -1.0), core=(-5, 3, 2), veil_flare=0.95, vort_spin=24.0, vort_out=0.9)  # the wind, about nothing
    c.key(SEEN[0], 'smooth', base_at=(0.0, 3.1, -0.7), core=(-8, 0, 2), mid=(-7, 2, 0), crown=(-6, 0, 0), morph_squeeze=0.45, veil_flare=0.6, vort_spin=-14.0)  # drawn up
    c.key(SHRIEKS, 'out', base_at=(0.0, 2.3, 0.0), core=(11, 0, -2), mid=(10, -2, 0), crown=(8, 0, 0), siphon=(14, 0, 0), morph_squeeze=-0.12, morph_swell=0.6, veil_flare=1.1, veil_push=0.9,
          vort_spin=22.0, vort_out=1.0)  # overhead, and it leans down on them
    c.key(SHRIEKS + 30, 'smooth', base_at=(0.3, 1.8, 0.1), core=(6, 6, -4), mid=(5, -5, 2), crown=(6, 4, 0), siphon=(5, 0, 0), morph_swell=0.35, veil_flare=0.8, veil_push=0.4)
    there = ((0.95, 1.35, 0.15), (-0.95, 1.05, 0.40), (0.55, 0.80, 0.55))  # where it is before the first lapse; after it; after the second
    c.key(LAPSED[0][0], 'smooth', base_at=there[0], core=(4, -8, -9), mid=(3, 6, -5), crown=(2, -5, -4), morph_swell=0.25, morph_squeeze=0.1)
    c.key(LAPSED[0][2], 'linear', base_at=there[1], core=(5, 9, 9), mid=(4, -7, 6), crown=(3, 6, 4), morph_swell=0.3, morph_squeeze=0.0)
    c.key(LAPSED[1][0], 'smooth', base_at=np.array(there[1]) + [-0.1, -0.15, 0.05], core=(3, 5, 6), mid=(6, -4, 3), crown=(5, 3, 2), veil_flare=0.9, veil_push=0.7)
    c.key(LAPSED[1][2], 'linear', base_at=there[2], core=(8, -5, -5), mid=(7, 4, -3), crown=(6, -3, -2), veil_flare=1.0, veil_push=0.8, vort_spin=-20.0)
    c.key(LANDS - 26, 'smooth', base_at=(0.15, 0.75, 0.3), core=(-3, 0, 0), mid=(-4, 0, 0), crown=(-2, 0, 0), morph_swell=0.15, morph_squeeze=0.22, veil_flare=0.7, veil_push=0.2)  # held, over them
    c.key(LANDS, 'in', base_at=(0.0, 0.0, 0.0), core=(5, 0, 0), mid=(5, 0, 0), crown=(4, 0, 0), morph_sink=0.34, morph_squeeze=0.0, morph_swell=0.4, veil_flare=1.0, vort_out=1.0, vort_spin=18.0)
    c.key(LANDS + 22, 'smooth', core=(-3, 2, 1), mid=(-2, -2, 0), crown=(-2, 0, 0), morph_sink=0.05, morph_swell=0.12, veil_flare=0.45, vort_out=0.5)
    out = {'podL0': (1.9, 4.3, 2.0), 'podR0': (-1.8, 4.0, 2.2), 'podL1': (2.4, 3.0, 1.5), 'podR1': (-2.5, 3.3, 1.3)}
    for i, (pod, at) in enumerate(out.items()):  # its arms put out as it is seen, each a little after another; and as it comes down
        for f0, f1, f2, ext in ((144, 164, 184, 0.58), (246, 272, 318, 0.62)):
            late = 3 * i
            c.key(f0 + late, 'smooth', **{pod + '_ext': 0.04, pod + '_aim': at})
            c.key(f1 + late, 'smooth', **{pod + '_ext': ext, pod + '_aim': np.array(at) + [0.0, 0.3, 0.2]})
            c.key(min(f2 + late, FRAMES - 4), 'smooth', **{pod + '_ext': 0.04})
    c.key(FRAMES, 'smooth', **rest)

    def hangs(f, ch):  # nothing holds it up, and it is never still in what does
        k = float(np.interp(f, (0, 20, LANDS - 30, LANDS), (0.0, 1.0, 0.8, 0.0)))
        ch.add('base_at', (0.10 * k * sin(tau * f / 97.0), 0.12 * k * sin(tau * f / 61.0), 0.06 * k * sin(tau * f / 83.0 + 1.0)))

    def borne(f, ch):  # what its arms reach for is told from where it stands: it goes with the body
        for name in [k for k in ch if k.endswith('_aim')]:
            ch.add(name, ch.v('base_at'))
    c.layer(hangs).layer(borne)
    c.mark(whole=[8], cry=SHRIEKS, snd_draw=SEEN[0] - 34)
    return c.layer(alive(FRAMES, 1.0, ends=FRAMES)).layer(swells())
