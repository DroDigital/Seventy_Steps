"""python3 -I shards_show.py <out.png> <asset[:skin]> [--views front,back] [--box ...] [--h 700]: the dressed body as it is, and again with its shards (shards.py) in magenta"""
import sys, os
S = '/tmp/claude-0/s/094454384426/scratchpad'
sys.path[:0] = [S + '/work', '/home/user/Seventy_Steps/tools/creatures']
import numpy as np
from PIL import Image
from see import thing, shot, YAW
import shards as sh


def marked(name):
    P, T, UV, img, marks, height = thing(name)
    got = sh.shards(name, whose=True)
    bad, scrap = got[2], got[-1]
    H = img.shape[0]
    ext = np.concatenate([img, np.tile(np.array([255, 0, 255, 0], np.float32), (64, img.shape[1], 1))])
    uv = UV.copy()
    uv[..., 1] = 1 - (1 - uv[..., 1]) * H / (H + 64)
    here = np.isin(scrap, bad)
    uv[here] = [0.5, 32 / (H + 64)]
    return P, T, UV, img, ext, uv, height, got


if __name__ == '__main__':
    a = sys.argv[1:]
    opt = {}
    for k in ('--views', '--h'):
        if k in a:
            i = a.index(k)
            opt[k] = a[i + 1]
            del a[i:i + 2]
    box = next((x[6:] for x in a if x.startswith('--box=')), None)
    a = [x for x in a if not x.startswith('--')]
    out, name = a[:2]
    P, T, UV, img, ext, uv, height, got = marked(name)
    b = [float(q) for q in box.split(',')] if box else None
    h = int(opt.get('--h', 700))
    ims = []
    for v in opt.get('--views', 'front,back').split(','):
        yaw = YAW[v] if v in YAW else float(v)
        ims.append(shot(P, T, UV, img, yaw, b, h, [], height, False))
        ims.append(shot(P, T, uv, ext, yaw, b, h, [], height, False))
    im = Image.new('RGB', (sum(i.width + 4 for i in ims), h))
    x = 0
    for i in ims:
        im.paste(i, (x, 0))
        x += i.width + 4
    im.save(out)
    print(out, im.size, len(got[2]), 'shards')
