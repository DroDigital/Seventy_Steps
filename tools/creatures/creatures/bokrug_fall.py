"""
Bokrug broken, come, woken and fallen (docs/creature_models/bokrug.md; the acts are docs/PHASE_CHANGES.md's kind), all of it invented to fit:

    stagger   the head is knocked round and down, a shoulder goes from under him, the tail lashes; he heaves it all back up
    arrive    he lies as his idol lay, his chin on the ground, and might be stone; the eyes come up out of the head and it croaks; on the long
              call he draws himself up on his forelegs, the fin half raised, and lets himself down again with his face on you
    phase     half his life gone and the lake come up to him: he stops, all but stone again; it strains and shudders in him, the throat
              pumping; it breaks from the jaws, thrown open to the sky, and runs back over him, sea-green stone gone to wet green hide; the
              forefeet are stamped down under him one after the other, the fin goes up spine by spine from the skull, the tail lifts and lashes,
              and the hind feet come up after him: he has gone forward at whoever stands there
    death     the last cry stops in his throat; the forelegs go, the fin is laid, the tail falls; and he lies as his idol lay, the stone's colour
              drawn back up him to the jaws (what the game does with him then is data/bossDeathsDeep.ts's: he sets, and goes down)
"""

from __future__ import annotations

from math import pi, sin, tau

import numpy as np

from bokrug_blows import placed
from bokrug_ways import FIN, TAIL, fins, lifted, lived, reachable, rung, shaken, smooth, strung, tail, told, treads

LYING = {  # as the idol lay: flat to the chin, the jaws shut, the forefeet before him
    'hips': (0.0, -0.35, -0.04), 'hips_rot': (1, 0, 0), 'spine': (1, 0, 0), 'chest': (4, 0, 0), 'neck': (29, 0, 0), 'nape': (17, 0, 0), 'head': (-47, 0, 0),
    'jaw': (-25, 0, 0),
    'morph_pouch': (0.0,), 'morph_breath': (0.0,),
}


# ---- broken

def stagger(sk, mod, stage):
    c = told('stagger', sk, mod, 34, stage)
    give = 0.02 if stage == 0 else 0.14  # (the idol's belly is on the ground already)
    knocked = {'hips': (0.12, -give, -0.16), 'hips_rot': (1, 5, -4), 'spine': (1, 6, -3), 'chest': (2, 8, -9 if stage else -5), 'neck': (7 if stage else 3, 10, 0),
               'nape': (4 if stage else 2, 9, 0),
               'head': (-3, 11, 15), 'jaw': (18, 0, 0), 'clavR': (0, 0, 10), 'morph_eyes': (1.0,), 'morph_pouch': (0.3,), **tail((-6.0, -15.0), (4.0, 3.0)),
               **fins(-0.5 if stage else 0.55)}
    sags = {'hips': (0.05, -1.2 * give, -0.10), 'hips_rot': (1, -1, 2), 'spine': (1, -2, 1), 'chest': (2, -3, -4), 'neck': (9, -6, 0), 'nape': (5, -6, 0),
            'head': (-10, -9, -7),
            'jaw': (6, 0, 0), 'clavR': (0, 0, 5), 'morph_eyes': (0.5,), 'morph_pouch': (0.0,), **tail((5.0, 14.0), (1.0, 0.0)), **fins(-0.25 if stage else 0.10)}
    strung(c, [(5, 'out', 0.35, knocked), (14, 'smooth', 0.6, sags), (24, 'smooth', 0.5, {k: -0.14 * v if not k.startswith('morph_') else 0.0 * v for k, v in
                                                                                          ((k, np.atleast_1d(np.asarray(v, float))) for k, v in knocked.items())})])
    lived(c)
    treads(c, mod, {'handR': [(1, 11, (0.16, -0.22), 0.0, 0.20), (22, 30, (0.0, 0.0), 0.0, 0.20)]})
    return c.layer(reachable(mod, sk, c)).mark(handR=[11, 30])


# ---- his coming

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
    return c.layer(reachable(mod, sk, c)).mark(handL=[call + 14, call + 124], handR=[call + 26, call + 138])


