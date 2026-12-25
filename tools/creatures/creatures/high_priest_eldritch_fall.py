"""
The High Priest's second body coming out of its silk, reeling, taking out the lamp, and undone (docs/creature_models/high_priest.md;
docs/PHASE_CHANGES.md; Phase 16c, 2026-12-22):

- `priest_slip`: the second half of the change of body, on the beats of high_priest_change.py (the first body's half: high_priest_fall.py
  `phase`). Nothing of it is seen till the mask, the flute and the bare left paw are its own; what is under them is a thin column in the
  silk; the silk goes, and it swells, crouches, heaves itself up to its whole height, and comes down on its paws and forward;
- `stagger`: knocked up and back, the flesh running over it, and down again on the paw;
- `phase@2`: the light has failed; it goes still, lays its flute away in the folds at its side, gropes there with its flank working, and
  brings out the merchant's lamp; the flame catches, and it lifts it beside the mask;
- `death`: it rears, a long shudder goes through it, and it runs down inside its own silk; the mask is left lying on the heap, and the
  flute rolls out of the folds; with the lamp in its paw (`@2`) that is set over on its side, and goes out.

Nothing bleeds, and nothing cries out.
"""

from __future__ import annotations

from math import cos, sin

import numpy as np

import high_priest_change as change
import high_priest_eldritch_slid as slid
import high_priest_mask as mask
from high_priest_eldritch_kit import (
    GAME, GRIP, HIPS, LEANT, NOUGHT, ROBE, around, bared, borne, bump, clip, drag, ease_of, ends, flicker, grown, heaved, laid_fall, lit,
    pipe, pose, pressed, reach, rear, rolling, shrunk, shuddering, stand, stirring, swings, through, whole,
)

MOVES = GAME['moves']


def stagger(sk, mod, stage=0):
    """Struck hard: the breast is driven in and thrown up, the left paw comes off the floor, the flesh runs back over it to the haunch and
    forward again, and it flops down on the paw."""
    n = MOVES['stagger']['frames']
    c = ends(clip('stagger', n, stage))
    c.key(5, 'out', **rear(0.36, (-5, -6, -6, -4, -3, -4, -5), (0.02, -0.02, -0.07), 0.0, -6.0, 9.0, (-15, 9, -6),
                           left=reach('L', (0.68, 0.60, 0.60), (0.22, -0.02, 0.98), (-0.25, -0.96, 0.05), (0.9, 0.1, -0.5)),
                           right=borne(0.36, (-0.10, 0.08, -0.06), (-0.50, -0.60, 0.50))), curlL=(-8.0,), spreadL=(18.0,))
    c.key(12, 'smooth', **rear(0.46, (-6, -7, -6, -4, -2, 0, 2), (0.05, -0.03, -0.10), 0.0, 4.0, 3.0, (6, -10, 5),
                               left=reach('L', (0.74, 0.66, 0.54), (0.26, -0.10, 0.95), (-0.20, -0.97, 0.0), (0.9, 0.0, -0.5)),
                               right=borne(0.46, (-0.14, -0.02, -0.04), (-0.62, -0.60, 0.40))), curlL=(4.0,), spreadL=(12.0,))
    c.key(21, 'in', **pose(np.add(LEANT, (5, 6, 5, 4, 2, 0, -1)), np.add(HIPS, (0.05, -0.07, 0.02)), 0.0, 7.0, -5.0, (9, -6, 5),
                           left=stand('L', 0.60, 0.70, yaw=17),
                           right=borne(0.0, (-0.04, -0.07, 0.01), (-0.28, -0.82, 0.44))), curlL=(12.0,), spreadL=(10.0,))
    c.key(28, 'smooth', **pose(np.add(LEANT, (-1, -1, -1, 0, 0, 1, 1)), np.add(HIPS, (0.0, -0.01, -0.01)), 0.0, -2.0, 2.0, (-2, 4, -2),
                               left=stand('L', 0.55, 0.715, yaw=12, pitch=8, up=0.02),
                               right=borne(0.0, (0.01, 0.02, 0.0))), curlL=(6.0,), spreadL=(6.0,))

    def flesh(f, ch):
        whole(ch)
        heaved(ch, through(f, ((0, 0.0), (3, -0.9), (10, 0.85), (21, -0.5), (28, 0.2), (n, 0.0))))
        grown(ch, 'throat', -0.18 * bump(f, 0, 3, 9))
        shuddering(ch, f, 1.1 * bump(f, 0, 5, 20))
        rolling(ch, 1.0 - f / 14.0, 1.0 * bump(f, 1, 7, 17))
        rolling(ch, 1.05 - (f - 18) / 13.0, 0.8 * bump(f, 17, 24, n))
        stirring(ch, f / n, 1.4 * bump(f, 3, 12, n), 0.9)
        flicker(ch, f / n, n, 1.6 * bump(f, 0, 8, n))
        swings(f, ch, n, ((0, 0.0), (5, 20.0), (12, -22.0), (20, 12.0), (27, -5.0), (n, 0.0)), late=2.0, after=0.4, side=0.4)
    c.layer(flesh)
    return drag(c, lag=5, share=0.5)


