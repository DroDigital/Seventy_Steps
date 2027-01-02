"""python3 -I slid_pic.py <out.png> <view deg> <x0,x1,y0,y1 shares of the height> <h> <asset> [--from dir]: the body as it is dressed; the same with what is wrongly laid marked (red: shows another place than is due by > 7 mm;
blue: drawn out to under 0.4 of its due one way; both: violet); and its originals"""
import sys
S = '/tmp/claude-0/s/094454384426/scratchpad'
sys.path[:0] = [S + '/work']
from slid import *
from faithful import draw, drawn, halved
from PIL import Image
a = sys.argv[1:]; src = None
if '--from' in a: k = a.index('--from'); src = a[k + 1]; del a[k:k + 2]
out, view, box, h, name = a[0], float(a[1]), [float(v) for v in a[2].split(',')], int(a[3]), a[4]
r = slid(name, src); meta = r['meta']; tri = r['tri']
from see import thing
P, T, UV, img, marks, height = thing(f'{src or S + "/worn"}/{name}.s7m')
shift = 0
n = len(tri); bad = np.bincount(r['t'], r['w'] * ((np.nan_to_num(r['out'], nan=9) > .007) | r['other']), n) / np.maximum(np.bincount(r['t'], r['w'], n), 1e-12)
smear = np.nan_to_num(r['lo'], nan=1) < .4
H = meta['height']
c, s_ = np.cos(np.radians(view)), np.sin(np.radians(view))
right, ahead = np.array([c, 0, -s_]), np.array([s_, 0, c])
sc = h / ((box[3] - box[2]) * H); w = int((box[1] - box[0]) * H * sc)
put = lambda t: ((t @ right - box[0] * H) * sc, h - (t[..., 1] - box[2] * H) * sc, t @ ahead)
lum = np.full((1, 1, 3), 0)
def shot(items):
    col, zb, who = np.full((h, w, 3), 60, np.float32), np.full((h, w), -1e9), np.full((h, w), -1, np.int64)
    for t, uv, im in items: draw(*put(t), uv, im, col, zb, who, 0, 0, 0)
    return col, who
im = halved(img[..., :3], 1)
A, who = shot([(tri, UV, im)])
mark = A.copy()
on = who >= 0; b = np.zeros_like(who, bool); b[on] = bad[who[on]] > .5; m = np.zeros_like(b); m[on] = smear[who[on]]
mark[b] = mark[b] * .4 + np.array([200, 0, 0]) * .6; mark[m & ~b] = mark[m & ~b] * .4 + np.array([0, 60, 220]) * .6; mark[m & b] = mark[m & b] * .4 + np.array([170, 0, 200]) * .6
own = [(drawn(s, 2048)[0], drawn(s, 2048)[1], halved(wear_sheet.original(s.sheet)[..., :3], 1)) for s in r['body'].laid.sources]
B, _ = shot(own)
edge = A.copy(); e = np.zeros_like(who, bool); e[:, 1:] |= who[:, 1:] != who[:, :-1]; e[1:] |= who[1:] != who[:-1]; edge[e] = edge[e] * .5 + 120
Image.farray = None
Image.fromarray(np.clip(np.concatenate([A, mark, edge, B], 1), 0, 255).astype(np.uint8)).save(out); print(out, w, h)
