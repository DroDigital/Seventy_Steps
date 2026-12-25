"""
The Dunwich Horror reeling and dying. Reeling, the jelly is rocked back and sags forward, quivering, its trunks flailing (a colossus that
reels stoops: render/models/modelPlayer.ts lays its stoop over this). Dying, it is seen whole (src/render/creatureLook.ts) and is "split up
into what it was originally made of": its legs splay and give, the egg sinks onto them and comes apart, its ropes parting from each other
(the `split` morph), its trunks fall slack to the ground about it, the half face sagging open. "Only the least fraction was really matter".
"""

from __future__ import annotations

import numpy as np

from keykit import Clip

import dunwich_horror_clear as clearing
import dunwich_horror_limbs as limbs
from dunwich_horror_clips import flung, keyed, made, own_time

SPLAY = (0.0, -4.0, 4.0, 0.0, -12.0, 8.0) + (0.0,) * 6  # degrees each trunk is swung aside as it comes down (searched: so none comes down on another)

# each loose rope as it hangs at the end: the most a bone of it gives, and how far it is carried aside, in degrees (searched, like the splay: clear of what lies under it)
HANG = ((4.0, 16.0), (4.0, -24.0), (10.0, 0.0), (4.0, -16.0), (10.0, -24.0), (4.0, -24.0), (4.0, 24.0), (10.0, 0.0), (4.0, -16.0), (16.0, 0.0), (16.0, 0.0), (4.0, 8.0))


def stagger(sk, mod):
    b = mod.base(sk)
    c = Clip('stagger', 34, base=b)
    keyed(c, b, lean=[(7, (-9.0, 0.0, 3.0)), (18, (6.0, 0.0, -2.0)), (26, (2.0, 0.0, 0.0))], lift=[(7, (0.0, 0.1, -0.3)), (18, (0.0, -0.28, 0.1))],
          slump=[(18, [0.35]), (26, [0.15])], morph_slump=[(18, [0.35]), (26, [0.1])], morph_spread=[(18, [0.5]), (26, [0.15])])
    flung(c, b, trunk=[(5, (16.0, -10.0, -10.0, 0.0)), (15, (-10.0, 9.0, 12.0, 0.0)), (24, (3.0, -2.0, -4.0, 0.0))], reach=[(5, [0.08]), (15, [-0.05])],
          maw=[(4, [0.5]), (15, [-0.4]), (24, [0.1])], flurry=6)
    keyed(c, b, look=[(9, (-12.0, 4.0, 5.0)), (20, (9.0, -3.0, -3.0))], gape=[(8, [22.0]), (20, [8.0])], brow=[(8, [-8.0]), (20, [6.0])])
    return made(c, toss=1.0)


def _steep(rope):
    """How steeply a loose rope climbs at rest, in degrees, bone by bone."""
    v = np.diff(rope['joints'], axis=0)
    return np.degrees(np.arctan2(v[:, 1], np.hypot(v[:, 0], v[:, 2])))


def _landed(sk, mod, c, f, curl):
    """The lift, in degrees, at which each trunk of the body as it lies at `f` comes down on the ground, and no further."""
    lifts = np.arange(30.0, -106.0, -4.0)
    clear = []
    for lift in lifts:
        ch = dict(c.at(f))
        for j in range(limbs.NTRUNKS):
            ch[f'trunk{j}'] = np.array([lift, SPLAY[j], curl, 0.0])
        rot, pos, _said = mod.solve(sk, ch, clear=False)
        p = clearing.posed(sk, rot, pos, *sk.world(rot, pos))
        clear.append((p[:, 2:, 1] - clearing.AT_NODE[:, 2:]).min(1))
    clear = np.array(clear)
    out = []
    for j in range(limbs.NTRUNKS):
        k = int(np.argmax(clear[:, j] < 0.05)) if (clear[:, j] < 0.05).any() else len(lifts) - 1
        above, below = clear[max(k - 1, 0), j], clear[k, j]
        out.append(lifts[k] + (4.0 * np.clip((0.05 - below) / max(above - below, 1e-6), 0.0, 1.0) if k else 0.0))
    return np.array(out)


