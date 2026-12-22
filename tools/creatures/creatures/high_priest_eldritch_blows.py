"""
The blows of the High Priest's second body while it has its flute (docs/creature_models/high_priest.md; docs/CREATURE_REVIEWS.md §63;
Phase 16c, 2026-12-22). None of them is a man's: each is the mass of it drawn in, and let go. `priest_mask` bows and draws its whole
hide tight, then heaves the mask up before you and holds it there, and what is beneath it moves; `priest_fan` rears on a long breath in
and lets it go through the flute, the bell swung across; `priest_veil` sinks in under its own silk till nothing but the silk is there,
and `priest_silk` comes up out of it elsewhere, wound up, and is whirled right round, the robe and one paw flung out; at `summon` it
pipes with the one paw and makes signs with the other; at `priest_incense` it hooks up the silk before it, rears with it, and lets out
what is under the robe.

The mask, the veil and the silk come again when it has the lamp (`stage` 2): the same bulk does the same, and the lamp is in it. The lamp's
own blows: high_priest_eldritch_lamp.py. Frames and windows are the game's (build/game.json).
"""

from __future__ import annotations

from math import sin

import numpy as np

import high_priest_eldritch_slid as slid
from high_priest_eldritch_kit import (
    GAME, GRIP, HIPS, HUNG, LEANT, ROBE, around, blown, borne, bulk, bump, clip, drag, ease_of, edge, ends, grown, heaved, holding, laid_fall, life, lit,
    marked, pose, reach, rear, rolling, shrunk, shuddering, stand, stirring, swung, through,
)

MOVES = GAME['moves']


def _held(stage, plain, foot, **more):
    """What the right paw does: the flute's, or from the phase of the lamp on the lamp's, its foot at `foot`."""
    return lit(foot, **more) if stage >= 2 else plain


def mask_shown(sk, mod, stage=0):
    """The mask thrown up before you, and held; what is beneath it presses out against the silk, here and there."""
    move = MOVES['priest_mask']
    n, (a, b) = move['frames'], move['effect']['window']
    c = ends(clip('priest_mask', n, stage))
    bowed = pose(np.add(LEANT, (3, 4, 2, -2, 2, 8, 10)), np.add(HIPS, (-0.02, -0.05, -0.07)), 0.0, -4.0, -7.0, (16, 9, -4), left=stand('L', 0.55, 0.70, yaw=14),
                 right=_held(stage, borne(0.0, (-0.05, -0.09, -0.12), (-0.25, -0.88, 0.32)), (-0.36, 0.70, 0.88)))
    c.key(17, 'smooth', **bowed, curlL=(14.0,))
    c.key(a - 5, 'smooth', **pose(np.add(LEANT, (5, 6, 3, -2, 3, 11, 13)), np.add(HIPS, (-0.02, -0.07, -0.10)), 0.0, -5.0, -9.0, (19, 11, -5),
                                  left=stand('L', 0.55, 0.70, yaw=14),
                                  right=_held(stage, borne(0.0, (-0.07, -0.12, -0.15), (-0.30, -0.90, 0.24)), (-0.34, 0.66, 0.86))), curlL=(20.0,))
    shown = dict(lean=(4, 5, 5, 3, -3, -9, -10), hips=(0.0, -0.01, 0.06))
    up = _held(stage, borne(0.24, (-0.14, -0.10, -0.06), (-0.45, -0.70, 0.45)), (-0.37, 0.98, 0.86), out=(0.10, 0.12, 1.0))
    c.key(a + 1, 'snap', **rear(0.26, **shown, sway=2.0, twist=2.0, look=(-9, -2, 0), left=stand('L', 0.56, 0.74, yaw=16), right=up), curlL=(-6.0,))
    c.key(43, 'smooth', **rear(0.27, **shown, sway=4.0, twist=5.0, look=(-5, -9, 5), left=stand('L', 0.56, 0.74, yaw=16), right=up), curlL=(-3.0,))
    c.key(b + 1, 'smooth', **rear(0.24, **shown, sway=-1.0, twist=-3.0, look=(-3, 7, -4), left=stand('L', 0.56, 0.74, yaw=16), right=up), curlL=(0.0,))
    c.key(b + 15, 'smooth', **pose(np.add(LEANT, (3, 3, 2, 1, 1, 3, 4)), np.add(HIPS, (0.02, -0.035, 0.02)), 0.0, 3.0, 2.0, (6, 3, 1),
                                   left=stand('L', 0.54, 0.73, yaw=12), right=borne(0.0, (0.01, -0.05, 0.02))), curlL=(12.0,))
    life(c, 0.5, breaths=1, seed=1.0, stir=0.5)
    swung(c, ((0, 0.0), (a - 6, 9.0), (a + 1, 22.0), (a + 8, -13.0), (a + 15, 6.0), (b, -2.0), (b + 12, 7.0), (n - 8, -2.0), (n, 0.0)))

    def flesh(f, ch):
        heaved(ch, through(f, ((0, 0.0), (17, -0.55), (a - 4, -0.95), (a + 2, 0.95), (b - 4, 0.60), (b + 14, -0.35), (n, 0.0))))
        held = ease_of(f, a - 1, a + 4) * ease_of(f, b + 8, b - 4)
        stirring(ch, (f / 40.0) % 1.0, 2.3 * held, 0.7)
        ch.add('morph_blow', 0.26 * held * (0.65 + 0.35 * sin(0.42 * f)))
        shuddering(ch, f, 0.8 * bump(f, 12, a - 4, a) + 0.35 * held)
        rolling(ch, 0.05 + (f - a + 6) / 20.0, 1.0 * bump(f, a - 6, a + 2, a + 16))
    c.layer(flesh)
    return drag(c, lag=8, share=0.45)


