"""
Shub-Niggurath's vapour (docs/creature_models/shub_niggurath.md: "slow banks of black vapour that thicken upward until there is nothing solid
behind them"): six banks standing off her lobes, three about her shoulders and three about her crown, each a band that is thickest where it
leaves the hair and nothing at its upper edge and its lower. A bank rides four bones about the arc it stands on, and is moved only in, out, up and down, so
none passes through another (formhit.py). Metres.
"""

from __future__ import annotations

import numpy as np

from formkit import Ribbon
from rig import quat
from shub_niggurath_rig import way

PAGE = 256
FORM = {'light': [], 'matter': {'kind': 'soot', 'from': ['vapour'], 'at': 'tip'}, 'distortion': {'kind': 'shimmer', 'parts': ['vapour']}}
#        the middle of its arc, half its arc, how far out, its foot, how high it stands, the mass it goes with, how thick
BANKS = ((8.0, 52.0, 8.3, 10.6, 3.6, 'mid', 0.62), (128.0, 50.0, 8.1, 10.9, 3.4, 'mid', 0.58), (246.0, 51.0, 8.4, 10.4, 3.8, 'mid', 0.60),
         (62.0, 54.0, 5.1, 14.7, 4.2, 'top', 0.72), (182.0, 53.0, 4.9, 14.9, 4.0, 'top', 0.70), (300.0, 52.0, 5.2, 14.6, 4.4, 'top', 0.74))
BONES, ROWS = 4, 13


def names(k):
    return [f'bank{k}{c}' for c in 'abcd']


def _at(k, t):
    """The foot of a bank at `t` of its arc."""
    mid, half, r, y, _, _, _ = BANKS[k]
    a = mid + (2.0 * t - 1.0) * half
    return way(a) * (r + 0.35 * np.sin(5.0 * t + k)) + [0.0, y + 0.5 * np.sin(3.0 * t + 2.0 * k), 0.0]


def bones(sk):
    for k, bank in enumerate(BANKS):
        for i, n in enumerate(names(k)):
            sk.bone(n, bank[5], _at(k, i / (BONES - 1)))
    return sk


def ribbons(sk):
    out = []
    for k, (_, _, _, _, tall, _, thick) in enumerate(BANKS):
        rows, under = [], []
        for i in range(ROWS):
            t = i / (ROWS - 1)
            x = t * (BONES - 1)
            j = min(int(x), BONES - 2)
            skin = {names(k)[j]: 1.0 - (x - j), names(k)[j + 1]: x - j}
            foot = _at(k, t)
            there = thick * np.sin(np.pi * t) ** 0.6
            high = tall * (0.55 + 0.45 * np.sin(np.pi * t)) * (1.0 + 0.16 * np.sin(9.0 * t + 1.3 * k))
            lean = 0.10 * high * foot / np.linalg.norm(foot[[0, 2]]) * [1.0, 0.0, 1.0]
            rows.append(((foot, skin, there, 0.12 + 0.6 * abs(2 * t - 1)), (foot + lean + [0.0, high, 0.0], skin, 0.0, 0.9)))
            under.append((rows[-1][0], (foot - lean - [0.0, 0.42 * high, 0.0], skin, 0.0, 0.9)))
        out += [Ribbon(f'bank{k}', 'vapour', rows), Ribbon(f'under{k}', 'vapour', under)]  # (nothing at its lower edge either: it has no hem when it lifts off her)
    return out


def capsules(sk):
    """What a blade passes through of it."""
    return {n: (tuple(_at(k, i / (BONES - 1))), tuple(_at(k, i / (BONES - 1)) + [0.0, 0.7 * BANKS[k][4], 0.0]), 0.7) for k in range(len(BANKS)) for i, n in enumerate(names(k))}


def solve(ch, rot, pos):
    """`bank` (bank, bone: how far out, how far up): metres; `bankturn` degrees each leans out."""
    if 'bank' not in ch:
        return
    move = np.asarray(ch['bank'], float).reshape(len(BANKS), BONES, 2)
    for k, bank in enumerate(BANKS):
        for i, n in enumerate(names(k)):
            a = bank[0] + (2.0 * i / (BONES - 1) - 1.0) * bank[1]
            pos[n] = way(a) * move[k, i, 0] + [0.0, move[k, i, 1], 0.0]
            rot[n] = quat(np.cross([0.0, 1.0, 0.0], way(a)), 6.0 * move[k, i, 0])
