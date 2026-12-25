"""
The gnorri broken off a guard and killed (docs/creature_models/gnorri.md, Phase 16b). The stagger is a reeling step back and a heavy gathering
of itself. The death is the sheet's: "it sinks to its knees and falls forward". The blow stands it up with its arms flung out and every fin
wide; the strength goes out of it from the top down; the knees go forward and take the ground, and it kneels there swaying, one hand down
before it, palm on the ground, bearing what it can; the arm gives, and it goes over onto its breast with its face to one side; the breath
leaves it, the fans close and the sail lies down.

A body on the ground is laid there by its own skin: `lain` finds the lowest points of its belly, its breast and its face in a pose and
brings the hips, the trunk's tilt and the neck to where all three touch (points of the working body, skinned). Its left is +x, it faces +z;
metres and degrees.
"""

from __future__ import annotations

from math import sin

import numpy as np

import gnorri_body as made_by
from gnorri_clips import MOVES
from gnorri_dress import Dress
from gnorri_poses import alive, body, bring, bump, full, point, reach, rest, smooth
from gnorri_steps import plan, tiptoe
from keykit import Clip

FEW = 2600  # points of the body a pose is laid down by
_SKIN = {}


def _skin(mod, sk):
    """Some of the body's own points and their four strongest weights, and the bone each is most of."""
    if id(sk) not in _SKIN:
        P = made_by.shaped()[0]
        pick = np.random.RandomState(7).choice(len(P), FEW, replace=False)
        w = made_by.weights(sk.names, sk, P[pick])
        order = np.argsort(-w, 1)[:, :4]
        top = np.take_along_axis(w, order, 1)
        _SKIN[id(sk)] = (P[pick], order, top / top.sum(1, keepdims=True), np.array(sk.names)[order[:, 0]])
    return _SKIN[id(sk)]


def lowest(mod, sk, keys, bones):
    """How high the lowest of `bones`' skin is in the pose `keys` make."""
    P, order, top, own = _skin(mod, sk)
    on = np.isin(own, bones)
    rot, pos, _ = mod.rig(sk).solve(full(mod, sk, keys))
    return float(sk.skin(P[on], order[on], top[on], sk.skin_matrices(rot, pos))[:, 1].min())


BELLY, BREAST, FACE = ('hips', 'spine'), ('chest', 'neck', 'scapL', 'scapR'), ('head', 'jaw')


def lain(mod, sk, keys, to=-0.015, rounds=9):
    """`keys` with the trunk laid on the ground by its own skin: the hips let down until the belly or the breast is `to` metres from it, the
    whole trunk tipped until both are, and the head bent on its neck until its chin is."""
    out = {k: np.array(v, float) for k, v in keys.items()}
    for _ in range(rounds):
        belly, breast, face = (lowest(mod, sk, out, part) for part in (BELLY, BREAST, FACE))
        down = to - min(belly, breast)
        out['hips'] = out['hips'] + [0.0, down, 0.0]
        out['hips_rot'] = out['hips_rot'] + [float(np.clip(90.0 * (breast - belly), -8.0, 8.0)), 0.0, 0.0]
        nod = float(np.clip(70.0 * (face + down - to), -8.0, 8.0))
        out['neck'] = np.clip(out['neck'] + [0.55 * nod, 0.0, 0.0], -46.0, 46.0)
        out['head'] = np.clip(out['head'] + [0.45 * nod, 0.0, 0.0], -46.0, 46.0)
    return out


