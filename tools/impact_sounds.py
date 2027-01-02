#!/usr/bin/env python3
"""2026-12-28, the sound of hits and blows (docs/SOUND.md, docs/IMPACT.md section 6; asked: "dramatically improve the sound design in any/every way
of hits and blows, also the revolver"): cuts sound effects made with ElevenLabs (each one's prompt and date in public/audio/CREDITS.md) into the
one-shots of a blow, of what it lands on, of a guard, a swing, a fall, a breakage and the revolver's small iron (public/audio/sfx).

    python3 -I tools/impact_sounds.py <folder of the generations, named by their id: QRuyUGLA....mp3 ...> [--measure] [--to <folder>] [name ...]

(needs `pip install av numpy scipy`). A generation holds one blow, or a row of blows with silence between: `CUTS` names each by the first letters of
its generation's id and the second it begins at; `LAID` lays two or three of them over one another. A cut begins 2 ms before its attack, which is found again in the file, ends when it has fallen away
or at its set's length, and has whatever hiss lies under it turned down. Mono MP3 at 44.1 kHz, 96 kbps, its peak at -1.4 dBFS.
Run `python3 tools/audio_levels.py` after it. The shots themselves are tools/revolver_sounds.py, the swings tools/effect_sounds.py.
"""
import os
import sys

import av
import numpy as np
from scipy.signal import butter, istft, sosfiltfilt, stft

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'audio')
RATE = 44100
PEAK = -1.4
LEAD = 0.002
GONE = -46  # dB under its peak: a cut that has fallen so far has ended
RISE = 0.2  # a cut's attack is where it first stands at this share of its height
RIPS = 0.06  # and of a rip or a breath: it begins softly, and its beginning belongs to it
RIPPED = {'hit_razor', 'wet_cut', 'dry_cut', 'slime_cut', 'him_cut', 'kill_flesh', 'kill_slime', 'breath_out', 'breath_in', 'breath_teeth', 'break_wicker', 'crack_wicker'}
PRESSED = {'hit_cane': 1.6, 'wet_crush': 2.2, 'chitin_crush': 1.8, 'kill_chitin': 1.8, 'bone_crush': 1.5, 'hit_razor': 1.4, 'wall_wood': 1.5}  # needles of a millisecond, rounded over by so much, so what lies under them is heard