# --- the silk slips ------------------------------------------------------------------------------------------------------------------------
STILL = change.SLIP[0]
UNSEEN = 8  # it goes from the carried pose, as every clip does, to where the robed body stands, by then: nothing of it is seen before change.SWAP
UP, DOWN = change.RISE[1], change.DOWN
COLUMN = (0.50, 0.92, 0.50)  # what stands in the silk when the mask, the flute and the paw go over: the whole of it, drawn in thin
MASKED = (*mask.BONES[0][2], 0.0, 0.0, 1.0, 0.0, 1.0, 0.0)  # the mask as it hangs on the robed body
FIRST, NEXT = 1.24, 0.72  # where its left paw comes down, ahead of where he stood; and where it stands in the end, ahead of where it comes to


def _carried_on(f):
    """How far the game has moved it by frame `f` (a steady pace through the move's window)."""
    motion = MOVES['priest_slip']['motion']
    a, b = motion['window']
    return motion['distance'] * float(np.clip((f - a) / (b - a), 0.0, 1.0))


def _gone(f):
    """How far its bulk has come: a little as it falls on its paws, and then in two hauls."""
    far = MOVES['priest_slip']['motion']['distance']
    return through(f, ((126, 0.0), (143, 0.20), (147, 0.27), (160, 0.80), (165, 0.90), (180, far)))


def _left(f):
    """Its left paw from where it strikes the floor: held there while the bulk is hauled up to it, then put down again ahead."""
    a, b = 157.0, 170.0
    end = _carried_on(change.FRAMES) + NEXT
    if f <= a:
        return stand('L', 0.58, FIRST - _carried_on(f), yaw=16.0, pitch=24.0 * ease_of(f, a - 6, a) - 9.0 * ease_of(f, DOWN[1] + 4, DOWN[1]))
    if f >= b:
        return stand('L', 0.53, end - _carried_on(f), yaw=10.0, pitch=-9.0 * ease_of(f, b + 4, b))
    t = (f - a) / (b - a)
    s = ease_of(t, 0.0, 1.0)
    pitch = through(t, ((0.0, 24.0), (0.3, 34.0), (0.8, -12.0), (1.0, -9.0)))
    return stand('L', 0.58 - 0.05 * s, FIRST + (end - FIRST) * s - _carried_on(f), yaw=16.0 - 6.0 * s, pitch=pitch, up=0.14 * sin(np.pi * t))


def _slid_into_view(f, ch):
    """What there is of it at each frame, and how large: nothing but the three things handed over; the column in the silk; the whole of it,
    swelling from the top down as the silk goes."""
    seen = f >= change.SWAP
    a, z = NOUGHT, change.PAW_SIZE
    size = dict(small=(a, a, a), small_low=(a, a, a), small_waist=(a, a, a), small_high=(a, a, a), small_head=(a, a, a), small_mask=a, small_held=a,
                small_armL=a, small_armR=a, small_pawL=a, small_pawR=a, small_robe=a)
    if seen:
        wide = {'small_head': through(f, ((78, 0.50), (86, 0.50), (95, 0.82), (99, 0.82), (109, 1.0))),
                'small_high': through(f, ((78, 0.50), (85, 0.50), (95, 0.80), (100, 0.76), (113, 1.05), (124, 1.0))),
                'small': through(f, ((78, 0.50), (88, 0.50), (98, 0.72), (102, 0.70), (116, 1.05), (126, 1.0))),
                'small_waist': through(f, ((78, 0.50), (88, 0.50), (98, 0.66), (102, 0.62), (116, 0.78), (124, 0.86), (136, 1.0))),  # (what is in the silk has only the room in it)
                'small_low': through(f, ((78, 0.50), (88, 0.50), (98, 0.62), (102, 0.58), (117, 0.60), (124, 0.72), (136, 1.0)))}
        tall = through(f, ((78, COLUMN[1]), (92, 0.90), (104, 0.96), (116, 1.07), (128, 1.05), (140, 0.97), (152, 1.0)))
        thin = through(f, ((78, 0.74), (90, 0.80), (102, 1.0)))  # (its head keeps behind the mask till that goes with it)
        size.update({k: (v, tall, v * (thin if k == 'small_head' else 1.0)) for k, v in wide.items()})
        size.update(small_mask=1.0, small_held=1.0, small_armL=through(f, ((78, 0.40), (84, 0.46), (96, 0.80), (110, 1.0))),
                    small_pawL=through(f, ((78, z), (82, z), (94, 0.78), (110, 1.0))),
                    small_armR=through(f, ((78, 0.30), (84, 0.42), (98, 0.80), (113, 1.0))),
                    small_pawR=through(f, ((78, 0.40), (85, 0.55), (98, 0.84), (113, 1.0))))
    if f >= change.ROBE:
        size['small_robe'] = 1.0
    shrunk(ch, **size)


