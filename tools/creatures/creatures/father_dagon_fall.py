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

from biped_blow import held, reachable
from keykit import Clip

import father_dagon_hands as hands
from father_dagon_clips import FEET, GAME, U, Feet, bowed, forth, legs

ZERO = dict(hips=(0, 0, 0), hips_rot=(0, 0, 0), spine=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), jaw=(0, 0, 0), clavL=(0, 0, 0), clavR=(0, 0, 0))
RIGHT = ('handR', 'wristR', 'curlR', 'thumbR', 'elbowR')
LEFT = ('handL', 'wristL', 'curlL', 'thumbL', 'elbowL')

WIDE = 0.56  # (his own lengths)


def about(sk, mod, keys, wide, high, ahead):
    """`keys` with both palms set `wide` of his middle, `high` up and `ahead` (his own lengths): the arms as about a great stone. Never
    nearer his middle than WIDE: each clawed hand is as long as a man is tall, and two so near would close through each other."""
    wide = max(wide, WIDE)
    return arms(sk, mod, keys, (wide, high, ahead), (-wide, high, ahead), hands.inward)


def arms(sk, mod, keys, left, right, face=hands.raised):
    """`keys` with each palm set where it is asked (to his left, up, ahead: his own lengths), the two not alike: an arm is never the
    other's mirror; and each hand faced as the act has it (`face`: father_dagon_hands, a hand raised to threaten unless said)."""
    keys = hands.faced(mod, sk, keys, 'L', **face('L'), anchor='palmL', target=np.asarray(left, float) * U)
    return hands.faced(mod, sk, keys, 'R', **face('R'), anchor='palmR', target=np.asarray(right, float) * U)


def stagger(sk, mod):
    """Struck off his balance: thrown back and round to his right, the right foot snatched back under him, the left arm flung up and
    out and the claws open, the head whipped back; then he sags forward over the other foot, catches himself, and is as he was."""
    f = GAME['moves']['stagger']['frames']
    b = mod.base(sk)
    hl, hr = np.asarray(b['hangL'], float), np.asarray(b['hangR'], float)
    c = Clip('stagger', f, base=b)
    feet = Feet(c, b)
    rest = dict(ZERO, hangL=hl, hangR=hr, curlL=b['curlL'], curlR=b['curlR'], thumbL=b['thumbL'], thumbR=b['thumbR'], wristL=b['wristL'], wristR=b['wristR'])
    c.key(0, **rest)
    flung = dict(hips=(-0.03 * U, 0.01 * U, -0.07 * U), hips_rot=(-7, -6, -3), spine=(-5, -4, -2), chest=(-10, -8, -4), neck=(-5, 3, 0), head=(-16, 8, -5), jaw=(20, 0, 0),
                 hangL=hl + np.array([0.14, 0.3, 0.12]) * U, hangR=hr + np.array([-0.05, 0.12, -0.06]) * U, curlL=(-4,), curlR=(0,), thumbL=(0,), thumbR=(0,), wristL=(-24, 0, 0),
                 wristR=(-10, 0, 0), clavL=(0, 0, 8), clavR=(0, 0, -3))
    flung = hands.faced(mod, sk, flung, 'L', palm=(0.2, -0.5, 0.85), fingers=(0.5, 0.2, 0.85))  # (the flung hand open to what struck him, as one wards a blow)
    c.key(6, ease='out', **flung)
    c.key(14, ease='smooth', hips=(-0.04 * U, -0.02 * U, -0.09 * U), hips_rot=(-3, -8, -3), spine=(-2, -4, -2), chest=(-4, -8, -3), neck=(0, 4, 0), head=(-6, 10, -4), jaw=(12, 0, 0),
          hangL=hl + np.array([0.1, 0.16, 0.1]) * U, hangR=hr + np.array([-0.06, 0.1, 0.0]) * U, curlL=(12,), curlR=(16,), thumbL=(6,), thumbR=(8,), wristL=(-14, 0, 0),
          wristR=(-12, 0, 0), clavL=(0, 0, 4), clavR=(0, 0, -2))
    c.key(24, ease='smooth', hips=(0.01 * U, -0.045 * U, 0.02 * U), hips_rot=(6, 3, 2), spine=(4, 2, 1), chest=(8, 4, 2), neck=(4, -2, 0), head=(9, -5, 3), jaw=(8, 0, 0),
          hangL=hl + np.array([0.01, 0.03, 0.06]) * U, hangR=hr + np.array([-0.02, 0.05, 0.07]) * U, curlL=(26,), curlR=(22,), thumbL=(12,), thumbR=(10,), wristL=(4, 0, 0),
          wristR=(0, 0, 0), clavL=(0, 0, 0), clavR=(0, 0, 0))
    c.key(f, ease='smooth', **rest)
    feet.step('R', 2, 9, to=(-0.03 * U, -0.2 * U), lift=0.05 * U)
    feet.step('R', 21, 32, lift=0.04 * U)
    return feet.planted()