# name: (length s at the most, high-pass Hz, low-pass Hz, fade s, how far the hiss goes down (dB), [(the id's first letters, its onset s), ...])
CUTS = {
    # what strikes
    'hit_cane': (0.26, 70, 7500, 0.1, 8, [('QRu', 0.26), ('p7a', 1.25), ('YpA', 0.17), ('LOb', 1.97), ('qWG', 0.38), ('LOb', 0.52), ('p7a', 5.84), ('LOb', 6.10)]),
    'hit_axe': (0.42, 45, 6500, 0.18, 8, [('dnb', 0.33), ('cXy', 0.22), ('dnb', 3.21), ('zes', 0.0), ('Rvp', 0.0), ('dnb', 6.17)]),
    'hit_razor': (0.36, 180, 9500, 0.16, 8, [('NMY', 0.68), ('NMY', 1.62), ('NMY', 6.18), ('gp9', 3.72), ('NMY', 5.22), ('NMY', 7.20), ('gp9', 0.32)]),
    'hit_cutlass': (0.4, 60, 8000, 0.18, 8, [('JkV', 1.02), ('nSo', 0.71), ('JkV', 2.78), ('JkV', 4.69), ('nSo', 4.55), ('JkV', 6.26)]),
    'hit_rapier': (0.36, 60, 8000, 0.16, 8, [('BhI', 1.94), ('q2C', 2.98), ('BhI', 5.57), ('q2C', 1.86), ('BhI', 0.38), ('q2C', 4.28), ('BhI', 3.67)]),
    'hit_bullet': (0.3, 60, 9000, 0.14, 8, [('s8C', 0.19), ('xUO', 0.45), ('s8C', 2.86), ('xUO', 2.38), ('s8C', 5.24), ('xUO', 6.26), ('xUO', 4.63)]),
    # what it lands on: crushed, or opened
    'flesh_crush': (0.32, 45, 6000, 0.14, 8, [('v8H', 0.36), ('ety', 2.79), ('v8H', 5.22), ('ety', 4.56), ('ety', 0.74), ('ety', 6.43)]),
    'hide_cut': (0.34, 80, 7500, 0.14, 8, [('anH', 0.31), ('syT', 0.28), ('CjR', 0.33), ('c0e', 0.42), ('2qr', 0.62)]),
    'wet_crush': (0.42, 60, 6500, 0.18, 10, [('cmP', 0.21), ('BV0', 0.26), ('QVG', 0.23), ('oUJ', 0.26), ('ti5', 3.94)]),
    'wet_cut': (0.42, 90, 8000, 0.18, 10, [('IP4', 0.40), ('fQs', 1.63), ('IP4', 4.62), ('fQs', 2.49), ('IP4', 6.09)]),
    'bone_crush': (0.3, 90, 8000, 0.13, 8, [('pXY', 1.37), ('xwS', 0.70), ('TzM', 0.33), ('qLF', 0.41), ('Eaw', 0.28)]),
    'chitin_crush': (0.38, 90, 9000, 0.16, 8, [('9ag', 0.31), ('gu6', 0.37), ('d4q', 1.61), ('gu6', 2.31), ('PFf', 0.96)]),
    'chitin_cut': (0.34, 130, 9000, 0.14, 8, [('gx8', 0.67), ('y9u', 3.65), ('gx8', 3.06), ('y9u', 0.82), ('gx8', 5.94), ('y9u', 5.97), ('gx8', 4.88)]),
    'dry_crush': (0.4, 90, 8500, 0.18, 10, [('7kK', 0.42), ('znj', 0.46), ('Z38', 0.34), ('DAO', 0.17)]),
    'dry_cut': (0.4, 140, 9000, 0.14, 8, [('i1X', 0.18), ('yeK', 0.17), ('UCk', 0.21), ('yiz', 0.18)]),
    'slime_crush': (0.42, 60, 6500, 0.18, 8, [('YAn', 0.50), ('D8z', 2.41), ('YAn', 5.90), ('D8z', 0.93), ('YAn', 3.98), ('D8z', 5.66), ('YAn', 2.53)]),
    'slime_cut': (0.46, 80, 7000, 0.2, 8, [('RyV', 0.45), ('CTu', 0.59), ('RyV', 4.74), ('CTu', 6.39)]),
    # and the last blow of all
    'kill_flesh': (1.0, 55, 7000, 0.4, 10, [('lXc', 0.06), ('zDv', 0.0), ('CNe', 1.11), ('HG3', 0.0), ('5sJ', 0.04)]),
    'kill_bone': (0.9, 80, 6500, 0.45, 8, [('Xjs', 0.37), ('kFY', 0.84), ('Xjs', 6.06), ('kFY', 2.44)]),
    'kill_chitin': (0.9, 80, 8500, 0.3, 8, [('waO', 0.26), ('PFf', 0.96), ('par', 0.26), ('BaV', 0.12)]),
    'kill_slime': (1.1, 50, 6000, 0.4, 10, [('MRh', 0.20), ('jvC', 0.30), ('yoQ', 0.41), ('RS3', 3.03)]),
    'blow_body': (0.36, 32, 1400, 0.18, 6, [('JP0', 1.18), ('rW1', 1.57), ('LEb', 0.0), ('rW1', 6.51), ('bcc', 0.0)]),
    # a guard, a parry, a wall
    'guard_wood': (0.28, 60, 5500, 0.12, 8, [('epf', 0.52), ('Ovr', 1.12), ('epf', 3.79), ('Ovr', 3.57), ('epf', 2.43), ('Ovr', 5.18)]),
    'guard_steel': (0.5, 90, 6500, 0.26, 10, [('m7E', 0.0), ('3cF', 0.52), ('dc7', 0.0), ('igo', 0.69), ('BFO', 0.0), ('dFB', 0.0)]),
    'parry_steel': (0.62, 150, 8500, 0.36, 10, [('Ugd', 0.53), ('Fmk', 0.0), ('Jgb', 0.38), ('npv', 0.0), ('oqN', 0.05)]),
    'parry_wood': (0.26, 110, 7500, 0.12, 8, [('PFA', 0.22), ('kdZ', 0.94), ('PFA', 2.51), ('PFA', 4.69), ('kdZ', 4.79), ('PFA', 5.69)]),
    'guard_break': (0.7, 45, 5500, 0.3, 8, [('UfY', 0.0), ('DvQ', 0.0), ('T8y', 0.0), ('mU2', 0.0)]),
    'wall_wood': (0.24, 90, 6000, 0.1, 8, [('ZL0', 0.82), ('ZL0', 1.35), ('ZL0', 1.89), ('ZL0', 7.06), ('ZL0', 2.45), ('ZL0', 5.88)]),
    'wall_steel': (0.42, 120, 7500, 0.22, 10, [('mo6', 0.13), ('eTl', 0.45), ('mo6', 4.04), ('mo6', 6.33), ('mo6', 2.14)]),
    'wall_timber': (0.26, 70, 5500, 0.12, 8, [('f31', 0.86), ('f31', 3.77), ('f31', 5.23), ('f31', 2.41), ('f31', 6.77)]),
    # the revolver's small iron
    'gun_cock': (0.24, 180, 8500, 0.08, 10, [('GTw', 0.48), ('GTw', 4.22), ('1yD', 3.98)]),
    'gun_dry': (0.2, 180, 8500, 0.08, 10, [('9ux', 2.62), ('izj', 0.90), ('9ux', 4.93), ('izj', 4.29), ('9ux', 0.17)]),
    'gun_round': (0.16, 200, 8500, 0.07, 10, [('Dvl', 0.18), ('z8V', 0.88), ('Dvl', 4.10), ('z8V', 2.00), ('z8V', 6.10), ('z8V', 7.25)]),
    'gun_out': (0.3, 160, 8000, 0.1, 10, [('Jeo', 0.69), ('Jeo', 6.79), ('Jeo', 1.80)]),
    'gun_shut': (0.24, 120, 8000, 0.1, 10, [('2OA', 2.51), ('Q4b', 4.28), ('2OA', 5.76), ('Q4b', 1.99)]),
    'gun_eject': (0.3, 160, 8000, 0.1, 10, [('rcX', 0.26), ('Byu', 0.0), ('p2D', 0.05)]),
    'brass_stone': (0.6, 300, 8000, 0.26, 10, [('QMT', 0.86), ('JSI', 1.74), ('uTJ', 0.13), ('5iO', 0.59), ('c1f', 0.42), ('QMT', 1.13)]),
    'brass_wood': (0.5, 160, 6500, 0.22, 10, [('g0x', 0.80), ('g0x', 4.64), ('g0x', 0.98), ('g0x', 4.83)]),
    # what a bullet finds
    'shot_stone': (0.36, 110, 8000, 0.16, 8, [('iRq', 0.70), ('iRq', 2.21), ('iRq', 5.95), ('iRq', 0.07), ('iRq', 4.22)]),
    'shot_water': (0.7, 60, 6500, 0.3, 8, [('6Cm', 0.03), ('lJh', 0.0), ('wct', 0.01), ('9K9', 0.01)]),
    'ricochet': (1.0, 160, 5000, 0.5, 10, [('eet', 0.0), ('lE1', 0.0), ('DeP', 0.0), ('UXt', 0.0)]),
    # the blows he takes
    'him_cloth': (0.34, 60, 3800, 0.16, 12, [('EIO', 6.90), ('Y7A', 3.93), ('Y7A', 1.00)]),
    'him_ribs': (0.3, 50, 3600, 0.14, 8, [('NYc', 0.23), ('NYc', 2.28), ('NYc', 4.91)]),
    'him_belly': (0.42, 38, 1800, 0.2, 8, [('nBq', 0.22), ('nBq', 5.19)]),
    'him_head': (0.22, 90, 4500, 0.1, 8, [('RyB', 0.41), ('RyB', 5.43), ('RyB', 4.01)]),
    'him_cut': (0.4, 140, 7500, 0.16, 8, [('1mI', 0.23), ('FIj', 0.25), ('Vpd', 0.33), ('Viv', 0.63)]),
    'breath_out': (0.6, 120, 6000, 0.24, 14, [('WYQ', 3.70), ('WYQ', 0.49), ('gmb', 0.10), ('gmb', 1.60)]),
    'breath_in': (1.3, 120, 6000, 0.3, 12, [('mMJ', 0.0), ('vMj', 0.0), ('K1D', 0.92), ('9Sw', 0.80)]),
    'breath_teeth': (0.6, 300, 7500, 0.24, 14, [('xol', 4.84), ('xol', 7.66)]),
    # what falls
    'fall_body': (0.6, 36, 3200, 0.26, 8, [('wt4', 0.04), ('9JM', 0.0), ('Euw', 0.22), ('Tyy', 0.04)]),
    'fall_limb': (0.3, 60, 4500, 0.14, 8, [('3ww', 0.12), ('Tw2', 0.0), ('pz2', 0.05)]),
    'fall_gobbet': (0.32, 90, 6000, 0.14, 10, [('hTV', 0.87), ('hTV', 3.06), ('hTV', 4.93)]),
    'fall_bone': (0.6, 140, 7000, 0.24, 8, [('2Vf', 1.14), ('2Vf', 5.18), ('2Vf', 5.60)]),
    'fall_shell': (0.5, 90, 6500, 0.22, 10, [('dCP', 0.26), ('9bz', 0.26), ('7pO', 0.16)]),
    'fall_plank': (0.5, 60, 4500, 0.22, 8, [('7ZA', 0.34), ('7ZA', 4.51), ('7ZA', 4.79)]),
    'fall_shard': (0.5, 110, 7000, 0.24, 8, [('7aS', 0.98), ('7aS', 4.57), ('7aS', 7.81)]),
    'fall_glass': (0.6, 260, 8500, 0.28, 10, [('MRU', 0.35), ('MRU', 4.71), ('MRU', 1.36)]),
    'fall_iron': (0.8, 80, 5000, 0.4, 10, [('l5s', 0.10), ('Hk8', 0.0), ('vBz', 0.0), ('COU', 0.0)]),
    'splash_big': (1.2, 60, 6000, 0.5, 8, [('Q6h', 0.0), ('ASc', 0.0), ('2xt', 0.0), ('wBh', 0.0)]),
    'splash_small': (0.36, 90, 5000, 0.18, 10, [('l8M', 2.13), ('l8M', 6.32), ('l8M', 2.45)]),
    # what breaks
    'crack_wood': (0.3, 60, 5500, 0.14, 8, [('HIN', 2.29), ('HIN', 2.81), ('HIN', 1.46), ('HIN', 3.34), ('HIN', 0.24)]),
    'break_wood': (0.72, 50, 6500, 0.3, 8, [('e0f', 0.0), ('d3t', 0.0), ('Ws5', 0.0), ('b6k', 0.0)]),  # (its pieces come down as themselves: the physics' knocks)
    'crack_pot': (0.32, 110, 6000, 0.14, 8, [('kIW', 3.10), ('kIW', 4.78), ('kIW', 0.20)]),
    'break_pot': (1.0, 100, 7500, 0.4, 8, [('Yyc', 0.0), ('Oeh', 0.0), ('XGq', 0.10), ('Rw0', 0.0)]),
    'crack_glass': (0.5, 200, 8500, 0.2, 10, [('EIl', 0.49), ('EIl', 2.86), ('EIl', 3.52)]),
    'break_glass': (1.1, 200, 8500, 0.45, 8, [('lAu', 0.05), ('BF3', 0.17), ('aRz', 0.20), ('UvN', 0.24)]),
    'crack_wicker': (0.34, 110, 6500, 0.16, 12, [('Bi6', 1.73), ('Pt7', 0.64), ('Bi6', 3.08), ('8uZ', 0.44), ('0ik', 0.18)]),
    'break_wicker': (0.9, 100, 7000, 0.35, 10, [('0ik', 0.18), ('Pt7', 0.14), ('8uZ', 0.0), ('gg9', 0.14)]),
    'spill_loot': (0.9, 200, 7000, 0.35, 10, [('zCP', 0.0), ('3zi', 0.0), ('DbQ', 0.0), ('g7f', 0.0)]),
}