def slip(sk, mod):
    n = MOVES['priest_slip']['frames']
    assert n == change.FRAMES, 'the move and the beats are of one length'
    c = ends(clip('priest_slip', n), 0)
    c.key(n, 'smooth', **{**pose(), **GRIP})
    held = dict(left=bared(), right=pipe(*change.FLUTE), curlL=(6.0,), spreadL=(6.0,), curlR=(88.0,))
    stood = pose((0, 0, 0, 0, 0, 0, 0), (0.0, 0.0, 0.01), **held)
    c.key(UNSEEN, 'smooth', **stood)
    c.key(STILL, 'linear', **stood)
    # the silk goes: it crouches in the midst of it, and swells
    c.key(91, 'smooth', **pose((4, 11, 17, 18, 14, 9, 7), (0.0, -0.07, -0.13), 0.0, 5.0, -5.0, (8, 6, 3),
                               left=reach('L', (0.62, 0.82, 0.42), (0.06, -0.35, 0.93), (-0.25, -0.90, -0.33), (0.9, -0.2, -0.4)),
                               right=pipe((-0.50, 0.80, 0.62), (-0.55, -0.74, 0.38))), curlL=(20.0,), spreadL=(4.0,), curlR=(88.0,))
    c.key(103, 'smooth', **pose((2, 4, 5, 3, 0, -3, -5), (0.0, 0.0, -0.01), 0.0, -7.0, 6.0, (-6, -7, -4),
                                left=reach('L', (0.80, 1.02, 0.36), (0.20, 0.02, 0.98), (-0.25, -0.95, 0.10), (0.9, -0.2, -0.4)),
                                right=pipe((-0.70, 0.92, 0.58), (-0.66, -0.62, 0.42))), curlL=(8.0,), spreadL=(12.0,), curlR=(88.0,))
    c.key(108, 'smooth', **pose((4, 7, 9, 8, 4, 1, 0), (0.0, -0.03, -0.01), 0.0, -4.0, 3.0, (2, -5, -2),
                                left=reach('L', (0.82, 1.04, 0.38), (0.20, 0.0, 0.98), (-0.25, -0.95, 0.05), (0.9, -0.1, -0.5)),
                                right=pipe((-0.71, 0.92, 0.60), (-0.64, -0.62, 0.44))), curlL=(12.0,), spreadL=(10.0,), curlR=(88.0,))
    up = reach('L', (0.80, 1.42, 0.42), (0.24, 0.50, 0.83), (-0.12, -0.80, 0.58), (0.9, -0.1, -0.5))
    c.key(UP, 'smooth', **pose((-3, -5, -6, -7, -7, -6, -4), (0.0, 0.02, 0.0), 0.0, 5.0, -4.0, (-3, 4, 3), left=up,
                               right=pipe((-0.62, 1.12, 0.52), (-0.70, -0.42, 0.56))),
          curlL=(-8.0,), spreadL=(18.0,), curlR=(88.0,), at_robe=(0.0, 0.0, 0.0))
    c.key(DOWN[0] + 3, 'smooth', **pose((-5, -8, -9, -10, -9, -8, -6), (0.0, 0.03, -0.02), 0.0, -2.0, 3.0, (4, -3, -2),
                                        left=reach('L', (0.76, 1.50, 0.46), (0.20, 0.52, 0.83), (-0.12, -0.78, 0.60), (0.9, -0.1, -0.5)),
                                        right=pipe((-0.60, 1.20, 0.56), (-0.66, -0.38, 0.64))), curlL=(-10.0,), spreadL=(20.0,), curlR=(88.0,))
    # it comes forward and down on its paws: the bare one flat, the other on its heel after it
    c.key(DOWN[1], 'in', **pose(np.add(LEANT, (8, 10, 8, 4, 0, -3, -5)), (0.0, -0.07, -0.13), 0.0, 5.0, 6.0, (12, -3, 3), left=_left(DOWN[1]),
                                right=stand('R', 0.52, 1.34 - _carried_on(DOWN[1]), yaw=26, pitch=-26, up=0.16)),
          curlL=(-2.0,), spreadL=(18.0,), curlR=(88.0,))
    c.key(148, 'out', **pose(np.add(LEANT, (6, 7, 5, 3, 1, 0, 0)), np.add(HIPS, (0.0, -0.07, 0.02)), 0.0, -4.0, 2.0, (16, 0, -2)), curlL=(10.0,),
          spreadL=(14.0,))
    c.key(158, 'smooth', **pose((15, 34, 50, 55, 41, 16, 4), np.add(HIPS, (-0.03, 0.01, -0.02)), 0.0, -7.0, -7.0, (-5, 15, -5)), curlL=(6.0,), spreadL=(6.0,))
    c.key(169, 'smooth', **pose((30, 49, 55, 50, 30, 5, -4), np.add(HIPS, (0.04, -0.05, 0.01)), 0.0, 6.0, 4.0, (-10, 21, -7)), curlL=(-4.0,), spreadL=(12.0,))
    c.key(179, 'smooth', **pose(np.add(LEANT, (-5, -4, 0, 4, 4, 2, 0)), np.add(HIPS, (0.0, 0.01, 0.0)), 0.0, 2.0, -2.0, (-4, -15, 5)), curlL=(8.0,),
          spreadL=(8.0,))
    slid_back = pose()  # (the left paw's place is laid by `_left` from the frame it strikes; the right one's is keyed)
    for f, ease, right in ((148, 'in', stand('R', 0.52, 1.34 - _carried_on(148), yaw=26, pitch=-10)),
                           (165, 'linear', stand('R', 0.52, 1.34 - _carried_on(165), yaw=26, pitch=-10)),
                           (176, 'smooth', borne(0.0, (-0.04, -0.10, 0.02), (-0.30, -0.82, 0.42))),
                           (n, 'smooth', {k: slid_back[k] for k in ('handR', 'outR', 'palmR', 'floorR', 'elbowR')})):
        for name, value in right.items():
            c.keys[name] = [k for k in c.keys.get(name, []) if k[0] != f]
        c.key(f, ease, **right)
    for f in (158, 169, 179):  # (those poses' own right paw: not theirs to say)
        for name in ('handR', 'outR', 'palmR', 'floorR', 'elbowR'):
            c.keys[name] = [k for k in c.keys[name] if k[0] != f]

    def silk(f, ch):
        whole(ch)
        gone, on = _gone(f), _carried_on(f)
        ch['at_root'] = np.array([0.0, 0.0, gone - on])
        if f > DOWN[1]:
            ch.update({k: np.asarray(v, float) for k, v in _left(f).items()})
        if 148 < f < 165:
            ch.update({k: np.asarray(v, float) for k, v in stand('R', 0.52, 1.34 - on, yaw=26, pitch=-10).items()})
        # the three things handed over stand where the robed body had them, till what is under them has grown to them
        there = ease_of(f, 0, UNSEEN)
        own = there * (1.0 - ease_of(f, STILL + 2, 94))
        ch['mask_w'] = np.array([*MASKED, own])
        ch['hang'] = np.array([0.88 * (1.0 - own)])
        ch['glue'] = np.array([1.0 - there + ease_of(f, 90, 110)])
        ch['flute_w'] = np.array([*change.FLUTE[0], *change.FLUTE[1], 0.0, 0.6, 0.8, there * (1.0 - ease_of(f, STILL + 2, 92))])
        for s in 'LR':
            ch[f'paw{s}_w'] = np.array([*ch.v('hand' + s), there * (1.0 - ease_of(f, 110, 118))])
        # it swells in two heaves, shuddering, and draws in as it comes down
        heaved(ch, through(f, ((STILL, -0.4), (88, -0.9), (97, 0.5), (103, -0.3), (UP - 3, 1.0), (DOWN[0], 0.8), (138, 0.2), (144, 0.9), (152, -0.5),
                               (166, 0.5), (177, -0.35), (n, 0.0))))
        shuddering(ch, f, 0.9 * ease_of(f, STILL, 88) * ease_of(f, 128, 116) + 0.8 * bump(f, 140, 143, 154))
        rolling(ch, 0.05 + (f - 96) / 22.0, 1.0 * bump(f, 94, 108, 122))
        rolling(ch, 1.05 - (f - 140) / 15.0, 1.0 * bump(f, 140, 146, 158))
        rolling(ch, 1.05 - (f - 157) / 20.0, 0.7 * bump(f, 157, 166, 180))
        grown(ch, 'belly', 0.16 * bump(f, 139, 143, 152))
        stirring(ch, ((f - 100) / 60.0) % 1.0, 2.4 * ease_of(f, change.LOOK[0], 160) * ease_of(f, n, change.LOOK[1]) + 0.8 * bump(f, 100, 116, 140), 0.5)
        swing = ((STILL + 2, 0.0), (90, 7.0), (102, -13.0), (112, 9.0), (UP + 1, -7.0), (131, 10.0), (DOWN[1], -30.0), (149, 17.0), (157, -9.0),
                 (166, 9.0), (175, -5.0), (n, 0.0))
        swings(f, ch, n, swing, side=0.3, much=ease_of(f, STILL, 88))
        # the slid silk: heaped as the robed body leaves it, then sunk into the folds it keeps, and dragged on after the haunch
        ch['morph_risen'] = np.array([1.0 - ease_of(f, change.ROBE + 2, 142)])
        robe = through(f, ((138, 0.0), (148, 0.10), (162, 0.62), (168, 0.74), (184, gone + ROBE[2] if f >= 184 else 1.2)))
        ch['at_robe'] = np.array([0.0, 0.0, robe - gone]) if f < n else np.asarray(ROBE, float)
        pressed(ch, 0.8 * bump(f, 138, 146, n))
        lag = np.clip((through(f - 7, ((138, 0.0), (148, 0.10), (162, 0.62), (168, 0.74), (184, 1.2))) - robe) * 0.55, -0.13, 0.0)
        for k in range(slid.FOLDS):
            behind = max(0.0, -around(k)[2])
            ch.add(f'at_fold{k}', [0.0, 0.0, 0.5 * lag * (0.4 + behind)])
            ch.add(f'at_hem{k}', np.array([0.0, 0.0, lag * (0.4 + behind)]) + around(k) * 0.03 * bump(f, 140, 146, 160))
        _slid_into_view(f, ch)
    c.layer(silk)
    c.mark(snd_strain=14, snd_bare=44, snd_slide=change.SLIP[0], snd_heave=86, snd_paws=DOWN[1])
    return c