def fan(sk, mod, stage=0):
    """Five notes on one breath: the whole hill filled with it, and let go through the flute, the bell swung across from its left."""
    move = MOVES['priest_fan']
    n, at = move['frames'], move['volley']['frame']
    c = ends(clip('priest_fan', n, stage))
    for f, much in ((0, 1.0), (at - 6, 1.0), (at, 0.55), (at + 13, 1.0), (n, 1.0)):  # (how far the mask stays at the flute as the breast sways back)
        c.key(f, 'smooth', piping=(much,))
    c.key(13, 'smooth', **rear(0.42, twist=-3.0, look=(5, -4, 2), right=blown((-0.21, 1.60, 0.67), (0.10, -0.80, 0.60)),
                               left=reach('L', (0.62, 0.52, 0.55), (0.10, -0.55, 0.83), (-0.30, -0.80, -0.50), (0.9, -0.1, -0.5))))
    c.key(33, 'smooth', **rear(0.84, (-3, -4, -5, -6, -6, 6, 4), (0.0, 0.0, -0.05), 0.0, 2.5, 5.0, (-6, 6, 3),
                               right=blown((-0.05, 1.80, 0.28), (0.44, -0.34, 0.83), (0.40, 0.62, 0.45), (1.0, -0.15, -0.35)),
                               left=reach('L', (0.74, 0.86, 0.22), (0.30, -0.40, 0.86), (-0.20, -0.86, -0.46), (0.9, 0.1, -0.5))))
    c.key(at - 6, 'smooth', **rear(0.86, (-4, -5, -6, -7, -7, 8, 5), (0.0, 0.01, -0.06), 0.0, 3.0, 6.0, (-7, 7, 4),
                                   right=blown((-0.04, 1.81, 0.26), (0.48, -0.30, 0.82), (0.40, 0.62, 0.45), (1.0, -0.12, -0.35)),
                                   left=reach('L', (0.76, 0.90, 0.20), (0.34, -0.36, 0.86), (-0.20, -0.88, -0.44), (0.9, 0.1, -0.5))))
    bell = np.asarray(move['volley']['at'], float)
    way = np.array([0.11, -0.64, 0.76]) / np.linalg.norm([0.11, -0.64, 0.76])
    c.key(at, 'in', **rear(0.58, (2, 3, 3, 3, 2, 2, 2), (0.0, -0.01, 0.0), 0.0, 1.0, 0.0, (3, 2, 0),
                           right=blown(bell - 0.77 * way + [-0.01, 0.0, 0.02], way, (0.60, 0.60, 0.42)),
                           left=reach('L', (0.66, 0.66, 0.46), (0.12, -0.50, 0.86), (-0.20, -0.84, -0.50), (0.9, 0.0, -0.5))))
    c.key(at + 13, 'out', **rear(0.34, (4, 5, 5, 4, 3, 2, 1), (0.0, -0.02, 0.02), 0.0, 4.0, -9.0, (7, -7, 3),
                                 right=blown((-0.17, 1.52, 0.80), (-0.46, -0.55, 0.70)),
                                 left=stand('L', 0.56, 0.80, yaw=12, pitch=4)))
    c.key(at + 27, 'smooth', **pose(np.add(LEANT, (4, 5, 4, 2, 1, 2, 3)), np.add(HIPS, (0.02, -0.05, 0.02)), 0.0, 4.0, -4.0, (7, -2, 2),
                                    left=stand('L', 0.55, 0.78, yaw=11),
                                    right=borne(0.04, (-0.04, -0.03, 0.0), (-0.30, -0.80, 0.52))), curlL=(12.0,))
    life(c, 0.4, breaths=1, seed=2.0, stir=0.6)
    swung(c, ((0, 0.0), (7, 3.0), (15, 13.0), (24, 13.0), (at - 5, 15.0), (at + 4, -9.0), (at + 14, 9.0), (at + 26, -4.0), (n, 0.0)))  # (back behind the paw as that goes up)

    def breath_let_go(f, ch):
        v = through(f, ((0, 0.0), (9, -0.45), (at - 9, 1.0), (at - 1, 1.0), (at + 24, -0.95), (at + 36, -0.35), (n, 0.0)))
        heaved(ch, v)
        grown(ch, 'throat', 0.16 * ease_of(f, 14, at - 8) * ease_of(f, at + 20, at))
        notes = sum(bump(f, at - 2 + 4 * k, at + 4 * k, at + 4 + 4 * k) for k in range(5))  # (five, one after another, in its throat and at the silk before it)
        grown(ch, 'throat', 0.12 * notes)
        ch.add('morph_blow', 0.16 * notes)
        rolling(ch, 0.1 + 1.0 * (f - 14) / 28.0, 0.9 * bump(f, 12, 28, at))
        ch.add('curlR', (-9.0 * notes,))
        shuddering(ch, f, 0.5 * ease_of(f, at - 14, at - 4) * ease_of(f, at + 4, at))
    c.layer(breath_let_go)
    return drag(marked(c, move), lag=8, share=0.5)


