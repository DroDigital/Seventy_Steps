"""
Father Dagon's stagger, his fall, his coming and his phase's change (docs/CREATURE_MODELS.md §8), on the game's frames for them.
Reeling, the great trunk is rocked back on its heels and sags forward again (his stoop is laid over it: a stagger opens the head). His
fall is the game's tale of it (data/bossDeathsDeep.ts): "He bows his head once more and goes down beneath the reef": struck, his arms
come round before him as they went about the monolith, the head bows, and he goes down over his knees onto his hands and holds there
while the death's own treatment takes him under. His coming (`arrive`, bid by his scene: data/cutscenesBoss.ts) is the tale's rise:
"With only a slight churning to mark its rise to the surface, the thing slid into view above the dark waters": gathered and still,
the head down, as the picture brings him up out of the floor, and only then the head lifted. His phase's change (`phase`; docs/PHASE_CHANGES.md) is shown, not swapped:
his scales split along the flanks, he heaves up out of the flood to his height, the sail tears erect and the gills flare, and it ends on
the tale's one sentence: "about which it flung its gigantic scaly arms, the while it bowed its hideous head and gave vent to certain
measured sounds".
"""

from __future__ import annotations

import numpy as np

from biped_blow import held, place, reachable
from keykit import Clip

from father_dagon_clips import FEET, GAME, U, bowed, forth, legs

ZERO = dict(hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0))


WIDE = 0.56  # (his own lengths)


def about(sk, mod, keys, wide, high, ahead):
    """`keys` with both palms set `wide` of his middle, `high` up and `ahead` (his own lengths): the arms as about a great stone. Never
    nearer his middle than WIDE: each clawed hand is as long as a man is tall, and two so near would close through each other."""
    wide = max(wide, WIDE)
    keys = place(mod, sk, keys, 'L', 'palmL', [wide * U, high * U, ahead * U])
    return place(mod, sk, keys, 'R', 'palmR', [-wide * U, high * U, ahead * U])


def stagger(sk, mod):
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk)
    hl, hr = b['hangL'], b['hangR']
    c = Clip('stagger', f, base=b)
    rest = dict(ZERO, hangL=hl, hangR=hr, curlL=b['curlL'], curlR=b['curlR'], wristL=b['wristL'], wristR=b['wristR'])
    c.key(0, **rest)
    c.key(7, ease='out', hips=(0.0, 0.008 * U, -0.05 * U), hips_rot=(-6, 3, 2), spine=(-4, 0, 0), chest=(-9, 4, -3), neck=(-4, 0, 0), head=(-13, 5, -4), jaw=(14, 0, 0),
          hangL=hl + np.array([0.06, 0.18, 0.1]) * U, hangR=hr + np.array([-0.07, 0.2, 0.09]) * U, curlL=(8,), curlR=(8,), wristL=(-20, 0, 0), wristR=(-20, 0, 0))
    c.key(15, ease='smooth', hips=(0.0, 0.0, -0.06 * U), hips_rot=(-4, 4, 2), spine=(-3, 0, 0), chest=(-6, 5, -3), neck=(-2, 2, 0), head=(-8, 6, -4), jaw=(10, 0, 0),
          hangL=hl + np.array([0.04, 0.13, 0.08]) * U, hangR=hr + np.array([-0.06, 0.15, 0.08]) * U, curlL=(14,), curlR=(14,), wristL=(-14, 0, 0), wristR=(-14, 0, 0))
    c.key(25, ease='smooth', hips=(0.0, -0.03 * U, 0.02 * U), hips_rot=(4, -2, 0), spine=(3, 0, 0), chest=(6, -3, 0), neck=(3, -2, 0), head=(8, -4, 2), jaw=(8, 0, 0),
          hangL=hl + np.array([0.01, 0.03, 0.05]) * U, hangR=hr + np.array([-0.01, 0.03, 0.05]) * U, curlL=(22,), curlR=(22,), wristL=(0, 0, 0), wristR=(0, 0, 0))
    c.key(f, ease='smooth', **rest)
    for a in FEET:
        c.plant(a, 0, f)
    return c


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    b = mod.base(sk, hang=False)
    c = Clip('death', f, base=b)
    rest = dict(held(b))
    c.key(0, **rest, **legs(b))
    c.key(8, ease='out', **dict(rest, hips=(0.0, 0.0, -0.03 * U), chest=(-6, 0, 0), head=(-10, 4, 0), jaw=(14, 0, 0)))
    round_ = dict(rest, hips=(0.0, -0.04 * U, 0.0), chest=(6, 0, 0), neck=(6, 0, 0), head=(10, 0, 0), jaw=(8, 0, 0), wristL=(0, 0, -20), wristR=(0, 0, 20),
                  elbowL=(0.9, -0.2, 0.2), elbowR=(-0.9, -0.2, 0.2), curlL=(10,), curlR=(10,))
    c.key(30, ease='smooth', **about(sk, mod, round_, 0.34, 0.86, 0.6))  # the arms round before him once more
    c.key(54, ease='smooth', **bowed(sk, mod, b, low=0.5))  # and the head bowed: down onto his hands
    c.key(f, ease='smooth', **dict(bowed(sk, mod, b, low=1.0), jaw=(3, 0, 0)))  # he holds so, and the sea takes him
    for a in FEET:
        c.plant(a, 0, f)
    return c.layer(reachable(mod, sk))