# ---- the waking

BREAK, SWAP = 62, 122
STAMPS = {'handR': (70, 82), 'handL': (84, 96), 'footR': (97, 108), 'footL': (110, 121)}  # each foot off the ground and down again: the fore under
# him, and the hind after them (bokrug.ONWARD)


def phase(sk, mod):
    n = 164
    c = told('phase', sk, mod, n, 0)
    b0, b1 = (mod.base(sk, stage=k) for k in (0, 1))
    woken = {k: np.atleast_1d(np.asarray(b1[k], float)) - np.atleast_1d(np.asarray(b0[k], float)) for k in b1 if k != 'morph_wake'}
    body = {k: v for k, v in woken.items() if k[:4] not in ('hand', 'foot', 'toes', 'elbo', 'knee') and not k.startswith('fin')}
    onward = np.array([0.0, 0.0, mod.ONWARD[1] - mod.ONWARD[0]])
    body['hips'] = body['hips'] - onward  # (he is brought on by his feet, `stands`)

    def over(share, **more):
        """His woken carriage by a share of the way, and what a beat adds to it."""
        out = {k: share * v for k, v in body.items()}
        for k, v in more.items():
            out[k] = out.get(k, np.zeros(len(np.atleast_1d(v)))) + np.asarray(v, float)
        return out
    still = placed(c, {'hips': (0.0, -0.35, -0.04), 'hips_rot': (1, 0, 0), 'neck': (15, 0, 0), 'nape': (8, 0, 0), 'head': (-25, 0, 0), 'jaw': (-25, 0, 0),
                       'morph_eyes': (0.0,),
                       'morph_pouch': (0.0,)}) | tail((1.0, 3.0), (0.0, 0.0))
    bows = placed(c, {'hips': (0.0, -0.31, -0.24), 'hips_rot': (3, 0, 0), 'spine': (-2, 0, 0), 'chest': (5, 0, 0), 'neck': (17, 0, 0), 'nape': (12, 0, 0),
                      'head': (-27, 0, 0), 'jaw': (-26, 0, 0),
                      'clavL': (0, 0, 9), 'clavR': (0, 0, -9), 'morph_eyes': (1.0,)}) | tail((3.0, 10.0), (1.0, 2.0))
    breaks = placed(c, {'hips': (0.0, -0.26, 0.02), 'hips_rot': (-5, 0, 0), 'spine': (-5, 0, 0), 'chest': (-5, 0, 0), 'neck': (-25, 0, 0), 'nape': (-18, 0, 0),
                        'head': (8, 0, 3), 'jaw': (18, 0, 0),
                        'clavL': (0, 0, -9), 'clavR': (0, 0, 9), 'morph_eyes': (0.0,)}) | tail((-2.0, -4.0), (4.0, 0.0))
    strung(c, [(9, 'smooth', 0.3, still), (22, 'linear', 0.0, still), (BREAK - 6, 'smooth', 0.3, bows),
               (BREAK, 'in', 0.0, {k: 0.55 * bows[k] + 0.45 * breaks[k] for k in breaks}),
               (BREAK + 7, 'out', 0.2, breaks), (BREAK + 16, 'smooth', 0.3, over(0.55, neck=(-12, 0, 0), nape=(-7, 0, 0), head=(-4, 5, 6), jaw=(20, 0, 0), chest=(0, 0, 5))),
               (BREAK + 34, 'smooth', 0.5, over(1.12, hips=(0, 0.03, 0.02), neck=(-8, 0, 0), nape=(-6, 0, 0), head=(-6, -4, -4), jaw=(26, 0, 0),
                                                **{t: (3.5, -4.0 - k, 0) for k, t in enumerate(TAIL)})),
               (BREAK + 48, 'smooth', 0.4, over(1.10, neck=(-6, 0, 0), nape=(-5, 0, 0), head=(-5, 3, 3), jaw=(24, 0, 0),
                                                **{t: (3.0, 6.0 + 1.5 * k, 0) for k, t in enumerate(TAIL)})),
               (SWAP, 'smooth', 0.5, over(1.0, neck=(1, 0, 0), jaw=(6, 0, 0), **{t: (0.5, -2.0 - 0.5 * k, 0) for k, t in enumerate(TAIL)})),
               (SWAP + 14, 'smooth', 0.4, over(1.0, hips=(0, -0.05, 0.05), hips_rot=(4, 0, 0), spine=(2, 0, 0), chest=(3, 0, 0), nape=(-3, 0, 0), head=(-7, 0, 0),
                                               jaw=(-3, 0, 0)))],
           end=over(1.0))

    def turned(f, ch):
        """The stone going out of him from the jaws back; the throat, that pumps against it and lets it out; the fin, up spine by spine."""
        ch['morph_wake'] = np.array([smooth(BREAK - 6, SWAP - 4, f)])
        pumps = sum(much * sin(pi * (f - at) / 15.0) ** 1.4 for at, much in ((24, 0.45), (37, 0.75), (48, 1.05)) if at < f < at + 15.0)
        filled = 1.15 * smooth(BREAK + 10, BREAK + 28, f) * smooth(SWAP + 6, SWAP - 16, f)
        ch['morph_pouch'] = np.array([pumps + filled + 0.25 * smooth(SWAP - 10, SWAP + 6, f)])
        for k, name in enumerate(FIN):
            at = BREAK + 6 + 3.4 * k
            up = smooth(at, at + 13, f)
            past = sin(pi * min(1.0, max(0.0, (f - at - 9) / 20.0))) * (1.0 - 0.05 * k)  # (thrown past where it stands, and back)
            stir = smooth(20, BREAK - 4, f) * smooth(at + 4, at, f)
            ch[name] = np.asarray(b0[name],
                                  float) * (1.0 - up - 0.16 * past) + np.array([1.8 * stir * sin(tau * f / 9.0 - 0.7 * k), 0.0,
                    2.6 * stir * sin(tau * f / 7.0 - 0.9 * k)])
            settling = smooth(at + 8, at + 14, f) * smooth(at + 58, at + 20, f)
            ch.add(name, (0.0, 0.0, 5.0 * settling * sin(tau * f / 6.5 - 0.6 * k)))
    c.layer(turned)

    def stands(f, ch):
        """The forefeet, from out at his sides to under him, on to their toes as the woken lizard goes; the whole of him brought on over them; and the
        hind feet after him, his weight over the one that stands."""
        ch.add('hips', smooth(BREAK, SWAP - 2, f) * onward)
        for limb, (leaves, lands) in STAMPS.items():
            s, fore = limb[-1], limb.startswith('hand')
            u = min(1.0, max(0.0, (f - leaves) / (lands - leaves)))
            k = smooth(0.0, 1.0, u)
            for name in (limb, limb + '_rot', *(('toes' + s, 'elbow' + s) if fore else ('knee' + s,))):
                a, b = np.asarray(b0[name], float), np.asarray(b1[name], float)
                ch[name] = a + (b - a) * k
            if 0.0 < u < 1.0:
                ch[limb] = ch[limb] + [0.0, lifted(ch, limb, u, 0.62 if fore else 0.36), 0.0]
                if not fore:
                    lean = (1.0 if s == 'R' else -1.0) * sin(pi * u)
                    ch.add('hips', (0.07 * lean, 0.0, 0.0))
                    ch.add('hips_rot', (0.0, 1.5 * lean, 2.2 * lean))
    c.layer(stands)
    lived(c, lambda f: 1.0 - smooth(2, 12, f) * smooth(n, SWAP + 10, f))
    shaken(c, 18, BREAK - 2, 1.7)
    shaken(c, BREAK + 14, BREAK + 46, 0.7, period=6.0)
    for limb, (leaves, lands) in STAMPS.items():
        rung(c, lands, 0.45 if limb.startswith('hand') else 0.2, long=18)
        c.plant(limb, 0, leaves)
        c.plant(limb, lands + 1, n)
    return c.layer(reachable(mod, sk, c)).mark(snd_strain=20, snd_crack=BREAK - 1, snd_bellow=BREAK + 3, snd_fin=BREAK + 12, swap=SWAP,
                                               **{limb: lands for limb, (_, lands) in STAMPS.items()})