def death(sk, mod):
    f = GAME['moves']['death']['frames']
    b = mod.base(sk, hang=False)
    c = Clip('death', f, base=b)
    rest = dict(held(b))
    c.key(0, **rest, **legs(b))
    struck = dict(rest, hips=(0.02 * U, 0.0, -0.04 * U), hips_rot=(-3, 4, 2), spine=(-3, 3, 0), chest=(-8, 7, 3), neck=(-4, -3, 0), head=(-14, -9, 4), jaw=(22, 0, 0), curlL=(0,), curlR=(0,),
                  handL=np.asarray(rest['handL']) + [0.08 * U, 0.1 * U, -0.04 * U], handR=np.asarray(rest['handR']) + [-0.16 * U, 0.24 * U, 0.0], clavR=(0, 0, -7))
    c.key(8, ease='out', **struck)  # the last blow: thrown back and round, the right arm flung out, the jaw wide
    round_ = dict(rest, hips=(-0.01 * U, -0.04 * U, 0.0), hips_rot=(2, -3, -1), chest=(6, -5, -2), neck=(6, 2, 0), head=(10, 4, -3), jaw=(8, 0, 0), wristL=(0, 0, -20), wristR=(0, 0, 20),
                  elbowL=(0.9, -0.2, 0.2), elbowR=(-0.9, -0.2, 0.2), curlL=(10,), curlR=(14,))
    round_ = arms(sk, mod, round_, (WIDE, 0.92, 0.58), (-WIDE, 0.8, 0.62), hands.inward)
    c.key(27, ease='smooth', **{k: v for k, v in round_.items() if k not in LEFT})  # the arms round before him once more, the right first
    c.key(32, ease='smooth', **{k: v for k, v in round_.items() if k in LEFT})
    down = bowed(sk, mod, b, low=0.5)
    c.key(52, ease='smooth', **{k: v for k, v in dict(down, chest=np.asarray(down['chest'], float) + [0.0, 4.0, -3.0], head=np.asarray(down['head'], float) + [4.0, -8.0, -5.0]).items() if k not in RIGHT})
    c.key(57, ease='smooth', **{k: v for k, v in down.items() if k in RIGHT})  # and the head bowed: down onto his hands, the left and then the right
    last = bowed(sk, mod, b, low=1.0)
    c.key(f, ease='smooth', **dict(last, jaw=(3, 0, 0), chest=np.asarray(last['chest'], float) + [0.0, -3.0, 2.0], head=np.asarray(last['head'], float) + [6.0, 10.0, 6.0]))  # he holds so, the head sunk to one side, and the sea takes him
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
    up = dict(rest, hips=(0.0, -0.02 * U, 0.0), neck=(-2, 4, 0), head=(-9, 9, 3), jaw=(10, 0, 0), chest=(-2, 3, 0))
    c.key(112, ease='smooth', **{k: v for k, v in up.items() if k not in RIGHT})  # and then looks up, and about him: one way
    c.key(120, ease='smooth', **{k: v for k, v in up.items() if k in RIGHT})  # (the right hand let fall after the left)
    c.key(134, ease='smooth', neck=(0, -3, 0), head=(-4, -8, -2), chest=(0, -2, 0), jaw=(6, 0, 0))  # and the other
    c.key(150, ease='smooth', **rest)
    return c.layer(reachable(mod, sk))


SPLIT, RISE, SAIL, GILLS, CALLS = 26, (34, 60), (42, 54, 68, 80), (58, 66, 84), (92, 108, 124)  # his change's beats (frames)


