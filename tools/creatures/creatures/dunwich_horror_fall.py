"""
The Dunwich Horror reeling and dying. Reeling, the jelly is rocked back and sags forward, quivering, its trunks flailing (a colossus that
reels stoops: render/models/modelPlayer.ts lays its stoop over this). Dying, it is seen whole (src/render/creatureLook.ts) and is "split up
into what it was originally made of": its legs splay and give, the egg sinks onto them and comes apart, its ropes parting from each other
(the `split` morph), its trunks fall slack to the ground about it, the half face sagging open. "Only the least fraction was really matter".
"""

from __future__ import annotations

import numpy as np

from keykit import Clip

import dunwich_horror_limbs as limbs
from dunwich_horror_clips import keyed, made


def stagger(sk, mod):
    b = mod.base(sk)
    c = Clip('stagger', 34, base=b)
    keyed(c, b, lean=[(7, (-9.0, 0.0, 3.0)), (18, (6.0, 0.0, -2.0)), (26, (2.0, 0.0, 0.0))], lift=[(7, (0.0, 0.1, -0.3)), (18, (0.0, -0.28, 0.1))],
          slump=[(18, [0.35]), (26, [0.15])], morph_slump=[(18, [0.35]), (26, [0.1])], morph_spread=[(18, [0.5]), (26, [0.15])])
    for j in range(limbs.NTRUNKS):
        side = 1.0 if limbs.TRUNKS[j]['side'] == 'L' else -1.0
        keyed(c, b, **{f'trunk{j}': [(8, (14.0, -8.0 * side, -8.0, 0.0)), (19, (-8.0, 6.0, 8.0, 0.0))], f'maw{j}': [(6, [0.5]), (18, [-0.4])]})
    return made(c, toss=1.0)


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
        c.key(0, **{f'trunk{j}': rest, f'reach{j}': [1.0], f'maw{j}': [0.5]})
        c.key(14, **{f'trunk{j}': rest + [26.0, 0.0, -18.0, 0.0], f'maw{j}': [1.0]})
        c.key(50 + 2 * (j % 4), **{f'trunk{j}': rest + [-30.0, 6.0, -16.0, 0.0], f'reach{j}': [1.12], f'maw{j}': [0.8]})
        c.key(80, **{f'trunk{j}': rest + [-34.0, 8.0, -20.0, 0.0], f'reach{j}': [1.15], f'maw{j}': [0.75]})
    return made(c, toss=1.0)
