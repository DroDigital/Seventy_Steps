"""
What the gnorri sends from afar (docs/creature_models/gnorri.md, Phase 16b; data/foeMovesLesser.ts): the brine it carries ashore in its
throat, thrown up with its whole back, and a stone of its labyrinth, drawn up out of the ground with both hands and heaved flat. The stone
is a prop (gnorri_block.py) placed in the world by this clip and held by hands that go where its sides go; on the frame the simulation
looses its bolt it is put away and the game's own stone flies from where it was. All of the staging is invented to fit (the sheet lists it).
"""

from __future__ import annotations

from math import sin

import numpy as np

import gnorri_block as block
from gnorri_clips import MOVES
from gnorri_dress import Dress
from gnorri_poses import alive, body, bump, point, reach, rest, smooth
from gnorri_steps import plan
from keykit import Clip
from rig import euler, qinv, qrot


def brine(sk, mod):
    """It fills: the barrel, then the throat, which swells under the beard as the head goes back and back, the arms thrown wide behind it, the
    fans rattling (the tell); then the whole length of it cracks forward from the hips up, the jaw falls open and the brine goes; it pours
    till there is no more, and it shakes the last of it out of its beard."""
    m = MOVES['gnorri_brine']
    n, at = m['frames'], m['volley']['frame']
    b = mod.base(sk)
    c = Clip('gnorri_brine', n, base=b)
    r = rest(b)
    c.key(0, **r)
    c.key(9, ease='smooth', **body(r, (0.0, -0.045, 0.02), 9.0, 0.0, 0.0, 0.0, 6.0, hangL=r['hangL'] + [-0.02, 0.03, 0.06],
                                   hangR=r['hangR'] + [0.02, 0.03, 0.06], finL=(0.25,), finR=(0.25,), morph_breath=(0.2,)))
    wide = dict(elbowL=(0.7, 0.2, -0.7), elbowR=(-0.7, 0.2, -0.7), curlL=(-6.0,), curlR=(-6.0,), spreadL=(8.0,), spreadR=(8.0,), rollL=(-22.0,),
                rollR=(-22.0,))
    c.key(24, ease='smooth', **body(r, (0.0, -0.02, -0.05), -15.0, 0.0, 0.0, 0.0, -20.0, hangL=(0.48, -0.68, -0.10), hangR=(-0.48, -0.68, -0.10),
                                    finL=(0.95,), finR=(0.95,), sail=(0.05, 0.05, 0.05, 0.1),
                                    morph_breath=(1.0,), morph_throat=(0.25,), jaw=(5.0, 0.0, 0.0), clavL=(0.0, 8.0, 6.0), clavR=(0.0, -8.0, -6.0),
                                    **wide))
    back = body(r, (0.0, -0.045, -0.075), -21.0, 0.0, 0.0, 0.0, -34.0, hangL=(0.53, -0.61, -0.26), hangR=(-0.53, -0.61, -0.26), finL=(1.12,),
                finR=(1.12,), sail=(0.0,) * 4, morph_breath=(0.85,),
                morph_throat=(1.0,), jaw=(0.0, 0.0, 0.0), clavL=(0.0, 12.0, 8.0), clavR=(0.0, -12.0, -8.0), **wide)
    c.key(35, ease='smooth', **back)
    c.key(38, ease='smooth', **dict(back, hips=(0.0, -0.06, -0.08), neck=(-19.0, 0.0, 0.0), head=(-19.0, 0.0, 0.0), jaw=(3.0, 0.0, 0.0)))
    out = body(r, (0.0, -0.075, 0.09), 20.0, 0.0, 0.0, 0.0, -36.0, hangL=(0.42, -0.62, -0.38), hangR=(-0.42, -0.62, -0.38), finL=(0.8,), finR=(0.8,),
               sail=(0.5, 0.35, 0.2, 0.1), morph_breath=(0.3,),
               morph_throat=(0.75,), jaw=(36.0, 0.0, 0.0), **wide)
    # from the hips up, one after another
    c.key(41, ease='in', hips=(0.0, -0.075, 0.03), hips_rot=(9.0, 0.0, 0.0), spine=(-2.0, 0.0, 0.0), jaw=(17.0, 0.0, 0.0))
    c.key(42, ease='in', chest=(0.0, 0.0, 0.0), neck=(-19.0, 0.0, 0.0), head=(-22.0, 0.0, 0.0))
    c.key(at, ease='linear', **out)
    c.key(at + 6, ease='out', **dict(body(r, (0.0, -0.105, 0.11), 30.0, 3.0, 0.0, 0.0, -30.0), **{k: out[k] for k in wide}, hangL=(0.33, -0.68, 0.02),
                                     hangR=(-0.33, -0.68, 0.0), finL=(0.6,), finR=(0.6,),
                                     sail=(0.9, 0.8, 0.6, 0.4), jaw=(39.0, 0.0, 0.0), morph_throat=(0.35,), morph_breath=(0.0,)))
    c.key(at + 13, ease='smooth', **dict(body(r, (0.0, -0.11, 0.09), 33.0, -3.0, 0.0, 0.0, -12.0), hangL=(0.27, -0.71, 0.26),
                                         hangR=(-0.27, -0.72, 0.23), finL=(0.35,), finR=(0.35,), sail=(0.7, 0.75, 0.7, 0.55),
                                          jaw=(29.0, 0.0, 0.0), morph_throat=(0.0,), morph_breath=(0.0,), curlL=(8.0,), curlR=(10.0,)))
    c.key(at + 22, ease='smooth', **body(r, (0.0, -0.06, 0.03), 15.0, 0.0, 0.0, 0.0, -1.0, hangL=(0.25, -0.72, 0.22), hangR=(-0.25, -0.72, 0.20),
                                         jaw=(9.0, 0.0, 0.0), sail=(0.3, 0.35, 0.4, 0.4), morph_breath=(0.5,),
                                         curlL=(17.0,), curlR=(18.0,)))
    c.key(n, ease='smooth', **r)

    def lay(f, ch):
        gulp = bump((f - 22.0) / 18.0)  # the throat works as it fills, and the fans rattle
        ch.add('morph_throat', (0.13 * gulp * sin(1.25 * f),))
        ch.add('jaw', (1.8 * gulp * (1.0 + sin(1.25 * f + 0.8)), 0.0, 0.0))
        for i, s in enumerate('LR'):
            ch.add('fin' + s, (0.07 * gulp * sin(2.1 * f + 1.6 * i),))
        pour = bump((f - at) / 17.0)  # it comes in gouts
        ch.add('head', (3.0 * pour * sin(1.7 * (f - at)), 4.0 * pour * sin(0.55 * (f - at)), 0.0))
        ch.add('jaw', (3.5 * pour * sin(1.7 * (f - at) + 0.9), 0.0, 0.0))
        shake = bump((f - at - 15.0) / 17.0)
        ch.add('head', (0.0, 15.0 * shake * sin(1.05 * (f - at - 15.0)), 8.0 * shake * sin(1.05 * (f - at - 16.5))))
        ch.add('neck', (0.0, 7.0 * shake * sin(1.05 * (f - at - 14.0)), 0.0))
    c.layer(lay)
    plan(c, mod, {'L': [(0, n, (0.0, 0.0))], 'R': [(0, n, (0.0, 0.0))]}, raised={s: (lambda f: 12.0 * bump((f - 39.0) / 16.0)) for s in 'LR'})
    c.layer(alive(n, depth=0.3, breaths=1, sail=0.05, fan=0.04))
    c.layer(Dress(mod, sk, c))
    c.mark(loose=at)
    return c