# --- gone into its silk, and out of it ----------------------------------------------------------------------------------------------------
def _coiled(stage):
    """Come up elsewhere, low and wound to its left: where the one clip ends and the other begins."""
    return {**pose(np.add(LEANT, (6, 7, 4, -2, -2, 4, 6)), np.add(HIPS, (0.0, -0.09, 0.03)), 0.0, 4.0, 13.0, (8, 14, 0),
                   left=reach('L', (0.60, 0.42, 0.52), (0.10, -0.25, 0.96), (-0.15, -0.95, -0.25), (0.9, 0.2, -0.5)),
                   right=_held(stage, borne(0.0, (0.04, -0.18, -0.10), (-0.35, -0.80, 0.42)), (-0.30, 0.66, 0.84))),
            **GRIP, 'at_robe': ROBE, 'root_rot': (0.0, 22.0, 0.0), 'curlL': (18.0,), 'size': (0.86,)}


def _made_small(f, ch, stage):
    """The `size` keyed for it: its trunk and its limbs drawn in to that, the mask whole on it, let down to the silk."""
    g = float(ch.v('size', (1.0,))[0])
    shrunk(ch, **bulk(g), small_armL=0.25 + 0.75 * g, small_armR=0.25 + 0.75 * g, small_pawL=0.35 + 0.65 * g, small_pawR=0.35 + 0.65 * g,
           small_held=0.35 + 0.65 * g)


