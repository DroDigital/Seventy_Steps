"""
Bokrug's arrival (docs/CREATURE_MODELS.md §8; docs/creature_models/bokrug.md, Phase 16d; out of the marsh since 2026-12-23), on the sounds
and the captions of his scene (data/cutscenesDeep.ts): "The lake of Ib has gone perfectly still." In "The Doom that Came to Sarnath" no
one sees Bokrug: only "a sea-green stone idol chiselled in the likeness of Bokrug, the great water-lizard", and that, when the doom has
come and gone, "half buried in the rushes ... an exceedingly ancient idol coated with seaweed". So that is what is there: half of it in
the marsh, the chin on the ground, the jaws shut; and it might be stone. Then the eyes come up out of the head and it croaks, and looks
about; and on the long call ("Something very old is coming up through the green.") it comes up out of the ground on one foot after
another, the fin half raised, and lets itself down again with its face on you. All of it invented to fit.
"""

from __future__ import annotations

from math import pi, sin, tau

import numpy as np

from bokrug_blows import placed
from bokrug_ways import FIN, fins, lived, reachable, shaken, smooth, strung, tail, told, treads

BURIED = 1.05  # metres of him under the ground, as he lies

LYING = {  # as the idol lay: flat to the chin, the jaws shut, the forefeet before him
    'hips': (0.0, -0.35, -0.04), 'hips_rot': (1, 0, 0), 'spine': (1, 0, 0), 'chest': (4, 0, 0), 'neck': (29, 0, 0), 'nape': (17, 0, 0), 'head': (-47, 0, 0),
    'jaw': (-25, 0, 0),
    'morph_pouch': (0.0,), 'morph_breath': (0.0,),
}


