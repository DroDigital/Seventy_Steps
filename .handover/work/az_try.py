"""a trial of Azathoth's mend: writes a picture of mended pieces, and percentiles"""
import sys, os
S = '/tmp/claude-0/s/094454384426/scratchpad'; R = '/home/user/Seventy_Steps/tools/creatures'
sys.path[:0] = [S + '/work', R, R + '/creatures']
os.environ.setdefault('NUMBA_CACHE_DIR', S + '/work/numba')
import numpy as np
import wear_retouch, wear_sheet
from PIL import Image
for piece in ('azathoth_mass', 'azathoth_dome', 'azathoth_mouth', 'azathoth_rope'):
    raw = np.asarray(Image.open(wear_sheet.downloaded(piece)).convert('RGB')); p = wear_retouch.Picture(piece, raw)
    L = p.L[p.laid]; print(piece, 'came: L', np.percentile(L, [5, 25, 50, 75, 90, 99]).round(3)); m = wear_sheet.original(piece); q = wear_retouch.Picture(piece, m[..., :3]); print('   mended', np.percentile(q.L[p.laid], [5, 25, 50, 75, 90, 99]).round(3))