def veil(sk, mod, stage=0):
    """It draws in under its own silk: the hill sinks into its robe as if there were a floor below the floor, the folds close over it, the
    mask is let down on them, and there is nothing in it. Elsewhere the silk fills again."""
    move = MOVES['priest_veil']
    n, gone = move['frames'], move['effect']['window'][0]
    c = ends(clip('priest_veil', n, stage), 0)
    c.key(0, 'smooth', size=(1.0,))
    c.key(9, 'out', **pose(np.add(LEANT, (-8, -9, -7, -4, -2, 0, 2)), np.add(HIPS, (0.0, 0.03, 0.02)), 0.0, 0.0, -4.0, (-4, -5, 2),
                           left=reach('L', (0.50, 0.50, 0.64), (-0.10, -0.60, 0.80), (-0.60, -0.62, -0.50), (0.9, 0.2, -0.4)),
                           right=_held(stage, borne(0.05, (0.03, -0.04, -0.05)), (-0.33, 0.82, 0.90))), curlL=(40.0,), size=(1.0,), at_robe=ROBE)
    sunk = pose((16, 40, 62, 70, 66, 48, 34), (0.0, -0.13, -0.24), 0.0, 0.0, 0.0, (4, 0, 0),
                left=reach('L', (0.34, 0.36, 0.40), (-0.35, -0.30, 0.88), (-0.55, -0.80, -0.30), (0.9, 0.3, -0.4)),
                right=_held(stage, borne(0.0, (0.05, -0.43, -0.33), (-0.55, -0.60, 0.50)), (-0.22, 0.46, 0.55)))
    c.key(gone - 5, 'in', **sunk, curlL=(60.0,), size=(0.46,), at_robe=ROBE)
    c.key(gone + 1, 'out', **sunk, curlL=(60.0,), size=(0.36,), at_robe=ROBE, root_rot=(0.0, 0.0, 0.0))
    c.key(n, 'smooth', **_coiled(stage))
    life(c, 0.4, breaths=1, seed=0.5, stir=0.5)

    def into_the_silk(f, ch):
        down = ease_of(f, 7, gone - 3) * ease_of(f, n, gone + 3)
        heaved(ch, -0.9 * bump(f, 0, gone, n) + 0.45 * bump(f, gone + 4, gone + 14, n))
        laid_fall(ch, 0.95 * down)
        ch['hang'] = np.array([0.88 + 0.12 * down])
        for k in range(slid.FOLDS):  # the folds come up and close over it, one after another, and lie down as it is gone
            lift = bump(f, 6 + 0.7 * k, 17 + 0.5 * k, gone + 3)
            swell = bump(f, gone + 2 + 0.4 * k, gone + 10 + 0.4 * k, n)
            ch.add(f'at_fold{k}', np.array([0.0, 0.15 * lift - 0.05 * down + 0.05 * swell, 0.0]) - around(k) * (0.14 * down - 0.05 * swell))
            ch.add(f'at_hem{k}', around(k) * (0.05 * swell - 0.04 * down) + [0.0, 0.03 * lift, 0.0])
        _made_small(f, ch, stage)
    return c.layer(into_the_silk)


