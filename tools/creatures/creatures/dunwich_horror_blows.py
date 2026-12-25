"""
The Dunwich Horror's blows (src/data/bossMovesMiddle.ts; the sheet's "Its blows"), each clip the move's frames, its strike markers its hit
window, and what strikes inside the game's hit sphere on every active frame (check.py). The tale's: its trunks "all a-tossin' an'
openin' an' shuttin'"; "suthin' heavy agin the front, that kep' a-launchin' itself agin an' agin"; "a great swath wider'n a barn is
matted daown, an' all the stun walls tumbled every whichway"; "great raound prints as big as barrel-heads, all sunk daown deep";
"FATHER! FATHER! YOG-SOTHOTH!"; "a kind o' tar-like stuff that smells awful"; the cattle "sucked most dry o' blood, with sores on 'em".
Where a maw must reach far (the ropes, the rush, the suck), its trunk is drawn out as jelly (dunwich_horror_aim.py).
"""

from __future__ import annotations

import json
import os

import numpy as np

from keykit import Clip

import dunwich_horror_aim as aiming
import dunwich_horror_limbs as limbs
from dunwich_horror_clips import flung, keyed, made

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = json.load(open(os.path.join(os.path.dirname(HERE), 'build', 'game.json')))['dunwich_horror']['moves']
R = {k: j for j, k in enumerate(t['name'] for t in limbs.TRUNKS)}  # a trunk's index by its name (trunkL0: the foremost on its left)


def blow(name, b):
    m = GAME[name]
    c = Clip(name, m['frames'], base=b)
    if 'hit' in m:
        c.mark(hit0=m['hit']['window'][0], hit1=m['hit']['window'][1])
    return c, m


def arc_at(m, f):
    """The game's arc angle of a blow's hit sphere at frame f (combat.ts hitCentre: from its first to its last over the window)."""
    h = m['hit']
    a, z = h['window']
    return h['arc'][0] + (h['arc'][1] - h['arc'][0]) * (f - a) / (z - a)


def _arc_of(j):
    """Trunk j's own way out from the body, as the game's arc angle (degrees: 0 ahead, + to its right)."""
    d = limbs.TRUNKS[j]['out']
    return float(np.degrees(np.arctan2(-d[0], d[2])))


def lash(c, b, sk, mod, j, frames):
    """Trunk j aimed at each of `frames` {frame: target}, cocked before the first, recoiled after the last, carried at both ends."""
    first, last = min(frames), max(frames)
    rest_t, rest_r = np.asarray(b[f'trunk{j}'], float), np.asarray(b[f'reach{j}'], float)
    keys = [(0, rest_t, rest_r), (max(1, first - 18), rest_t, rest_r), (first - 7, rest_t + [30.0, -25.0, -14.0, 0.0], rest_r * 1.25)]
    for f, (turned, drawn, _) in sorted(aiming.path(sk, mod, c, j, frames).items()):
        keys.append((f, turned, np.array([drawn])))
    keys += [(last + 8, rest_t + [-12.0, 8.0, 10.0, 0.0], rest_r * 1.1), (min(c.frames - 1, last + 26), rest_t, rest_r), (c.frames, rest_t, rest_r)]
    for f, t, st in keys:
        c.key(f, **{f'trunk{j}': t, f'reach{j}': st})
    for f, much in ((first - 16, 0.0), (first - 4, 1.0), (last + 2, 1.0), (min(c.frames - 1, last + 18), 0.0)):  # (while it strikes the others give way to it: limbs.clear_trunks)
        c.key(f, **{f'lead{j}': [much]})
    c.key(first - 7, **{f'maw{j}': [0.1]})
    c.key(first, **{f'maw{j}': [1.0]})
    c.key(last + 10, **{f'maw{j}': [0.3]})
    return c


HOLDS = 14.0  # degrees of the arc a trunk that is striking keeps from the next


