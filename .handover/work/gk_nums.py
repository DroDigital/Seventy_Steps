"""what the gnoph-keh's clips ask of its joints: gk_nums.py [clip ...]: the most a bone turns in a frame, how the wrists stand, how high it reaches"""
import sys, os
R = '/home/user/Seventy_Steps/tools/creatures'; sys.path[:0] = [R, R + '/creatures']
import numpy as np, gnoph_keh as mod, keykit
from rig import qmul, qrot, qinv
sk = mod.skeleton(); names = sk.names
for c in mod.clips(sk):
    if len(sys.argv) > 1 and c.name not in sys.argv[1:]: continue
    rot, pos, notes = keykit.solve_clip(mod, sk, c)
    n = len(rot); d = np.abs((rot[1:] * rot[:-1]).sum(2)).clip(0, 1); step = np.degrees(2 * np.arccos(d))
    j = np.unravel_index(step.argmax(), step.shape); top = sorted(((step[:, k].max(), names[k], int(step[:, k].argmax())) for k in range(len(names))), reverse=True)[:4]
    hi = 0; low = 9
    for f in range(n):
        m = sk.skin_matrices({nm: rot[f, k] for k, nm in enumerate(names)}, {nm: pos[f, k] for k, nm in enumerate(names)}, None)
        for a, (b, at) in mod.ANCHORS.items():
            y = (m[sk.index(b)] @ np.r_[np.asarray(at, float), 1.0])[1] if np.asarray(m).shape[-1] == 4 else 0
            if y > hi: hi, who, when = y, a, f
    print(f'{c.name:14s} {n:3d} frames; turns most: ' + ', '.join(f'{b} {v:.0f} at {f}' for v, b, f in top) + f'; highest {who} {hi:.2f} at {when}', ('| ' + '; '.join(sorted(set(map(str, notes)))[:3])) if notes else '')