# Two cuts or three laid over one another, where one alone does not say it. Each part: (the id's first letters, its onset s, length s at the most,
# how fast it is played, high-pass Hz, low-pass Hz, its level dB, how late it comes s)
LAID = {
    'hide_crush': [  # raw meat struck, slower and duller, under thick leather giving way
        [('v8H', 0.36, 0.34, 0.8, 40, 2200, 0, 0), ('anH', 0.31, 0.3, 0.62, 90, 3600, -4, 0.004)],
        [('ety', 2.79, 0.34, 0.76, 40, 2200, 0, 0), ('CjR', 0.33, 0.3, 0.6, 90, 3400, -3, 0.0)],
        [('ety', 4.56, 0.34, 0.8, 40, 2000, 0, 0), ('syT', 0.28, 0.3, 0.58, 90, 3600, -4, 0.006)],
        [('v8H', 5.22, 0.34, 0.74, 40, 2300, 0, 0), ('c0e', 0.42, 0.3, 0.64, 90, 3200, -3, 0.0)],
        [('ety', 6.43, 0.34, 0.78, 40, 2200, 0, 0), ('QPN', 1.86, 0.4, 0.9, 70, 3000, -7, 0.01)],
    ],
    'bone_cut': [  # steel into dry bone; the later ones a stick on bone, quicker, with the split of a shell in it
        [('XoE', 0.73, 0.3, 1, 110, 8500, 0, 0)],
        [('4Fd', 0.30, 0.3, 1, 110, 8500, 0, 0)],
        [('xwS', 0.70, 0.3, 1.18, 120, 8500, 0, 0), ('gx8', 3.06, 0.2, 0.84, 400, 7000, -9, 0.003)],
        [('TzM', 0.33, 0.3, 1.14, 120, 8500, 0, 0), ('y9u', 5.97, 0.2, 0.8, 400, 7000, -8, 0.002)],
        [('XoE', 0.73, 0.3, 0.88, 110, 8000, 0, 0), ('qLF', 0.41, 0.2, 1.1, 200, 7000, -7, 0.018)],
    ],
    'kill_dry': [  # a husk bursting: the crunch, the paper of it, and its crumbs
        [('7kK', 0.42, 0.5, 0.86, 90, 7500, 0, 0), ('I1H', 0.22, 0.9, 1, 90, 6500, -2, 0.02), ('y25', 2.80, 0.9, 0.9, 200, 6500, -9, 0.1)],
        [('Z38', 0.34, 0.5, 0.84, 90, 7500, 0, 0), ('4as', 0.90, 0.6, 0.9, 120, 6500, -4, 0.03), ('y25', 3.84, 0.9, 0.86, 200, 6000, -8, 0.12)],
        [('DAO', 0.17, 0.6, 0.88, 90, 7000, 0, 0), ('I1H', 0.22, 0.9, 0.84, 90, 6000, -3, 0.0), ('2Vf', 5.60, 0.6, 1.1, 300, 6000, -10, 0.14)],
        [('znj', 0.46, 0.5, 0.8, 90, 7500, 0, 0), ('yiz', 0.18, 0.4, 0.8, 140, 6500, -5, 0.02), ('y25', 4.12, 0.9, 0.92, 200, 6500, -8, 0.13)],
    ],
    'sever_flesh': [  # a limb taken off (2026-12-29, docs/IMPACT.md section 7): a cleaver through the joint, its bone going a hundredth after, and the meat parting behind it
        [('BbQ', 1.92, 0.24, 0.9, 45, 7000, 0, 0), ('pXY', 1.37, 0.22, 0.94, 300, 7500, -7, 0.012), ('IP4', 0.40, 0.42, 0.9, 140, 6500, -12, 0.03)],
        [('9Wy', 0.26, 0.3, 0.92, 40, 6500, 0, 0), ('BbQ', 7.73, 0.2, 1.08, 350, 8000, -5, 0.01), ('fQs', 1.63, 0.42, 0.86, 140, 6500, -11, 0.055)],
        [('BbQ', 6.22, 0.26, 0.9, 45, 7000, 0, 0), ('qLF', 0.41, 0.2, 0.96, 300, 7500, -7, 0.014), ('RyV', 0.45, 0.34, 1.06, 140, 5500, -12, 0.04)],
        [('Gcl', 0.32, 0.26, 0.94, 45, 7500, 0, 0), ('lXc', 0.06, 0.42, 1.08, 120, 5500, -10, 0.05)],
        [('SF9', 7.34, 0.28, 0.96, 38, 5000, 0, 0), ('9Wy', 2.83, 0.2, 0.95, 250, 8000, -2, 0.004), ('CNe', 1.11, 0.42, 1.1, 120, 5500, -9, 0.03)],
        [('BbQ', 3.14, 0.26, 0.86, 45, 7000, 0, 0), ('TzM', 0.33, 0.2, 0.92, 300, 7500, -8, 0.016), ('HG3', 0.0, 0.42, 1.1, 120, 5500, -9, 0.05)],
    ],
    'sever_soft': [  # what has no bone in it: rubber cut through, and slapping back on itself
        [('2SQ', 7.75, 0.22, 0.72, 90, 6000, 0, 0), ('v8H', 0.36, 0.3, 0.86, 45, 2400, -4, 0), ('RyV', 0.45, 0.46, 0.9, 90, 5500, -7, 0.05)],
        [('WhY', 5.76, 0.28, 0.76, 60, 6000, 0, 0), ('CTu', 0.59, 0.46, 0.92, 90, 5500, -6, 0.05)],
        [('2SQ', 5.96, 0.2, 0.68, 90, 6000, 0, 0), ('ety', 2.79, 0.3, 0.84, 45, 2400, -3, 0), ('RyV', 4.74, 0.46, 0.86, 90, 5500, -7, 0.045)],
        [('WhY', 8.33, 0.2, 0.7, 70, 6000, 0, 0), ('v8H', 5.22, 0.3, 0.8, 45, 2400, -4, 0), ('CTu', 6.39, 0.46, 0.88, 90, 5500, -7, 0.055)],
    ],
    'sever_shell': [  # a hollow leg split across, and the strings in it
        [('2d6', 0.41, 0.22, 0.9, 70, 8500, 0, 0), ('fQs', 1.63, 0.36, 1.0, 200, 6500, -9, 0.05)],
        [('zrB', 1.18, 0.3, 0.84, 90, 8000, 0, 0), ('v8H', 0.36, 0.26, 0.94, 50, 2200, -6, 0)],
        [('zrB', 4.07, 0.2, 0.8, 90, 8000, 0, 0), ('9ag', 0.31, 0.3, 0.92, 90, 6500, -4, 0.004), ('IP4', 4.62, 0.36, 1.0, 200, 6000, -10, 0.055)],
        [('2d6', 0.41, 0.22, 0.78, 60, 7500, 0, 0), ('gx8', 3.06, 0.26, 0.86, 200, 8000, -5, 0.01), ('fQs', 2.49, 0.36, 0.94, 200, 6000, -10, 0.06)],
    ],
    'sever_dry': [  # an old branch in stiff leather, and what trickles out of it
        [('RSS', 0.60, 0.36, 0.86, 70, 7500, 0, 0), ('y25', 2.80, 0.9, 0.95, 250, 6500, -11, 0.09)],
        [('2g3', 0.68, 0.3, 0.86, 80, 7500, 0, 0), ('7kK', 0.42, 0.3, 0.9, 90, 6500, -5, 0.006), ('y25', 3.84, 0.9, 0.9, 250, 6000, -11, 0.1)],
        [('RSS', 6.19, 0.26, 0.74, 80, 7000, 0, 0), ('RSS', 7.26, 0.2, 0.9, 60, 5000, 0, 0), ('y25', 4.12, 0.9, 1.0, 250, 6500, -11, 0.09)],
        [('2g3', 7.22, 0.24, 0.92, 60, 6500, 0, 0), ('Z38', 0.34, 0.3, 0.94, 120, 7500, -3, 0.004), ('y25', 2.80, 0.9, 0.84, 250, 6000, -11, 0.11)],
    ],
    'shot_wood': [  # a slug in a plank; the later ones a blade's bite in oak and a crate's crack, quicker, with the first one's splinters
        [('y5Q', 0.50, 0.42, 1, 60, 7500, 0, 0)],
        [('f31', 0.86, 0.3, 1.12, 70, 7500, 0, 0), ('HIN', 2.81, 0.26, 1.2, 60, 5500, -4, 0.002), ('y5Q', 0.77, 0.3, 1.05, 200, 7000, -9, 0.03)],
        [('f31', 5.23, 0.3, 1.06, 70, 7500, 0, 0), ('HIN', 3.34, 0.26, 1.28, 60, 5500, -4, 0.002), ('y5Q', 0.98, 0.3, 0.94, 200, 7000, -9, 0.025)],
        [('f31', 6.77, 0.3, 1.16, 70, 7500, 0, 0), ('HIN', 1.46, 0.26, 1.24, 60, 5500, -4, 0.002), ('y5Q', 0.77, 0.4, 0.9, 200, 7000, -8, 0.04)],
    ],
    'shot_earth': [  # a slug in turf; the later ones a limb's thud, quicker, with the first one's spray of grit
        [('g6Y', 0.56, 0.44, 1, 45, 5500, 0, 0)],
        [('Tw2', 0.0, 0.26, 1.15, 50, 4500, 0, 0), ('g6Y', 0.62, 0.4, 1.1, 300, 6000, 0, 0.03)],
        [('3ww', 0.12, 0.26, 1.08, 50, 4500, 0, 0), ('g6Y', 0.70, 0.4, 0.92, 300, 6000, 1, 0.025)],
        [('pz2', 0.05, 0.26, 1.2, 50, 4500, 0, 0), ('g6Y', 0.66, 0.4, 1, 300, 5500, 1, 0.035)],
    ],
    'brass_earth': [  # a case in the grass; the later ones a case on boards, all its ring taken off
        [('Cm4', 1.93, 0.3, 1, 120, 4500, 0, 0)],
        [('g0x', 0.80, 0.12, 0.92, 140, 1500, 0, 0), ('Cm4', 1.93, 0.3, 1.12, 300, 4000, -6, 0.004)],
        [('g0x', 4.64, 0.12, 0.86, 140, 1400, 0, 0), ('Cm4', 1.93, 0.3, 0.9, 300, 3600, -6, 0.006)],
    ],
}