def whirl(sk, mod, stage=0):
    """Wound to its left and drawn tight, then let go: once round to its right, the hill first, the left paw flung out flat and leading, the
    robe standing out all round after it; the paw comes down and stops it."""
    move = MOVES['priest_silk']
    n, (a, b) = move['frames'], move['hit']['window']
    c = marked(clip('priest_silk', n, stage), move)
    start = _coiled(stage)
    c.key(0, **start)
    wound = pose(np.add(LEANT, (9, 11, 7, 0, 0, 6, 8)), np.add(HIPS, (0.0, -0.13, 0.05)), 0.0, 7.0, 19.0, (12, 19, -3),
                 left=reach('L', (0.42, 0.48, 0.66), (-0.42, -0.10, 0.90), (-0.42, -0.88, -0.22), (0.9, 0.2, -0.4)),
                 right=_held(stage, borne(0.0, (0.07, -0.22, -0.13), (-0.40, -0.76, 0.40)), (-0.28, 0.62, 0.80)))
    c.key(19, 'smooth', **wound, root_rot=(0.0, 36.0, 0.0), size=(0.74,), curlL=(34.0,), at_robe=ROBE)
    c.key(26, 'smooth', **wound, root_rot=(0.0, 39.0, 0.0), size=(0.72,), curlL=(36.0,), at_robe=ROBE)
    flung = rear(0.42, (2, 3, 3, 2, 0, -3, -4), (0.05, 0.02, 0.03), 0.0, 8.0, -12.0, (-4, -10, 4),
                 left=reach('L', (1.06, 0.74, 0.22), (0.96, -0.12, 0.26), (0.10, -0.52, 0.85), (0.4, 0.5, -0.8)),
                 right=_held(stage, borne(0.42, (-0.20, -0.18, -0.12), (-0.75, -0.55, 0.20)), (-0.52, 0.98, 0.55), out=(-0.35, 0.10, 0.9)))
    c.key(a + 1, 'in', **flung, size=(1.0,), curlL=(-8.0,), spreadL=(16.0,))
    c.key(b + 4, 'linear', **flung, size=(1.0,), curlL=(-6.0,), spreadL=(14.0,))
    c.key(46, 'smooth', **pose(np.add(LEANT, (-2, -1, 1, 2, 2, 0, -2)), np.add(HIPS, (0.05, -0.02, 0.02)), 0.0, 6.0, -8.0, (2, -10, 3),
                               left=stand('L', 0.70, 0.62, yaw=24, pitch=-8, up=0.10),
                               right=borne(0.06, (-0.10, -0.06, -0.04), (-0.45, -0.75, 0.40))), size=(1.0,), curlL=(-4.0,), spreadL=(12.0,))
    c.key(51, 'in', **pose(np.add(LEANT, (4, 5, 5, 4, 2, 0, -1)), np.add(HIPS, (0.06, -0.06, 0.03)), 0.0, 7.0, 4.0, (6, -4, 3),
                           left=stand('L', 0.64, 0.68, yaw=18),
                           right=borne(0.0, (-0.03, -0.06, 0.0), (-0.28, -0.82, 0.46))), size=(1.0,), curlL=(10.0,), spreadL=(10.0,))
    c.key(63, 'smooth', **pose(np.add(LEANT, (1, 2, 2, 2, 1, 1, 1)), np.add(HIPS, (-0.02, -0.025, 0.0)), 0.0, -2.0, 3.0, (3, 4, -1),
                               left=stand('L', 0.57, 0.71, yaw=12, pitch=5),
                               right=borne(0.0, (0.01, -0.02, 0.01))), size=(1.0,), curlL=(8.0,), at_robe=ROBE)
    c.key(n, 'smooth', **pose(), **GRIP, at_robe=ROBE, size=(1.0,))
    for f, ease, yaw in ((a, 'in', -8.0), (b + 1, 'linear', -182.0), (45, 'out', -338.0), (52, 'smooth', -366.0), (n, 'smooth', -360.0)):
        c.key(f, ease, root_rot=(0.0, yaw, 0.0))
    turned = sorted(c.keys['root_rot'], key=lambda k: k[0])
    life(c, 0.4, breaths=1, seed=2.4, stir=0.5)

    def yaw_at(f):
        from keykit import _sample
        return float(np.asarray(_sample(turned, min(max(f, 0.0), n), 0))[1])

    def silk(f, ch):
        speed = min(1.0, abs(yaw_at(f + 0.5) - yaw_at(f - 0.5)) / 26.0)
        late = float(np.clip(yaw_at(f - 1.8) - yaw_at(f), -40.0, 40.0)) * ease_of(f, n - 4, n - 16)
        ch.add('robe', (0.0, late, 0.0))
        out = 0.20 * speed + 0.10 * bump(f, b, 44, 58)
        for k in range(slid.FOLDS):
            shake = 0.35 * sin(1.1 * k + 0.55 * f) * speed
            ch.add(f'at_fold{k}', around(k) * out * (0.75 + 0.3 * shake) + [0.0, 0.12 * speed * (1.0 + 0.5 * shake) - 0.03 * bump(f, 44, 52, 66), 0.0])
            ch.add(f'at_hem{k}', around(k) * out * 0.9 + [0.0, 0.20 * speed * (1.0 + shake), 0.0])
            ch.add(f'hem{k}', (0.0, 0.8 * late, 0.0))
        heaved(ch, through(f, ((0, 0.0), (20, -0.9), (a - 3, -1.0), (a + 3, 0.9), (44, 0.4), (54, -0.45), (n, 0.0))))
        shuddering(ch, f, 0.8 * bump(f, 8, a - 4, a))
        rolling(ch, 1.05 - (f - 50) / 18.0, 0.9 * bump(f, 48, 56, 70))
        for k in range(1, 5):  # the fall before stands out sideways as it goes round
            ch.add(f'maskF{k}', (-6.0 * speed, 0.0, -(16.0 if k == 1 else 6.0) * speed))
        _made_small(f, ch, stage)
    return c.layer(silk)