def _shudder(f, ch):
    """The strain: a shudder through the trunk, the head and the claws, rising to the frame his hide splits and dying away after it."""
    size = 3.6 * (min(1.0, f / SPLIT) ** 2 if f <= SPLIT else max(0.0, 1.0 - (f - SPLIT) / 20.0) ** 2)
    ch.add('spine', (0.3 * size * np.sin(f * 2.9), 0.0, 0.25 * size * np.sin(f * 3.7 + 1.0)))
    ch.add('chest', (0.5 * size * np.sin(f * 3.3 + 0.7), 0.3 * size * np.sin(f * 2.3), 0.0))
    ch.add('head', (0.6 * size * np.sin(f * 4.1 + 2.0), 0.5 * size * np.sin(f * 3.1 + 0.4), 0.4 * size * np.sin(f * 2.7)))
    ch.add('jaw', (0.8 * size * (0.5 + 0.5 * np.sin(f * 3.9)), 0.0, 0.0))
    for s, lead in (('L', 0.0), ('R', 1.3)):
        ch.add('f1' + s, (1.6 * size * np.sin(f * 3.5 + lead), 0.0, 0.0))
        ch.add('f2' + s, (1.6 * size * np.sin(f * 3.1 + lead + 1.0), 0.0, 0.0))


def _calling(f, ch):
    """Each measured sound goes through his whole length: the breast thrown forward by it and the knees giving, the shoulders swung
    a little, to one side and then the other, the arms shaken about what they hold."""
    for i, at in enumerate(CALLS):
        t = (f - at) / 11.0
        if not -0.4 < t < 1.6:
            continue
        p = max(0.0, np.sin(np.pi * min(1.0, max(0.0, t + 0.25) / 1.25))) ** 1.5
        way = 1.0 if i % 2 == 0 else -1.0
        ch.add('hips', (0.0, -0.014 * U * p, 0.012 * U * p))
        ch.add('spine', (1.5 * p, 1.5 * way * p, 0.0))
        ch.add('chest', (3.5 * p, 3.5 * way * p, -1.5 * way * p))
        ch.add('neck', (-2.0 * p, -2.0 * way * p, 0.0))
        ch.add('handL', (-0.02 * U * p, 0.03 * U * p * (way > 0), 0.02 * U * p))
        ch.add('handR', (0.02 * U * p, 0.03 * U * p * (way < 0), 0.02 * U * p))
        ch.add('curlL', (10.0 * p,))
        ch.add('curlR', (10.0 * p,))
        ch.add('clavL', (0.0, 0.0, 3.0 * p))
        ch.add('clavR', (0.0, 0.0, -3.0 * p))