def stagger(sk, mod):
    """The guard is beaten out of its arms: it goes back over its heels, arms flung wide, the right foot stamps down behind it, the trunk folds
    over the belly and the arms come round after it; it drags the foot home and stands."""
    n = MOVES['stagger']['frames']
    b = mod.base(sk)
    c = Clip('stagger', n, base=b)
    r = rest(b)
    c.key(0, **r)
    c.key(5, ease='out', **body(r, (0.02, -0.03, -0.10), -22.0, 9.0, 3.0, -6.0, -17.0, hangL=(0.60, -0.47, 0.20), hangR=(-0.60, -0.40, 0.08),
                                curlL=(-8.0,), curlR=(-8.0,), spreadL=(9.0,), spreadR=(9.0,),
                                finL=(1.1,), finR=(1.1,), sail=(0.0, 0.0, 0.05, 0.1), jaw=(18.0, 0.0, 0.0), wristL=(-14.0, 0.0, 0.0),
                                wristR=(-16.0, 0.0, 0.0)))
    c.key(12, ease='smooth', **body(r, (-0.03, -0.105, -0.12), 17.0, 3.0, -4.0, -4.0, 7.0, hangL=(0.30, -0.66, 0.30), hangR=(-0.36, -0.60, 0.20),
                                    curlL=(8.0,), curlR=(12.0,), finL=(0.7,), finR=(0.6,),
                                    sail=(0.35, 0.25, 0.2, 0.15), jaw=(12.0, 0.0, 0.0)))
    c.key(17, ease='smooth', **body(r, (-0.02, -0.10, -0.09), 24.0, -3.0, -2.0, 2.0, 5.0, hangL=(0.21, -0.71, 0.33), hangR=(-0.24, -0.70, 0.30),
                                    curlL=(20.0,), curlR=(22.0,), finL=(0.35,), finR=(0.3,),
                                    sail=(0.6, 0.55, 0.45, 0.35), jaw=(6.0, 0.0, 0.0)))
    c.key(26, ease='smooth', **body(r, (0.008, -0.04, -0.02), 8.0, 0.0, 1.0, 0.0, -3.0, hangL=r['hangL'] + [0.01, 0.01, -0.03],
                                    hangR=r['hangR'] + [0.0, 0.01, -0.02], sail=(0.3, 0.35, 0.4, 0.42)))
    c.key(n, ease='smooth', **r)
    plan(c, mod, {'L': [(0, n, (0.0, 0.0))], 'R': [(0, 3, (0.0, 0.0)), (10, 20, (-0.03, -0.21)), (30, n, (0.0, 0.0))]}, lift=0.08,
         raised={'L': lambda f: -9.0 * bump(f / 11.0)})
    c.layer(alive(n, depth=0.4, breaths=1, sail=0.03, fan=0.04))
    c.layer(Dress(mod, sk, c, home=10))
    return c


def _feet(mod, b, back, up, knees=0.0, share=0.0):
    """Both feet with their heels `up` off the balls, dragged `back` metres, the shanks laid down by `share` (a body on its knees)."""
    out = {}
    for s in 'LR':
        foot = tiptoe(mod, b, s, up)
        foot['foot' + s] = foot['foot' + s] + [0.0, 0.0, -back]
        out.update(foot)
        out['shank' + s] = np.array([knees, share])
    return out


def _limp(mod, sk, keys, **wrists):
    """`keys` with each wrist (`L`, `R`) hung at a place of the world: a hand let fall trails its knuckles there."""
    out = dict(keys)
    for s, place in wrists.items():
        out = bring(mod, sk, out, s, 'wrist' + s, place)
    return out


def _spent(mod, sk, r, feet):
    """How it lies: along its breast and a little on its left shoulder, its cheek on the ground, the right arm bent out before it where it
    bore it, the left lying back along its flank with the palm turned up, its knees slid out from under it."""
    b = mod.base(sk)
    out = body(r, (0.02, -0.52, 0.40), 46.0, 5.0, -9.0, 26.0, -50.0, share=(0.88, 0.08, 0.04), finL=(0.5,), finR=(0.5,), sail=(0.7, 0.8, 0.9, 0.9),
               jaw=(18.0, 0.0, 0.0), curlL=(26.0,), curlR=(2.0,),
               thumbL=(8.0,), thumbR=(-20.0,), kneeL=(1.0, 0.25, 0.75), kneeR=(-0.75, 0.2, 0.9), **feet)
    out = lain(mod, sk, out)
    x, _, z = point(mod, sk, out, 'shoulderR')
    out = reach(mod, sk, dict(out, elbowR=np.array([-1.0, 0.3, -0.35])), 'R', 'palmR', (x + 0.02, 0.045, z + 0.52), palm=(0.0, -1.0, 0.0),
                fingers=(0.35, 0.0, 1.0))
    x, _, z = point(mod, sk, out, 'shoulderL')
    return reach(mod, sk, dict(out, elbowL=np.array([1.0, 0.35, 0.1])), 'L', 'wristL', (x + 0.30, 0.075, z - 0.56), palm=(-0.35, 1.0, 0.0),
                 fingers=(0.25, 0.0, -1.0))