# --- the flute's, and the silk's -----------------------------------------------------------------------------------------------------------
def summon(sk, mod, stage=0):
    """It pipes with the one paw and makes signs with the other, bare: round, in to the breast, down, and thrown open to what comes."""
    move = MOVES['summon']
    n, at = move['frames'], move['effect']['window'][0]
    c = ends(clip('summon', n, stage))
    c.base['piping'] = np.array([1.0])  # (the mask stays at the flute as the breast sways back)
    signs = (  # frame, how it comes to it, how far it is reared, sway, twist, the mask's way, the left wrist, its lobes, its palm, curl, how far aside its lips are
        (13, 'smooth', 0.55, 2.0, 5.0, (3, 5, -2), (0.66, 0.92, 0.52), (0.10, 0.10, 0.98), (-0.25, -0.95, 0.10), 10.0, -0.06),
        (22, 'smooth', 0.74, -4.0, 9.0, (-2, 9, -4), (0.62, 1.52, 0.42), (-0.05, 0.80, 0.58), (-0.72, -0.25, 0.60), 16.0, -0.11),
        (30, 'smooth', 0.78, 1.0, -6.0, (2, -5, 3), (0.24, 1.34, 0.62), (-0.55, 0.50, 0.66), (-0.45, -0.60, -0.10), 46.0, -0.18),
        (36, 'smooth', 0.70, 3.0, -9.0, (7, -7, 4), (0.42, 0.98, 0.56), (0.02, 0.05, 1.0), (-0.30, -0.95, 0.05), 40.0, -0.18),
        (at + 1, 'snap', 0.80, 5.0, 7.0, (-9, 3, 2), (0.66, 1.46, 0.60), (0.22, 0.66, 0.72), (-0.10, -0.70, 0.70), -8.0, -0.06),
        (55, 'smooth', 0.76, 3.0, 6.0, (-5, 6, 1), (0.68, 1.42, 0.58), (0.26, 0.62, 0.74), (-0.12, -0.72, 0.66), 0.0, -0.07),
    )
    for f, ease, t, sway, twist, look, wrist, out, palm, curl, aside in signs:
        mouth = np.array([aside, 1.34 + 0.58 * t, 0.95 - 0.70 * t])
        c.key(f, ease, **rear(t, sway=sway, twist=twist, look=look, left=reach('L', wrist, out, palm, (0.9, -0.4, -0.3)),
                              right=blown(mouth, (0.04 + 0.01 * twist, -0.70, 0.62))), curlL=(curl,), spreadL=(16.0 if curl < 5 else 4.0,))
    c.key(68, 'smooth', **pose(np.add(LEANT, (1, 2, 3, 3, 2, 1, 0)), np.add(HIPS, (0.03, -0.03, 0.02)), 0.0, 5.0, 2.0, (5, -3, 2),
                               left=stand('L', 0.55, 0.76, yaw=12, pitch=-4),
                               right=borne(0.04, (-0.02, -0.03, 0.0), (-0.22, -0.82, 0.50))), curlL=(4.0,), spreadL=(8.0,))
    life(c, 0.5, breaths=2, seed=0.9, stir=0.8)
    swung(c, ((0, 0.0), (12, -5.0), (24, 4.0), (at - 2, 3.0), (at + 4, -10.0), (at + 12, 6.0), (62, -5.0), (n, 0.0)))

    def piping(f, ch):
        heaved(ch, through(f, ((0, 0.0), (10, 0.45), (at - 6, -0.55), (at + 3, 0.85), (58, 0.25), (68, -0.35), (n, 0.0))))
        fifes = ease_of(f, 10, 15) * ease_of(f, 60, 52) * (0.5 + 0.5 * sin(0.9 * f))
        grown(ch, 'throat', 0.10 * fifes)
        ch.add('curlR', (-7.0 * fifes,))
        shuddering(ch, f, 0.45 * bump(f, at - 1, at + 3, 58))
        rolling(ch, 0.1 + (f - at + 8) / 18.0, 0.9 * bump(f, at - 8, at, at + 12))
    c.layer(piping)
    return drag(c, lag=8, share=0.5)


