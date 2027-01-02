"""python3 -I shards_big.py [asset ...]: of the shards (shards.py) those a player would see: as wide as PX dots of the game with the body as near as it fits the picture, and well off in colour"""
import sys, os, glob
S = '/tmp/claude-0/s/094454384426/scratchpad'
sys.path[:0] = [S + '/work', '/home/user/Seventy_Steps/tools/creatures']
import numpy as np
import shards as sh
PX, OFF = 4.0, 0.16
rows = []
for name in sys.argv[1:] or [os.path.basename(f)[:-4] for f in sorted(glob.glob(S + '/worn/*.s7m'))]:
    try:
        height, all_, bad, off, large, mid, own, by = sh.shards(name)
    except Exception as x:
        print(name, x)
        continue
    dot = 0.0036 * max(2.0, height)
    px = np.sqrt(large[bad]) / dot
    big = bad[(px > PX) & (off[bad] > OFF)]
    c = lambda v: ','.join(str(int(q)) for q in np.round(v * 255))
    rows.append((sum((np.sqrt(large[b]) / dot) ** 2 * off[b] for b in big), name, len(big), '; '.join(f'{np.round(mid[b] / height, 2).tolist()} {np.sqrt(large[b]) / dot:.0f}px {c(own[b])}|{c(by[b])}' for b in big[:4])))
for much, name, n, say in sorted(rows, reverse=True):
    if n:
        print(f'{name}: {n} ({much:.0f}): {say}')
