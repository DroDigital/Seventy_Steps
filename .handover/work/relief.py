"""python3 -I relief.py <out.png> [--views front,q,…] [--box=x0,x1,y0,y1] [--h 700] <thing>…: the bare shape of a body (see.py's things), lit from above and one side, no picture on it."""
import sys, argparse
sys.path[:0] = ['/tmp/claude-0/s/094454384426/scratchpad/work']
import numpy as np
from PIL import Image, ImageDraw
import see
ap = argparse.ArgumentParser(); ap.add_argument('out'); ap.add_argument('things', nargs='+'); ap.add_argument('--views', default='front'); ap.add_argument('--box'); ap.add_argument('--h', type=int, default=700)
ap.add_argument('--grid', action='store_true')
a = ap.parse_args()
rows = []
for n in a.things:
    P, T, UV, img, marks, height = see.thing(n)
    N = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
    side = int(np.ceil(np.sqrt(len(T)))); ims = []
    for v in a.views.split(','):
        yaw = see.YAW[v] if v in see.YAW else float(v); r = np.radians(yaw)
        turn = np.stack([N[:, 0] * np.cos(r) - N[:, 2] * np.sin(r), N[:, 1], N[:, 0] * np.sin(r) + N[:, 2] * np.cos(r)], 1)
        light = np.array([-0.45, 0.65, 0.6]); light /= np.linalg.norm(light)
        c = np.clip(turn @ light, 0, 1) * 200 + 30 + 20 * np.clip(turn[:, 2], 0, 1)
        page = np.zeros((side * side, 4), np.float32); page[:len(T), :3] = c[:, None]; page = page.reshape(side, side, 4)
        k = np.arange(len(T)); u = ((k % side) + 0.5) / side; w = 1 - ((k // side) + 0.5) / side
        uv = np.repeat(np.stack([u, w], 1)[:, None], 3, 1)
        box = a.box and [float(q) for q in a.box.split(',')]
        im = see.shot(P, T, uv, page, yaw, box, a.h, None, height, False)
        if a.grid and box:
            d = ImageDraw.Draw(im); wd, h = im.size; step = 10 ** np.floor(np.log10((box[1] - box[0]) / 2))
            for x in np.arange(np.ceil(box[0] / step) * step, box[1], step):
                px = (x - box[0]) / (box[1] - box[0]) * wd; d.line([px, 0, px, h], fill=(0, 200, 200)); d.text((px + 2, 2), f'{x:.3f}', fill=(0, 255, 255))
            for y in np.arange(np.ceil(box[2] / step) * step, box[3], step):
                py = (box[3] - y) / (box[3] - box[2]) * h; d.line([0, py, wd, py], fill=(200, 0, 200)); d.text((2, py + 1), f'{y:.3f}', fill=(255, 0, 255))
        ims.append(im)
    r = Image.new('RGB', (sum(i.width + 6 for i in ims), a.h + 16)); x = 0
    for i in ims: r.paste(i, (x, 16)); x += i.width + 6
    ImageDraw.Draw(r).text((3, 2), n, fill=(255, 255, 0)); rows.append(r)
im = Image.new('RGB', (max(r.width for r in rows), sum(r.height for r in rows))); y = 0
for r in rows: im.paste(r, (0, y)); y += r.height
im.save(a.out); print(a.out, im.size)
