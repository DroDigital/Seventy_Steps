"""
How the window stands when it does nothing, how it comes round to you, and what a blow does to it (docs/creature_models/zann_window_thing.md, Phase
19b), in both halves of its fight: it leans and rights itself, its curtains breathe in and now and then out, the shutter bangs; and once he is in
it, he plays. It never walks: a walk and a run are here because the game asks every body for them, and are the window dragged over the boards
on its two posts, one and then the other.
"""

from __future__ import annotations

from math import cos, sin, tau

import numpy as np

import zann_kit as kit
from zann_kit import MOVES, Window, bangs, breathing, bump, drift, held, rest, rung, shot, smooth


def shutter(c, *at, wide=kit.AWAY):
    """It bangs on these frames, and stirs between them."""
    stir = kit.turns(c, 130.0)

    def layer(f, ch):
        d = wide + 6.0 * sin(stir(f))
        for b in at:
            if b - 16 <= f <= b + 50:
                k = smooth(b - 16, b - 12, f) * (1.0 - smooth(b + 30, b + 50, f))
                d = d * (1 - k) + bangs(f, b, wide) * k
        still = 0.0 if c.loop else smooth(c.frames - 12, c.frames, f)  # (what is played once ends as it hangs)
        ch['shut'] = np.array([d + (wide - d) * still])
    return c.layer(layer)


def idle(stage):
    n = 480
    c = Window('idle' + ('@1' if stage else ''), n, loop=True, base=rest(stage))
    c.key(0, windL=(0.62,), windR=(0.58,)).key(150, windL=(0.80,), windR=(0.50,)).key(330, windL=(0.10,), windR=(0.02,))
    c.key(372, windL=(-0.24,), windR=(-0.30,)).key(424, windL=(0.78,), windR=(0.86,))
    if stage:
        c.key(0, music=(0.42,), shake=(0.25,)).key(120, music=(0.62,), shake=(0.4,)).key(300, music=(0.34,), shake=(0.2,)).key(400, music=(0.70,), shake=(0.5,))
        shutter(c, 124, 372).mark(snd_shutter=[124, 372], snd_west=[60], snd_creak=[210])
    else:
        c.key(150, music=(0.0,)).key(210, music=(0.55,), shake=(0.3,)).key(285, music=(0.12,), shake=(0.0,)).key(330, music=(0.0,))
        shutter(c, 424).mark(snd_shutter=424, snd_west=[190], snd_creak=[90, 330])
    return breathing(c, stage)


def turn(stage):
    """It comes round to you: one post and then the other goes on over the boards, the curtains and the leaves left behind it."""
    n = 60
    c = Window('turn' + ('@1' if stage else ''), n, loop=True, stride=1.2, base=rest(stage))

    def layer(f, ch):
        p = tau * f / n
        ch.add('frame', (0.018 * sin(p), 0.014 * abs(sin(p)), 0.0)).add('frame_rot', (0.7 * sin(2 * p), 1.6 * cos(p), 1.9 * sin(p)))
        ch.add('caseL', (9.0 * sin(p - 0.7),)).add('caseR', (9.0 * sin(p + 0.9),)).add('shut', (7.0 * sin(p - 1.1),))
        if stage:
            ch.add('hips_rot', (0.0, 2.5 * sin(p - 0.5), 1.6 * sin(p - 0.6))).add('head', (0.0, -6.0 * sin(p - 1.0), 0.0))
    c.layer(layer).mark(snd_creak=[4])
    return breathing(c, stage, 0.0)