PALM_DEEP = 0.08  # how far the anchor of the palm (it lies within the hand) stands off a face that the whole hand lies flat on
SIDES = {'L': np.array([1.0, 0.0, 0.0]), 'R': np.array([-1.0, 0.0, 0.0])}
STONE = [  # the block's middle and its turn (pitch, yaw, roll) by the frame: out of the ground, up, back beside the right shoulder, and away
    (9, (-0.16, -0.34, 0.74), (0.0, -8.0, 0.0)), (12, (-0.16, -0.27, 0.74), (0.0, -8.0, 0.0)), (14, (-0.16, -0.18, 0.75), (0.0, -8.0, 0.0)),
    (19, (-0.18, 0.16, 0.84), (3.0, -8.0, -3.0)), (26, (-0.36, 0.66, 0.84), (-2.0, -22.0, 3.0)),
    (34, (-0.70, 1.04, 0.42), (-12.0, -46.0, 8.0)), (41, (-0.74, 1.10, 0.34), (-15.0, -54.0, 9.0)), (46, (-0.66, 1.18, 0.78), (-5.0, -26.0, 4.0)),
    (50, (-0.34, 1.12, 1.16), (0.0, 0.0, 0.0))]


def _held(mod, sk, keys, centre, turned, spots, fingers):
    """Both hands on the block: `spots` {side: (place about its middle, the way out of its face)}, `fingers` {side: their way}. The keys,
    and where each wrist is from the block's middle, in its own frame."""
    out, grips = dict(keys), {}
    q = euler(*turned)
    for s, (local, way) in spots.items():
        place = np.asarray(centre, float) + qrot(q, np.asarray(local, float) + np.asarray(way, float) * PALM_DEEP)
        out = reach(mod, sk, out, s, 'palm' + s, place, palm=-qrot(q, np.asarray(way, float)), fingers=fingers.get(s))
        grips['grip' + s] = np.array([*qrot(qinv(q), point(mod, sk, out, 'wrist' + s) - np.asarray(centre, float)), 1.0])
    return dict(out, **grips)


