import sys, os
R = '/home/user/Seventy_Steps/tools/creatures'; sys.path[:0] = [R, R + '/creatures']
import numpy as np, bpy  # noqa
import azathoth_rig as rig
best = []
for yaw in range(0, 360, 10):
    for el in range(20, 90, 10):
        a, e = np.radians(yaw), np.radians(el); d = np.array([np.sin(a) * np.cos(e), np.sin(e), np.cos(a) * np.cos(e)])
        out = []
        for at, r, n, _ in rig.DOMES:
            w = d @ rig.standing(n); o = np.array(at) * [1, 0, 1]; o = o / np.linalg.norm(o)
            out.append((w[1], w @ o))
        out = np.array(out); best.append((np.minimum(out[:, 0], 0.75).min() + 0.8 * np.minimum(out[:, 1], 0.7).min(), yaw, el, out.round(2).tolist()))
for b in sorted(best, reverse=True)[:8]: print(b)
