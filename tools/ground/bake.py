"""Bakes the open land's grounds (2026-12-31; docs/GROUNDS.md) out of photographed ground (tools/ground/scan.py), each made of several laid together
and brought to its realm's own colours.

    python3 -I tools/ground/bake.py <folder the scans are kept in> [--out public/ground] [--sheet picture.png] [ground ...]
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np  # noqa: E402
from PIL import Image, ImageDraw  # noqa: E402

import scan as S  # noqa: E402
from recipes import GROUNDS  # noqa: E402


def main():
    args = sys.argv[1:]
    S.CACHE['dir'] = args.pop(0)
    out, sheet, names = 'public/ground', None, []
    while args:
        a = args.pop(0)
        if a == '--out':
            out = args.pop(0)
        elif a == '--sheet':
            sheet = args.pop(0)
        else:
            names.append(a)
    names = names or list(GROUNDS)
    os.makedirs(out, exist_ok=True)
    pics = []
    for n in names:
        g = GROUNDS[n]()
        p = os.path.join(out, n + '.webp')
        S.save(g, p)
        l = S.luma(g.c)
        print(f'{n:12s} mean {" ".join(f"{x:.3f}" for x in g.c.reshape(-1, 3).mean(0))}  light {l.mean():.3f} spread {l.std():.3f}  {os.path.getsize(p) // 1024} KB', flush=True)
        pics.append((n, Image.fromarray((np.clip(g.c, 0, 1) * 255).astype(np.uint8)), Image.fromarray((S.spread(g.h) * 255).astype(np.uint8))))
    if sheet:
        w, cols = 400, 4
        im = Image.new('RGB', (cols * (w + 4), -(-len(pics) // cols) * (w + 16)), (20, 20, 20))
        d = ImageDraw.Draw(im)
        for i, (n, c, h) in enumerate(pics):
            x, y = (i % cols) * (w + 4), (i // cols) * (w + 16)
            im.paste(c.resize((w, w), Image.LANCZOS), (x, y + 14))
            im.paste(h.resize((90, 90)), (x + w - 90, y + 14))
            d.text((x + 2, y + 1), n, fill=(240, 240, 240))
        im.save(sheet)


main()