# --- the lamp ------------------------------------------------------------------------------------------------------------------------------
GROPE, CATCHES, SWAPPED = 26, 74, 60


def _rummaging(x, y, z, turn=0.0):
    """The right paw down in the folds at its right side, its lobes in the silk."""
    return reach('R', (x, y, z), (0.08 + turn, -0.93, 0.34), (-0.86, -0.18, -0.42 + turn), (0.95, 0.35, -0.25))


def lamp_lit(sk, mod):
    """The light fails, and it is still; then what it does it does by feel: the flute goes in among the folds at its right side, the paw
    pats there three times, its whole flank working after it, finds the lamp, and draws it out; the flame catches and flutters, and it is
    lifted beside the mask."""
    n = 120
    c = ends(clip('phase', n, 2))
    c.key(9, 'smooth', **pose(np.add(LEANT, (1, 2, 2, 1, 0, 1, 1)), np.add(HIPS, (0.0, -0.02, 0.0)), 0.0, 1.0, -2.0, (4, -3, 0)), curlL=(14.0,))
    lean = np.add(LEANT, (-3, -4, -3, -1, 1, 5, 7))
    c.key(22, 'smooth', **pose(lean, np.add(HIPS, (-0.03, -0.03, -0.03)), -3.0, -7.0, -11.0, (14, -13, -6), left=stand('L', 0.52, 0.72, yaw=8),
                               right=_rummaging(0.60, 0.60, 0.20)), curlL=(20.0,), curlR=(88.0,))
    pats = ((29, 0.585, 0.435, 0.14, 0.0, -9.0, (17, -16, -7)), (33, 0.60, 0.40, 0.12, 0.0, -9.5, (18, -17, -7)),
            (41, 0.55, 0.49, 0.26, 0.1, -8.0, (14, -12, -5)), (48, 0.52, 0.405, 0.29, 0.12, -8.0, (17, -11, -6)),
            (55, 0.62, 0.48, 0.10, -0.1, -9.5, (13, -18, -8)), (62, 0.63, 0.39, 0.03, -0.12, -11.0, (19, -20, -9)))
    for f, x, y, z, turn, sway, look in pats:
        c.key(f, 'smooth', **pose(np.add(lean, (0, 1, 1, 0, 0, 0, 0)), np.add(HIPS, (-0.045, -0.045, -0.02 + 0.25 * (z - 0.15))), -4.0, sway,
                                  -13.0 + 14.0 * (z - 0.15), look, left=stand('L', 0.52, 0.72, yaw=8), right=_rummaging(x, y, z, turn)),
              curlL=(26.0,), curlR=(70.0 if f in (41, 48) else 84.0,))
    c.key(70, 'smooth', **pose(np.add(LEANT, (-2, -2, -1, 0, 0, 2, 4)), np.add(HIPS, (-0.02, -0.02, -0.02)), -2.0, -3.0, -6.0, (13, -12, -4),
                               left=stand('L', 0.525, 0.72, yaw=9),
                               right=lit((-0.60, 0.58, 0.62), out=(-0.18, 0.02, 0.98), palm=(0.94, -0.33, 0.05), elbow=(0.95, -0.1, -0.4))),
                               curlL=(14.0,), curlR=(88.0,))
    c.key(CATCHES + 2, 'smooth', **pose(np.add(LEANT, (-1, -1, 0, 1, 1, 2, 3)), np.add(HIPS, (0.0, -0.02, -0.01)), 0.0, 0.0, -3.0, (12, -9, -2),
                                        right=lit((-0.46, 0.64, 0.84), out=(-0.06, 0.05, 1.0), palm=(0.94, -0.33, 0.0), elbow=(0.9, -0.5, -0.2))),
                                        curlL=(8.0,), curlR=(88.0,))
    c.key(84, 'smooth', **pose(np.add(LEANT, (-1, -1, 0, 1, 1, 1, 1)), np.add(HIPS, (0.01, -0.015, 0.0)), 0.0, 2.0, -1.0, (9, -6, 0),
                               right=lit((-0.40, 0.70, 0.93), out=(-0.05, 0.05, 1.0), palm=(0.94, -0.33, 0.0), elbow=(0.9, -0.6, -0.2))),
          curlL=(4.0,), curlR=(88.0,))
    c.key(101, 'smooth', **pose(np.add(LEANT, (-5, -6, -5, -3, -1, -1, 0)), np.add(HIPS, (0.0, 0.01, -0.02)), 0.0, -2.0, 4.0, (-6, 7, -2),
                                right=borne(0.0, (-0.02, 0.09, -0.04), (-0.12, -0.88, 0.45))), curlL=(4.0,), curlR=(88.0,))
    c.key(0, 'linear', morph_flute=(0.0,), morph_lamp=(1.0,))
    c.key(23, 'linear', morph_flute=(0.0,), morph_lamp=(1.0,))
    c.key(30, 'smooth', morph_flute=(1.0,))
    c.key(50, 'linear', morph_lamp=(1.0,))
    c.key(57, 'smooth', morph_lamp=(0.0,))
    c.key(n, 'linear', morph_flute=(1.0,), morph_lamp=(0.0,))

    def by_feel(f, ch):
        whole(ch)
        still = ease_of(f, 2, 9)  # (its breath stops with the light, and comes back with the lamp's)
        heaved(ch, through(f, ((0, 0.0), (9, -0.45), (22, -0.25), (33, -0.6), (41, 0.1), (48, -0.5), (55, 0.15), (62, -0.6), (76, -0.15), (90, 0.7),
                               (104, 0.15), (n, 0.0))))
        works = still * ease_of(f, 24, 30) * ease_of(f, 72, 64)
        pat = bump(f, 28, 33, 39) + bump(f, 43, 48, 54) + bump(f, 57, 62, 68)
        grown(ch, 'flankR', works * (0.10 * sin(0.42 * f) + 0.16 * pat))
        grown(ch, 'flankL', works * 0.12 * sin(0.42 * f + 2.2))
        grown(ch, 'belly', works * 0.07 * sin(0.33 * f + 1.0))
        rolling(ch, 1.05 - ((f - 26) / 17.0) % 1.15, 0.75 * works)
        for k, share, late in ((8, 1.0, 0.0), (9, 0.8, 1.3), (7, 0.55, 2.4), (0, 0.25, 3.0)):  # the folds rise round what is in them, and are shaken
            lift = works * share * (0.055 + 0.045 * sin(0.42 * f + late)) + 0.05 * share * bump(f, 60, 67, 78)
            ch.add(f'at_fold{k}', np.array([0.0, lift, 0.0]) + around(k) * (0.045 * share * works + 0.03 * share * pat))
            ch.add(f'at_hem{k}', around(k) * 0.03 * share * pat)
        swings(f, ch, n, ((0, 0.0), (22, 5.0), (34, -4.0), (50, 4.0), (66, -5.0), (84, 3.0), (100, -7.0), (n, 0.0)), late=2.0, after=0.4)
        for k in range(1, 5):
            ch.add(f'maskF{k}', (0.0, 0.0, 1.5 * works * sin(0.42 * f - 0.4 * k)))
        # the flame: nothing till it catches; small and blue-low, thrown about, then standing
        lit_ = through(f, ((CATCHES - 1, 0.0), (CATCHES + 1, 0.75), (CATCHES + 5, 0.30), (CATCHES + 11, 1.25), (CATCHES + 17, 0.70),
                           (CATCHES + 25, 1.12), (n, 1.0)))
        flutter = 1.0 + 0.22 * sin(1.9 * f) * bump(f, CATCHES, CATCHES + 8, n)
        ch['scale_flame'] = np.array([0.55 + 0.45 * lit_, lit_ * flutter, 0.55 + 0.45 * lit_]) * (lit_ > 0)
        ch['at_flame'] = np.array([-0.045, 0.02, -0.045]) * (1.0 - min(1.0, lit_ * 1.6))
        ch.add('flame', (18.0 * bump(f, CATCHES, CATCHES + 4, CATCHES + 14) * sin(0.9 * f), 0.0, 22.0 * bump(f, CATCHES, CATCHES + 6, n) * sin(0.61 * f)))
        stirring(ch, f / n, 1.2 * ease_of(f, 78, 92) * ease_of(f, n, 108), 0.4)
    c.layer(by_feel)
    return c.mark(snd_grope=GROPE, snd_lamp=CATCHES, swap=SWAPPED)


