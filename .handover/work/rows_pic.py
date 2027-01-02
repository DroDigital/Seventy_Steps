"""python3 rows_pic.py <out.png> <new dir> <old dir> <h> <job>…: the rows of frames one under the other, each new over old."""
import glob, sys
from PIL import Image, ImageDraw
out, new, old, h, *jobs = sys.argv[1:]; h = int(h); rows = []
for j in jobs:
    kind, what, frames, view = j.split(':')
    for name, d in (('new', new), ('old', old)):
        ims = []
        for f in frames.split(','):
            p = f'{d}/{kind}_{what}_{view}_{int(f):03d}.png'
            try: im = Image.open(p).convert('RGB')
            except FileNotFoundError: im = Image.new('RGB', (10, 10))
            im = im.resize((round(im.width * h / im.height), h), Image.LANCZOS); ImageDraw.Draw(im).text((4, 3), f'{name} {what} {f}', fill=(255, 255, 0)); ims.append(im)
        w = sum(i.width for i in ims) + 3 * len(ims); row = Image.new('RGB', (w, h + 3)); x = 0
        for i in ims: row.paste(i, (x, 0)); x += i.width + 3
        rows.append(row)
sheet = Image.new('RGB', (max(r.width for r in rows), sum(r.height for r in rows))); y = 0
for r in rows: sheet.paste(r, (0, y)); y += r.height
sheet.save(out); print(out, sheet.size)