def dragged(name, n, stride, much, stage):
    """The window dragged over the boards on its posts."""
    c = Window(name + ('@1' if stage else ''), n, loop=True, stride=stride, base=rest(stage))
    beat = 1 if name == 'walk' else 2

    def layer(f, ch):
        p = tau * f / n
        ch.add('frame', (0.03 * much * sin(p), 0.022 * much * abs(sin(beat * p)), 0.05 * much * sin(2 * p - 0.4)))
        ch.add('frame_rot', (3.0 * much + 1.6 * much * sin(2 * p + 0.5), 5.0 * much * cos(p), 3.0 * much * sin(p)))
        ch.add('caseL', (16.0 * much * sin(p - 0.7),)).add('caseR', (15.0 * much * sin(beat * p + 0.9),)).add('shut', (10.0 * much * sin(p - 1.1),))
        if stage:
            ch.add('hips_rot', (3.0 * much, 3.0 * sin(p - 0.5), 2.6 * sin(p - 0.6))).add('head', (4.0 * sin(2 * p), -7.0 * sin(p - 1.0), 0.0))
    c.key(0, windL=(-0.30,), windR=(-0.42,)).key(n // 2, windL=(-0.50 * much,), windR=(-0.25,))
    c.layer(layer).mark(snd_creak=[int(0.2 * n)])
    return breathing(c, stage, 0.0, per=62.0 if name == 'walk' else 40.0)


STRUCK = {'front': (-1.0, 0.0), 'back': (1.0, 0.0), 'left': (0.0, -1.0), 'right': (0.0, 1.0)}  # the way it goes from a blow: to its back, and to its left


def hurt(side, stage):
    """The frame jarred: the whole of it goes from the blow and comes back past where it stood; the glass and the leaves after it, and he feels it in his chair."""
    n = 28
    back, left = STRUCK[side]
    c = shot('hurt_' + side, n, stage, windL=[(5, 0.62 - 0.5 * back - 0.3 * left), (16, 0.75)], windR=[(6, 0.58 - 0.5 * back + 0.3 * left), (17, 0.5)], shake=[(4, 0.7), (18, 0.1)],
             music=[(4, 0.8 if stage else 0.45), (20, 0.1 if not stage else 0.4)], parted=[(6, 0.8), (18, 0.7)] if not stage else [])

    def layer(f, ch):
        r, later, last = rung(f, 21, 7.5), rung(f - 2, 17, 8), rung(f - 4, 15, 7)
        end = 1.0 - smooth(n - 9, n, f)
        r, later, last = r * end, later * end, last * end
        ch.add('frame', (0.05 * left * r, 0.012 * abs(r), -0.06 * -back * r)).add('frame_rot', (4.2 * back * r, 2.6 * left * r - 1.4 * back * later, -4.0 * left * r + 0.8 * back * last))
        ch.add('caseL', (-22.0 * later - 9.0 * last * left,)).add('caseR', (-17.0 * last + 11.0 * later * left,)).add('shut', (-13.0 * later,))
        if stage:
            ch.add('hips_rot', (-5.0 * back * later, 3.0 * left * last, 4.5 * left * later)).add('spine', (-4.0 * back * last, 0.0, 4.0 * left * last))
            ch.add('head', (13.0 * last * (1 if back < 0 else -0.8), 9.0 * left * last, 11.0 * left * last)).add('bow', (0.05 * later, 0.02 * abs(later), 0.012 * abs(r)))
            ch.add('knees', (4.0 * later,))
    c.layer(layer).mark(snd_glass=2)
    return breathing(c, stage, 0.0, vigour=lambda f: 1.0 - 0.6 * bump(f, 1, 22))


def stagger(stage):
    """Its music broken: every string goes slack, the leaves clap to and fall open, the whole of it sits back on its sill; and he is thrown against the chair, the
    bow off the strings, and bends to them again."""
    n = MOVES['stagger']['frames']
    c = shot('stagger', n, stage, windL=[(7, -0.75), (18, 0.95), (26, 0.62)], windR=[(8, -0.85), (20, 0.8), (27, 0.60)], music=[(3, 1.0), (7, 0.0), (22, 0.0)], shake=[(3, 1.4), (8, 0.0), (22, 0.0)],
             caseL=[(7, 62.0, 'out'), (12, 78.0), (24, 149.0)], caseR=[(9, 48.0, 'out'), (14, 70.0), (26, 138.0)], over=[(8, 0.0), (22, 0.2)], parted=[(9, 0.45), (24, 0.7)] if not stage else [(9, 0.75), (24, 1.05)])

    def layer(f, ch):
        r, later = rung(f, 26, 10) * (1 - smooth(n - 9, n, f)), rung(f - 3, 22, 10) * (1 - smooth(n - 9, n, f))
        ch.add('frame', (0.02 * later, 0.0, -0.05 * r)).add('frame_rot', (-5.5 * r, 1.8 * later, 2.4 * later)).add('shut', (-26.0 * later,))
        if stage:
            fall = bump(f, 0, 25)
            ch.add('hips_rot', (-9.0 * fall, 0.0, 3.0 * later)).add('spine', (-9.0 * fall, 4.0 * later, 0.0)).add('chest', (-7.0 * bump(f, 2, 27), 0.0, 0.0))
            ch.add('neck', (-6.0 * bump(f, 3, 26), 0.0, 5.0 * later)).add('head', (-16.0 * bump(f, 4, 23) + 9.0 * bump(f, 20, 32), 7.0 * later, 9.0 * later))
            ch.add('bow', (-0.13 * fall, 0.03 * fall, 0.055 * fall)).add('bow_rot', (0.0, 6.0 * fall, 15.0 * fall)).add('knees', (6.0 * fall,))
    c.layer(layer).mark(snd_shutter=9, snd_glass=7, snd_string=5)
    return breathing(c, stage, 0.0, vigour=lambda f: 1.0 - held(f, 0, 5, 20, 32))


def clips(sk, mod):
    out = [drift()]
    for k in (0, 1):
        out += [idle(k), turn(k), dragged('walk', 90, 1.1, 0.6, k), dragged('run', 52, 1.7, 1.0, k), *(hurt(s, k) for s in STRUCK), stagger(k)]
    return out
