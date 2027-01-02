"""python3 -I lights.py <piece>...: how light each original is as it came and as mended (Oklab L percentiles 5/25/50/75/95/99), and its mean colour"""
import sys; sys.path[:0] = ['/home/user/Seventy_Steps/tools/creatures']
import numpy as np, wear_sheet, wear_retouch as r
from PIL import Image
for piece in sys.argv[1:]:
    q = r.Picture(piece, np.asarray(Image.open(wear_sheet.downloaded(piece)).convert('RGB'))); on = q.laid
    m = wear_sheet.original(piece)
    for what, img in (('came', np.asarray(Image.open(wear_sheet.downloaded(piece)).convert('RGB'))), ('mended', m)):
        c = img[on].reshape(-1, 3); L = r.lab(c[::7].astype(np.float32))[..., 0]
        print(f'{piece:28s} {what:7s} L', np.percentile(L, [5, 25, 50, 75, 95, 99]).round(2), 'sd', L.std().round(3), 'mean', c.mean(0).round(0))
