"""
What is done to Ghatanothoa, and what it does but once (docs/creature_models/ghatanothoa.md): struck from each side, knocked off its hold,
risen out of the floor of its crypt, brought to half its life, and killed.

A blow to a hill of flesh is a dent that runs round it: the lids on that side shut, the masses rock one after another. It comes "slithering
up from the sightless depths": the ends of its skirt first, feeling for the edge; then the whole of it between them, its eyes shut; and they
open one after another, for that is the danger of it. At half its life it draws itself in, shuddering; the four arms in front of it rear up
and are driven down through the floor; the trunk comes uncoiled from about its face and stands. Nothing wounds it there, so it does not
bleed (docs/PHASE_CHANGES.md). Dying, its eyes shut one after another, and the trunk falls slack across the front of it.
"""

from __future__ import annotations

from math import cos, exp, sin, tau

import numpy as np

import ghatanothoa_limbs as parts
import ghatanothoa_pose as pose
import hose
from ghatanothoa_blows import DOWN_ROUND, HAUL, cast, gestures, keyed, lid_keys, quake, stretch, trunk_keys
from ghatanothoa_clips import CHAIN, MOVES, alive, begun, ends, home
from ghatanothoa_trunk import mixed, run
from hose_keys import put, ramp, smooth
from keykit import Clip

ROCKS = {'body': 0.20, 'mass0': 0.30, 'mass1': 0.55, 'mass2': 0.80, 'crown': 1.0, 'face': 0.35}  # how far each part of the heap goes with a blow


# --- struck ---

def rocked(away, turn, much=1.0):
    """The heap knocked `away` (metres, at its crown) and turned (degrees), each mass by its share."""
    out = {}
    for m, k in ROCKS.items():
        out[m] = 0.45 * much * k * np.asarray(away, float)
        out[m + '_rot'] = 0.40 * much * k * np.asarray(turn, float)
    return out