# --- undone --------------------------------------------------------------------------------------------------------------------------------
LAID_MASK = (0.05, 0.255, 0.02, 0.10, -0.10, 1.0, 0.10, 1.0, 0.08)  # the mask's crown on the heap, its fall out over the folds before it
FLUTE_LIES = ((-0.66, 0.040, 0.86), (-0.62, 0.0, 0.78), (0.35, 0.90, 0.25))  # the flute on the floor, clear of the hem: its middle, its way, its up
FLUTE_BESIDE = ((-0.86, 0.040, 0.44), (-0.26, 0.0, 0.97), (0.35, 0.90, 0.25))  # and where it lies when the lamp has fallen before it
LAMP_LIES = ((-0.517, 0.164, 0.942), (-0.816, 0.432, 0.384), (-0.498, -0.863, -0.088))  # the lamp over on its rim and its spout's tip, 30 degrees off the flat: as its own shape lets it lie


def _rolls(ch, f, name, path, on):
    """Something it held let go: from `path`'s first frame (place, way, up at each) it is no paw's."""
    frames = [p[0] for p in path]
    k = int(np.clip(np.searchsorted(frames, f, side='right') - 1, 0, len(path) - 2))
    (fa, a, _), (fb, b, ease) = path[k], path[k + 1]
    t = float(np.clip((f - fa) / (fb - fa), 0.0, 1.0))
    t = {'in': t * t, 'out': 1 - (1 - t) ** 2, 'smooth': t * t * (3 - 2 * t)}[ease]
    ch[name + '_w'] = np.array([*(np.concatenate([np.asarray(v, float) for v in a]) * (1 - t) + np.concatenate([np.asarray(v, float) for v in b]) * t), on])