def arrive(sk, mod):
    """Laid over what he plays as his scene bids (render/models/modelPlayer.ts `act`)."""
    b = mod.base(sk, hang=False)
    c = Clip('arrive', 150, base=b)
    rest = dict(held(b), kneeL=b['kneeL'], kneeR=b['kneeR'])
    c.key(0, **rest)
    low = dict(forth(sk, mod, b), neck=(12, 0, 0), head=(22, 0, 0), jaw=(3, 0, 0), curlL=(30,), curlR=(30,))  # half down, the hands before his knees
    c.key(8, ease='out', **low)  # gathered, still, the head down: so he slides up
    c.key(74, ease='smooth', **dict(low, head=(20, 0, 0)))
    c.key(118, ease='smooth', **dict(rest, hips=(0.0, -0.02 * U, 0.0), neck=(-2, 0, 0), head=(-8, 0, 0), jaw=(10, 0, 0)))  # and then looks up
    c.key(150, ease='smooth', **rest)
    return c.layer(reachable(mod, sk))


SPLIT, RISE, SAIL, GILLS, CALLS = 26, (34, 60), (42, 54, 68, 80), (58, 66, 84), (92, 108, 124)  # his change's beats (frames)


def _shudder(f, ch):
    """The strain: a shudder through the trunk and the head, rising to the frame his hide splits and dying away after it."""
    size = 3.2 * (min(1.0, f / SPLIT) ** 2 if f <= SPLIT else max(0.0, 1.0 - (f - SPLIT) / 20.0) ** 2)
    ch.add('spine', (0.3 * size * np.sin(f * 2.9), 0.0, 0.25 * size * np.sin(f * 3.7 + 1.0)))
    ch.add('chest', (0.5 * size * np.sin(f * 3.3 + 0.7), 0.3 * size * np.sin(f * 2.3), 0.0))
    ch.add('head', (0.6 * size * np.sin(f * 4.1 + 2.0), 0.5 * size * np.sin(f * 3.1 + 0.4), 0.4 * size * np.sin(f * 2.7)))
    ch.add('jaw', (0.8 * size * (0.5 + 0.5 * np.sin(f * 3.9)), 0.0, 0.0))