def phase(sk, mod):
    """Laid over what he plays as his second phase begins (`act`); docs/PHASE_CHANGES.md. The tale has him rise ("with only a slight
    churning to mark its rise to the surface, the thing slid into view above the dark waters") and gives the one act this ends on
    ("about which it flung its gigantic scaly arms, the while it bowed its hideous head and gave vent to certain measured sounds"). At
    half, what he has kept folded under the flood comes out of him. He curls over his own swelling trunk, turned toward his right flank,
    the left claw clutched across to it and the right clenched at his side, and shudders. The scales split along his flanks and the
    ichor comes: he is thrown back and round from it, the jaw wide, the arms flung out, a foot snatched back under him, the tail
    thrashing. He sags over his right knee. Then he heaves himself up to his whole height out of the flood, the left shoulder first: the
    left foot stamps down before him, the left arm is flung up and out and the right after it, lower, the head thrown back; he sways the
    other way, the right arm going up as the left comes down. As he rises the sail tears erect down his back from the nape to the tail
    (`risen`, then `furled`), standing past its height before it settles; the gill covers rip open and flare (`gills`); the tail comes up
    off the water. Then the arms come round as about the monolith, the right and then the left, the head bows, and he gives the three
    measured sounds, each going through his whole length, the throat filling before it. Each change is on its own eased beat,
    overlapping the next; its sounds and ichor are marked where the motion makes them (`snd_*`, `gore_*`: data/creatureFoley.ts)."""
    b0, b1 = mod.base(sk, hang=False, stage=0), mod.base(sk, hang=False, stage=1)
    n = 150
    c = Clip('phase', n, base=b0)
    feet = Feet(c, b0)
    rest = dict(held(b0))
    h0 = {s: np.asarray(b0['hand' + s], float) for s in 'LR'}
    c.key(0, **rest)
    mod.STAGE[0] = 0
    hunch = dict(rest, hips=(-0.035 * U, -0.05 * U, 0.02 * U), hips_rot=(7, -4, -2), spine=(7, -5, -3), chest=(10, -8, -4), neck=(6, -4, 0), head=(12, -10, -4), jaw=(2, 0, 0),
                 handL=h0['L'] + [-0.3 * U, 0.3 * U, 0.3 * U], handR=h0['R'] + [0.04 * U, 0.2 * U, 0.1 * U], curlL=(40,), curlR=(58,), thumbL=(20,), thumbR=(28,),
                 wristL=(-10, 0, -20), wristR=(-24, 0, 0), elbowL=(0.8, 0.2, -0.6), elbowR=(-0.9, 0.2, -0.5), clavL=(0, 6, 4), clavR=(0, 0, -7))
    hunch = hands.faced(mod, sk, hunch, 'L', palm=(-0.35, 0.0, -0.94), fingers=(-0.95, -0.25, 0.1))  # (the left palm laid to his right flank)
    hunch = hands.faced(mod, sk, hunch, 'R', palm=(0.9, 0.0, -0.4), fingers=(0.1, -0.85, 0.5))
    c.key(14, ease='smooth', **hunch)  # curled over his own swelling trunk, turned to the flank that will give, a claw clutched across to it
    tight = dict(hunch, hips=(-0.04 * U, -0.07 * U, 0.02 * U), spine=(9, -6, -4), chest=(13, -10, -5), head=(15, -12, -5), jaw=(6, 0, 0), curlL=(54,), curlR=(66,), clavR=(0, 0, -10))
    c.key(SPLIT - 2, ease='smooth', **tight)
    thrown = dict(rest, hips=(0.03 * U, -0.03 * U, -0.06 * U), hips_rot=(-4, 7, 3), spine=(-4, 6, 3), chest=(-10, 12, 5), neck=(-5, -3, 0), head=(-17, -8, 5), jaw=(28, 0, 0),
                  handL=h0['L'] + [0.2 * U, 0.34 * U, -0.02 * U], handR=h0['R'] + [-0.26 * U, 0.16 * U, -0.12 * U], curlL=(-6,), curlR=(-6,), thumbL=(0,), thumbR=(0,),
                  wristL=(-26, 0, 0), wristR=(-16, 0, 0), elbowL=(0.8, -0.3, -0.5), elbowR=(-0.9, 0.0, -0.4), clavL=(0, 0, 7), clavR=(0, 0, -2))
    thrown = hands.faced(mod, sk, thrown, 'L', palm=(0.1, -0.2, 0.97), fingers=(0.75, 0.6, 0.2))  # (both palms thrown open to the front, the claws spread)
    thrown = hands.faced(mod, sk, thrown, 'R', palm=(-0.3, -0.3, 0.9), fingers=(-0.9, 0.05, 0.3))
    c.key(SPLIT + 3, ease='out', **thrown)  # the scales split along his flanks: thrown back and round from it, the claws flung open
    feet.step('L', SPLIT - 1, SPLIT + 7, to=(0.04 * U, -0.22 * U), lift=0.05 * U)  # a foot snatched back under him
    sag = dict(rest, hips=(-0.05 * U, -0.11 * U, 0.03 * U), hips_rot=(11, -5, -3), spine=(8, -4, -2), chest=(12, -7, -4), neck=(6, 3, 0), head=(14, 7, 3), jaw=(12, 0, 0),
               handL=h0['L'] + [0.02 * U, 0.02 * U, 0.1 * U], handR=h0['R'] + [-0.02 * U, -0.1 * U, 0.14 * U], curlL=(24,), curlR=(14,), thumbL=(8,), thumbR=(4,),
               wristL=(0, 0, 0), wristR=(-30, 0, 0), clavL=(0, 0, 0), clavR=(0, 0, 0))
    sag = hands.faced(mod, sk, sag, 'L', **hands.hung('L'))
    sag = hands.faced(mod, sk, sag, 'R', palm=(0.0, -0.9, -0.4), fingers=(-0.1, -0.6, 0.8))  # (the right hand let down flat toward the flood)
    c.key(RISE[0] + 3, ease='smooth', **sag)  # he sags over his right knee, the right hand let down toward the flood
    mod.STAGE[0] = 1  # (what follows is carried as his second phase)
    feet.step('L', RISE[0] + 8, RISE[1] - 5, to=(0.07 * U, 0.15 * U), lift=0.12 * U, yaw=10, stamp=True)  # and he heaves up: the left foot stamped down before him
    half = dict(rest, hips=(-0.02 * U, -0.04 * U, 0.0), hips_rot=(3, 5, 2), spine=(1, 5, 2), chest=(-1, 8, 4), neck=(-2, -2, 0), head=(-4, -4, 0), jaw=(18, 0, 0),
                curlL=(6,), curlR=(30,), thumbL=(0,), thumbR=(10,), wristL=(-20, 0, 0), wristR=(-10, 0, 0), elbowL=(0.7, -0.5, -0.5), elbowR=(-0.9, 0.1, -0.4), clavL=(0, 0, 9), clavR=(0, 0, 0))
    c.key(RISE[0] + 14, ease='smooth', **arms(sk, mod, half, (0.74, 1.02, 0.24), (-0.66, 0.5, 0.2)))  # the left shoulder first
    up = dict(rest, hips=(0.02 * U, 0.02 * U, -0.03 * U), hips_rot=(-6, -3, -2), spine=(-5, -3, -2), chest=(-11, -5, -3), neck=(-3, 4, 0), head=(-14, 9, 4), jaw=(28, 0, 0),
              curlL=(-8,), curlR=(-4,), thumbL=(0,), thumbR=(0,), wristL=(-30, 0, 0), wristR=(-22, 0, 0), elbowL=(0.7, -0.6, -0.4), elbowR=(-0.8, -0.4, -0.5), clavL=(0, 0, 10), clavR=(0, 0, -5))
    c.key(RISE[1], ease='smooth', **arms(sk, mod, up, (0.8, 1.5, 0.04), (-0.9, 1.04, -0.1)))  # to his whole height out of the flood, the left arm flung up and out, the right after it, lower, the head thrown back
    swayed = dict(up, hips=(-0.02 * U, 0.015 * U, -0.02 * U), hips_rot=(-4, 4, 2), spine=(-4, 3, 2), chest=(-8, 6, 4), neck=(-2, -4, 0), head=(-9, -10, -4), jaw=(18, 0, 0),
                  curlL=(4,), curlR=(-8,), wristL=(-16, 0, 0), wristR=(-32, 0, 0), clavL=(0, 0, 4), clavR=(0, 0, -10))
    c.key(RISE[1] + 11, ease='smooth', **arms(sk, mod, swayed, (0.94, 1.02, -0.06), (-0.78, 1.46, 0.06)))  # and he sways the other way, the right going up as the left comes down
    round_ = dict(rest, hips=(0.01 * U, -0.02 * U, 0.02 * U), hips_rot=(3, 2, 0), spine=(4, 2, 0), chest=(8, 3, 0), neck=(6, 0, 0), head=(8, 0, 0), jaw=(4, 0, 0),
                  curlL=(10,), curlR=(10,), thumbL=(4,), thumbR=(4,), wristL=(0, 0, -24), wristR=(0, 0, 24), elbowL=(0.9, -0.2, 0.2), elbowR=(-0.9, -0.2, 0.2), clavL=(0, 0, 0), clavR=(0, 0, 0))
    round_ = arms(sk, mod, round_, (WIDE + 0.03, 0.96, 0.58), (-WIDE, 0.84, 0.64), hands.inward)
    c.key(CALLS[0] - 14, ease='smooth', **{k: v for k, v in round_.items() if k not in LEFT})  # and round, as about the monolith: the right arm
    c.key(CALLS[0] - 9, ease='smooth', **{k: v for k, v in round_.items() if k in LEFT})  # and the left
    bow = dict(round_, chest=(13, 3, 0), neck=(12, 0, 0), head=(20, 0, 0))
    c.key(CALLS[0] - 3, ease='smooth', **bow)  # the head bowed
    for i, at in enumerate(CALLS):  # "certain measured sounds": three, evenly, the wide lips parting on each and the head lifted and swung a little by it
        c.key(at + 2, ease='smooth', jaw=(20, 0, 0), head=(15, 5 if i % 2 == 0 else -5, 0))
        c.key(at + 10, ease='smooth', jaw=(4, 0, 0), head=(20, 0, 0))
    c.key(CALLS[2] + 12, ease='smooth', **bow)
    feet.step('L', CALLS[2] + 8, n - 5, lift=0.05 * U)  # the foot drawn back under him as he straightens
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
    c.layer(_calling)
    c.mark(cry=SPLIT, swap=RISE[1] - 8, snd_split=[SPLIT - 2, SPLIT + 5], snd_gush=[SPLIT + 1, GILLS[0] + 4], snd_heave=RISE[0] + 2, snd_cascade=RISE[0] + 18, snd_spines=SAIL[0] + 2,
           snd_gills=GILLS[0] + 2, snd_call=list(CALLS), gore_chest=[SPLIT, SPLIT + 5, SPLIT + 11], gore_spine=[SPLIT + 2, SPLIT + 8], gore_head=[GILLS[0] + 4])
    feet.planted()
    return c.layer(reachable(mod, sk))


def made():
    return (stagger, death, arrive, phase)