def death(sk, mod):
    n = MOVES['death']['frames']
    b = mod.base(sk)
    c = Clip('death', n, base=b)
    r = dict(rest(b), kneeL=np.array([0.16, 0.1, 1.0]), kneeR=np.array([-0.16, 0.1, 1.0]))
    c.key(0, **r)
    c.key(5, ease='out', **body(r, (0.0, 0.0, -0.05), -20.0, 7.0, 3.0, -9.0, -21.0, hangL=(0.58, -0.50, 0.18), hangR=(-0.57, -0.42, 0.24),
                                curlL=(-10.0,), curlR=(-10.0,), spreadL=(10.0,), spreadR=(10.0,),
                                finL=(1.15,), finR=(1.15,), sail=(0.0,) * 4, jaw=(24.0, 0.0, 0.0), morph_breath=(0.8,), wristL=(-18.0, 0.0, 0.0),
                                wristR=(-18.0, 0.0, 0.0), **_feet(mod, b, 0.0, 4.0)))
    c.key(14, ease='smooth', **body(r, (0.012, -0.10, -0.02), -2.0, 5.0, -3.0, 6.0, 9.0, hangL=(0.33, -0.70, 0.15), hangR=(-0.35, -0.66, 0.18),
                                    curlL=(8.0,), curlR=(8.0,), finL=(0.75,), finR=(0.75,),
                                    sail=(0.35, 0.2, 0.1, 0.1), jaw=(13.0, 0.0, 0.0), morph_breath=(0.3,), **_feet(mod, b, 0.0, 9.0)))
    sink = body(r, (0.02, -0.27, 0.10), 6.0, 2.0, -5.0, 8.0, 14.0, curlL=(16.0,), curlR=(16.0,), finL=(0.55,), finR=(0.55,),
                sail=(0.6, 0.45, 0.3, 0.25), jaw=(9.0, 0.0, 0.0), **_feet(mod, b, 0.08, 34.0, -70.0, 0.55))
    c.key(22, ease='smooth', **_limp(mod, sk, sink, L=(0.68, 0.37, 0.12), R=(-0.70, 0.36, 0.14)))
    kneel = _feet(mod, b, 0.20, 58.0, -112.0, 1.0)
    struck = body(r, (0.02, -0.41, 0.20), 14.0, 0.0, -4.0, 6.0, 17.0, curlL=(24.0,), curlR=(22.0,), finL=(0.75,), finR=(0.8,),
                  sail=(0.9, 0.75, 0.6, 0.45), jaw=(14.0, 0.0, 0.0), **kneel)
    c.key(29, ease='in', **_limp(mod, sk, struck, L=(0.68, 0.32, 0.26), R=(-0.69, 0.33, 0.24)))  # the knees take the ground: it jars all the way up
    sway = body(r, (0.0, -0.44, 0.15), 6.0, -4.0, 5.0, 3.0, 8.0, curlL=(16.0,), curlR=(4.0,), finL=(0.5,), finR=(0.6,), sail=(0.55, 0.6, 0.6, 0.55),
                jaw=(8.0, 0.0, 0.0), morph_breath=(0.55,), **kneel)
    c.key(37, ease='smooth', **_limp(mod, sk, sway, L=(0.70, 0.34, 0.20), R=(-0.52, 0.38, 0.60)))
    prop = body(r, (-0.03, -0.43, 0.20), 30.0, -10.0, 8.0, 6.0, 0.0, curlL=(18.0,), curlR=(-6.0,), spreadR=(7.0,), thumbR=(-8.0,), finL=(0.4,),
                finR=(0.6,), sail=(0.6, 0.6, 0.65, 0.65), jaw=(10.0, 0.0, 0.0),
                elbowR=(-0.95, 0.2, -0.2), **kneel)
    prop = reach(mod, sk, prop, 'R', 'palmR', (-0.40, 0.052, 0.86), palm=(0.0, -1.0, 0.05), fingers=(0.0, 0.0, 1.0))
    c.key(44, ease='smooth', **_limp(mod, sk, prop, L=(0.67, 0.33, 0.32)))
    c.key(50, ease='smooth', **_limp(mod, sk, dict(prop, hips=(-0.03, -0.45, 0.22), chest=np.asarray(prop['chest']) + [5.0, 0.0, 3.0],
                                                   head=np.asarray(prop['head']) + [8.0, 0.0, 5.0]), L=(0.66, 0.33, 0.34)))
    slid = _feet(mod, b, 0.24, 72.0, -104.0, 1.0)
    flat = _spent(mod, sk, r, slid)
    going = body(r, (0.0, -0.46, 0.31), 40.0, -3.0, 2.0, 12.0, -30.0, finL=(0.8,), finR=(0.7,), sail=(0.3, 0.4, 0.5, 0.6), jaw=(17.0, 0.0, 0.0),
                 curlL=(14.0,), curlR=(8.0,), kneeL=(0.6, 0.15, 1.0), kneeR=(-0.5, 0.15, 1.0),
                 **_feet(mod, b, 0.21, 64.0, -108.0, 1.0))
    going = reach(mod, sk, dict(going, elbowR=np.array([-1.0, 0.45, -0.3])), 'R', 'palmR', (-0.42, 0.06, 0.96), palm=(0.0, -1.0, 0.0),
                  fingers=(0.2, 0.0, 1.0))
    c.key(56, ease='in', **_limp(mod, sk, going, L=(0.73, 0.33, 0.08)))
    c.key(61, ease='in', **flat)
    c.key(65, ease='out', **dict(flat, hips=flat['hips'] + [0.0, 0.020, 0.010], hips_rot=flat['hips_rot'] + [-2.0, 0.0, 1.5],
                                 head=flat['head'] + [-6.0, 2.0, 0.0], finL=(0.85,), finR=(0.8,), sail=(0.35, 0.45, 0.6, 0.7)))
    c.key(70, ease='in', **dict(flat, morph_breath=(0.35,), sail=(0.7, 0.75, 0.8, 0.85), finL=(0.35,), finR=(0.35,)))
    c.key(n, ease='smooth', **dict(flat, finL=(0.08,), finR=(0.05,), sail=(1.0,) * 4, jaw=(12.0, 0.0, 0.0), morph_breath=(0.0,),
                                   crest1=(0.0, 4.0, 9.0), crest2=(0.0, 0.0, 13.0), crest3=(0.0, 0.0, 14.0),
                                   crest4=(0.0, 0.0, 10.0), curlL=(31.0,), curlR=(8.0,)))
    wrist = point(mod, sk, prop, 'wristR')

    def lay(f, ch):
        k = smooth((f - 42.5) / 1.5) * smooth((55.0 - f) / 4.0)  # the hand it bears itself on
        if k > 0.0:
            ch['pinR'] = np.array([*wrist, k])
            ch.add('chest', (0.7 * k * sin(1.3 * f), 0.0, 1.0 * k * sin(0.9 * f)))
        jar = bump((f - 29.0) / 7.0)
        ch.add('head', (7.0 * jar, 0.0, 0.0))
    c.layer(lay)
    c.layer(Dress(mod, sk, c, ends='falls'))
    return c


def clips(sk, mod):
    return [stagger(sk, mod), death(sk, mod)]
