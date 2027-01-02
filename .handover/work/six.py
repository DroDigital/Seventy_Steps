# six.py <out.png> <spec> ...: up to eight creatures a picture, from the game: moon front old|new, lantern front old|new, moon from behind old|new, each cut to the creature's width
import sys, os
from PIL import Image, ImageDraw
S = '/tmp/claude-0/s/094454384426/scratchpad'
out, specs = sys.argv[1], sys.argv[2:]
W, H = 246, 300
rows = []
for s in specs:
    k = s.replace(':', '-')
    row = Image.new('RGB', (W * 4, H))
    for i, (side, light, v) in enumerate((('old', 'lantern', 'front'), ('new', 'lantern', 'front'), ('old', 'moon', 'q34b'), ('new', 'moon', 'q34b'))):
        p = f'{S}/gal/{side}/{k}_{light}_{v}.png'
        if not os.path.exists(p): continue
        c = Image.open(p).convert('RGB'); w, h = c.size
        cut = c.crop((int(w * 0.5 - h * 0.40), int(h * 0.02), int(w * 0.5 + h * 0.40), int(h * 0.98))).resize((W, H), Image.LANCZOS)
        ImageDraw.Draw(cut).text((3, 2), f'{s} {side}' if i == 0 else side, fill=(255, 255, 0)); row.paste(cut, (i * W, 0))
    rows.append(row)
n = -(-len(rows) // 2)
im = Image.new('RGB', (W * 8, H * n))
for i, r in enumerate(rows): im.paste(r, ((i % 2) * W * 4, i // 2 * H))
im.save(out); print(out, im.size)
