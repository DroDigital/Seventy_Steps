"""store_seam.py <parts_plain.glb> [lo hi]: heights of each part; which parts cross each height (to find a lid's seam). python -I."""
import sys, runpy, numpy as np
sys.argv, a = [sys.argv[0]], sys.argv[1:]
src = open('$S/assets/store_look.py').read().split("args = sys.argv[1:]")[0]
exec(src)
pr = load(a[0])
top = max(p[1][:, 1].max() for p in pr)
b = [(p[0], p[1][p[2].ravel()].min(0), p[1][p[2].ravel()].max(0), len(p[2])) for p in pr]
lo, hi = (float(a[1]), float(a[2])) if len(a) > 2 else (0.1, 0.98)
for y in np.arange(lo, hi, 0.01):
    cr = [(n, t) for n, l, h, t in b if l[1] < y * top - 0.004 and h[1] > y * top + 0.004]
    print('%.2f crossing %d (%d tris)' % (y, len(cr), sum(t for _, t in cr)), end=' | ')
print()