def arrive(sk, mod):
    croak, call, named = 108, 192, 336  # (the scene's own beats, data/cutscenesDeep.ts, from where this clip begins in it)
    c = told('arrive', sk, mod, 400, 0)
    lying = {**placed(c, {**LYING, 'morph_eyes': (0.95,)}), **tail((0.0, -3.0), (0.0, 0.0))}
    wakes = {**lying, **placed(c, {'morph_eyes': (0.0,), 'jaw': (-24, 0, 0)})}
    croaks = placed(c, {'hips': (0.03, -0.33, -0.02), 'hips_rot': (0, 0, 0), 'spine': (0, 0, 0), 'chest': (1, 0, 0), 'neck': (9, 0, 0), 'nape': (5, 0, 0),
                        'head': (-20, 0, 0), 'jaw': (-6, 0, 0)}
                    ) | tail((2.0, 5.0), (0.5, 1.0)) | fins(0.10)
    looks = [placed(c, {'hips': (0.05 * m, -0.32, 0.0), 'hips_rot': (0, -1.5 * m, m), 'spine': (0, 1.5 * m, 0), 'chest': (1, 3 * m, 0), 'neck': (6, 8 * m, 0),
                        'nape': (3, 9 * m, 0),
                        'head': (-14, 11 * m, -5 * m), 'jaw': (-18, 0, 0)}) | tail((3.0 * m, 9.0 * m), (0.5, 0.5)) | fins(0.05) for m in (-1.0, 0.85)]
    gathers = placed(c, {'hips': (0.0, -0.34, -0.16), 'hips_rot': (1, 0, 0), 'spine': (1, 0, 0), 'chest': (3, 0, 0), 'neck': (15, 0, 0), 'nape': (8, 0, 0),
                         'head': (-24, 0, 0), 'jaw': (-23, 0, 0),
                         'morph_pouch': (0.7,)}) | tail((-2.0, -6.0), (0.0, 1.0)) | fins(0.0)
    calls = placed(c, {'hips': (0.0, -0.25, -0.06), 'hips_rot': (-7, 0, 0), 'spine': (-6, 0, 0), 'chest': (-5, 0, 0), 'neck': (-18, 0, 0), 'nape': (-13, 0, 0),
                       'head': (12, 0, 0), 'jaw': (10, 0, 0),
                       'morph_pouch': (1.1,)}) | tail((-3.0, -10.0), (4.0, 3.0)) | fins(0.62)
    spent = {**calls, **placed(c, {'neck': (-16, 3, 0), 'nape': (-12, 3, 0), 'head': (16, 4, -4), 'jaw': (0, 0, 0), 'morph_pouch': (0.2,)}),
             **tail((3.0, 9.0), (3.0, 2.0)), **fins(0.56)}
    faces = placed(c, {'hips': (0.0, -0.34, 0.06), 'hips_rot': (1, 0, 0), 'chest': (4, -1, 0), 'neck': (13, -2, 0), 'nape': (6, -2, 0), 'head': (-23, -2, 3),
                       'jaw': (-12, 0, 0),
                       'morph_pouch': (0.0,)}) | tail((-1.0, -4.0), (0.0, 0.5)) | fins(0.08)
    strung(c, [(18, 'smooth', 0.0, lying), (croak - 20, 'linear', 0.0, lying), (croak - 9, 'smooth', 0.0, wakes), (croak + 4, 'smooth', 0.5, croaks),
               (croak + 26, 'smooth', 1.0, looks[0]),
               (croak + 56, 'smooth', 1.2, looks[1]), (call - 6, 'smooth', 0.6, gathers), (call + 34, 'smooth', 1.2, calls), (call + 74, 'linear', 0.0, calls),
               (call + 92, 'smooth', 1.0, spent),
               (named - 8, 'smooth', 1.2, faces), (named + 26, 'smooth', 0.6, {k: 0.8 * v for k, v in faces.items()})])

    def throat(f, ch):
        """The croak: the throat blown out twice and the jaws sprung by it; and the long call, that shakes him."""
        for at, much in ((croak, 1.0), (croak + 15, 0.7)):
            u = (f - at + 3) / 15
            if 0.0 < u < 1.0:
                b = sin(pi * u) ** 1.2 * much
                ch['morph_pouch'] = ch.v('morph_pouch', (0.0,)) + 0.9 * b
                ch.add('jaw', (12.0 * b, 0.0, 0.0))
                ch.add('neck', (-3.0 * b, 0.0, 0.0))
                ch.add('hips', (0.0, 0.012 * b, 0.0))
        e = smooth(call + 14, call + 30, f) * smooth(call + 90, call + 70, f)
        ch.add('jaw', (2.6 * e * sin(tau * f / 7.0), 0.0, 0.0))
        ch.add('head', (1.2 * e * sin(tau * f / 7.0 + 0.8), 1.5 * e * sin(tau * f / 41.0), 0.0))
        ch['morph_pouch'] = ch.v('morph_pouch', (0.0,)) - 0.45 * smooth(call + 40, call + 74, f) * smooth(call + 92, call + 78, f) + 0.12 * e * sin(tau * f / 7.0)
        for k, name in enumerate(FIN):
            ch.add(name, (1.4 * e * sin(tau * f / 23.0 - 0.6 * k), 0.0, 2.2 * e * sin(tau * f / 19.0 - 0.6 * k)))
    c.layer(throat)
    lived(c, lambda f: 0.25 * smooth(croak - 30, 14, f) + smooth(croak + 30, croak + 60, f) * (1.0 - 0.8 * smooth(call - 10, call + 10, f) * smooth(named, call + 90, f)))
    shaken(c, call + 20, call + 66, 0.6, period=7.0)
    under = {'handL': [(call - 2, call + 14, (-0.24, 0.02), 0.0, 0.22), (call + 108, call + 124, (0.0, 0.0), 0.0, 0.22)],
             'handR': [(call + 10, call + 26, (-0.24, 0.02), 0.0, 0.22), (call + 122, call + 138, (0.0, 0.0), 0.0, 0.22)]}
    treads(c, mod, under)
    out = {'handL': (call - 4, call + 14), 'handR': (call + 8, call + 26), 'footL': (call + 6, call + 34), 'footR': (call + 14, call + 42)}  # each foot out of it

    def mired(f, ch):  # under it to the eyes, as the idol was found; and up out of it on the call
        deep = float(np.interp(f, (0, 14), (4.8, 0.0))) + BURIED * (1.0 - 0.22 * smooth(croak - 12, croak + 12, f))
        under = deep * (1.0 - smooth(call - 8, call + 44, f))
        ch.add('hips', (0.0, -under, 0.0))
        ch['ground'] = np.array([-under])  # (his weed lies on it when he is out)
        for limb, (leaves, lands) in out.items():
            ch.add(limb, (0.0, -deep * (1.0 - smooth(leaves, lands, f)), 0.0))
    c.layer(mired)
    c.contacts = [(limb, max(a, out[limb][1]), z) for limb, a, z in c.contacts if z > out[limb][1]]
    return c.layer(reachable(mod, sk, c)).mark(handL=[call + 14, call + 124], handR=[call + 26, call + 138], rises=[0], whole=[12])