def death(sk, mod, stage=0):
    """Reared, shaken from end to end, and then there is nothing to hold it up: it runs down into its own silk (the game drains it into
    itself from frame 40); the folds sink in over where it was, the mask comes down on them, its fall laid out before it."""
    n = MOVES['death']['frames']
    c = ends(clip('death', n, stage), 0)
    lamp = stage >= 2
    c.key(7, 'out', **rear(0.62, (-6, -7, -7, -6, -5, -7, -8), (0.0, 0.0, -0.05), 0.0, -4.0, 6.0, (-20, 6, -4),
                           left=reach('L', (0.74, 0.92, 0.56), (0.25, 0.28, 0.93), (-0.15, -0.88, 0.45), (0.9, -0.1, -0.5)),
                           right=borne(0.62, (-0.12, 0.12, 0.0), (-0.55, -0.50, 0.55))), curlL=(-10.0,), spreadL=(20.0,), curlR=(88.0,))
    c.key(19, 'smooth', **rear(0.88, (-5, -6, -6, -5, -4, -2, 0), (0.0, 0.0, -0.03), 0.0, 6.0, -7.0, (-8, -9, 6),
                               left=reach('L', (0.80, 1.12, 0.40), (0.30, 0.10, 0.95), (-0.15, -0.95, 0.25), (0.9, 0.0, -0.5)),
                               right=borne(0.88, (-0.16, 0.02, 0.05), (-0.66, -0.52, 0.40))), curlL=(10.0,), spreadL=(12.0,), curlR=(80.0,))
    c.key(33, 'smooth', **rear(0.80, (2, 3, 4, 5, 6, 8, 9), (0.0, -0.03, -0.02), 0.0, -5.0, 6.0, (12, 8, -7),
                               left=reach('L', (0.72, 0.82, 0.44), (0.12, -0.45, 0.88), (-0.20, -0.86, -0.46), (0.9, 0.1, -0.4)),
                               right=lit((-0.40, 0.92, 0.72), out=(-0.12, 0.05, 1.0)) if lamp else borne(0.80, (-0.12, -0.14, 0.06),
                                       (-0.60, -0.70, 0.35))), curlL=(4.0,), spreadL=(8.0,), curlR=(80.0 if lamp else 10.0,))
    run = dict(left=stand('L', 0.52, 0.66, yaw=22),
               right=lit((-0.32, 0.13, 0.98), out=(-0.10, -0.05, 1.0), palm=(0.93, -0.35, 0.0)) if lamp else stand('R', 0.50, 0.58, yaw=24))
    c.key(47, 'in', **pose((18, 44, 66, 74, 70, 52, 36), (0.0, -0.14, -0.16), 0.0, 3.0, -3.0, (6, -8, 6), **run), curlL=(-6.0,), spreadL=(20.0,),
          curlR=(70.0 if lamp else -4.0,))
    sunk = dict(left=stand('L', 0.44, 0.52, yaw=34), right=stand('R', 0.42, 0.46, yaw=30))
    c.key(60, 'smooth', **pose((26, 62, 86, 92, 88, 78, 70), (0.0, -0.24, -0.20), 0.0, 0.0, 0.0, (0, 0, 0), **sunk), curlL=(0.0,), spreadL=(22.0,),
          curlR=(0.0,))
    c.key(n, 'smooth', **pose((28, 66, 90, 96, 92, 84, 78), (0.0, -0.27, -0.20), 0.0, 0.0, 0.0, (0, 0, 0), **sunk), curlL=(0.0,), spreadL=(22.0,), curlR=(0.0,))
    c.key(6, 'smooth', at_robe=ROBE)
    if lamp:
        c.key(45, 'linear', morph_flute=(1.0,))
        c.key(52, 'smooth', morph_flute=(0.0,))
        out = [(44, ((-0.42, 0.20, 0.16), (-0.40, 0.10, 0.91), (0.2, 0.95, 0.0)), ''),
               (57, ((-0.62, 0.28, 0.32), (-0.34, -0.24, 0.91), (0.6, 0.7, 0.4)), 'smooth'),
               (66, ((-0.82, 0.050, 0.42), (-0.27, -0.02, 0.96), (0.5, -0.8, 0.35)), 'in'), (76, FLUTE_BESIDE, 'out')]
        over = [(43, ((-0.32, 0.05, 1.00), (-0.10, 0.0, 1.0), (0.0, 1.0, 0.0)), ''),
                (48, ((-0.343, 0.052, 0.972), (0.52, 0.42, 0.74), (-0.49, 0.87, -0.09)), 'in'),
                (52, ((-0.438, 0.168, 0.956), (-0.164, 0.851, 0.499), (-0.981, -0.087, -0.173)), 'smooth'), (56, LAMP_LIES, 'in'),
                (60, ((-0.499, 0.179, 0.945), (-0.712, 0.576, 0.403), (-0.664, -0.739, -0.117)), 'out'), (64, LAMP_LIES, 'in'), (n, LAMP_LIES, 'smooth')]
    else:
        out = [(24, ((-0.52, 0.86, 0.74), (-0.60, -0.70, 0.35), (0.2, 0.6, 0.75)), ''),
               (39, ((-0.60, 0.36, 0.80), (-0.70, -0.45, 0.50), (0.5, 0.1, 0.85)), 'in'),
               (47, ((-0.63, 0.40, 0.84), (-0.74, 0.12, 0.62), (0.4, -0.7, 0.5)), 'out'),
               (57, ((-0.65, 0.075, 0.87), (-0.66, 0.05, 0.74), (0.2, -0.9, -0.3)), 'in'),
               (64, ((-0.655, 0.060, 0.865), (-0.64, -0.03, 0.76), (-0.3, 0.2, -0.9)), 'out'), (75, FLUTE_LIES, 'smooth')]

    def runs_down(f, ch):
        whole(ch)
        gives = ease_of(f, 34, 62)
        heaved(ch, through(f, ((0, 0.0), (3, -0.7), (9, 1.0), (24, 0.5), (33, 0.9), (46, -0.4), (n, -0.6))))
        shuddering(ch, f, 1.7 * ease_of(f, 5, 16) * ease_of(f, 44, 34))
        rolling(ch, ((f - 6) / 15.0) % 1.2, 1.0 * ease_of(f, 6, 12) * ease_of(f, 46, 36))
        low, wide = 1.0 - 0.45 * gives, 1.0 - 0.16 * gives
        shrunk(ch, small=(wide, low, wide), small_low=(wide, low, wide), small_waist=(wide, low, wide), small_high=(wide, low, wide),
               small_head=(1.0 - 0.4 * gives, low, 1.0 - 0.4 * gives),
               **{f'small_{part}{s}': 1.0 - 0.35 * gives for part in ('arm', 'paw') for s in 'LR'})
        for s in 'LR':
            ch[f'paw{s}_w'] = np.array([*ch.v('hand' + s), gives])
        # the mask: with the head as it goes, then left on the folds
        rests = ease_of(f, 48, 67)
        settle = 0.05 * bump(f, 54, 62, 74)
        ch['mask_w'] = np.array([LAID_MASK[0], LAID_MASK[1] + settle, LAID_MASK[2], *LAID_MASK[3:], rests])
        ch['glue'] = np.array([1.0 - ease_of(f, 44, 60)])
        ch['hang'], ch['clear'] = np.array([0.88 + 0.12 * rests]), np.array([1.0 - ease_of(f, 38, 50)])
        ch['scale_mask'] = np.array([1.0 + 0.10 * rests, 1.0 - 0.52 * rests, 1.0 + 0.05 * rests])
        ch['scale_maskIn'] = np.array([1.0, 1.0 - 0.6 * rests, 1.0])
        laid_fall(ch, rests)
        swings(f, ch, n, ((0, 0.0), (6, 24.0), (14, -16.0), (24, 10.0), (33, -8.0), (44, -20.0), (56, 0.0), (n, 0.0)), late=2.0, after=0.4, side=0.3)
        for k, aside in enumerate((6.0, -9.0, 14.0, -8.0), 1):  # (it does not lie straight)
            ch.add(f'maskF{k}', (0.0, 0.0, aside * rests))
        for name, turn in (('maskB1', 44.0), ('maskB2', 10.0), ('maskB3', 8.0)):
            ch.add(name, (turn * rests, 0.0, 0.0))
        for name, side in (('maskL', -1.0), ('maskR', 1.0)):
            ch.add(name, (12.0 * rests, 0.0, 24.0 * side * rests))
        stirring(ch, f / n, 2.0 * bump(f, 4, 20, 46), 1.7)
        # the silk: borne out as it comes down on it, then sinking in over nothing, fold by fold
        for k in range(slid.FOLDS):
            late = ease_of(f, 48 + 0.9 * ((3 * k) % slid.FOLDS), 66 + 0.9 * ((3 * k) % slid.FOLDS))
            spill = bump(f, 36, 47, 60)
            deep = 0.30 + 0.07 * cos(2.1 * k + 0.4)
            down = 0.13 + 0.05 * max(0.0, -around(k)[2]) + 0.03 * sin(1.7 * k)
            ch.add(f'at_fold{k}', around(k) * (0.07 * spill - deep * late) + [0.0, -0.06 * spill - down * late, 0.0])
            ch.add(f'at_hem{k}', around(k) * (0.04 * spill + (deep - 0.05) * late) + [0.0, 0.05 * spill + down * late, 0.0])
        if lamp:
            _rolls(ch, f, 'flute', out, ease_of(f, 43, 45))
            _rolls(ch, f, 'lamp', over, ease_of(f, 41, 45))
            burns = 1.0 - ease_of(f, 50, 55)
            flicker(ch, f / n, n, 1.6 * burns * ease_of(f, 0, 6))
            ch['scale_flame'] = ch.v('scale_flame', (1.0,)) * (burns * (1.0 + 0.5 * bump(f, 44, 49, 54)))
            ch['at_flame'] = np.array([-0.045, 0.02, -0.045]) * (1.0 - burns)
            ch['lamp_up'] = np.array([1.0 - ease_of(f, 40, 46)])
        else:
            _rolls(ch, f, 'flute', out, ease_of(f, 22, 25))
    return c.layer(runs_down)


def clips(sk, mod):
    return [stagger(sk, mod), stagger(sk, mod, 2), slip(sk, mod), lamp_lit(sk, mod), death(sk, mod), death(sk, mod, 2)]