def struck(name, away, turn, lids, side, seed):
    """Struck: a dent in the flank on that `side` (+1 its left, -1 its right, 0 before or behind) that runs round it, the masses rocking after it."""
    n = 28
    c = begun(name, n, 0)
    keyed(c, [(7, 'smooth', rocked(away, turn)), (15, 'smooth', rocked(away, turn, -0.40)), (21, 'smooth', rocked(away, turn, 0.15))])
    lid_keys(c, [(6, 'smooth', lids), (13, 'smooth', 0.75 * np.asarray(lids) + 0.05), (22, 'smooth', pose.LIDS)])

    def layer(f, ch):
        fade = 1.0 - ramp(f, 16, n)
        for s, o in (('L', 1.0), ('R', -1.0)):
            for k in range(4):
                near = 0.5 + 0.5 * o * side if side else 0.5
                t = f - 2.0 * (k // 2) - 3.0 * (1.0 - near)
                if t > 0:
                    ch.add(f'swell{s}{k}', fade * (0.62 * near + 0.18) * smooth(t / 3.0) * exp(-t / 9.0) * -cos(tau * t / 12.0))
        clench = ramp(f, 0, 5) * (1.0 - ramp(f, 9, 26))
        for i, a in enumerate(parts.NAMES):
            ch[a + '_curl'] = np.asarray(ch[a + '_curl'], float) * [1.0 + 0.10 * clench, 1.0 + clench * (0.22 + 0.10 * sin(1.9 * i + seed))]
        ch.add('trunk_end', fade * smooth(f / 4.0) * np.array([7.0 * sin(tau * f / 13.0 + seed), 9.0 * cos(tau * f / 15.0 + seed)]))
    c.layer(layer)
    return ends(alive(c, seed, 0.2, eyes=0.0, stir=0.0))


def hurts():
    """From its front, its back, its left and its right (what a flinch adds is laid over whatever it does: models/modelPlayer.ts)."""
    return [struck('hurt_front', (0.0, 0.05, -0.75), (-7.0, 0.0, 0.0), (0.80, 0.90, 0.80), 0, 0.1), struck('hurt_back', (0.0, -0.05, 0.70), (6.5, 0.0, 0.0), (0.50, 0.55, 0.50), 0, 0.9),
            struck('hurt_left', (-0.75, 0.0, -0.10), (0.0, -3.0, 7.0), (0.95, 0.55, 0.30), 1, 1.7), struck('hurt_right', (0.75, 0.0, -0.10), (0.0, 3.0, -7.0), (0.30, 0.55, 0.95), -1, 2.5)]


def stagger(stage):
    """Knocked off its hold: the heap rocks back and to its right, its near side lifted, four of its tentacles torn up and groping; and it comes
    down again on them, shut-eyed, the flesh going on after the rest has stopped."""
    n = MOVES['stagger']['frames']
    c = begun('stagger', n, stage)
    keyed(c, [
        (10, 'smooth', {'body': (-0.22, 0.20, -0.36), 'body_rot': (-4.0, 2.6, 3.2), 'mass0_rot': (-1.2, 1.0, 0.8), 'mass1_rot': (-2.0, 1.4, 1.2), 'mass2_rot': (-2.4, 1.4, 1.6), 'crown_rot': (-1.6, 0.0, 1.2), 'face_rot': (-3.0, -4.0, 0.0), 'sag': 0.0}),
        (20, 'smooth', {'body': (-0.05, 0.0, -0.15), 'body_rot': (0.8, -0.6, -0.6), 'mass0_rot': (0.7, 0.0, -0.4), 'mass1_rot': (1.8, -0.8, -1.1), 'mass2_rot': (2.6, -1.1, -1.8), 'crown_rot': (2.0, 0.0, -1.5), 'face_rot': (4.0, 2.0, 0.0), 'sag': 0.16}),
        (28, 'smooth', {'body': (0.0, 0.0, 0.0), 'body_rot': (-0.4, 0.0, 0.3), 'mass0_rot': (-0.3, 0.0, 0.0), 'mass1_rot': (-0.8, 0.0, 0.6), 'mass2_rot': (-1.2, 0.0, 1.0), 'crown_rot': (-1.0, 0.0, 0.8), 'face_rot': (1.0, 0.0, 0.0), 'sag': 0.10}),
    ])
    lid_keys(c, [(7, 'smooth', (0.90, 0.95, 0.88)), (16, 'smooth', (0.70, 0.88, 0.60)), (26, 'smooth', (0.30, 0.45, 0.28))])
    if stage:
        keyed(c, [(9, 'smooth', {'trunk_sway': (12.0, -9.0), 'trunk_end': (6.0, -12.0)}), (20, 'smooth', {'trunk_sway': (-6.0, 6.0), 'trunk_end': (-12.0, 12.0)}), (28, 'smooth', {'trunk_sway': (0.0, 1.0), 'trunk_end': (-3.0, 3.0)})])
    else:
        trunk_keys(c, [(10, 'smooth', mixed(('coil', 0.84), ('out', 0.16))), (22, 'smooth', mixed(('coil', 0.95), ('out', 0.05)))], stage)
        keyed(c, [(9, 'smooth', {'trunk_end': (14.0, -8.0)}), (20, 'smooth', {'trunk_end': (-10.0, 10.0)}), (28, 'smooth', {'trunk_end': (2.0, -1.0)})])
    torn = []
    for a, go, high in (('skirtL1', 0.5, 34.0), ('skirtL3', 2.0, 26.0), ('skirtR2', 3.0, 18.0), ('skirtL5', 1.0, 22.0)):
        b, s = parts.bearing(a), parts.side(a)
        torn.append(cast(a, stage, go, [(10.0 + go, (b, b - 10.0 * s, b - 26.0 * s), (14.0, high, high + 34.0), 1.0), (19.0 + go, (b, b + 6.0 * s, b + 22.0 * s), (-16.0, -8.0, 16.0), 1.0), (24.0, (b, b + 8.0 * s, b + 20.0 * s), (-22.0, -12.0, 0.0), 1.0)], 22.0, n - 0.5))

    def layer(f, ch):
        for each in torn:
            each(f, ch)
    c.layer(layer)
    gestures(c, stage)
    quake(c, 19, 0.6, 12.0, 10.0)
    c.mark(snd_suck=[3], snd_crush=[19])
    return ends(alive(c, 0.8, 0.2, eyes=0.0, stir=0.0))


# --- risen ---

RISES = 11.6  # metres it comes up by
EDGE = 7.3  # metres from its middle that its tentacles come up at first: outside all of the heap that comes up between them
DRAWN = 0.62  # and how much longer than they are they are drawn, reaching up from so far under it
BOWED = 1.22  # how much of one hangs from the heap to the edge, beside straight: out from under it first, and then up
DARK, SETTLED = 40, 318  # the frame its scene is no longer black by, and the one it has settled by
DOWN = ((0, SETTLED), (2, 306), (5, 299), (9, 188), (11, 178), (14, 146), (18, 128), (23, 100), (38, 58), (DARK, DARK))  # before that: (frame, the one of its coming up it is at), its bones turning as evenly as may be
REACHES = {a: 8.0 + 34.0 * ((0.618 * i) % 1.0) for i, a in enumerate(parts.NAMES)}  # the frame each end comes over the edge


class Rising(Clip):
    """A clip that has first to go under the floor it comes up out of: before `DARK`, unseen, it goes down by the way it will come (`DOWN`)."""

    def at(self, f):
        return super().at(f if f >= DARK else self.frames if f <= 0 else float(np.interp(f, *np.transpose(DOWN))))


def arrive():
    """Its rising (cutscenesBoss.ts `ghatanothoa`, begun with it, in the dark): the ends of the skirt come up out of the floor, each after its own time, feel
    about and lay hold; the heap wells up between them, blind, its trunk wound about its brow; it settles, and the trunk slips off that,
    down its flank and round to the front of it; and the lids are drawn back, its left, its right, and the middle one last."""
    n = 470
    c = Rising('arrive', n, base=pose.base(0))
    keyed(c, [(DARK, 'smooth', {'body': (0.0, -RISES - 1.0, 0.0), 'body_rot': (6.0, -10.0, 0.0), 'up': 0.6}), (DARK + 2, 'smooth', {'body': (0.0, -RISES, 0.0), 'body_rot': (6.0, -10.0, 0.0), 'up': 0.6}),
              (92, 'smooth', {'body': (0.25, -0.66 * RISES, -0.2), 'body_rot': (-4.0, -6.0, 4.0), 'up': 0.5}), (150, 'smooth', {'body': (-0.25, -0.26 * RISES, 0.0), 'body_rot': (3.0, 3.0, -4.0), 'up': 0.7}),
              (204, 'smooth', {'body': (0.0, 0.35, 0.1), 'body_rot': (-2.0, 0.0, 1.0), 'up': 0.9}), (236, 'smooth', {'body': (0.0, 0.0, 0.0), 'body_rot': (0.5, 0.0, 0.0), 'up': 0.0}),
              (262, 'smooth', {'body': (0.0, 0.0, 0.0), 'body_rot': (0.0, 0.0, 0.0), 'up': 0.0})])
    keyed(c, [(204, 'smooth', {'sag': 0.0}), (244, 'smooth', {'sag': 0.42}), (290, 'smooth', {'sag': 0.16}), (330, 'smooth', {'sag': 0.0})])
    lid_keys(c, [(DARK, 'smooth', (1.0, 1.0, 1.0)), (262, 'linear', (1.0, 1.0, 1.0)), (276, 'smooth', (0.90, 1.0, 1.0)), (318, 'smooth', (-0.30, 1.0, 1.0)), (326, 'smooth', (-0.30, 1.0, 0.92)),
                 (362, 'smooth', (-0.24, 1.0, -0.30)), (374, 'smooth', (-0.24, 0.92, -0.28)), (410, 'smooth', (-0.22, -0.34, -0.24)), (440, 'smooth', (0.05, 0.02, 0.05))])
    keyed(c, [(262, 'smooth', {'gaze': (-6.0, 0.0), 'face_rot': (3.0, 0.0, 0.0)}), (400, 'smooth', {'gaze': (4.0, 0.0), 'face_rot': (0.0, 0.0, 0.0)}), (440, 'smooth', {'gaze': (1.0, 0.0), 'face_rot': (0.0, 0.0, 0.0)})])
    for f, shape in run((DOWN_ROUND, 216, SETTLED)):  # (and wound about its brow before that)
        c.key(f, 'linear', trunk=shape)
    for f, low in ((0, 24.0), (200, 24.0), (240, 0.0), (n, 0.0)):
        c.key(f, 'smooth', trunk_low=(low,))
    keyed(c, [(SETTLED, 'smooth', {'trunk_end': (0.0, 0.0)}), (330, 'smooth', {'trunk_end': (-4.0, 2.0)}), (350, 'smooth', {'trunk_end': (0.0, 0.0)})])

    def layer(f, ch):
        sunk = -float(ch.v('body')[1]) / RISES  # (1: all of it under the floor)
        under = smooth((sunk - 0.02) / 0.42)
        for i, a in enumerate(parts.NAMES):
            h, b, t = home(a, 0), parts.bearing(a), DARK + REACHES[a]
            come = ramp(f, t, t + 26.0)
            feel = come * (1.0 - ramp(f, 210, 250))
            r = EDGE + (np.hypot(h['p'][0], h['p'][2]) - EDGE) * ramp(f, 110, 236)
            away = float(np.degrees(np.arctan2(h['to'][0], h['to'][2]))) + 9.0 * feel * sin(tau * f / 61.0 + 1.9 * i)
            put(ch, a, p=parts.polar(b, r, h['p'][1] - 5.5 * (1.0 - come)), to=hose.unit(parts.polar(away, 0.25 + 0.75 * come, 1.0 - come)),
                curl=h['curl'] * (0.15 + 0.85 * ramp(f, 180, 250)) + np.array([0.0, 0.25 * feel * sin(tau * f / 47.0 + 1.3 * i)]), lie=come, sink=24.0 * (1.0 - ramp(f, t + 18.0, t + 30.0)))
            long = 1.0 + DRAWN * smooth((sunk - 0.35) / 0.6) * (0.15 + 0.85 * come)
            deep = parts.ROOT[1] + float(ch.v('body')[1]) - (h['p'][1] - 5.5 * (1.0 - come))
            ch[a + '_long'] = np.array([long])
            ch[a + '_at'] = h['at'] * (1.0 - under) + max(h['at'], min(0.92, BOWED * np.hypot(r - parts.ROOT[0], deep) / (parts.length(a) * long))) * under
            ch[a + '_loose'] = np.array([pose.LOOSE + max(0.0, BOWED + 0.02 - pose.LOOSE) * under])
            # it goes out from the heap first, and up outside it; as the heap comes up past the floor it rolls over, and lies as it is carried
            ch[a + '_bow'] = hose.unit(h['bow'] * (1.0 - under) + parts.polar(b, 1.0) * under + parts.polar(b + 90.0, 0.9) * sin(0.5 * tau * under))
    c.layer(layer)
    gestures(c, 0)
    quake(c, 232, 0.6, 30.0, 16.0)
    # (`rises`: it comes up out of the ground of itself; `whole`: all of it is the act's, once this many frames are gone: modelPlayer.ts)
    c.mark(rises=[0], whole=[24], snd_suck=[18, 60, 128], snd_grind=[34, 100, 160, 244], snd_crush=[234], snd_lid=[282, 330, 380])
    return ends(alive(c, 0.2, 0.8, beats=3, eyes=0.2, stir=0.5), (n,))


# --- half its life ---

BREAK = 104.0  # the frame the first of the four goes through the floor
DRIVES = {'rootR1': 0.0, 'rootL2': 5.0, 'rootL1': 9.0, 'rootR2': 15.0}  # and each of them after it


def phase():
    """Half its life gone: it draws itself in over its skirt, shut-eyed, and a shudder climbs it and grows; the four arms in front are torn off the
    ground, the trunk torn from about its eye and swung up aside before them, reared up before its face, and driven down through the floor
    one after another; and as they go in the trunk goes up, while the whole heap lifts with it and the lids are dragged wide. It settles so."""
    n = 214
    c = begun('phase', n, 0)
    after = pose.base(1)
    keyed(c, [
        (34, 'smooth', {'sag': 0.30, 'up': 0.0, 'rear': 0.0, 'body': (0.0, 0.0, -0.20)}),
        (72, 'smooth', {'sag': 0.0, 'up': 0.95, 'rear': 0.16, 'body': (0.0, 0.0, -0.30)}),
        (96, 'smooth', {'sag': 0.0, 'up': 0.90, 'rear': 0.42, 'body': (0.0, 0.0, -0.35)}),
        (122, 'smooth', {'sag': 0.16, 'up': 0.0, 'rear': -0.30, 'body': (0.0, 0.0, 0.45)}),
        (152, 'smooth', {'sag': 0.0, 'up': 0.85, 'rear': 0.10, 'body': (0.0, 0.0, 0.05)}),
        (172, 'smooth', {'sag': 0.0, 'up': 0.80, 'rear': 0.08, 'body': (0.0, 0.0, 0.0)}),
        (196, 'smooth', {'sag': 0.10, 'up': 0.0, 'rear': 0.0, 'body': (0.0, 0.0, 0.0)}),
    ])
    lid_keys(c, [(34, 'smooth', (0.62, 0.70, 0.62)), (80, 'smooth', (0.92, 0.95, 0.90)), (100, 'smooth', (0.96, 0.98, 0.95)), (118, 'smooth', (0.30, 0.90, 0.60)), (134, 'smooth', (-0.45, 0.20, -0.20)), (148, 'smooth', (-0.55, -0.50, -0.55)),
                 (172, 'smooth', (-0.45, -0.40, -0.45)), (196, 'smooth', (0.20, 0.30, 0.18))])
    # the trunk: torn loose from before it, swung up aside, thrown up past where it will stand, and back
    over = mixed(('rear', 0.72), ('roar', 0.28))
    for f, shape in run((('coil', 'thrust', 'aside'), 34, 92), (('aside', 'lifted', over), 112, 168)):
        c.key(f, 'linear', trunk=shape)
    c.key(n, 'smooth', trunk=mixed(('rear', 1.0)))
    for f, held in ((0, pose.HELD[0]), (100, pose.HELD[0]), (166, pose.HELD[1]), (n, pose.HELD[1])):
        c.key(f, 'smooth', trunk_held=(held,))
    for f, above in ((0, 1.0), (56, 1.0), (74, 0.0), (n, 0.0)):  # (off them by the time they go up before it)
        c.key(f, 'smooth', trunk_over=(above,))
    keyed(c, [(112, 'smooth', {'trunk_end': (0.0, 0.0)}), (148, 'smooth', {'trunk_end': (-24.0, -8.0)}), (176, 'smooth', {'trunk_end': (18.0, 8.0)}), (196, 'smooth', {'trunk_end': (-4.0, -3.0)})])
    keyed(c, [(128, 'smooth', {'trunk_sway': (0.0, 0.0)}), (150, 'smooth', {'trunk_sway': (-8.0, 0.0)}), (176, 'smooth', {'trunk_sway': (5.0, 0.0)}), (196, 'smooth', {'trunk_sway': (-1.0, 0.0)})])
    for f, k in ((0, 1.0), (92, 0.80), (140, 0.86), (166, 1.24), (190, 0.96), (n, 1.0)):
        c.key(f, 'smooth', scale_lip=(k, k, k))
    drives = []
    for a, late in DRIVES.items():
        b, s, t = parts.bearing(a), parts.side(a), BREAK + late
        drives.append(cast(a, 0, 50.0 + 0.6 * late, [
            (78.0 + 0.5 * late, (b, 0.8 * b, 0.4 * b), (34.0, 40.0, 100.0), 1.0), (t - 13.0, (b, 0.9 * b, 0.6 * b), (56.0, 34.0, 60.0), 1.12)], t - 5.0, t + HAUL - 2.0, after=1))

    def layer(f, ch):
        strain = ramp(f, 30, 98) * (1.0 - ramp(f, 104, 126))
        for i, m in enumerate(CHAIN):
            ch.add(m, (0.055 * strain * sin(tau * f / 4.6 - 0.9 * i), 0.04 * strain * sin(tau * f / 3.7 - 1.3 * i), 0.0))
            ch.add(m + '_rot', (0.5 * strain * sin(tau * f / 5.1 - 0.8 * i), 0.0, 0.9 * strain * sin(tau * f / 4.3 - 0.7 * i)))
        for j, s in enumerate('LR'):  # (waves up it, quicker and harder)
            for k in range(4):
                ch.add(f'swell{s}{k}', 0.42 * strain * sin(tau * (f / 15.0 - 0.45 * (k % 2) - 0.2 * (k // 2) + 0.5 * j)))
        for i, a in enumerate(parts.SKIRT):
            stretch(ch, a, 0.75 * ramp(f, 100, 124) * (1.0 - ramp(f, 160, 200)), 0.5, 0.25)
            ch[a + '_curl'] = np.asarray(ch[a + '_curl'], float) * (1.0 + 0.35 * strain * (0.8 + 0.2 * sin(1.7 * i)))
        for each in drives:
            each(f, ch)
    c.layer(layer)
    gestures(c, 0)
    for late in DRIVES.values():
        quake(c, BREAK + 4.0 + late, 0.35, 16.0, 10.0)
    # (`whole`: all of it is the act's by the time the arms rear, whatever it was broken off from; `swap`: its second phase's clips under it from here)
    c.mark(whole=[54], swap=[int(BREAK + 26)], snd_grind=[20, 128], snd_strain=[40], snd_suck=[52], snd_crush=[int(BREAK + 2 + v) for v in DRIVES.values()], snd_breath=[108], snd_roar=[146])
    c.key(0, **{k: v for k, v in c.base.items() if k not in ('trunk',)})
    c.key(n, **{k: v for k, v in after.items() if k != 'trunk' and not any(k == a or k.startswith(a + '_') for a in parts.ROOTS)})
    return alive(c, 0.5, 0.5, beats=2, eyes=0.1, stir=0.3)


# --- killed ---

def death():
    """Killed: it heaves up once on its skirt, wide-eyed. Then its left eye shuts, its right, and the middle one last; the heap goes down into
    itself; the arms draw tight in their holes and hold; and the trunk leans, comes over, and falls the length of itself across the front of it."""
    n = MOVES['death']['frames']
    c = begun('death', n, 1, plain=True)
    keyed(c, [
        (8, 'out', {'up': 0.70, 'rear': 0.14, 'sag': 0.0, 'press': 0.0, 'body_rot': (0.0, 0.0, 1.5)}),
        (20, 'smooth', {'up': 0.40, 'rear': 0.08, 'sag': 0.10, 'press': 0.0, 'body_rot': (0.0, 0.0, -1.0)}),
        (52, 'smooth', {'up': 0.0, 'rear': -0.18, 'sag': 1.02, 'press': 0.20, 'body_rot': (1.0, 0.0, -2.0)}),
        (64, 'smooth', {'up': 0.0, 'rear': -0.20, 'sag': 0.98, 'press': 0.24, 'body_rot': (1.0, 0.0, -2.0)}),
        (n, 'smooth', {'up': 0.0, 'rear': -0.22, 'sag': 1.10, 'press': 0.30, 'body_rot': (1.0, 0.0, -2.0)}),
    ])
    for f, ease, v in ((0, 'smooth', pose.LIDS), (7, 'out', (-0.45, -0.45, -0.45)), (12, 'smooth', (-0.30, -0.40, -0.42)), (28, 'smooth', (1.0, -0.20, -0.25)), (34, 'smooth', (1.0, -0.05, -0.10)), (48, 'smooth', (1.0, 0.25, 1.0)), (54, 'smooth', (1.0, 0.35, 1.0)),
                       (70, 'smooth', (1.0, 1.0, 1.0)), (n, 'smooth', (1.0, 1.0, 1.0))):
        c.key(f, ease, lids=v, lows=0.5 * np.asarray(v, float) if min(v) < 1.0 else (0.6, 0.6, 0.6))
    c.key(0, lows=pose.LOWS)
    for f, ease, shape in ((0, 'smooth', 'rear'), (10, 'smooth', mixed(('rear', 0.86), ('roar', 0.14))), (44, 'in', 'arch'), (74, 'in', 'dead'), (n, 'out', 'dead')):
        c.key(f, ease, trunk=mixed((shape, 1.0)) if isinstance(shape, str) else shape)
    keyed(c, [(10, 'smooth', {'trunk_sway': (6.0, 4.0), 'trunk_end': (18.0, 0.0)}), (44, 'smooth', {'trunk_sway': (6.0, 6.0), 'trunk_end': (26.0, 6.0)}), (66, 'smooth', {'trunk_sway': (2.0, 2.0), 'trunk_end': (16.0, 4.0)}), (75, 'in', {'trunk_sway': (0.0, 0.0), 'trunk_end': (0.0, 0.0)}),
              (n, 'smooth', {'trunk_sway': (0.0, 0.0), 'trunk_end': (0.0, 0.0)})])
    keyed(c, [(8, 'smooth', {'gaze': (14.0, 0.0)}), (30, 'smooth', {'gaze': (6.0, 0.0)}), (60, 'smooth', {'gaze': (-6.0, 0.0)}), (n, 'smooth', {'gaze': (-8.0, 0.0)})])
    for f, k in ((0, 1.0), (10, 1.16), (44, 1.02), (n, 0.90)):
        c.key(f, 'smooth', scale_lip=(k, k, k))

    def layer(f, ch):
        clench, slack = ramp(f, 0, 8) * (1.0 - ramp(f, 16, 34)), ramp(f, 22, 62)
        for i, a in enumerate(parts.NAMES):
            if a in parts.ROOTS:
                ch[a + '_at'] = ch[a + '_at'] - 0.05 * ramp(f, 10, 50)
                continue
            ch[a + '_curl'] = np.asarray(ch[a + '_curl'], float) * [1.0 + 0.3 * clench, 1.0 + 0.4 * clench]
            stretch(ch, a, slack * (0.55 + 0.35 * sin(2.1 * i)), 0.4, 0.30)
    c.layer(layer)
    gestures(c, 1)
    quake(c, 74, 0.35, 10.0, 9.0)
    c.mark(snd_strain=[2], snd_lid=[24, 44, 66], snd_grind=[26], snd_crush=[74])
    return ends(alive(c, 0.3, 0.0, eyes=0.0, stir=0.0), (0,))


def clips():
    return [stagger(0), stagger(1), *hurts(), arrive(), phase(), death()]