def load(path: str) -> np.ndarray:
    c = av.open(path)
    r = av.AudioResampler(format='flt', layout='mono', rate=RATE)
    x = np.concatenate([f.to_ndarray().reshape(-1) for fr in c.decode(audio=0) for f in r.resample(fr)])
    c.close()
    return x.astype(np.float64)


def band(x: np.ndarray, lo: float, hi: float) -> np.ndarray:
    x = sosfiltfilt(butter(2, lo, 'highpass', fs=RATE, output='sos'), x)
    return sosfiltfilt(butter(3, hi, 'lowpass', fs=RATE, output='sos'), x)


def rms(x: np.ndarray, seconds: float) -> np.ndarray:
    n = max(1, int(seconds * RATE))
    return np.sqrt(np.convolve(x * x, np.ones(n) / n, 'same'))


def quiet(x: np.ndarray, noise: np.ndarray, down: float) -> np.ndarray:
    """`x` with what does not stand over `noise` turned down by up to `down` dB, band by band: opens at once, closes over some 30 ms."""
    n, hop = 512, 128
    _, _, z = stft(x, RATE, nperseg=n, noverlap=n - hop)
    _, _, q = stft(noise, RATE, nperseg=n, noverlap=n - hop)
    floor = np.sqrt((np.abs(q) ** 2).mean(1, keepdims=True)) * 1.6
    gain = np.clip(1 - (floor / (np.abs(z) + 1e-12)) ** 2, 10 ** (-down / 20), 1)
    held = gain.copy()
    for i in range(held.shape[1] - 2, -1, -1):  # (half a window before the attack, so that the gate does not eat into it)
        held[:, i] = np.maximum(held[:, i], gain[:, min(held.shape[1] - 1, i + 2)])
    for i in range(1, held.shape[1]):
        held[:, i] = np.maximum(held[:, i], held[:, i - 1] * 0.9)
    _, y = istft(z * held, RATE, nperseg=n, noverlap=n - hop)
    return y[: len(x)] if len(y) >= len(x) else np.pad(y, (0, len(x) - len(y)))


