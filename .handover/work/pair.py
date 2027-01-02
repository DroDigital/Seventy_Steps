"""python3 pair.py <out.png> <old dir> <new dir> <spec> ...: each form's pictures, old left and new right of one another: moon ahead, lantern ahead, and both at the distance of play (cut to the middle)"""
import sys
from PIL import Image
out, old, new, *specs = sys.argv[1:]
rows = []
for s in specs:
    cells = []
    for light, view in (('moon', 'front'), ('lantern', 'front'), ('moon', 'play'), ('lantern', 'play')):
        for d in (old, new):
            try: im = Image.open(f'{d}/{s.replace(":", "-")}_{light}_{view}.png').convert('RGB')
            except FileNotFoundError: im = Image.new('RGB', (640, 360), (60, 0, 0))
            w, h = im.size
            if view == 'front': im = im.crop((w * 24 // 100, 0, w * 76 // 100, h))
            else: im = im.crop((w * 38 // 100, h * 25 // 100, w * 64 // 100, h * 75 // 100)).resize((w * 52 // 100, h), 0)
            cells.append(im)
    W, H = cells[0].size; r = Image.new('RGB', (W * 4 + 12, H * 2 + 4))
    for i, c in enumerate(cells): r.paste(c.resize((W, H), 0), ((i % 4) * (W + 4), (i // 4) * (H + 4)))
    rows.append(r)
o = Image.new('RGB', (rows[0].size[0], sum(r.size[1] + 8 for r in rows)), (200, 200, 0)); y = 0
for r in rows: o.paste(r, (0, y)); y += r.size[1] + 8
o.save(out); print(out, o.size)
