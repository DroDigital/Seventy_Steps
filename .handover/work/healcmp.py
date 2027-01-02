"""Each mended picture that lays skin over a place, as the game holds it now | as the mended tool makes it: how many texels change, and by how much."""
import os, sys
sys.path.insert(0, '/home/user/Seventy_Steps/tools/creatures')
import numpy as np
from PIL import Image
import wear_sheet, wear_retouch as wr
S = '/tmp/claude-0/s/094454384426/scratchpad'
for piece in sys.argv[1:]:
    rgb = np.asarray(Image.open(wear_sheet.downloaded(piece)).convert('RGB'))
    new = wr.mended(piece, rgb)
    path = f'{wear_sheet.TEXTURES}/{piece}.jpg'
    if not os.path.exists(path):
        c = sorted(f for f in os.listdir(wear_sheet.TEXTURES) if f.startswith(piece + '_') and f[len(piece) + 1:-4].isdigit())
        path = f'{wear_sheet.TEXTURES}/{c[0]}' if c else None
    if not path:
        print(piece, 'has no picture there'); continue
    old = np.asarray(Image.open(path).convert('RGB').resize((new.shape[1], new.shape[0]), Image.BILINEAR))
    d = np.abs(old.astype(int) - new.astype(int)).max(-1)
    print(piece, os.path.basename(path), 'texels more than 24 off:', int((d > 24).sum()), 'of', d.size, 'most', int(d.max()), flush=True)
    Image.fromarray(new).save(f'{S}/work/heal/{piece}.png')