def incense(sk, mod, stage=0):
    """The left paw takes the edge of the silk before it; it rears back on its haunches, the whole front of the robe hitched up in the paw,
    and what was under the robe is let out along the floor; it pumps twice more, and drops the silk."""
    move = MOVES['priest_incense']
    n, at = move['frames'], move['cloud']['frame']
    c = ends(clip('priest_incense', n, stage))
    squat = -0.15  # metres its haunch goes down as the hem goes up: it sits on the floor
    c.key(16, 'smooth', **pose(np.add(LEANT, (4, 5, 1, -4, -4, 4, 8)), np.add(HIPS, (0.0, -0.06, -0.10)), 0.0, 5.0, -8.0, (14, 6, 2),
                               left=reach('L', (0.34, 0.36, 0.42), (-0.10, -0.42, 0.90), (-0.75, -0.55, -0.30), (0.95, 0.2, -0.3)),
                               right=borne(0.0, (-0.10, -0.02, -0.10), (-0.45, -0.80, 0.30))), curlL=(24.0,))
    c.key(29, 'smooth', **pose(np.add(LEANT, (6, 6, 0, -6, -5, 5, 10)), np.add(HIPS, (0.0, -0.08, -0.12)), 0.0, 6.0, -10.0, (17, 8, 2),
                               left=reach('L', (0.36, 0.62, 0.44), (-0.25, -0.84, 0.34), (-0.50, -0.15, -0.82), (0.95, 0.1, -0.4)),
                               right=borne(0.0, (-0.12, -0.04, -0.12), (-0.50, -0.78, 0.26))), curlL=(62.0,))
    c.key(at - 2, 'in', **rear(0.86, (-3, -4, -4, -4, -3, -4, -6), (0.0, squat, -0.02), 0.0, -3.0, 4.0, (-8, -4, 2), left=HUNG,
                               right=borne(0.86, (-0.16, 0.10, 0.02), (-0.70, -0.45, 0.40))), curlL=(66.0,))
    c.key(at + 6, 'out', **rear(0.98, (-5, -6, -6, -6, -5, -6, -8), (0.0, squat, -0.03), 0.0, -5.0, 7.0, (-12, -6, 3), left=HUNG,
                                right=borne(0.98, (-0.20, 0.16, 0.02), (-0.78, -0.30, 0.42))), curlL=(66.0,))
    c.key(64, 'smooth', **rear(0.90, (-2, -3, -3, -3, -3, -3, -4), (0.0, squat + 0.02, -0.02), 0.0, -2.0, 4.0, (-6, 3, 0), left=HUNG,
                               right=borne(0.90, (-0.16, 0.10, 0.0), (-0.65, -0.48, 0.44))), curlL=(62.0,))
    c.key(75, 'smooth', **rear(0.55, sway=3.0, twist=0.0, look=(4, 4, 0),
                               left=reach('L', (0.60, 0.78, 0.58), (0.05, -0.30, 0.95), (-0.35, -0.90, -0.25), (0.9, 0.0, -0.4)),
                               right=borne(0.55, (-0.06, 0.02, 0.0), (-0.38, -0.72, 0.46))), curlL=(8.0,))
    c.key(86, 'in', **pose(np.add(LEANT, (4, 5, 5, 4, 2, 0, -1)), np.add(HIPS, (0.03, -0.06, 0.03)), 0.0, 5.0, 2.0, (6, 1, 1),
                           left=stand('L', 0.55, 0.76, yaw=12),
                           right=borne(0.0, (-0.02, -0.06, 0.02))), curlL=(10.0,))
    life(c, 0.4, breaths=1, seed=1.6, stir=0.7)
    swung(c, ((0, 0.0), (20, 6.0), (30, 8.0), (at + 1, -14.0), (at + 9, 8.0), (62, -3.0), (74, -9.0), (88, 6.0), (n, 0.0)))

    def silk(f, ch):
        up = ease_of(f, 29, at) * ease_of(f, 76, 65)
        hooks = bump(f, 14, 28, 40)
        for k, share in ((0, 1.0), (1, 0.95), (2, 0.42), (9, 0.60), (8, 0.18)):
            late = ease_of(f, 29 + 2 * abs(k - 1 if k < 5 else 9 - k + 2), at + 3 * (share < 0.7)) * ease_of(f, 77 + 2 * (share < 0.7), 64)
            ch.add(f'at_fold{k}', np.array([0.0, 0.40 * share * late - 0.05 * bump(f, 72, 80, 92),
                                            0.0]) + around(k) * (0.10 * share * late + 0.05 * hooks * share))
            ch.add(f'fold{k}', (-24.0 * share * late * float(np.cos(0.628 * k)), 0.0, 24.0 * share * late * float(np.sin(0.628 * k))))
            ch.add(f'at_hem{k}', np.array([0.0, 0.05 * late, 0.03 * sin(0.35 * f + k) * up]))
        pumps = bump(f, 52, 57, 62) + 0.8 * bump(f, 60, 65, 70)
        heaved(ch, through(f, ((0, 0.0), (20, -0.6), (32, -0.95), (at, 1.0), (54, -0.2), (68, 0.1), (86, -0.4), (n, 0.0))) + 0.75 * pumps)
        grown(ch, 'belly', 0.16 * (bump(f, 38, at, 56) + pumps))
        rolling(ch, 1.05 - (f - 36) / 16.0, 1.0 * bump(f, 34, at - 2, 54))
        shuddering(ch, f, 0.5 * bump(f, 18, 30, 36) + 0.4 * pumps)
    c.layer(silk)
    drag(c, lag=8, share=0.35)

    def in_the_paw(f, ch):  # what holds the silk goes with it, till it is let fall
        on = ease_of(f, 20, 30) * ease_of(f, 71, 64)
        up = ease_of(f, 30, at)
        out, palm = np.array([-0.25, -0.84 + 0.51 * up, 0.34 + 0.55 * up]), np.array([-0.50, -0.15 - 0.20 * up, -0.82 + 0.07 * up])
        for k, share in ((0, 0.6), (1, 1.0), (2, 0.6)):  # (drawn out from its side, and the paw with it)
            ch.add(f'at_fold{k}', around(k) * 0.13 * share * on)
        held = holding('L', edge(ch, 24.0), out, palm, (0.95, 0.15 - 0.55 * up, -0.35))
        for name, value in held.items():
            ch[name] = ch.v(name) * (1.0 - on) + np.asarray(value, float) * on
    return c.layer(in_the_paw)


def clips(sk, mod):
    out = [make(sk, mod, stage) for stage in (0, 2) for make in (mask_shown, veil, whirl)]
    return out + [make(sk, mod) for make in (fan, summon, incense)]
