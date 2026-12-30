# Where the loop's inner edge stands over time, and the logo and menu within it. usage: measure_title.py film_dir from_ms
import sys, glob, numpy as np
from PIL import Image
d, frm = sys.argv[1], int(sys.argv[2])
for f in sorted(glob.glob(d + '/*.png')):
    t = int(f.split('/')[-1][:-4])
    if t < frm: continue
    a = np.asarray(Image.open(f).convert('RGB')).astype(int)
    h, w, _ = a.shape
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    purple = (b > 28) & (b > g * 2.2) & (b > r * 1.15)  # the fringe
    bone = (r > 120) & (g > 110) & (b > 90)
    mid = slice(int(w * .3), int(w * .7))
    rows = np.where(purple[:, mid].sum(1) > 3)[0]
    top = rows[rows < h * .2].max() if (rows < h * .2).any() else 0
    bot = rows[rows > h * .8].min() if (rows > h * .8).any() else h
    br = np.where(bone[:, mid].sum(1) > 0)[0]
    lg = br[br < h * .5]; mn = br[br >= h * .5]
    print(t, 'fringe reaches down to', top, 'and up to', bot, '| logo', (lg.min(), lg.max()) if len(lg) else None, '| menu', (mn.min(), mn.max()) if len(mn) else None)
