"""The source's skirt unrolled: its colour, its holes, its own hem and the made one."""
import sys, time
R0 = '/home/user/Seventy_Steps/tools'
sys.path[:0] = [R0 + '/creatures', R0 + '/player', R0 + '/player/body', R0 + '/people']
import numpy as np
from PIL import Image
import bpy
import ray, skirt, studio, pickle
t = time.time(); s = studio.load(); un = skirt.Unrolled(ray.Ground(s, s.coat, 'drawn')); print('un', round(time.time() - t, 1))
S = '/tmp/claude-0/s/094454384426/scratchpad/'
c = np.nan_to_num(un.colour); out = np.clip(c, 0, 1) ** 0.7
out = np.where(un.hole[..., None], out * 0.5 + np.array([0.5, 0, 0.3]), out)
j = lambda y: np.clip(((un.hi - y) / (un.hi - un.lo) * un.ny).astype(int), 0, un.ny - 1)
i = np.arange(un.nx)
out[j(un.hem), i] = (1, 1, 0); out[j(un.low), i] = (0, 1, 0)
for th in (-np.pi/2, 0, np.pi/2, skirt.EDGE, skirt.UNDER):
    out[:, int((th + np.pi) / (2 * np.pi) * un.nx)] = (0, 0.6, 0.6)
Image.fromarray((np.clip(out, 0, 1) * 255).astype(np.uint8)).save(S + 'shots/inv_skirt.png')
np.savez(S + 'work/inv_un.npz', hit=un.hit, hole=un.hole, low=un.low, hem=un.hem, ys=un.ys, th=un.th)
print('low', un.low.min().round(3), un.low.max().round(3), 'hem', un.hem.min().round(3), un.hem.max().round(3), 'holes', un.hole.mean().round(3))
