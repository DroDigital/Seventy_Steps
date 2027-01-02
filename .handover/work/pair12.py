"""python3 pair12.py <spec> ...: $S/packs2/<spec>_game.png (old left and new right of one another; first row by moon, second by lantern; ahead, aslant behind, behind) and _play.png (at the distance of play) from $S/gal2."""
import os, sys
from PIL import Image
S = '/tmp/claude-0/s/094454384426/scratchpad'; B = os.environ.get('GAL', 'gal2'); O = os.environ.get('PACKS', 'packs2')
def cell(side, name, light, view, zoom):
    f = next((x for x in (f'{S}/{b}/{side}/{name}_{light}_{view}.png' for b in ((B, 'gal') if side == 'old' else (B,))) if os.path.exists(x)), None)  # (an old one may be of the first round: the body is the same)
    im = Image.open(f).convert('RGB') if f else Image.new('RGB', (640, 360), (60, 0, 0))
    w, h = im.size
    return im.crop((w * 38 // 100, h * 25 // 100, w * 64 // 100, h * 75 // 100)).resize((w * 52 // 100, h), 0) if zoom else im.crop((w * 24 // 100, 0, w * 76 // 100, h))
def sheet(out, name, views, zoom):
    cells = [[cell(side, name, l, v, zoom) for v in views for side in ('old', 'new')] for l in ('moon', 'lantern')]
    W, H = cells[0][0].size
    o = Image.new('RGB', (len(cells[0]) * (W + 4) + (len(views) - 1) * 8, 2 * (H + 4)), (120, 120, 0))
    for j, row in enumerate(cells):
        for i, c in enumerate(row): o.paste(c.resize((W, H), 0), (i * (W + 4) + i // 2 * 8, j * (H + 4)))
    o.save(out); print(out, o.size)
for s in sys.argv[1:]:
    n = s.replace(':', '-')
    sheet(f'{S}/{O}/{n}_game.png', n, ('front', 'q34b', 'back'), False); sheet(f'{S}/{O}/{n}_play.png', n, ('play',), True)