def death(sk, mod):
    b = mod.base(sk)
    c = Clip('death', 80, base=b)
    c.key(0, lift=np.zeros(3), lean=np.zeros(3), slump=[0.0], gape=[0.0], look=np.zeros(3), morph_split=[0.0], morph_slump=[0.0], morph_spread=[0.0])
    c.key(12, lift=(0.0, 0.2, -0.2), lean=(-8.0, 0.0, 4.0), gape=[26.0], look=(-14.0, 0.0, 0.0), morph_split=[0.0], morph_spread=[0.0])
    c.key(34, lift=(0.0, -0.7, 0.1), lean=(4.0, 0.0, -3.0), slump=[0.4], gape=[30.0], morph_split=[0.35], morph_slump=[0.4], morph_spread=[0.4])
    c.key(58, lift=(0.0, -1.45, 0.2), lean=(6.0, 0.0, -4.0), slump=[0.7], gape=[24.0], look=(10.0, 0.0, 0.0), morph_split=[0.85], morph_slump=[0.6], morph_spread=[0.7])
    c.key(80, lift=(0.0, -1.5, 0.2), lean=(6.0, 0.0, -4.0), slump=[0.75], gape=[22.0], look=(12.0, 0.0, 0.0), morph_split=[1.0], morph_slump=[0.65], morph_spread=[0.75])
    for i, leg in enumerate(limbs.LEGS):
        g = np.array(leg['ground'], float)
        out = leg['out'] * (0.95 if leg['ring'] == 'outer' else 0.6)
        c.key(0, **{f'sole{i}': g})
        c.key(16 + (i % 5), **{f'sole{i}': g})
        c.key(58, **{f'sole{i}': g + out})
        c.key(80, **{f'sole{i}': g + out * 1.05})
    for j in range(limbs.NTRUNKS):
        rest = np.asarray(b[f'trunk{j}'], float)
        late, far = own_time(j, 14)  # (one falls while the next is still flung up)
        c.key(0, **{f'trunk{j}': rest, f'reach{j}': [1.0], f'maw{j}': [0.5]})
        c.key(9 + late // 2, **{f'trunk{j}': rest + np.array([28.0, 6.0, -18.0, 0.0]) * far, f'reach{j}': [1.10], f'maw{j}': [1.0]})
        c.key(24 + late, **{f'trunk{j}': rest + np.array([14.0, -12.0, -6.0, 10.0]) * far, f'maw{j}': [0.7]})
        c.key(46 + late, **{f'reach{j}': [1.12], f'maw{j}': [0.85]})
        c.key(53 + late, **{f'maw{j}': [0.8]})
        c.key(80, **{f'reach{j}': [1.15], f'maw{j}': [0.75]})
    for k, rope in enumerate(limbs.ROPES):  # its loose ropes, flung up with it, hang down over it
        late, far = own_time(k + 5, 12)
        most, aside = HANG[k]
        hung = [min(most, max(0.0, s + 62.0)) for s in _steep(rope)]
        c.key(0, **{f'rope{k}': np.zeros(2 * limbs.ROPE_BONES)})
        c.key(10 + late // 2, **{f'rope{k}': np.array([[-9.0 * far, 4.0 * (-1) ** k]] * limbs.ROPE_BONES).ravel()})
        c.key(44 + late, **{f'rope{k}': np.array([[0.8 * h, 0.8 * aside] for h in hung]).ravel()})
        c.key(80, **{f'rope{k}': np.array([[h, aside] for h in hung]).ravel()})
    falling, lying = _landed(sk, mod, c, 58, -12.0), _landed(sk, mod, c, 80, -16.0)
    for j in range(limbs.NTRUNKS):
        late, far = own_time(j, 14)
        c.key(46 + late, **{f'trunk{j}': np.array([falling[j], SPLAY[j], -12.0, 0.0])})
        c.key(53 + late, **{f'trunk{j}': np.array([falling[j] + 5.0 * far, SPLAY[j] + 1.0, -9.0, 0.0])})
        c.key(80, **{f'trunk{j}': np.array([lying[j], SPLAY[j] + 2.0, -16.0, 0.0])})
    return made(c, toss=1.0)
