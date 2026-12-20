"""
The Whisperer's second body: its stagger, its fall, and its unfolding out of the gown (docs/creature_models/whisperer.md, "Rework 3";
docs/PHASE_CHANGES.md), on the game's frames for them.

Reeling, it is knocked back through the air, the wings thrown open and up, the limbs flung wide and the ropes shaking, the ellipsoid
lolling; it drops a hand's breadth and its wings catch it. Dying, the buzz stops: it is beaten back and sags in the air, its limbs
slack, then its wings beat once, twice, hard, and it goes straight up on them, the limbs and the abdomen trailing (the game lifts and
fades it from there: data/bossDeathsWaking.ts).

The unfolding is the second half of his change of phase (whisperer_change.py has the beats; the first body's `phase` is the other
half, played in the same frames in the chair): the game's move `whisperer_unfold`, begun on the frame of the change in the first
body's place. It begins as nothing, every bone swollen from nought (`scale_<bone>`) and folded small under the gown where the man's
trunk was; the thorax swells there unseen; the ellipsoid is pushed up through the hood as the face goes; the great nipper-limbs
burst out at the gown's sides, crack straight and hang, then each lesser pair; the wings are drawn up wet from behind its back and
snap open over the chair; it lifts out of the gown, the abdomen uncurling after it, and comes forward off the chair to hang
before it and buzz. Pale blood where each part comes through (`gore_<bone>`), and the sounds of it (`snd_`: data/creatureFoley.ts).
"""

from __future__ import annotations

from math import pi, sin, tau

import numpy as np

from keykit import Clip