def stone(sk, mod):
    """It stoops to its right, thrusts both hands into the ground and draws a block of its labyrinth up out of it, brings it round beside its
    shoulder and bears it there, shaking (the tell); the left foot goes out, the hips, the back and the arms come round after it, and the right
    palm heaves the stone off flat; the weight of the throw carries it on, and it gathers itself."""
    m = MOVES['gnorri_stone']
    n, at = m['frames'], m['volley']['frame']
    b = mod.base(sk)
    c = Clip('gnorri_stone', n, base=b)
    r = dict(rest(b), gripL=np.zeros(4), gripR=np.zeros(4))
    r.pop('morph_stone')  # (when it is out is told below, on its own)
    h = block.SIZE / 2
    sides = {'L': ((h[0], 0.15, -0.02), (1.0, 0.0, 0.0)), 'R': ((-h[0], 0.15, -0.02), (-1.0, 0.0, 0.0))}
    under = {'L': ((h[0], -0.05, 0.06), (1.0, 0.0, 0.0)), 'R': ((-0.10, -h[1] - 0.03, -0.12), (0.0, -1.0, 0.0))}
    behind = {'L': ((h[0], 0.02, -0.02), (1.0, 0.0, 0.0)), 'R': ((-0.04, 0.0, -h[2]), (0.0, 0.0, -1.0))}
    place = {f: (p, q) for f, p, q in STONE}
    claw = dict(curlL=(-14.0,), curlR=(-14.0,), thumbL=(-40.0,), thumbR=(-40.0,), spreadL=(3.0,), spreadR=(3.0,))  # (laid flat to its faces)
    c.key(0, **r)
    low = dict(claw, finL=(0.25,), finR=(0.25,), sail=(0.6, 0.6, 0.55, 0.5), elbowL=(0.9, 0.3, -0.2), elbowR=(-0.9, 0.3, -0.2))
    dug = body(r, (-0.02, -0.20, 0.0), 42.0, -8.0, 0.0, 4.0, 2.0, **low)
    down = {'L': (0.0, -1.0, 0.25), 'R': (0.0, -1.0, 0.25)}
    ready = _held(mod, sk, dug, (-0.16, 0.04, 0.75), (0.0, -8.0, 0.0), sides, down)
    c.key(9, ease='smooth', **dict(ready, gripL=np.zeros(4), gripR=np.zeros(4), curlL=(6.0,), curlR=(6.0,), thumbL=(-24.0,), thumbR=(-24.0,)))
    p, q = place[14]
    c.key(14, ease='smooth', **_held(mod, sk, body(r, (-0.02, -0.24, 0.01), 58.0, -8.0, 0.0, 4.0, -4.0, **low), p, q, sides, down))
    p, q = place[19]
    c.key(19, ease='smooth', **_held(mod, sk, body(r, (-0.02, -0.19, -0.02), 37.0, -9.0, 0.0, 4.0, -4.0, **dict(low, jaw=(9.0, 0.0, 0.0))), p, q,
                                     sides, {}))
    p, q = place[26]
    c.key(26, ease='cr', **_held(mod, sk, body(r, (-0.035, -0.12, -0.05), 14.0, -20.0, 3.0, 8.0, -4.0,
                                               **dict(low, finL=(0.6,), finR=(0.6,), sail=(0.3,) * 4, jaw=(11.0, 0.0, 0.0))), p, q, sides, {}))
    borne = dict(claw, finL=(1.05,), finR=(1.05,), sail=(0.0, 0.05, 0.1, 0.15), jaw=(14.0, 0.0, 0.0), morph_breath=(0.8,), elbowL=(0.7, -0.6, 0.0),
                 elbowR=(-0.8, -0.5, -0.5))
    c.key(28, ease='smooth', gripR=(-0.50, -0.06, -0.13, 1.0))
    c.key(30, ease='smooth', gripR=(-0.41, -0.275, -0.165, 1.0))  # (the hand goes round under its edge)
    p, q = place[34]
    c.key(34, ease='smooth', **_held(mod, sk, body(r, (-0.055, -0.075, -0.07), -5.0, -52.0, 6.0, 40.0, -6.0, **borne), p, q, under, {}))
    p, q = place[41]
    c.key(41, ease='smooth', **_held(mod, sk, body(r, (-0.058, -0.085, -0.08), -8.0, -60.0, 7.0, 46.0, -6.0, **borne), p, q, under, {}))
    p, q = place[46]
    going = dict(borne, elbowR=(-0.9, -0.3, -0.3), curlR=(-26.0,), thumbR=(-36.0,))
    c.key(43, ease='smooth', gripR=(-0.18, -0.35, -0.43, 1.0))  # (and round behind it)
    let = _held(mod, sk, body(r, (-0.01, -0.095, 0.03), 5.0, -24.0, 1.0, 17.0, -6.0, **going), p, q, behind, {})
    c.key(46, ease='in', **let)
    p, q = place[50]
    away = _held(mod, sk, body(r, (0.03, -0.095, 0.12), 15.0, 14.0, -3.0, -8.0, -6.0, **dict(going, sail=(0.4, 0.35, 0.3, 0.25), finL=(0.8,),
                                                                                             finR=(0.8,), morph_breath=(0.2,),
                                                                                             clavR=(0.0, 14.0, 0.0))),
                 p, q, {'R': behind['R']}, {})
    away.update(hangL=np.array([0.34, -0.46, 0.34]), elbowL=np.array([0.8, 0.0, -0.4]), wristL=np.zeros(3), rollL=np.zeros(1), curlL=np.array([6.0]),
                thumbL=np.zeros(1),
                gripL=let['gripL'] * [1.0, 1.0, 1.0, 0.0] + [0.10, -0.02, -0.10, 0.0])
    c.key(at, ease='linear', **away)
    thrown = body(r, (0.045, -0.115, 0.14), 29.0, 40.0, -5.0, -8.0, -4.0, hangR=(0.08, -0.32, 0.76), elbowR=(-0.8, 0.1, -0.2),
                  wristR=(26.0, 0.0, 0.0), rollR=away['rollR'] * 0.6, curlR=(8.0,), hangL=(0.44, -0.56, -0.18),
                  finL=(0.8,), finR=(0.6,), sail=(0.8, 0.7, 0.55, 0.4), jaw=(11.0, 0.0, 0.0))
    c.key(at + 6, ease='out', **dict(thrown, gripL=np.zeros(4), gripR=np.zeros(4)))
    c.key(at + 14, ease='smooth', **dict(r, **{k: v for k, v in body(r, (0.035, -0.105, 0.10), 26.0, 28.0, -3.0, -12.0, -2.0,
                                                                     hangR=(0.02, -0.66, 0.48), curlR=(20.0,), hangL=(0.34, -0.68, 0.02),
                                                                     curlL=(16.0,),
                                                                              sail=(0.6, 0.65, 0.6, 0.5), jaw=(7.0, 0.0, 0.0)).items()}))
    c.key(at + 27, ease='smooth', **body(r, (0.008, -0.04, 0.02), 8.0, 8.0, 0.0, -4.0, 0.0, hangR=r['hangR'] + [0.04, 0.02, 0.05],
                                         hangL=r['hangL'] + [0.02, 0.02, -0.02], sail=(0.25, 0.3, 0.35, 0.4)))
    c.key(n, ease='smooth', **r)
    for f, p, q in STONE:
        c.key(f, ease='cr', stone_at=p, stone_rot=q)
    c.key(13, ease='hold', gripL=np.zeros(4), gripR=np.zeros(4))  # (the hands dig their own way down; it is held from the next frame on)
    c.key(0, stone_on=(0.0,), morph_stone=(1.0,))
    c.key(9, ease='hold', stone_on=(1.0,))
    c.key(10, ease='hold', morph_stone=(1.0,))
    c.key(12, ease='linear', morph_stone=(0.0,))  # (it is whole while it is still under the ground)
    c.key(at, ease='hold', morph_stone=(0.0,))
    c.key(at + 1, ease='hold', morph_stone=(1.0,))  # let go: the shot is the game's
    c.key(at + 5, ease='hold', stone_on=(0.0,))

    def lay(f, ch):
        q = euler(*ch.v('stone_rot'))
        shake = bump((f - 24.0) / 22.0)
        if shake > 0.0:
            ch.add('stone_at', 0.006 * shake * np.array([sin(1.0 * f), sin(1.31 * f + 1.0), sin(0.8 * f + 2.0)]))
            ch.add('chest', (0.6 * shake * sin(1.1 * f), 0.0, 0.9 * shake * sin(0.87 * f)))
        for s in 'LR':  # the hands go where its sides go
            grip = ch.v('grip' + s, (0.0,) * 4)
            if grip[3] > 1e-3 and f <= at + 3:
                ch['pin' + s] = np.array([*(ch.v('stone_at') + qrot(q, grip[:3])), smooth(grip[3])])
    c.layer(lay)
    push = lambda f: 30.0 * smooth((f - 44.0) / 6.0) * smooth((70.0 - f) / 10.0)  # noqa: E731
    plan(c, mod, {'L': [(0, 38, (0.0, 0.0)), (47, 67, (0.02, 0.27)), (79, n, (0.0, 0.0))], 'R': [(0, n, (0.0, 0.0))]},
         turned={'R': lambda f: 0.7 * push(f)}, raised={'R': push})
    c.layer(alive(n, depth=0.35, breaths=1, sail=0.04, fan=0.04))
    c.layer(Dress(mod, sk, c))
    c.mark(loose=at)
    return c


def clips(sk, mod):
    return [brine(sk, mod), stone(sk, mod)]