def ropes(sk, mod):
    """The trunks along its flanks lash out one after another round it, from far behind its right to its left, each drawn out as jelly
    and swung through the arc as it passes, its mouth wide; the egg wound to its right and swung to its left."""
    b = mod.base(sk)
    c, m = blow('dunwich_ropes', b)
    keyed(c, b, lean=[(30, (2.0, -9.0, -2.0)), (46, (3.0, 0.0, 0.0)), (54, (2.0, 9.0, 2.0)), (72, (0.0, 2.0, 0.0))])
    a, z = m['hit']['window']
    side, best = {}, None  # which trunk covers each frame of the window: the one along the flank nearest the arc then, the last to strike a little before the next
    for f in range(a, z + 1):
        th = arc_at(m, f)
        best = min(range(limbs.NTRUNKS), key=lambda j: abs(_arc_of(j) - th) - HOLDS * (j == best))
        side.setdefault(best, {})[f] = aiming.toward(th, 8.8, 2.0)
    for j, frames in side.items():
        lash(c, b, sk, mod, j, frames)
    flung(c, b, of=[j for j in range(limbs.NTRUNKS) if j not in side], trunk=[(28, (12.0, -20.0, -8.0, 0.0)), (46, (-4.0, 22.0, 12.0, 0.0)), (62, (2.0, 6.0, -5.0, 0.0))],
          maw=[(28, [-0.3]), (46, [0.4]), (68, [0.0])])
    keyed(c, b, look=[(28, (2.0, -14.0, -4.0)), (48, (-4.0, 4.0, 0.0)), (58, (-2.0, 14.0, 4.0)), (74, (0.0, 3.0, 0.0))], gape=[(30, [0.0]), (46, [18.0]), (66, [4.0])], brow=[(30, [5.0]), (46, [-6.0])])
    return made(c, toss=0.8, calm=(a - 2, z + 2))


