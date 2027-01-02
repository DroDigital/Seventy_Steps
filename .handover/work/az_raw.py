import sys
sys.path[:0] = ['/home/user/Seventy_Steps/tools/creatures', '/home/user/Seventy_Steps/tools/creatures/creatures']
import numpy as np, bpy
import azathoth_rig as r
for q in ((1.227, 3.898, 10.844), (1.337, 3.92, 10.826), (1.337, 4.321, 10.74), (1.847, 5.851, 11.885)):
    for k in range(8):
        at, m, big = r.mouth_frame(k)
        x, y, z = (np.array(q) - at) @ m.T / big + [0, .5, 0]
        if abs(x) < .6 and abs(y - .5) < .6 and abs(z) < 1.5:
            phi = np.arctan2((y - .56) / .215, x / .175)
            print(q, k, 'raw', np.round([x, y, z], 3), 'ring', np.round(np.hypot(x / .175, (y - .56) / .215), 2), 'deep', np.round(.35 - .11 * np.sin(phi) - z, 3))
import azathoth_pieces as p
P, T = p.whole('mouth')
print(P.min(0), P.max(0))
P2 = p.piece('mouth')[0]; print(P2.min(0), P2.max(0))