def stillest(x: np.ndarray, seconds: float = 0.12) -> np.ndarray:
    """The quietest stretch of `x` that is not digital silence: its hiss."""
    n = int(seconds * RATE)
    level = [(float((x[a: a + n] ** 2).mean()), a) for a in range(0, max(1, len(x) - n), n // 3)]
    a = min([v for v in level if v[0] > 1e-11] or level)[1]
    return x[a: a + n]


def cut(x: np.ndarray, at: float, length: float, lo: float, hi: float, fade: float, down: float, rise: float) -> np.ndarray:
    y = band(np.pad(x, (int(0.05 * RATE), int(0.3 * RATE))), lo, hi)
    y = quiet(y, stillest(y), down)
    a = int((at + 0.05) * RATE)
    e = rms(y, 0.001)
    top = e[a: a + int(0.3 * RATE)].max()
    s = max(0, a - int(0.012 * RATE))
    over = np.nonzero(e[s: a + int(0.2 * RATE)] > top * rise)[0]
    s = max(0, s + int(over[0]) - int(LEAD * RATE)) if len(over) else a
    y = y[s: s + int(length * RATE)].copy()
    slow = rms(y, 0.012)
    live = np.nonzero(slow > slow.max() * 10 ** (GONE / 20))[0]
    y = y[: min(len(y), int(live[-1]) + int(0.02 * RATE))]
    up, end = int(0.0008 * RATE), min(len(y) // 2, int(fade * RATE))
    y[:up] *= np.linspace(0, 1, up)
    y[-end:] *= np.cos(np.linspace(0, np.pi / 2, end)) ** 2
    return y * 10 ** (PEAK / 20) / np.abs(y).max()


def laid(raw, parts) -> np.ndarray:
    out = np.zeros(int(2 * RATE))
    for head, at, length, rate, lo, hi, level, late in parts:
        y = cut(raw(head), at, length, lo / rate, min(hi / rate, 16000), min(0.4, length / 2), 8, RISE)
        y = np.interp(np.arange(0, len(y) - 1, rate), np.arange(len(y)), y) * 10 ** (level / 20)
        a = int(late * RATE)
        out[a: a + len(y)] += y
    out = out[: int(np.nonzero(np.abs(out) > 0)[0][-1]) + 1]
    out = np.tanh(out * 1.1)  # (the two transients meet: rounded over, not cut off)
    return out * 10 ** (PEAK / 20) / np.abs(out).max()


def write_mp3(x: np.ndarray, path: str) -> None:
    out = av.open(path, 'w', format='mp3')
    st = out.add_stream('libmp3lame', rate=RATE)
    st.codec_context.bit_rate = 96000
    st.codec_context.layout = 'mono'
    x = x.astype(np.float32)
    for i in range(0, len(x), 1152):
        fr = av.AudioFrame.from_ndarray(x[None, i: i + 1152].copy(), format='fltp', layout='mono')
        fr.sample_rate = RATE
        for pkt in st.encode(fr):
            out.mux(pkt)
    for pkt in st.encode(None):
        out.mux(pkt)
    out.close()


def main() -> None:
    args = sys.argv[1:]
    measure = '--measure' in args
    to = args[args.index('--to') + 1] if '--to' in args else ROOT
    names = [a for i, a in enumerate(args) if i and not a.startswith('--') and args[i - 1] != '--to']
    files = sorted(os.listdir(args[0]))
    cache: dict[str, np.ndarray] = {}

    def raw(head: str) -> np.ndarray:
        if head not in cache:
            own = [f for f in files if f.startswith(head) and f.endswith('.mp3')]
            if len(own) != 1:
                raise SystemExit(f'{head}: {len(own)} files begin so in {args[0]}')
            cache[head] = load(os.path.join(args[0], own[0]))
        return cache[head]

    def done(name: str, y: np.ndarray, pressed: float = 0) -> None:
        if pressed:
            y = np.tanh(y * pressed) / np.tanh(np.abs(y).max() * pressed) * 10 ** (PEAK / 20)
        e = rms(y, 0.001)
        up = int(np.argmax(e))
        under = np.nonzero(e[:up] < e[up] * 0.1)[0]
        s = np.abs(np.fft.rfft(y * np.hanning(len(y))))
        f = np.fft.rfftfreq(len(y), 1 / RATE)
        attack = (up - (int(under[-1]) if len(under) else 0)) / RATE * 1000
        print(f'{name}: {len(y) / RATE:.2f} s, rms {20 * np.log10(np.sqrt((y ** 2).mean())):.1f} dB, attack {attack:.0f} ms, centroid {(s * f).sum() / s.sum():.0f} Hz')
        if not measure:
            os.makedirs(os.path.join(to, 'sfx'), exist_ok=True)
            write_mp3(y, os.path.join(to, 'sfx', f'{name}.mp3'))

    for name, (length, lo, hi, fade, down, takes) in CUTS.items():
        if not names or name in names:
            for k, (head, at) in enumerate(takes):
                done(f'{name}{k + 1}', cut(raw(head), at, length, lo, hi, fade, down, RIPS if name in RIPPED else RISE), PRESSED.get(name, 0))
    for name, takes in LAID.items():
        if not names or name in names:
            for k, parts in enumerate(takes):
                done(f'{name}{k + 1}', laid(raw, parts))
    if not measure:
        print('written; now run python3 tools/audio_levels.py')


if __name__ == '__main__':
    main()