def _stamp(c, i, up, down, to, height):
    """Leg i lifted from where it stands at frame `up`, half shut through the air, trodden out wide at `to` at frame `down`."""
    g = np.array(limbs.LEGS[i]['ground'], float)
    to = np.asarray(to, float)
    mid = (up + down) // 2
    c.key(up, **{f'sole{i}': g, f'shut{i}': [0.0]})
    c.key(up + (mid - up) // 2, **{f'sole{i}': g + (to - g) * 0.2 + [0.0, height * 0.75, 0.0], f'shut{i}': [1.0]})
    c.key(mid, **{f'sole{i}': g + (to - g) * 0.5 + [0.0, height, 0.0], f'shut{i}': [1.0]})
    c.key(down - 3, **{f'sole{i}': to + [0.0, height * 0.35, 0.0], f'shut{i}': [0.6]})
    c.key(down, **{f'sole{i}': to, f'shut{i}': [0.0]})
    return c


def _home(c, i, up, down, height):
    """Leg i brought back from where it trod to where it stands carried."""
    g = np.array(limbs.LEGS[i]['ground'], float)
    was = np.asarray(c.at(up)[f'sole{i}'], float)
    c.key(up, **{f'sole{i}': was, f'shut{i}': [0.0]})
    c.key((up + down) // 2, **{f'sole{i}': (was + g) / 2 + [0.0, height, 0.0], f'shut{i}': [1.0]})
    c.key(down, **{f'sole{i}': g, f'shut{i}': [0.0]})
    return c


def tread(sk, mod):
    """Its foremost three legs hoisted, half shut, and trodden down wide before it where the investigator stands, the egg rocked back
    over its hind legs and thrown forward onto them."""
    b = mod.base(sk)
    c, m = blow('dunwich_tread', b)
    keyed(c, b, lean=[(26, (-6.0, 0.0, 0.0)), (38, (5.0, 0.0, 0.0)), (46, (3.0, 0.0, 0.0))], lift=[(26, (0.0, 0.15, -0.2)), (38, (0.0, -0.15, 0.25)), (46, (0.0, -0.08, 0.15))],
          morph_spread=[(30, [0.0]), (39, [0.5]), (48, [0.15])])
    for i, out in zip(limbs.FORE, (0.7, 0.55, 0.55)):
        g = np.array(limbs.LEGS[i]['ground'], float)
        _stamp(c, i, 8, 37, g + limbs.LEGS[i]['out'] * out, 1.3)
        _home(c, i, 44, 56, 0.3)
    flung(c, b, trunk=[(22, (20.0, -12.0, -14.0, 0.0)), (34, (-10.0, 14.0, 14.0, 0.0)), (44, (3.0, -3.0, -5.0, 0.0))], reach=[(22, [0.06]), (36, [0.12]), (48, [0.0])],
          maw=[(20, [-0.4]), (35, [0.5]), (48, [0.0])], flurry=6)
    keyed(c, b, look=[(24, (-7.0, 0.0, 0.0)), (39, (9.0, 0.0, 0.0)), (50, (2.0, 0.0, 0.0))], gape=[(22, [0.0]), (36, [16.0]), (50, [2.0])], brow=[(24, [-6.0]), (38, [7.0])])
    c.mark(**{f'sole{i}': 37 for i in limbs.FORE})
    return made(c)


def tread_2(sk, mod):
    """And again, further: the egg lurched forward over its foremost leg, which is thrown far out ahead, drawn out as a telescope, and
    trodden down where the investigator rolled to."""
    b = mod.base(sk)
    c, m = blow('dunwich_tread_2', b)
    keyed(c, b, lean=[(12, (-4.0, 0.0, 0.0)), (24, (9.0, 0.0, 0.0)), (34, (6.0, 0.0, 0.0)), (54, (1.0, 0.0, 0.0))],
          lift=[(12, (0.0, 0.1, -0.1)), (24, (0.0, -0.3, 1.3)), (34, (0.0, -0.25, 1.1)), (56, (0.0, -0.05, 0.2))],
          slump=[(24, [0.25]), (40, [0.15])], morph_slump=[(24, [0.25]), (40, [0.1])], morph_spread=[(25, [0.6]), (36, [0.2])])
    g = np.array(limbs.LEGS[0]['ground'], float)
    _stamp(c, 0, 4, 23, g + [0.0, 0.0, 2.6], 1.0)
    _home(c, 0, 38, 60, 0.4)
    for i in (1, limbs.OUTER - 1):
        g = np.array(limbs.LEGS[i]['ground'], float)
        _stamp(c, i, 6, 24, g + limbs.LEGS[i]['out'] * 0.4 + [0.0, 0.0, 1.2], 0.8)
        _home(c, i, 40, 62, 0.35)
    flung(c, b, trunk=[(10, (12.0, -16.0, -10.0, 0.0)), (22, (-8.0, 20.0, 12.0, 0.0)), (36, (4.0, 4.0, -6.0, 0.0)), (56, (1.0, 0.0, 0.0, 0.0))],
          reach=[(22, [0.14]), (44, [0.02])], maw=[(10, [-0.3]), (22, [0.5]), (44, [0.0])], flurry=7)
    keyed(c, b, look=[(12, (-4.0, 0.0, 0.0)), (26, (-12.0, 0.0, 0.0)), (40, (-6.0, 0.0, 0.0))], gape=[(10, [2.0]), (22, [20.0]), (40, [6.0])], brow=[(20, [8.0]), (44, [0.0])])
    c.mark(**{'sole0': 23, f'sole1': 24, f'sole{limbs.OUTER - 1}': 24})
    return made(c)


def _all_legs(c, lift_at, tuck, down=None):
    """Every leg lifted and tucked as the body leaves the ground (`tuck(f)`: 0 standing, 1 tucked; `lift_at(f)`: the egg's lift then),
    the soles carried with the body; set down again where they stand carried."""
    def layer(f, ch):
        t = tuck(f)
        if t <= 0.0:
            return
        y = lift_at(f)
        for i, leg in enumerate(limbs.LEGS):
            g = np.array(leg['ground'], float)
            ch[f'sole{i}'] = g - leg['out'] * 0.25 * t + [0.0, y * min(1.0, t * 3.0) + 0.45 * t, 0.0]
            ch[f'shut{i}'] = np.array([t])
    c.layer(layer)
    return c


def _ramp(a, b, f):
    return float(np.clip((f - a) / (b - a), 0.0, 1.0))


def crash(sk, mod):
    """It launches itself at the investigator: crouched and gathered, it springs, every leg drawn up and half shut under it as the game
    carries it forward, and comes down on them all at once, the jelly squashing out; its trunks flung back and whipped forward."""
    b = mod.base(sk)
    c, m = blow('dunwich_crash', b)
    a, z = m['motion']['window']
    ys = [(0, 0.0), (30, -0.4), (40, -0.1), (44, 0.3), (56, 0.6), (64, 0.3), (68, 0.0), (74, -0.35), (96, 0.0), (c.frames, 0.0)]
    for f, y in ys:
        c.key(f, lift=np.array([0.0, y, 0.0]))
    keyed(c, b, lean=[(30, (4.0, 0.0, 0.0)), (44, (9.0, 0.0, 0.0)), (66, (5.0, 0.0, 0.0)), (74, (-3.0, 0.0, 0.0)), (96, (0.0, 0.0, 0.0))],
          morph_spread=[(30, [0.35]), (42, [0.0]), (68, [0.0]), (73, [0.75]), (92, [0.1])], morph_gather=[(30, [0.0]), (42, [0.6]), (56, [0.4]), (68, [0.0])])

    def lift_at(f):
        return float(np.interp(f, [y[0] for y in ys], [y[1] for y in ys]))

    def tuck(f):
        return min(_ramp(40, 45, f), 1.0 - _ramp(62, 68, f))
    _all_legs(c, lift_at, tuck)
    flung(c, b, trunk=[(24, (-8.0, 8.0, 10.0, 0.0)), (38, (18.0, -28.0, -6.0, 0.0)), (56, (24.0, -34.0, -14.0, 0.0)), (70, (-16.0, 22.0, 20.0, 0.0)), (82, (5.0, -6.0, -8.0, 0.0)),
                       (94, (0.0, 0.0, 0.0, 0.0))], reach=[(24, [-0.10]), (46, [0.12]), (70, [0.20]), (90, [0.0])],
          maw=[(26, [-0.5]), (44, [0.3]), (68, [0.5]), (90, [0.0])])
    keyed(c, b, look=[(30, (6.0, 0.0, 0.0)), (46, (-12.0, 0.0, 0.0)), (64, (-8.0, 0.0, 0.0)), (74, (10.0, 0.0, 0.0)), (90, (0.0, 0.0, 0.0))], gape=[(34, [0.0]), (46, [26.0]), (66, [22.0]), (84, [4.0])],
          brow=[(30, [6.0]), (46, [-8.0]), (74, [8.0])])
    c.mark(**{f'sole{i}': z for i in range(limbs.NLEGS)})
    return made(c)


def furrow(sk, mod):
    """It rears on its legs, every leg hoisted and half shut at once, and comes down on them all together: the ground ploughs up in a ring
    from it ("all the stun walls tumbled every whichway")."""
    b = mod.base(sk)
    c, m = blow('dunwich_furrow', b)
    w = m['wave']['frame']
    ys = [(0, 0.0), (18, 0.5), (26, 0.7), (w - 1, -0.1), (w + 3, -0.35), (52, -0.1), (70, 0.0), (c.frames, 0.0)]
    for f, y in ys:
        c.key(f, lift=np.array([0.0, y, 0.0]))
    keyed(c, b, lean=[(20, (-6.0, 0.0, 0.0)), (w, (4.0, 0.0, 0.0)), (54, (1.0, 0.0, 0.0))],
          morph_gather=[(18, [0.7]), (28, [0.5]), (w, [0.0])], morph_spread=[(28, [0.0]), (w + 3, [0.9]), (56, [0.2])])

    def lift_at(f):
        return float(np.interp(f, [y[0] for y in ys], [y[1] for y in ys]))

    def tuck(f):
        return min(_ramp(19, 25, f), 1.0 - _ramp(w - 4, w, f))
    _all_legs(c, lift_at, tuck)
    flung(c, b, trunk=[(17, (26.0, -10.0, -14.0, 0.0)), (w, (-18.0, 12.0, 18.0, 0.0)), (46, (6.0, -4.0, -8.0, 0.0)), (60, (-2.0, 0.0, 3.0, 0.0))],
          reach=[(18, [0.10]), (w + 2, [0.16]), (54, [0.0])], maw=[(16, [-0.4]), (w, [0.5]), (56, [0.0])])
    keyed(c, b, look=[(20, (-9.0, 0.0, 0.0)), (w + 3, (12.0, 0.0, 0.0)), (54, (2.0, 0.0, 0.0))], gape=[(18, [2.0]), (w, [22.0]), (56, [2.0])], brow=[(20, [-7.0]), (w + 2, [8.0]), (54, [0.0])])
    c.mark(**{f'sole{i}': w for i in range(limbs.NLEGS)})
    return made(c)


def cry(sk, mod):
    """It rears its half face to the sky and cries out of its round mouth, gaping, every trunk flung up and every maw wide: "FATHER!
    FATHER! YOG-SOTHOTH!"."""
    b = mod.base(sk)
    c, m = blow('dunwich_cry', b)
    s0, s1 = m['sanity']['window']
    keyed(c, b, lean=[(20, (-9.0, 0.0, 0.0)), (s1 + 6, (-8.0, 0.0, 0.0)), (64, (-2.0, 0.0, 0.0))], lift=[(20, (0.0, 0.3, 0.0)), (s1 + 6, (0.0, 0.25, 0.0))],
          gape=[(s0 - 2, [24.0]), (s1 + 4, [20.0]), (s1 + 16, [4.0])], look=[(20, (-12.0, 0.0, 0.0)), (s1 + 6, (-10.0, 0.0, 0.0))], brow=[(s0, [10.0])],
          morph_gather=[(20, [0.8]), (s1 + 6, [0.7]), (66, [0.0])], morph_gape=[(s0 - 2, [1.0]), (s1 + 4, [0.9]), (s1 + 16, [0.0])])
    flung(c, b, trunk=[(10, (-8.0, 0.0, 10.0, 0.0)), (20, (36.0, 8.0, -22.0, 0.0)), ((s0 + s1) // 2, (28.0, -8.0, -14.0, 8.0)), (s1 + 2, (32.0, 4.0, -20.0, 0.0)),
                       (62, (3.0, 0.0, -2.0, 0.0))], reach=[(20, [0.18]), (s1 + 2, [0.16]), (62, [0.0])], maw=[(8, [-0.3]), (s0 - 5, [0.5]), (s1 + 3, [0.5]), (s1 + 16, [0.0])])
    c.mark(cry=s0)
    return made(c, toss=1.4, maws=0.3)


def rush(sk, mod):
    """Its bulk heaved at the investigator, every maw turned forward and blowing, the foremost two drawn out after them as the gust
    sweeps across: "a sort of muffled swishing or lapping sound"."""
    b = mod.base(sk)
    c, m = blow('dunwich_rush', b)
    a, z = m['hit']['window']
    keyed(c, b, lean=[(24, (-5.0, 0.0, 0.0)), (a + 3, (8.0, 0.0, 0.0)), (z + 6, (4.0, 0.0, 0.0))], lift=[(24, (0.0, 0.1, -0.3)), (a + 3, (0.0, -0.1, 0.9)), (z + 8, (0.0, -0.05, 0.6))],
          morph_gather=[(24, [0.8]), (a, [0.0])], morph_spread=[(a - 1, [0.0]), (a + 4, [0.7]), (z + 12, [0.1])])
    flung(c, b, of=[j for j in range(limbs.NTRUNKS) if j not in (R['trunkL0'], R['trunkR0'])], flurry=5,
          trunk=[(20, (10.0, -18.0, -12.0, 0.0)), (a, (0.0, 32.0, 6.0, 0.0)), (z, (2.0, 26.0, -8.0, 0.0)), (z + 18, (0.0, 4.0, 2.0, 0.0))],
          reach=[(20, [-0.05]), (a, [0.18]), (z + 14, [0.0])], maw=[(a - 7, [-0.4]), (a - 1, [0.5]), (z + 8, [0.0])])
    keyed(c, b, look=[(22, (6.0, 0.0, 0.0)), (a + 2, (-10.0, 0.0, 0.0)), (z + 8, (-3.0, 0.0, 0.0))], gape=[(a - 6, [0.0]), (a + 1, [24.0]), (z + 10, [4.0])], brow=[(22, [5.0]), (a + 2, [-7.0])])
    mid = (a + z) // 2
    lash(c, b, sk, mod, R['trunkR0'], {f: aiming.toward(arc_at(m, f), 7.2, 2.2) for f in range(a, mid + 1)})
    lash(c, b, sk, mod, R['trunkL0'], {f: aiming.toward(arc_at(m, f), 7.2, 2.2) for f in range(mid, z + 1)})
    return made(c, toss=0.8, calm=(a - 2, z + 2))


def foetor(sk, mod):
    """Its stench rolls off it: the egg gathers and heaves, the trunks turned forward and down, every maw shut tight and then flung wide,
    breathing out the banks of foul air over the summit."""
    b = mod.base(sk)
    c, m = blow('dunwich_foetor', b)
    w = m['cloud']['frame']
    keyed(c, b, lean=[(30, (-4.0, 0.0, 0.0)), (w + 2, (5.0, 0.0, 0.0)), (66, (2.0, 0.0, 0.0))], lift=[(30, (0.0, 0.2, 0.0)), (w + 2, (0.0, -0.2, 0.0))],
          morph_gather=[(30, [0.9]), (w, [0.0])], morph_spread=[(w - 2, [0.0]), (w + 3, [0.8]), (70, [0.1])])
    flung(c, b, trunk=[(26, (10.0, -10.0, 14.0, 0.0)), (w, (-14.0, 26.0, -8.0, 0.0)), (54, (-8.0, 14.0, 6.0, 6.0)), (70, (-3.0, 5.0, 0.0, 0.0))],
          reach=[(26, [-0.10]), (w + 1, [0.25]), (70, [0.03])], maw=[(w - 9, [-0.5]), (w - 1, [0.5]), (62, [0.4]), (76, [0.0])])
    keyed(c, b, look=[(28, (6.0, 0.0, 0.0)), (w + 4, (-11.0, 0.0, 0.0)), (66, (-3.0, 0.0, 0.0))], gape=[(28, [0.0]), (w + 1, [28.0]), (60, [18.0]), (76, [2.0])], brow=[(28, [8.0]), (w + 2, [-8.0]), (66, [0.0])])
    c.mark(foetor=w)
    return made(c, toss=1.3, maws=0.4)


def suck(sk, mod):
    """Its foremost two trunks drawn out low after the investigator, their round mouths fastening on: "sucked most dry o' blood, with
    sores on 'em"."""
    b = mod.base(sk)
    c, m = blow('dunwich_suck', b)
    a, z = m['hit']['window']
    keyed(c, b, lean=[(26, (-3.0, 0.0, 0.0)), (a, (8.0, 0.0, 0.0)), (z + 6, (6.0, 0.0, 0.0)), (70, (1.0, 0.0, 0.0))], lift=[(a, (0.0, -0.15, 0.4)), (z + 6, (0.0, -0.1, 0.3))],
          morph_slump=[(a, [0.3]), (z + 8, [0.2])])
    for j, th in ((R['trunkR0'], 14.0), (R['trunkL0'], -14.0)):
        lash(c, b, sk, mod, j, {f: aiming.toward(th, 4.3, 1.6) for f in range(a - 1, z + 2)})
    flung(c, b, of=[j for j in range(limbs.NTRUNKS) if j not in (R['trunkL0'], R['trunkR0'])],
          trunk=[(24, (14.0, -12.0, -10.0, 0.0)), (a, (-6.0, 16.0, 10.0, 0.0)), (z + 8, (-3.0, 8.0, -6.0, 0.0)), (72, (0.0, 0.0, 2.0, 0.0))], maw=[(24, [-0.3]), (a, [0.4]), (72, [0.0])])
    keyed(c, b, look=[(24, (-4.0, 0.0, 0.0)), (a + 2, (6.0, 0.0, 0.0)), (z + 8, (4.0, 5.0, 3.0)), (72, (0.0, 0.0, 0.0))], gape=[(24, [2.0]), (a, [14.0]), (70, [2.0])])
    return made(c, toss=0.8, calm=(a - 2, z + 2))


def clips(sk, mod):
    return [ropes(sk, mod), tread(sk, mod), tread_2(sk, mod), crash(sk, mod), furrow(sk, mod), cry(sk, mod), rush(sk, mod), foetor(sk, mod), suck(sk, mod)]