def phase(sk, mod):
    """Laid over what he plays as his second phase begins (`act`); docs/PHASE_CHANGES.md. The tale has him rise ("with only a slight
    churning to mark its rise to the surface, the thing slid into view above the dark waters") and gives the one act this ends on
    ("about which it flung its gigantic scaly arms, the while it bowed its hideous head and gave vent to certain measured sounds"). At
    half, what he has kept folded under the flood comes out of him: he hunches over his own swelling trunk, the claws drawn in, and
    shudders; the scales split along his flanks and the ichor comes (he is thrown back by it, the jaw wide); he sags, then heaves himself
    up to his whole height out of the flood, the arms flung wide; as he rises the sail tears erect down his back from the nape to the
    tail (`risen`, then `furled`), standing past its height before it settles; the gill covers rip open and flare (`gills`); the tail
    comes up off the water; then the arms come round as about the monolith, the head bows, and he gives the three measured sounds, the
    throat filling before each. Each change is on its own eased beat, overlapping the next; its sounds and ichor are marked where the
    motion makes them (`snd_*`, `gore_*`: data/creatureFoley.ts)."""
    b0, b1 = mod.base(sk, hang=False, stage=0), mod.base(sk, hang=False, stage=1)
    n = 150
    c = Clip('phase', n, base=b0)
    rest = dict(held(b0))
    h0 = {s: np.asarray(b0['hand' + s], float) for s in 'LR'}
    c.key(0, **rest)
    mod.STAGE[0] = 0
    hunch = dict(rest, hips=(0.0, -0.05 * U, 0.02 * U), hips_rot=(7, 0, 0), spine=(6, 0, 0), chest=(9, 0, 0), neck=(6, 0, 0), head=(10, 0, 0), jaw=(2, 0, 0),
                 handL=h0['L'] + [-0.05 * U, 0.14 * U, 0.17 * U], handR=h0['R'] + [0.05 * U, 0.14 * U, 0.17 * U], curlL=(46,), curlR=(46,), thumbL=(24,), thumbR=(24,),
                 elbowL=(0.9, 0.0, -0.6), elbowR=(-0.9, 0.0, -0.6), clavL=(0, 0, 5), clavR=(0, 0, -5))
    c.key(14, ease='smooth', **hunch)  # hunched over his own swelling trunk, the claws drawn in
    c.key(SPLIT - 2, ease='smooth', **dict(hunch, hips=(0.0, -0.065 * U, 0.02 * U), chest=(12, 0, 0), head=(13, 0, 0), jaw=(6, 0, 0), curlL=(60,), curlR=(60,)))
    thrown = dict(rest, hips=(0.0, -0.03 * U, -0.02 * U), hips_rot=(-2, 0, 0), spine=(-3, 0, 0), chest=(-8, 0, 0), neck=(-4, 0, 0), head=(-14, 3, 0), jaw=(26, 0, 0),
                  handL=h0['L'] + [0.16 * U, 0.1 * U, -0.02 * U], handR=h0['R'] + [-0.16 * U, 0.1 * U, -0.02 * U], curlL=(0,), curlR=(0,), thumbL=(0,), thumbR=(0,))
    c.key(SPLIT + 3, ease='out', **thrown)  # the scales split along his flanks: thrown back by it, the claws flung open
    sag = dict(rest, hips=(0.0, -0.1 * U, 0.03 * U), hips_rot=(10, 0, 0), spine=(7, 0, 0), chest=(11, 0, 0), neck=(6, 0, 0), head=(12, -3, 0), jaw=(10, 0, 0),
               handL=h0['L'] + [0.04 * U, 0.0, 0.08 * U], handR=h0['R'] + [-0.04 * U, 0.0, 0.08 * U], curlL=(20,), curlR=(20,))
    c.key(RISE[0] + 2, ease='smooth', **sag)  # he sags over it, gathered
    mod.STAGE[0] = 1  # (what follows is carried as his second phase)
    up = dict(rest, hips=(0.0, 0.05 * U, -0.03 * U), hips_rot=(-5, 0, 0), spine=(-4, 0, 0), chest=(-9, 0, 0), neck=(-2, 0, 0), head=(-10, 0, 0), jaw=(22, 0, 0),
              curlL=(2,), curlR=(2,), thumbL=(0,), thumbR=(0,), wristL=(-10, 0, 0), wristR=(-10, 0, 0), elbowL=(0.6, -0.6, -0.5), elbowR=(-0.6, -0.6, -0.5))
    c.key(RISE[1], ease='smooth', **about(sk, mod, up, 0.92, 1.2, 0.12))  # heaved up to his whole height out of the flood, the arms flung wide
    c.key(RISE[1] + 8, ease='smooth', **about(sk, mod, dict(up, hips=(0.0, 0.04 * U, -0.03 * U), chest=(-7, 0, 0), head=(-7, 0, 0), jaw=(16, 0, 0)), 0.94, 1.16, 0.1))
    round_ = dict(rest, hips=(0.0, -0.02 * U, 0.02 * U), hips_rot=(3, 0, 0), spine=(4, 0, 0), chest=(8, 0, 0), neck=(6, 0, 0), head=(8, 0, 0), jaw=(4, 0, 0),
                  curlL=(10,), curlR=(10,), wristL=(0, 0, -24), wristR=(0, 0, 24), elbowL=(0.9, -0.2, 0.2), elbowR=(-0.9, -0.2, 0.2))
    round_ = about(sk, mod, round_, 0.33, 0.9, 0.62)
    c.key(CALLS[0] - 12, ease='smooth', **round_)  # and round, as about the monolith
    bow = dict(round_, chest=(13, 0, 0), neck=(12, 0, 0), head=(20, 0, 0))
    c.key(CALLS[0] - 3, ease='smooth', **bow)  # the head bowed
    for at in CALLS:  # "certain measured sounds": three, evenly, the wide lips parting on each and the head lifted a little by it
        c.key(at + 2, ease='smooth', jaw=(18, 0, 0), head=(16, 0, 0))
        c.key(at + 10, ease='smooth', jaw=(4, 0, 0), head=(20, 0, 0))
    c.key(CALLS[2] + 12, ease='smooth', **bow)
    c.key(n, ease='smooth', **dict(held(b1), clavL=(0, 0, 0), clavR=(0, 0, 0)))
    mod.STAGE[0] = 0
    # the changes themselves, each on its own beat (a hold before a beat keyed 'linear')
    c.key(0, stage=(0.0,))
    c.key(RISE[0], ease='linear', stage=(0.0,))
    c.key(RISE[1], ease='smooth', stage=(1.0,))  # his carriage: from bowed forward to reared
    c.key(n, ease='linear', stage=(1.0,))
    c.key(0, morph_swell=(0.0,))
    c.key(SPLIT - 2, ease='in', morph_swell=(1.0,))  # the trunk swelling under the hide
    c.key(SPLIT + 2, ease='out', morph_swell=(1.25,))  # and it gives
    c.key(RISE[1] - 6, ease='smooth', morph_swell=(0.15,))
    for at in CALLS:  # the throat filled before each sound, and emptied by it
        c.key(at - 4, ease='smooth', morph_swell=(0.75,))
        c.key(at + 8, ease='smooth', morph_swell=(0.15,))
    c.key(n, ease='smooth', morph_swell=b1['morph_swell'])
    c.key(SAIL[0], ease='linear', morph_risen=(0.0,), morph_furled=(1.0,))
    c.key(SAIL[1], ease='out', morph_risen=(1.15,))  # the sail torn erect from the nape, past its height
    c.key(SAIL[1], ease='linear', morph_furled=(1.0,))
    c.key(SAIL[2], ease='smooth', morph_furled=(-0.3,), morph_risen=(0.0,))  # and on down his back to the tail
    c.key(SAIL[3], ease='smooth', morph_furled=b1['morph_furled'])
    c.key(n, ease='linear', morph_furled=b1['morph_furled'], morph_risen=(0.0,))
    c.key(GILLS[0], ease='linear', morph_gills=(0.0,))
    c.key(GILLS[1], ease='out', morph_gills=(1.1,))  # the gill covers ripped open
    c.key(GILLS[2], ease='smooth', morph_gills=(0.6,))
    for at in CALLS:
        c.key(at + 3, ease='smooth', morph_gills=(0.95,))
        c.key(at + 12, ease='smooth', morph_gills=(0.55,))
    c.key(n, ease='smooth', morph_gills=b1['morph_gills'])
    for name in mod.TAIL_BONES:  # the tail brought up off the water as he rises
        c.key(RISE[0], ease='linear', **{name: b0[name]})
        c.key(RISE[1] + 14, ease='smooth', **{name: b1[name]})
    c.layer(_shudder)
    c.mark(cry=SPLIT, swap=RISE[1] - 8, snd_split=[SPLIT - 2, SPLIT + 5], snd_gush=[SPLIT + 1, GILLS[0] + 4], snd_heave=RISE[0] + 2, snd_cascade=RISE[0] + 18, snd_spines=SAIL[0] + 2,
           snd_gills=GILLS[0] + 2, snd_call=list(CALLS), gore_chest=[SPLIT, SPLIT + 5, SPLIT + 11], gore_spine=[SPLIT + 2, SPLIT + 8], gore_head=[GILLS[0] + 4])
    return c.layer(reachable(mod, sk))


def made():
    return (stagger, death, arrive, phase)
