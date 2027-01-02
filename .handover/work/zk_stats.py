import sys; sys.path.insert(0, '/home/user/Seventy_Steps/tools/creatures')
import numpy as np
import wear_retouch as r, wear_sheet
from wear_retouch import lab
def says(piece, name, box):
    rgb = wear_sheet.original(piece)
    p = r.Picture(piece, rgb)
    q = p.at[0]; on = p.laid.copy()
    for k, (a, b) in enumerate(box):
        if a is not None: on &= (q[..., k] > a) & (q[..., k] < b)
    L, ab = p.L[on], p.ab[on]
    print(f'{piece:14s} {name:22s} n {on.sum():7d} L mean {L.mean():.3f} sd {L.std():.3f} p5 {np.percentile(L,5):.2f} p95 {np.percentile(L,95):.2f} ab {ab.mean(0).round(4)} rgb {rgb[on].mean(0).round(0) if rgb.max()>2 else (rgb[on].mean(0)*255).round(0)}')
says('zkauba_head', 'muzzle', ((-0.12, 0.16), (0.30, 0.50), (0.15, 1.0)))
says('zkauba_head', 'brow', ((-0.2, 0.2), (0.66, 0.85), (0.05, 1.0)))
says('zkauba_head', 'all', ((None, None),)*3)
says('zkauba_snout', 'all', ((None, None),)*3)
says('zkauba_snout', 'lower half', ((None, None), (0.0, 0.5), (None, None)))
says('zkauba_trunk', 'shoulders', ((None, None), (0.80, 0.95), (None, None)))
says('zkauba_trunk', 'all', ((None, None),)*3)
says('zkauba_arm', 'the shaft', ((-0.1, 0.1), (0.05, 0.62), (None, None)))
