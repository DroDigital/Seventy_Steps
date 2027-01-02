"""pairs.py <out.png> <old dir> <new dir> <cols> <file name>...: old | new, one pair to a cell, as large as they are"""
import sys
from PIL import Image, ImageDraw
out, a, b, cols, *names = sys.argv[1:]; cols = int(cols)
cells = []
for n in names:
    ims = []
    for d in (a, b):
        try: ims.append(Image.open(f'{d}/{n}.png').convert('RGB'))
        except FileNotFoundError: ims.append(None)
    s = next(i.size for i in ims if i)
    crop = lambda i: i.crop((int(i.width * .2), 0, int(i.width * .8), i.height)) if i else Image.new('RGB', (int(s[0]*.8)-int(s[0]*.2), s[1]), (60, 0, 0))
    c = [crop(i) for i in ims]
    cell = Image.new('RGB', (c[0].width + c[1].width + 4, c[0].height + 4), (90, 90, 90)); cell.paste(c[0], (0, 0)); cell.paste(c[1], (c[0].width + 2, 0))
    ImageDraw.Draw(cell).text((4, 4), n, fill=(255, 255, 0)); cells.append(cell)
rows = [cells[k:k + cols] for k in range(0, len(cells), cols)]
W, H = max(sum(c.width for c in r) for r in rows), sum(max(c.height for c in r) for r in rows)
o = Image.new('RGB', (W, H)); y = 0
for r in rows:
    x = 0
    for c in r: o.paste(c, (x, y)); x += c.width
    y += max(c.height for c in r)
o.save(out); print(o.size)