import whisperer_change as beats
from whisperer_eldritch_kit import FEELERS, GAME, PAIRS, SIDES, TAIL, base, beat, carried, hang, limb, pose, quiver, tail, wings


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = base(sk, mod)
    c = Clip('stagger', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    flung = hang(more={g: dict(thigh=(-18, -6, 24), shank=(-12, 0, 6), claw=(-18, 0, 6), nip=(0, 0, -30)) for g in PAIRS})
    back = pose(b, hips=(0.0, 0.05, -0.16), hips_rot=(-16, 5, -5), head=(-14, 8, 6), **tail((-16, 0, 0), (-18, 0, 0), (-14, 0, 0), (-10, 0, 0)),
                **wings(lift=30, sweep=16, fold=-8), **flung)
    c.key(5, ease='out', **back)
    c.key(12, ease='smooth', **pose(b, {**back, 'hips': (0.0, -0.06, -0.2), 'hips_rot': (-12, 7, -6), 'head': (-8, 12, 6)}, wings(lift=18, sweep=10, fold=4)))
    caught = pose(b, hips=(0.0, -0.14, -0.1), hips_rot=(6, 0, 0), head=(6, -5, -3), **wings(lift=-22, sweep=-4, fold=2))  # the wings beaten down under it
    c.key(20, ease='in', **caught)
    c.key(27, ease='smooth', **pose(b, hips=(0.0, 0.03, -0.03), hips_rot=(2, 0, 0), head=(3, 4, 2), **wings(lift=10, fold=6)))
    c.key(f, ease='smooth', **rest)

    def shake(fr, ch):
        k = max(0.0, 1.0 - abs(fr - 9) / 9.0)  # (still at its first frame: every clip begins as the stagger does)
        quiver(ch, fr / 20.0, 20.0 * k, seed=0.6, cycles=2)
    return c.layer(shake)


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    b = base(sk, mod)
    c = Clip('death', f, base=b)
    rest = carried(b)
    c.key(0, **rest)
    struck = pose(b, hips=(0.0, 0.0, -0.18), hips_rot=(-18, 6, -6), head=(-18, 10, 8), **tail((-18, 0, 0), (-20, 0, 0), (-16, 0, 0), (-12, 0, 0)),
                  **wings(lift=34, sweep=18, fold=-10), **hang(more={g: dict(thigh=(-20, -6, 26), shank=(-10, 0, 8), claw=(-16, 0, 6), nip=(0, 0, -34)) for g in PAIRS}))
    c.key(8, ease='out', **struck)  # beaten back, everything flung open
    slack = hang(more={g: dict(thigh=(8, 6, -16), shank=(4, 0, -6), claw=(10, 0, -4), nip=(0, 0, -4)) for g in PAIRS})
    sagged = pose(b, hips=(0.0, -0.32, -0.1), hips_rot=(14, -4, 5), head=(26, -10, 8), **tail((4, 0, 4), (8, 0, 4), (10, 0, 0), (10, 0, 0)),
                  **wings(lift=24, sweep=-6, fold=26, right=(16, -10, 34, 0, 0)), **slack)
    c.key(26, ease='in', **sagged)  # the buzz stops: it sags in the air, its limbs slack, the wings half shut over it
    c.key(34, ease='smooth', **pose(b, {**sagged, 'hips': (0.0, -0.4, -0.1), 'head': (30, -8, 8)}))
    up = pose(b, hips=(0.0, 0.2, 0.0), hips_rot=(-8, 0, 0), head=(-14, 0, 0), **tail((6, 0, 0), (8, 0, 0), (8, 0, 0), (6, 0, 0)), **slack)
    c.key(46, ease='in', **pose(b, {**up, 'hips': (0.0, -0.1, -0.04)}))  # the first hard beat lifts it
    c.key(f, ease='smooth', **up)  # and it goes up on its wings, everything trailing

    def beating(fr, ch):
        if fr > 34:
            k = min(1.0, (fr - 34) / 8.0)
            beat(ch, tau * (fr - 34) / 22.0 + 0.5 * pi, depth=1.5 * k, give=0.6 * k)
        if fr < 30:
            quiver(ch, fr / 16.0, 16.0 * max(0.0, 1.0 - fr / 30.0) * min(1.0, fr / 3.0), seed=1.7, cycles=2)
    return c.layer(beating)


NOUGHT = 0.02  # a bone swollen from this is not seen
FOLDED = dict(  # under the gown: the limbs drawn in against the thorax, the abdomen curled up before it, the wings shut down its back
    **{k: v for g in PAIRS for s in SIDES for k, v in limb(g, s, thigh=(24, -34, -52), shank=(0, 0, -74), claw=(-30, 0, -34), nip=(0, 0, 0)).items()},
    **tail((-50, 0, 0), (-52, 0, 0), (-46, 0, 0), (-30, 0, 0)),
    **wings(lift=-96, sweep=-34, fold=96),
    head=(24, 0, 0), hips_rot=(4, 0, 0),
)


def _scales(names, v):
    return {'scale_' + n: (v,) for n in names}


def _grown(mod, names, g):
    """The bones `names` `g` of the way out of nothing: swollen from nought and drawn out of the joint before each."""
    return {**_scales(names, NOUGHT + (1.0 - NOUGHT) * g), **{'draw_' + n: (min(1.0, g),) for n in names if n in mod.DRAWN}}


def unfold(sk, mod):
    f = GAME['moves']['whisperer_unfold']['frames']
    assert f == beats.FRAMES, 'the move and the beats are of one length'
    b = base(sk, mod)
    c = Clip('whisperer_unfold', f, base=b)
    rest = carried(b)
    seat = np.asarray(beats.SEAT, float)
    limbs_of = {g: [f'{bone}{g}{s}{k}' for s in SIDES for bone, k in (('leg', '1'), ('leg', '2'), ('leg', '3'), ('nip', ''))] for g in PAIRS}
    wing_bones = [n for n in mod.WINGS]
    every = ['thorax', 'head', *FEELERS, *TAIL, *wing_bones, *[n for g in PAIRS for n in limbs_of[g]]]
    t0, (h0, h1), (w0, w1), (r0, r1) = beats.TEAR, beats.HEAD, beats.WINGS, beats.RISE

    sunk = seat + [0.0, -0.1, -0.06]
    # nothing yet: carried as every clip begins, swollen from nought, in the chair
    c.key(0, **{**rest, 'hips': sunk}, **_grown(mod, every, 0.0), morph_stowed=[1.0])
    folded = pose(b, **FOLDED, hips=sunk)  # (sunk in the man's trunk, behind his throat: nothing of it shows before the tear)
    c.key(8, ease='smooth', **folded)  # folded small where the man's trunk was (still unseen)
    c.key(t0 - 2, ease='linear', **folded)
    # the thorax swells under the gown; the ellipsoid comes up through the hood as it splits
    c.key(8, ease='linear', **_grown(mod, ['thorax', 'head', *FEELERS], 0.0))
    c.key(t0 - 4, ease='smooth', **_grown(mod, ['thorax'], 0.45), **_grown(mod, ['head', *FEELERS], 0.2))  # (still inside the man's trunk and head)
    c.key(t0 + 1, ease='in', **_grown(mod, ['thorax'], 0.6), **_grown(mod, ['head', *FEELERS], 0.3))
    c.key(h0 + 2, ease='in', **_grown(mod, ['thorax'], 0.75), **_grown(mod, ['head', *FEELERS], 0.55))
    c.key(h1, ease='snap', **_grown(mod, ['thorax'], 0.95), **_grown(mod, ['head', *FEELERS], 1.1))
    c.key(h1 + 10, ease='smooth', **_grown(mod, ['thorax', 'head', *FEELERS], 1.0))
    out = seat + [0.0, 0.14, 0.04]
    c.key(h1, ease='snap', hips=out, hips_rot=(-8, 0, 0), head=(-20, 6, 0))  # thrown back as it comes through
    c.key(h1 + 12, ease='smooth', hips=out, hips_rot=(6, 0, 0), head=(14, -10, 4))  # and round, tasting the air
    c.key(beats.LIMBS[0] + 8, ease='smooth', hips=out + [0.0, 0.04, 0.0], hips_rot=(0, 5, -3), head=(4, 12, -4))
    c.key(beats.LIMBS[2] + 6, ease='smooth', hips=out + [0.0, 0.08, 0.02], hips_rot=(2, -5, 3), head=(6, -8, 4))
    # each pair of limbs: out of nought, burst wide and cracked straight, then let hang
    down = beats.LIMBS[-1] + 14
    for k, g in enumerate(PAIRS):
        at = beats.LIMBS[k]
        names = limbs_of[g]
        wide = {n: v for s in SIDES for n, v in limb(g, s, thigh=(-14 + 8 * k, -10 + 12 * k, 30 - 4 * k), shank=(-8, 0, 16), claw=(-20, 0, 12), nip=(0, 0, -36)).items()}
        hung = {n: rest[n] for n in names}
        c.key(at - 2, ease='linear', **_grown(mod, names, 0.0), **{n: folded[n] for n in names})
        c.key(at + 5, ease='snap', **_grown(mod, names, 1.12))
        c.key(at + 12, ease='smooth', **_grown(mod, names, 1.0))
        c.key(at + 9, ease='snap', **wide)
        c.key(down, ease='smooth', **wide)  # held splayed till the last pair is out, then let down together (a pair let down alone passes through the next)
        c.key(down + 12, ease='smooth', **{n: tuple(0.6 * np.asarray(hung[n]) + 0.4 * np.asarray(wide[n])) for n in names})
        c.key(down + 30, ease='smooth', **hung)
    # the wings: drawn up shut from behind its back, then snapped open
    c.key(w0 - 2, ease='linear', **_grown(mod, wing_bones, 0.0), **{n: folded[n] for n in wing_bones}, morph_stowed=[1.0])
    c.key(w0 + 8, ease='out', **_grown(mod, wing_bones, 1.0), **wings(lift=30, sweep=-20, fold=88), morph_stowed=[0.8])
    c.key(w1 - 8, ease='smooth', **wings(lift=46, sweep=-8, fold=70), morph_stowed=[0.45])
    c.key(w1, ease='snap', **wings(lift=22, sweep=6, fold=-10), morph_stowed=[0.0])  # open
    c.key(w1 + 6, ease='smooth', **wings(lift=8, sweep=0, fold=2))
    # the abdomen comes last, uncurling out of the gown as it lifts off the chair and comes forward
    c.key(w0, ease='linear', **_grown(mod, TAIL, 0.0), **{n: folded[n] for n in TAIL})
    c.key(w1, ease='smooth', **_grown(mod, TAIL, 0.8))
    c.key(r0 + 10, ease='smooth', **_grown(mod, TAIL, 1.0))
    # (it rears up out of the seat before its wings open: their roots clear the chair's back and its wings' top, whisperer_change.STOOD)
    stood = seat + np.asarray(beats.STOOD, float)
    c.key(w0 + 16, ease='smooth', hips=stood, hips_rot=(-10, 0, 0), head=(10, 6, 0))
    c.key(r0, ease='smooth', **{n: folded[n] for n in TAIL}, hips=stood + [0.0, 0.05, 0.02], hips_rot=(-6, 0, 0), head=(-8, 0, 0))
    c.key((r0 + r1) // 2, ease='smooth', **tail((-24, 0, 0), (-30, 0, 0), (-30, 0, 0), (-22, 0, 0)))
    c.key(r1, ease='smooth', hips=(0.0, 0.06, 0.0), hips_rot=(8, 0, 0), head=(-4, 0, 0), **tail(), **wings())
    c.key(beats.CRY, ease='smooth', hips=(0.0, 0.03, 0.0), hips_rot=(-6, 0, 0), head=(-12, 0, 0), **wings(lift=16, fold=-8))  # reared a little: it buzzes
    c.key(f - 8, ease='smooth', hips=(0.0, 0.0, 0.0), hips_rot=(-3, 0, 0), head=(-6, 0, 0), **wings(lift=8, fold=-4))
    c.key(f, ease='smooth', **rest)

    def life(fr, ch):
        if t0 - 6 <= fr <= w1:  # what comes through shudders with the effort of it
            k = min(1.0, (fr - t0 + 6) / 6.0) * min(1.0, (w1 - fr) / 10.0 + 0.2)
            ch.add('hips_rot', (1.6 * k * sin(fr * 2.3), 1.2 * k * sin(fr * 1.7 + 1.0), 1.4 * k * sin(fr * 2.9 + 0.4)))
            ch.add('head', (2.2 * k * sin(fr * 2.7 + 0.8), 2.6 * k * sin(fr * 3.1), 1.6 * k * sin(fr * 1.9 + 2.0)))
        if fr > h0:
            quiver(ch, fr / 30.0, 16.0 * min(1.0, (fr - h0) / 8.0) * (0.4 + 0.6 * max(0.0, 1.0 - (fr - h0) / 90.0)) * min(1.0, (f - fr) / 20.0), seed=1.3, cycles=3)
        if w1 < fr < f - 2:  # the wings beat as it lifts and comes forward, and settle
            k = min(1.0, (fr - w1) / 8.0) * min(1.0, (f - 2 - fr) / 20.0)
            beat(ch, tau * (fr - w1) / 34.0 + 0.5 * pi, depth=1.25 * k, give=0.7 * k)
        if r0 <= fr <= r1:  # the game carries it forward at one pace through the rise: eased here, so it gathers way and slows
            u = (fr - r0) / (r1 - r0)
            dist = GAME['moves']['whisperer_unfold']['motion']['distance']
            ch.add('hips', (0.0, 0.0, dist * (u * u * (3 - 2 * u) - u)))
        if CRY_SPAN[0] <= fr <= CRY_SPAN[1]:
            k = sin(pi * (fr - CRY_SPAN[0]) / (CRY_SPAN[1] - CRY_SPAN[0]))
            ch.add('head', (1.5 * k * sin(fr * 2.1), 2.0 * k * sin(fr * 2.9), 2.0 * k * sin(fr * 2.5)))  # the ellipsoid trembling as it buzzes
    c.layer(life)
    gore = {'head': h0 + 2, 'thorax': t0, 'legAL1': beats.LIMBS[0] + 2, 'legAR1': beats.LIMBS[0] + 4, 'legBL1': beats.LIMBS[1] + 2, 'legBR1': beats.LIMBS[1] + 3,
            'legCL1': beats.LIMBS[2] + 2, 'legCR1': beats.LIMBS[2] + 3, 'wingArmL': w0 + 6, 'wingArmR': w0 + 8, 'abd2': r0 + 8, 'abd4': r0 + 22}
    c.mark(cry=beats.CRY, snd_strain=beats.STRAIN, snd_tear=t0, snd_limbs=beats.LIMBS[0], snd_wings=w1 - 3, snd_beat=w1, snd_buzz=beats.CRY,
           **{'gore_' + bone: at for bone, at in gore.items()})
    return c


CRY_SPAN = (beats.CRY - 6, beats.FRAMES - 4)