# ---- his fall

def death(sk, mod):
    n = 80
    c = told('death', sk, mod, n, 1)
    b0, b1 = (mod.base(sk, stage=k) for k in (0, 1))
    lain = {k: np.atleast_1d(np.asarray(b0[k], float)) - np.atleast_1d(np.asarray(b1[k], float)) for k in (*TAIL, *FIN)}
    lies = {**placed(c, {**LYING, 'morph_eyes': (0.0,)}), **{t: lain[t] for t in TAIL}}
    cries = {'hips': (0.0, 0.0, -0.10), 'hips_rot': (-3, 0, 0), 'spine': (-2, 0, 0), 'chest': (-2, 3, 3), 'neck': (-9, 4, 0), 'nape': (-7, 4, 0),
             'head': (-2, 6, 8), 'jaw': (26, 0, 0),
             'morph_pouch': (0.7,), **tail((-4.0, -11.0), (4.0, 3.0))}
    goes = {**placed(c, {'hips': (0.05, -0.24, -0.06), 'hips_rot': (-2, 0, 2), 'spine': (0, 0, 0), 'chest': (3, 0, 6), 'neck': (-4, 2, 0), 'nape': (-4, 2, 0),
                         'head': (8, 4, 7), 'jaw': (-6, 0, 0),
                         'morph_pouch': (0.1,)}), **tail((3.0, 9.0), (-1.0, 0.0))}
    down = {**placed(c, {'hips': (0.0, -0.37, 0.0), 'hips_rot': (0, 0, 0), 'spine': (1, 0, 0), 'chest': (4, 0, 0), 'neck': (8, 0, 0), 'nape': (4, 0, 0),
                         'head': (-12, 1, 3), 'jaw': (-14, 0, 0),
                         'morph_pouch': (0.0,)}), **{t: 0.75 * lain[t] for t in TAIL}}
    strung(c, [(9, 'out', 0.3, cries), (21, 'smooth', 0.3, goes), (32, 'in', 0.2, down),
               (44, 'smooth', 0.4, {**down, **placed(c, {'neck': (15, 0, 0), 'nape': (9, 0, 0), 'head': (-25, 0, 1)}),
                                                                                              **{t: lain[t] for t in TAIL}}),
               (60, 'smooth', 0.4, lies)], end=lies)

    def turned(f, ch):
        """The living colour drawn back up him to the jaws, and the fin let down, its hind end first."""
        ch['morph_wake'] = np.array([1.0 - smooth(20, 66, f)])
        for k, name in enumerate(FIN):
            at = 26 + 2.2 * (len(FIN) - 1 - k)
            fall = smooth(at, at + 17, f)
            ch[name] = np.asarray(b0[name], float) * (fall + 0.05 * sin(pi * min(1.0, max(0.0, (f - at - 12) / 14.0))))
            ch.add(name, (0.0, 0.0, 4.0 * smooth(4, 10, f) * smooth(at + 8, at, f) * sin(tau * f / 6.0 - 0.7 * k)))
    c.layer(turned)

    def slides(f, ch):
        """The forefeet go out from under him as his weight comes down on them."""
        for limb, a, b in (('handR', 19, 31), ('handL', 22, 33)):
            k = smooth(a, b, f)
            for name in (limb, limb + '_rot', 'toes' + limb[-1], 'elbow' + limb[-1]):
                p, q = np.asarray(b1[name], float), np.asarray(b0[name], float) + (c.onward if name == limb else 0.0)
                ch[name] = p + (q - p) * k
    c.layer(slides)
    rung(c, 32, 1.2, long=24)
    lived(c, lambda f: smooth(20, 6, f))
    return c.layer(reachable(mod, sk, c)).mark(land=32)


SHARED = (stagger,)
OWN = (arrive, phase, death)
